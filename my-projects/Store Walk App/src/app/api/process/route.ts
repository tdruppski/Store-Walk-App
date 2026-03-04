import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { analyzeShelfImage } from "@/lib/vision";

// POST /api/process — analyze a single image with Google Cloud Vision
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { imageId } = await req.json();

  if (!imageId) {
    return NextResponse.json(
      { error: "imageId is required" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Fetch the image record
  const { data: image, error: fetchError } = await supabase
    .from("walk_images")
    .select("*, walks!inner(user_id)")
    .eq("id", imageId)
    .single();

  if (fetchError || !image) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  // Verify ownership
  if (image.walks.user_id !== session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    // Run AI analysis
    const analysis = await analyzeShelfImage(image.public_url);

    // Save results to database
    const { data: updated, error: updateError } = await supabase
      .from("walk_images")
      .update({
        ai_processed: true,
        ai_data: analysis,
      })
      .eq("id", imageId)
      .select()
      .single();

    if (updateError) {
      console.error("Failed to save AI data:", updateError);
      return NextResponse.json(
        { error: "Failed to save analysis results" },
        { status: 500 }
      );
    }

    return NextResponse.json(updated);
  } catch (err) {
    console.error("AI processing failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "AI processing failed",
      },
      { status: 500 }
    );
  }
}
