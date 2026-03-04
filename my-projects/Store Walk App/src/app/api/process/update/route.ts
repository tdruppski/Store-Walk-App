import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

// POST /api/process/update — save edited AI data for an image
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { imageId, aiData } = await req.json();

  if (!imageId || !aiData) {
    return NextResponse.json(
      { error: "imageId and aiData are required" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Verify ownership via the walk
  const { data: image } = await supabase
    .from("walk_images")
    .select("*, walks!inner(user_id)")
    .eq("id", imageId)
    .single();

  if (!image || image.walks.user_id !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { error } = await supabase
    .from("walk_images")
    .update({ ai_data: aiData })
    .eq("id", imageId);

  if (error) {
    console.error("Failed to update AI data:", error);
    return NextResponse.json(
      { error: "Failed to update" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
