"use client";

import { useState } from "react";

interface CapturedImage {
  id: string;
  file: File;
  previewUrl: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

interface ImageThumbnailProps {
  image: CapturedImage;
  onRemove: (id: string) => void;
  onAddNote: (id: string, note: string) => void;
}

export default function ImageThumbnail({
  image,
  onRemove,
  onAddNote,
}: ImageThumbnailProps) {
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState(image.notes || "");

  return (
    <div className="relative bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
      <img
        src={image.previewUrl}
        alt="Shelf capture"
        className="w-full h-32 object-cover"
      />
      <div className="p-2">
        {image.latitude && (
          <p className="text-[10px] text-gray-400">
            {image.latitude.toFixed(4)}, {image.longitude?.toFixed(4)}
          </p>
        )}
        {showNote ? (
          <div className="mt-1">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => {
                onAddNote(image.id, note);
                setShowNote(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onAddNote(image.id, note);
                  setShowNote(false);
                }
              }}
              placeholder="Add a note..."
              className="w-full text-xs border border-gray-200 rounded px-2 py-1"
              autoFocus
            />
          </div>
        ) : (
          <button
            onClick={() => setShowNote(true)}
            className="text-[10px] text-blue-600 mt-1"
          >
            {image.notes || "+ Add note"}
          </button>
        )}
      </div>
      <button
        onClick={() => onRemove(image.id)}
        className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
      >
        x
      </button>
    </div>
  );
}

export type { CapturedImage };
