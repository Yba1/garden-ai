export const dynamic = "force-dynamic"

import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)

  const species = searchParams.get("species") ?? ""
  const category = searchParams.get("category") ?? ""
  const page = parseInt(searchParams.get("page") ?? "0", 10)
  const limit = parseInt(searchParams.get("limit") ?? "20", 10)

  let query = supabase
    .from("community_tips")
    .select("id, user_id, species, tip_text, category, upvotes, created_at", { count: "exact" })
    .order("upvotes", { ascending: false })
    .range(page * limit, (page + 1) * limit - 1)

  if (species) query = query.ilike("species", `%${species}%`)
  if (category) query = query.eq("category", category)

  const { data: tips, error, count } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ tips: tips ?? [], total: count ?? 0 })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body: { species?: string; tip_text?: string; category?: string } = await request.json()
  const { species, tip_text, category } = body

  if (!species || !tip_text) {
    return NextResponse.json({ error: "species and tip_text are required" }, { status: 400 })
  }

  if (tip_text.length > 500) {
    return NextResponse.json({ error: "tip_text must be 500 characters or fewer" }, { status: 400 })
  }

  const { data: tip, error } = await supabase
    .from("community_tips")
    .insert({
      user_id: user.id,
      species,
      tip_text,
      category: category ?? "General",
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ tip }, { status: 201 })
}
