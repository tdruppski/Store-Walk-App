"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { redirect, useRouter } from "next/navigation";
import CameraCapture from "@/components/CameraCapture";
import ImageThumbnail from "@/components/ImageThumbnail";
import type { CapturedImage } from "@/components/ImageThumbnail";
import { useGeolocation } from "@/lib/hooks";

export default function NewWalkPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { position } = useGeolocation();

  const [storeName, setStoreName] = useState("");
  const [walkNotes, setWalkNotes] = useState("");
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [started, setStarted] = useState(false);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session) {
    redirect("/login");
  }

  const handleCapture = (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    const newImage: CapturedImage = {
      id: crypto.randomUUID(),
      file,
      previewUrl,
      latitude: position?.latitude,
      longitude: position?.longitude,
    };
    setImages((prev) => [newImage, ...prev]);
  };

  const handleRemove = (id: string) => {
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleAddNote = (id: string, note: string) => {
    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, notes: note } : img))
    );
  };

  const handleSave = async () => {
    if (!storeName.trim() || images.length === 0) return;
    setSaving(true);

    try {
      // 1. Create the walk record
      const walkRes = await fetch("/api/walks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: storeName.trim(),
          notes: walkNotes.trim() || null,
        }),
      });

      if (!walkRes.ok) throw new Error("Failed to create walk");
      const walk = await walkRes.json();

      // 2. Upload all images in parallel
      const uploadPromises = images.map((image) => {
        const formData = new FormData();
        formData.append("file", image.file);
        formData.append("walkId", walk.id);
        if (image.latitude) formData.append("latitude", String(image.latitude));
        if (image.longitude)
          formData.append("longitude", String(image.longitude));
        if (image.notes) formData.append("notes", image.notes);

        return fetch("/api/uploads", {
          method: "POST",
          body: formData,
        }).then((res) => {
          if (!res.ok) throw new Error("Failed to upload image");
        });
      });

      await Promise.all(uploadPromises);

      // 3. Navigate to the walk detail page
      router.push(`/walks/${walk.id}`);
    } catch (err) {
      console.error("Save failed:", err);
      alert("Failed to save walk. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Step 1: Enter store name
  if (!started) {
    return (
      <div className="px-4 pt-6 max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-6">New Store Walk</h1>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Store Name
            </label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="e.g. Walmart #1234, Target Downtown"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (optional)
            </label>
            <textarea
              value={walkNotes}
              onChange={(e) => setWalkNotes(e.target.value)}
              placeholder="Any notes about this visit..."
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
            />
          </div>

          {position && (
            <p className="text-xs text-green-600">
              GPS locked: {position.latitude.toFixed(4)},{" "}
              {position.longitude.toFixed(4)}
            </p>
          )}

          <button
            onClick={() => setStarted(true)}
            disabled={!storeName.trim()}
            className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Start Capturing
          </button>
        </div>
      </div>
    );
  }

  // Step 2: Capture photos
  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold">{storeName}</h1>
          <p className="text-xs text-gray-500">
            {images.length} photo{images.length !== 1 ? "s" : ""} captured
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || images.length === 0}
          className="bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving..." : "Finish Walk"}
        </button>
      </div>

      <CameraCapture onCapture={handleCapture} disabled={saving} />

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {images.map((img) => (
            <ImageThumbnail
              key={img.id}
              image={img}
              onRemove={handleRemove}
              onAddNote={handleAddNote}
            />
          ))}
        </div>
      )}

      {images.length === 0 && (
        <div className="mt-8 text-center text-gray-400 text-sm">
          <p>Tap the button above to start capturing shelf photos</p>
        </div>
      )}
    </div>
  );
}
