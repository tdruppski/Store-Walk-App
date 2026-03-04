import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { exportToGoogleSheets, buildExportData } from "@/lib/sheets";

// POST /api/export/sheets — export walk data to a new Google Sheet
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { walkId } = await req.json();

  if (!walkId) {
    return NextResponse.json(
      { error: "walkId is required" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Fetch the walk with images
  const { data: walk, error: walkError } = await supabase
    .from("walks")
    .select("*")
    .eq("id", walkId)
    .eq("user_id", session.user.id)
    .single();

  if (walkError || !walk) {
    return NextResponse.json({ error: "Walk not found" }, { status: 404 });
  }

  const { data: images } = await supabase
    .from("walk_images")
    .select("*")
    .eq("walk_id", walkId)
    .order("created_at", { ascending: true });

  const walkWithImages = { ...walk, images: images || [] };

  try {
    const exportData = buildExportData(walkWithImages);
    const sheetUrl = await exportToGoogleSheets(
      exportData,
      session.user.email || undefined
    );

    return NextResponse.json({ url: sheetUrl });
  } catch (err) {
    console.error("Google Sheets export failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to export to Google Sheets",
      },
      { status: 500 }
    );
  }
}
