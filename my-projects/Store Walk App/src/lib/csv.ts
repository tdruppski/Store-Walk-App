// CSV export utility — no external dependencies needed

import type { ExportData } from "./sheets";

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

  const rows = data.products.map((p) =>
    [
      data.storeName,
      data.walkDate,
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
    ]
      .map(escapeCsvField)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}
