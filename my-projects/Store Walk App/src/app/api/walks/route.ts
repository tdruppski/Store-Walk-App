import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

// POST /api/walks — create a new walk
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { storeName, notes } = await req.json();

  if (!storeName?.trim()) {
    return NextResponse.json(
      { error: "Store name is required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("walks")
    .insert({
      user_id: session.user.id,
      user_email: session.user.email,
      store_name: storeName.trim(),
      notes: notes || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Failed to create walk:", error);
    return NextResponse.json(
      { error: "Failed to create walk" },
      { status: 500 }
    );
  }

  return NextResponse.json(data);
}

// GET /api/walks — list walks for current user
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("walks")
    .select("*")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch walks:", error);
    return NextResponse.json(
      { error: "Failed to fetch walks" },
      { status: 500 }
    );
  }

  return NextResponse.json(data);
}
