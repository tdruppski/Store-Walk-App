"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { redirect, useParams } from "next/navigation";
import Link from "next/link";
import AIResultsCard from "@/components/AIResultsCard";

interface Product {
  name: string;
  brand: string;
  price: string;
  size: string;
  category: string;
  shelfPosition: string;
  quantity: number | null;
  notes: string;
}

interface ShelfAnalysis {
  products: Product[];
  shelfDescription: string;
  totalProductCount: number;
  storeSection: string;
  rawText: string;
}

interface WalkImage {
  id: string;
  public_url: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
  ai_processed: boolean;
  ai_data?: ShelfAnalysis;
  created_at: string;
}

interface Walk {
  id: string;
  store_name: string;
  notes?: string;
  started_at: string;
  image_count: number;
  images: WalkImage[];
}

export default function WalkDetailPage() {
  const { data: session, status } = useSession();
  const params = useParams();
  const [walk, setWalk] = useState<Walk | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [processingAll, setProcessingAll] = useState(false);
  const [exportingSheets, setExportingSheets] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);

  const fetchWalk = () => {
    fetch(`/api/walks/${params.id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load walk");
        return res.json();
      })
      .then(setWalk)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (status !== "authenticated") return;
    fetchWalk();
  }, [params.id, status]);

  const processImage = async (imageId: string) => {
    setProcessingIds((prev) => new Set(prev).add(imageId));
    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Processing failed");
      }

      const updated = await res.json();

      // Update the image in state
      setWalk((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          images: prev.images.map((img) =>
            img.id === imageId
              ? { ...img, ai_processed: true, ai_data: updated.ai_data }
              : img
          ),
        };
      });
    } catch (err) {
      console.error(`Failed to process image ${imageId}:`, err);
      alert(
        err instanceof Error ? err.message : "Failed to process image"
      );
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(imageId);
        return next;
      });
    }
  };

  const processAllImages = async () => {
    if (!walk) return;
    const unprocessed = walk.images.filter((img) => !img.ai_processed);
    if (unprocessed.length === 0) return;

    setProcessingAll(true);
    for (const img of unprocessed) {
      await processImage(img.id);
    }
    setProcessingAll(false);
  };

  const handleAIUpdate = async (
    imageId: string,
    updatedData: ShelfAnalysis
  ): Promise<boolean> => {
    // Optimistically update state
    const previousWalk = walk;
    setWalk((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        images: prev.images.map((img) =>
          img.id === imageId ? { ...img, ai_data: updatedData } : img
        ),
      };
    });

    try {
      const res = await fetch(`/api/process/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId, aiData: updatedData }),
      });

      if (!res.ok) {
        throw new Error("Failed to save changes");
      }
      return true;
    } catch {
      // Revert optimistic update on failure
      setWalk(previousWalk);
      return false;
    }
  };

  const handleExportSheets = async () => {
    if (!walk) return;
    setExportingSheets(true);
    try {
      const res = await fetch("/api/export/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walkId: walk.id }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Export failed");
      }

      const { url } = await res.json();
      setSheetUrl(url);
      window.open(url, "_blank");
    } catch (err) {
      console.error("Sheets export failed:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Failed to export to Google Sheets"
      );
    } finally {
      setExportingSheets(false);
    }
  };

  const handleExportCsv = async () => {
    if (!walk) return;
    setExportingCsv(true);
    try {
      const res = await fetch("/api/export/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walkId: walk.id }),
      });

      if (!res.ok) throw new Error("CSV export failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        res.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") ||
        "store-walk-export.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("CSV export failed:", err);
      alert("Failed to export CSV");
    } finally {
      setExportingCsv(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session) {
    redirect("/login");
  }

  if (!walk) {
    return (
      <div className="px-4 pt-6 max-w-md mx-auto text-center">
        <p className="text-gray-500">Walk not found.</p>
        <Link href="/walks" className="text-blue-600 text-sm mt-2 block">
          Back to walks
        </Link>
      </div>
    );
  }

  const unprocessedCount = walk.images.filter(
    (img) => !img.ai_processed
  ).length;
  const processedCount = walk.images.length - unprocessedCount;

  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <Link href="/walks" className="text-blue-600 text-sm mb-4 block">
        &larr; Back to walks
      </Link>

      <div className="mb-4">
        <h1 className="text-2xl font-bold">{walk.store_name}</h1>
        <p className="text-gray-500 text-sm">
          {new Date(walk.started_at).toLocaleDateString("en-US", {
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
        {walk.notes && (
          <p className="text-gray-600 text-sm mt-1">{walk.notes}</p>
        )}
      </div>

      {/* AI Processing Controls */}
      {walk.images.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold">AI Analysis</h3>
              <p className="text-[10px] text-gray-400">
                {processedCount}/{walk.images.length} images processed
              </p>
            </div>
            {unprocessedCount > 0 && (
              <button
                onClick={processAllImages}
                disabled={processingAll || processingIds.size > 0}
                className="bg-purple-600 text-white text-xs rounded-lg px-3 py-1.5 font-medium disabled:opacity-50 transition-colors"
              >
                {processingAll
                  ? `Processing... (${processingIds.size} left)`
                  : `Analyze All (${unprocessedCount})`}
              </button>
            )}
          </div>
          {/* Progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-purple-600 h-1.5 rounded-full transition-all"
              style={{
                width: `${
                  walk.images.length > 0
                    ? (processedCount / walk.images.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Export Controls */}
      {processedCount > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Export Data</h3>
          <div className="flex gap-2">
            <button
              onClick={handleExportSheets}
              disabled={exportingSheets}
              className="flex-1 bg-green-600 text-white text-xs rounded-lg px-3 py-2.5 font-medium disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {exportingSheets ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                  Exporting...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z"/>
                  </svg>
                  Google Sheets
                </>
              )}
            </button>
            <button
              onClick={handleExportCsv}
              disabled={exportingCsv}
              className="flex-1 bg-gray-600 text-white text-xs rounded-lg px-3 py-2.5 font-medium disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {exportingCsv ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                  Downloading...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
                  </svg>
                  Download CSV
                </>
              )}
            </button>
          </div>
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-xs text-green-600 mt-2 text-center"
            >
              Open Google Sheet
            </a>
          )}
        </div>
      )}

      {/* Images */}
      {walk.images.length > 0 ? (
        <div className="space-y-4">
          {walk.images.map((img) => (
            <div
              key={img.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm"
            >
              <img
                src={img.public_url}
                alt="Shelf capture"
                className="w-full h-48 object-cover"
              />
              <div className="p-3">
                {img.notes && (
                  <p className="text-sm text-gray-700 mb-1">{img.notes}</p>
                )}
                {img.latitude && (
                  <p className="text-[10px] text-gray-400">
                    GPS: {img.latitude.toFixed(4)},{" "}
                    {img.longitude?.toFixed(4)}
                  </p>
                )}

                {/* AI status and results */}
                <div className="mt-2">
                  {img.ai_processed && img.ai_data ? (
                    <AIResultsCard
                      aiData={img.ai_data}
                      imageId={img.id}
                      onUpdate={handleAIUpdate}
                    />
                  ) : processingIds.has(img.id) ? (
                    <div className="flex items-center gap-2 text-xs text-purple-600">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600" />
                      Analyzing...
                    </div>
                  ) : (
                    <button
                      onClick={() => processImage(img.id)}
                      disabled={processingAll}
                      className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-medium hover:bg-purple-200 disabled:opacity-50 transition-colors"
                    >
                      Analyze this image
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-400 text-sm text-center">
          No images in this walk.
        </p>
      )}
    </div>
  );
}
