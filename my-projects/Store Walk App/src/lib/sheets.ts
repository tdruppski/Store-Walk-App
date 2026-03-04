import { google } from "googleapis";

interface ProductRow {
  productName: string;
  brand: string;
  price: string;
  size: string;
  category: string;
  shelfPosition: string;
  notes: string;
  imageNumber: number;
  latitude: string;
  longitude: string;
}

export interface ExportData {
  storeName: string;
  walkDate: string;
  walkNotes: string;
  totalImages: number;
  storeSection: string;
  products: ProductRow[];
}

function getAuthClient() {
  const credentials = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!credentials) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_KEY is not set. See .env.local.example"
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(credentials);
  } catch {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_KEY contains invalid JSON. Ensure the entire JSON key is on a single line."
    );
  }

  const auth = new google.auth.GoogleAuth({
    credentials: parsed,
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive",
    ],
  });

  return auth;
}

export async function exportToGoogleSheets(
  data: ExportData,
  shareWithEmail?: string
): Promise<string> {
  const auth = getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });
  const drive = google.drive({ version: "v3", auth });

  // 1. Create a new spreadsheet
  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: `Store Walk - ${data.storeName} - ${data.walkDate}`,
      },
      sheets: [
        {
          properties: {
            title: "Products",
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  // 2. Build product-level rows
  const headers = [
    "Product Name",
    "Brand",
    "Price",
    "Size",
    "Category",
    "Shelf Position",
    "Notes",
    "Image #",
    "Latitude",
    "Longitude",
  ];

  const rows = data.products.map((p) => [
    p.productName,
    p.brand,
    p.price,
    p.size,
    p.category,
    p.shelfPosition,
    p.notes,
    String(p.imageNumber),
    p.latitude,
    p.longitude,
  ]);

  // 3. Summary rows at top, then headers, then data
  const summaryRows = [
    ["Store Walk — Product Data"],
    ["Store:", data.storeName],
    ["Date:", data.walkDate],
    ["Notes:", data.walkNotes || ""],
    ["Images Captured:", String(data.totalImages)],
    ["Products Found:", String(data.products.length)],
    ...(data.storeSection ? [["Store Section:", data.storeSection]] : []),
    [], // blank row
  ];

  const allRows = [...summaryRows, headers, ...rows];

  // 4. Write data
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "Products!A1",
    valueInputOption: "RAW",
    requestBody: { values: allRows },
  });

  // 5. Format
  const headerRowIndex = summaryRows.length;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        // Bold the title
        {
          repeatCell: {
            range: {
              sheetId: 0,
              startRowIndex: 0,
              endRowIndex: 1,
              startColumnIndex: 0,
              endColumnIndex: 1,
            },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true, fontSize: 14 },
              },
            },
            fields: "userEnteredFormat.textFormat",
          },
        },
        // Bold + color the data header row
        {
          repeatCell: {
            range: {
              sheetId: 0,
              startRowIndex: headerRowIndex,
              endRowIndex: headerRowIndex + 1,
              startColumnIndex: 0,
              endColumnIndex: headers.length,
            },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true },
                backgroundColor: {
                  red: 0.85,
                  green: 0.92,
                  blue: 1.0,
                },
              },
            },
            fields:
              "userEnteredFormat.textFormat,userEnteredFormat.backgroundColor",
          },
        },
        // Auto-resize columns
        {
          autoResizeDimensions: {
            dimensions: {
              sheetId: 0,
              dimension: "COLUMNS",
              startIndex: 0,
              endIndex: headers.length,
            },
          },
        },
      ],
    },
  });

  // 6. Share with the user
  if (shareWithEmail) {
    await drive.permissions.create({
      fileId: spreadsheetId,
      requestBody: {
        type: "user",
        role: "writer",
        emailAddress: shareWithEmail,
      },
      sendNotificationEmail: true,
    });
  }

  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}

export function buildExportData(walk: {
  store_name: string;
  started_at: string;
  notes?: string;
  images: Array<{
    created_at: string;
    latitude?: number;
    longitude?: number;
    notes?: string;
    ai_data?: {
      products?: Array<{
        name: string;
        brand: string;
        price: string;
        size: string;
        category: string;
        shelfPosition: string;
        notes: string;
      }>;
      storeSection?: string;
    };
  }>;
}): ExportData {
  const products: ProductRow[] = [];
  let storeSection = "";

  walk.images.forEach((img, imgIndex) => {
    if (img.ai_data?.storeSection && !storeSection) {
      storeSection = img.ai_data.storeSection;
    }

    const imgProducts = img.ai_data?.products || [];
    for (const p of imgProducts) {
      products.push({
        productName: p.name || "",
        brand: p.brand || "",
        price: p.price || "",
        size: p.size || "",
        category: p.category || "",
        shelfPosition: p.shelfPosition || "",
        notes: p.notes || "",
        imageNumber: imgIndex + 1,
        latitude: img.latitude?.toFixed(6) || "",
        longitude: img.longitude?.toFixed(6) || "",
      });
    }
  });

  return {
    storeName: walk.store_name,
    walkDate: new Date(walk.started_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    walkNotes: walk.notes || "",
    totalImages: walk.images.length,
    storeSection,
    products,
  };
}
