import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: scan, error } = await supabase
    .from("scans")
    .select(`
      *,
      insights (*),
      plant:plants (id, name, species, user_id)
    `)
    .eq("id", id)
    .single()

  if (error || !scan) return NextResponse.json({ error: "Scan not found" }, { status: 404 })

  // Verify ownership
  if (scan.plant?.user_id !== user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return NextResponse.json(scan)
}
