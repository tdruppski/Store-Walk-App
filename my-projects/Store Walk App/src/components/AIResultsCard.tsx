"use client";

import { useState } from "react";

interface ShelfAnalysis {
  detectedText: string[];
  detectedObjects: Array<{ name: string; confidence: number }>;
  labels: Array<{ name: string; confidence: number }>;
  pricesTags: Array<{ text: string }>;
  fullText: string;
}

interface AIResultsCardProps {
  aiData: ShelfAnalysis;
  imageId: string;
  onUpdate?: (imageId: string, updatedData: ShelfAnalysis) => void;
}

export default function AIResultsCard({
  aiData,
  imageId,
  onUpdate,
}: AIResultsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState(aiData.fullText);

  const handleSaveEdit = () => {
    if (onUpdate) {
      onUpdate(imageId, { ...aiData, fullText: editedText });
    }
    setEditing(false);
  };

  return (
    <div className="bg-gray-50 rounded-lg p-3 mt-2 space-y-3">
      {/* Prices */}
      {aiData.pricesTags.length > 0 && (
        <div>
          <h4 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">
            Prices Detected
          </h4>
          <div className="flex flex-wrap gap-1">
            {aiData.pricesTags.map((price, i) => (
              <span
                key={i}
                className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full font-medium"
              >
                {price.text}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Objects */}
      {aiData.detectedObjects.length > 0 && (
        <div>
          <h4 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">
            Objects Detected
          </h4>
          <div className="flex flex-wrap gap-1">
            {aiData.detectedObjects.map((obj, i) => (
              <span
                key={i}
                className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full"
              >
                {obj.name}{" "}
                <span className="text-blue-500">{obj.confidence}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Labels */}
      {aiData.labels.length > 0 && (
        <div>
          <h4 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">
            Scene Labels
          </h4>
          <div className="flex flex-wrap gap-1">
            {aiData.labels.slice(0, 8).map((label, i) => (
              <span
                key={i}
                className="bg-gray-200 text-gray-700 text-[10px] px-2 py-0.5 rounded-full"
              >
                {label.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Full Text - expandable */}
      {aiData.fullText && (
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1"
          >
            Full Text {expanded ? "▼" : "▶"}
          </button>
          {expanded && (
            <div className="mt-1">
              {editing ? (
                <div className="space-y-2">
                  <textarea
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    rows={6}
                    className="w-full text-xs border border-gray-300 rounded p-2 font-mono"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveEdit}
                      className="text-xs bg-blue-600 text-white px-3 py-1 rounded"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditedText(aiData.fullText);
                        setEditing(false);
                      }}
                      className="text-xs text-gray-500 px-3 py-1"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <pre className="text-xs text-gray-600 whitespace-pre-wrap bg-white rounded p-2 border border-gray-100 max-h-40 overflow-y-auto">
                    {aiData.fullText}
                  </pre>
                  {onUpdate && (
                    <button
                      onClick={() => setEditing(true)}
                      className="text-[10px] text-blue-600 mt-1"
                    >
                      Edit text
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!aiData.fullText &&
        aiData.detectedObjects.length === 0 &&
        aiData.labels.length === 0 && (
          <p className="text-xs text-gray-400">
            No data extracted from this image.
          </p>
        )}
    </div>
  );
}
