// Google Gemini API integration for shelf image analysis
// Uses multimodal capabilities to extract structured product data from shelf photos

export interface Product {
  name: string;
  brand: string;
  price: string;
  size: string;
  category: string;
  shelfPosition: string;
  quantity: number | null;
  notes: string;
}

export interface ShelfAnalysis {
  products: Product[];
  shelfDescription: string;
  totalProductCount: number;
  storeSection: string;
  rawText: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text?: string }>;
    };
    finishReason: string;
  }>;
  error?: { message: string; code: number };
}

const ANALYSIS_PROMPT = `You are analyzing a photograph of store shelves. Extract every visible product and as much data as possible.

Return a JSON object with this exact structure:
{
  "products": [
    {
      "name": "Full product name as shown on packaging",
      "brand": "Brand name",
      "price": "Price as shown on shelf tag (e.g. '$4.99') or '' if not visible",
      "size": "Size/weight/volume (e.g. '16 oz', '1 lb', '500ml') or '' if not visible",
      "category": "Product category (e.g. 'Cereal', 'Laundry Detergent', 'Soft Drinks')",
      "shelfPosition": "Position description (e.g. 'top shelf left', 'middle shelf center')",
      "quantity": null,
      "notes": "Any other visible info (flavor, variant, promo sticker, etc.)"
    }
  ],
  "shelfDescription": "Brief description of what section/aisle this appears to be",
  "totalProductCount": 0,
  "storeSection": "Best guess at store section (e.g. 'Grocery - Breakfast', 'Health & Beauty')",
  "rawText": "All visible text from price tags, signage, and labels concatenated"
}

Rules:
- Extract EVERY distinct product you can identify, even if partially visible
- If a price tag is visible but you can't match it to a specific product, still include it in rawText
- For quantity, use null unless you can see a specific stock count
- Be specific with product names - include flavor, variety, size descriptors shown on packaging
- If you can't determine a field, use an empty string (not null, except for quantity)
- totalProductCount should be your best estimate of distinct products visible, including ones too blurry to fully identify
- Return ONLY the JSON object, no markdown fences or other text`;

export async function analyzeShelfImage(
  imageUrl: string
): Promise<ShelfAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. See .env.local.example");
  }

  // Fetch image and convert to base64
  const imageResponse = await fetch(imageUrl);
  if (!imageResponse.ok) {
    throw new Error(`Failed to fetch image: ${imageResponse.status}`);
  }
  const imageBuffer = await imageResponse.arrayBuffer();
  const base64Image = Buffer.from(imageBuffer).toString("base64");

  // Determine MIME type from response headers or default to jpeg
  const contentType = imageResponse.headers.get("content-type") || "image/jpeg";

  // Call Gemini API with the image
  const geminiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: ANALYSIS_PROMPT },
              {
                inlineData: {
                  mimeType: contentType,
                  data: base64Image,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!geminiResponse.ok) {
    const errText = await geminiResponse.text();
    throw new Error(
      `Gemini API error: ${geminiResponse.status} - ${errText}`
    );
  }

  const result: GeminiResponse = await geminiResponse.json();

  if (result.error) {
    throw new Error(`Gemini API error: ${result.error.message}`);
  }

  if (!result.candidates || result.candidates.length === 0) {
    throw new Error("Gemini API returned no results");
  }

  const textContent = result.candidates[0].content.parts
    .filter((p) => p.text)
    .map((p) => p.text)
    .join("");

  if (!textContent) {
    throw new Error("Gemini API returned empty response");
  }

  // Parse the JSON response
  let analysis: ShelfAnalysis;
  try {
    analysis = JSON.parse(textContent);
  } catch {
    throw new Error(
      `Failed to parse Gemini response as JSON: ${textContent.slice(0, 200)}`
    );
  }

  // Validate and normalize the response
  analysis.products = (analysis.products || []).map((p) => ({
    name: p.name || "",
    brand: p.brand || "",
    price: p.price || "",
    size: p.size || "",
    category: p.category || "",
    shelfPosition: p.shelfPosition || "",
    quantity: p.quantity ?? null,
    notes: p.notes || "",
  }));
  analysis.shelfDescription = analysis.shelfDescription || "";
  analysis.totalProductCount =
    analysis.totalProductCount || analysis.products.length;
  analysis.storeSection = analysis.storeSection || "";
  analysis.rawText = analysis.rawText || "";

  return analysis;
}
