// Google Cloud Vision API integration for shelf image analysis

interface VisionLabel {
  description: string;
  score: number;
}

interface VisionText {
  description: string;
  boundingPoly?: { vertices: { x: number; y: number }[] };
}

interface VisionResponse {
  responses: Array<{
    labelAnnotations?: VisionLabel[];
    textAnnotations?: VisionText[];
    localizedObjectAnnotations?: Array<{
      name: string;
      score: number;
    }>;
    error?: { message: string };
  }>;
}

export interface ShelfAnalysis {
  // Raw text found on shelves (price tags, product names, signage)
  detectedText: string[];
  // Products/objects identified
  detectedObjects: Array<{ name: string; confidence: number }>;
  // Labels describing the scene
  labels: Array<{ name: string; confidence: number }>;
  // Structured extraction
  pricesTags: Array<{ text: string }>;
  // Raw full text block
  fullText: string;
}

export async function analyzeShelfImage(
  imageUrl: string
): Promise<ShelfAnalysis> {
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GOOGLE_CLOUD_VISION_API_KEY is not set. See .env.local.example"
    );
  }

  // Fetch image and convert to base64
  const imageResponse = await fetch(imageUrl);
  if (!imageResponse.ok) {
    throw new Error(`Failed to fetch image: ${imageResponse.status}`);
  }
  const imageBuffer = await imageResponse.arrayBuffer();
  const base64Image = Buffer.from(imageBuffer).toString("base64");

  // Call Google Cloud Vision API with multiple detection features
  const visionResponse = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [
          {
            image: { content: base64Image },
            features: [
              { type: "TEXT_DETECTION", maxResults: 50 },
              { type: "LABEL_DETECTION", maxResults: 20 },
              { type: "OBJECT_LOCALIZATION", maxResults: 20 },
            ],
          },
        ],
      }),
    }
  );

  if (!visionResponse.ok) {
    const errText = await visionResponse.text();
    throw new Error(`Vision API error: ${visionResponse.status} - ${errText}`);
  }

  const result: VisionResponse = await visionResponse.json();
  const response = result.responses[0];

  if (response.error) {
    throw new Error(`Vision API error: ${response.error.message}`);
  }

  // Extract full text block (first annotation is the full text)
  const textAnnotations = response.textAnnotations || [];
  const fullText = textAnnotations.length > 0 ? textAnnotations[0].description : "";

  // Individual text elements (skip index 0 which is the full block)
  const detectedText = textAnnotations.slice(1).map((t) => t.description);

  // Objects detected in the image
  const detectedObjects = (response.localizedObjectAnnotations || []).map(
    (obj) => ({
      name: obj.name,
      confidence: Math.round(obj.score * 100),
    })
  );

  // Scene labels
  const labels = (response.labelAnnotations || []).map((label) => ({
    name: label.description,
    confidence: Math.round(label.score * 100),
  }));

  // Extract price-like patterns from text (handles $5, $3.5, $4.99, 2,99, etc.)
  const pricePattern = /\$\d+(?:[.,]\d{1,2})?|\d+[.,]\d{2}/g;
  const priceMatches = fullText.match(pricePattern) || [];
  const pricesTags = [...new Set(priceMatches)].map((text) => ({ text }));

  return {
    detectedText,
    detectedObjects,
    labels,
    pricesTags,
    fullText,
  };
}
