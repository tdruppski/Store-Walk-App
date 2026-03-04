import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { buildExportData } from "@/lib/sheets";
import { buildCsv } from "@/lib/csv";

// POST /api/export/csv — export walk data as CSV download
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
  const exportData = buildExportData(walkWithImages);
  const csv = buildCsv(exportData);

  const fileName = `store-walk-${walk.store_name.replace(/[^a-zA-Z0-9]/g, "-")}-${new Date(walk.started_at).toISOString().split("T")[0]}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}
