import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

// GET /api/walks/:id — get a single walk with its images
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { id } = await params;

  const { data: walk, error: walkError } = await supabase
    .from("walks")
    .select("*")
    .eq("id", id)
    .eq("user_id", session.user.id)
    .single();

  if (walkError || !walk) {
    return NextResponse.json({ error: "Walk not found" }, { status: 404 });
  }

  const { data: images } = await supabase
    .from("walk_images")
    .select("*")
    .eq("walk_id", id)
    .order("created_at", { ascending: false });

  return NextResponse.json({ ...walk, images: images || [] });
}
