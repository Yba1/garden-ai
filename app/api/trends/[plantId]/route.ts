import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

type Trend = "improving" | "declining" | "stable" | "insufficient_data"

interface TrendResponse {
  scores: { date: string; score: number }[]
  latestScore: number | null
  previousScore: number | null
  average: number | null
  trend: Trend
  percentChange: number | null
  totalScans: number
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ plantId: string }> }
) {
  const { plantId } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("scans")
    .select("id, created_at, insights(health_score)")
    .eq("plant_id", plantId)
    .order("created_at", { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Filter to scans belonging to this user's plant and having a scored insight
  type RawScan = {
    id: string
    created_at: string
    insights: { health_score: number }[] | null
  }

  const scoredScans = ((data ?? []) as RawScan[])
    .filter(
      (s) =>
        Array.isArray(s.insights) &&
        s.insights.length > 0 &&
        s.insights[0].health_score != null
    )
    .map((s) => ({
      date: s.created_at,
      score: s.insights![0].health_score,
    }))

  const scores = scoredScans.map((s) => ({ date: s.date, score: s.score }))
  const totalScans = scoredScans.length

  const latestScore = scoredScans.at(-1)?.score ?? null
  const previousScore = scoredScans.at(-2)?.score ?? null
  const average =
    totalScans > 0
      ? Math.round(
          scoredScans.reduce((sum, s) => sum + s.score, 0) / totalScans
        )
      : null

  let trend: Trend = "insufficient_data"
  let percentChange: number | null = null

  if (latestScore !== null && previousScore !== null) {
    const diff = latestScore - previousScore
    if (diff >= 5) trend = "improving"
    else if (diff <= -5) trend = "declining"
    else trend = "stable"
    percentChange = Math.round(((latestScore - previousScore) / previousScore) * 100)
  }

  const response: TrendResponse = {
    scores,
    latestScore,
    previousScore,
    average,
    trend,
    percentChange,
    totalScans,
  }

  return NextResponse.json(response)
}
