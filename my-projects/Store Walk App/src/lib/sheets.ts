import { google } from "googleapis";

interface ImageRow {
  imageName: string;
  capturedAt: string;
  latitude: string;
  longitude: string;
  notes: string;
  detectedObjects: string;
  detectedPrices: string;
  sceneLabels: string;
  fullText: string;
}

interface ExportData {
  storeName: string;
  walkDate: string;
  walkNotes: string;
  images: ImageRow[];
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
            title: "Walk Data",
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  // 2. Build the data rows
  const headers = [
    "Image #",
    "Captured At",
    "Latitude",
    "Longitude",
    "Notes",
    "Detected Objects",
    "Prices Found",
    "Scene Labels",
    "Full OCR Text",
  ];

  const rows = data.images.map((img, index) => [
    String(index + 1),
    img.capturedAt,
    img.latitude,
    img.longitude,
    img.notes,
    img.detectedObjects,
    img.detectedPrices,
    img.sceneLabels,
    img.fullText,
  ]);

  // 3. Add summary row at top, then headers, then data
  const summaryRows = [
    ["Store Walk Report"],
    ["Store:", data.storeName],
    ["Date:", data.walkDate],
    ["Notes:", data.walkNotes || ""],
    ["Total Images:", String(data.images.length)],
    [], // blank row
  ];

  const allRows = [...summaryRows, headers, ...rows];

  // 4. Write data to the sheet
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: "Walk Data!A1",
    valueInputOption: "RAW",
    requestBody: {
      values: allRows,
    },
  });

  // 5. Format the header row (bold, background color)
  const headerRowIndex = summaryRows.length; // 0-indexed row where headers are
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

  // 6. Share with the user if email provided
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
      detectedObjects?: Array<{ name: string; confidence: number }>;
      pricesTags?: Array<{ text: string }>;
      labels?: Array<{ name: string; confidence: number }>;
      fullText?: string;
    };
  }>;
}): ExportData {
  return {
    storeName: walk.store_name,
    walkDate: new Date(walk.started_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    walkNotes: walk.notes || "",
    images: walk.images.map((img) => ({
      imageName: "",
      capturedAt: new Date(img.created_at).toLocaleString("en-US"),
      latitude: img.latitude?.toFixed(6) || "",
      longitude: img.longitude?.toFixed(6) || "",
      notes: img.notes || "",
      detectedObjects:
        img.ai_data?.detectedObjects
          ?.map((o) => `${o.name} (${o.confidence}%)`)
          .join(", ") || "",
      detectedPrices:
        img.ai_data?.pricesTags?.map((p) => p.text).join(", ") || "",
      sceneLabels:
        img.ai_data?.labels?.map((l) => l.name).join(", ") || "",
      fullText: img.ai_data?.fullText || "",
    })),
  };
}
