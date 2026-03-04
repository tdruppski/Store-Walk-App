// CSV export utility — no external dependencies needed

interface ExportData {
  storeName: string;
  walkDate: string;
  walkNotes: string;
  images: Array<{
    imageName: string;
    capturedAt: string;
    latitude: string;
    longitude: string;
    notes: string;
    detectedObjects: string;
    detectedPrices: string;
    sceneLabels: string;
    fullText: string;
  }>;
}

function escapeCsvField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

export function buildCsv(data: ExportData): string {
  const headers = [
    "Store",
    "Walk Date",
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

  const rows = data.images.map((img, index) =>
    [
      data.storeName,
      data.walkDate,
      String(index + 1),
      img.capturedAt,
      img.latitude,
      img.longitude,
      img.notes,
      img.detectedObjects,
      img.detectedPrices,
      img.sceneLabels,
      img.fullText,
    ]
      .map(escapeCsvField)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}
