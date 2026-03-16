import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: plants, error } = await supabase
    .from("plants")
    .select(`
      *,
      scans (
        id,
        image_url,
        created_at,
        insights (
          id,
          health_score,
          summary
        )
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Attach the latest scan to each plant
  const plantsWithLatest = (plants ?? []).map((plant) => {
    const sortedScans = (plant.scans ?? []).sort(
      (a: { created_at: string }, b: { created_at: string }) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { scans, ...plantData } = plant
    return {
      ...plantData,
      latest_scan: sortedScans[0] ?? null,
    }
  })

  return NextResponse.json(plantsWithLatest)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { name } = await request.json()
  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 })

  const { data: plant, error } = await supabase
    .from("plants")
    .insert({ user_id: user.id, name })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(plant, { status: 201 })
}
