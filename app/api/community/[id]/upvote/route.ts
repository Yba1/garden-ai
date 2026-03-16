export const dynamic = "force-dynamic"

import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params

  const { data: current, error: fetchError } = await supabase
    .from("community_tips")
    .select("upvotes, user_id")
    .eq("id", id)
    .single()

  if (fetchError || !current) {
    return NextResponse.json({ error: "Tip not found" }, { status: 404 })
  }

  if (current.user_id === user.id) {
    return NextResponse.json({ error: "Cannot upvote your own tip" }, { status: 400 })
  }

  const newUpvotes = (current.upvotes ?? 0) + 1

  const { error: updateError } = await supabase
    .from("community_tips")
    .update({ upvotes: newUpvotes })
    .eq("id", id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ upvotes: newUpvotes })
}
