import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

// POST /api/uploads — upload an image for a walk
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const walkId = formData.get("walkId") as string;
  const latitude = formData.get("latitude") as string | null;
  const longitude = formData.get("longitude") as string | null;
  const notes = formData.get("notes") as string | null;

  if (!file || !walkId) {
    return NextResponse.json(
      { error: "File and walkId are required" },
      { status: 400 }
    );
  }

  // Generate a unique file path
  const ext = file.name.split(".").pop() || "jpg";
  const fileName = `${walkId}/${crypto.randomUUID()}.${ext}`;

  // Upload to Supabase Storage
  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("walk-images")
    .upload(fileName, arrayBuffer, {
      contentType: file.type,
    });

  if (uploadError) {
    console.error("Upload failed:", uploadError);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }

  // Get the public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from("walk-images").getPublicUrl(fileName);

  // Save image record
  const { data, error: dbError } = await supabase
    .from("walk_images")
    .insert({
      walk_id: walkId,
      storage_path: fileName,
      public_url: publicUrl,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      notes: notes || null,
    })
    .select()
    .single();

  if (dbError) {
    console.error("DB insert failed:", dbError);
    return NextResponse.json(
      { error: "Failed to save image record" },
      { status: 500 }
    );
  }

  // Update image count on the walk
  const { count } = await supabase
    .from("walk_images")
    .select("*", { count: "exact", head: true })
    .eq("walk_id", walkId);

  await supabase
    .from("walks")
    .update({ image_count: count ?? 1 })
    .eq("id", walkId);

  return NextResponse.json(data);
}
