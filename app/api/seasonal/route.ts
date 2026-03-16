import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"
import { createClient } from "@/lib/supabase/server"

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

function getSeasonForMonth(month: number, hemisphere: "northern" | "southern"): string {
  const seasons = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Fall", "Fall", "Fall", "Winter"]
  const idx = hemisphere === "southern" ? (month + 6) % 12 : month
  return seasons[idx]
}

interface SeasonalTask {
  task: string
  priority: "high" | "medium" | "low"
  description: string
}

interface SeasonalResponse {
  season: string
  month: string
  overview: string
  tasks: SeasonalTask[]
  warnings: string[]
  tip_of_the_month: string
  zone: string
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body: { species?: string; zone?: string; hemisphere?: "northern" | "southern" } =
    await request.json()

  if (!body.species) {
    return NextResponse.json({ error: "species is required" }, { status: 400 })
  }

  const today = new Date()
  const month = today.toLocaleString("en-US", { month: "long" })
  const hemisphere = body.hemisphere ?? "northern"
  const season = getSeasonForMonth(today.getMonth(), hemisphere)
  const zone = body.zone ?? "5-7"

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: `You are an expert horticulturist. Give seasonal care advice for ${body.species} in USDA hardiness zone ${zone} for ${season} (${month}).
      
      Respond with JSON only (no markdown). Format:
      {
        "season": "${season}",
        "month": "${month}",
        "overview": "2-3 sentence overview of what to focus on this season",
        "tasks": [
          { "task": "task name", "priority": "high|medium|low", "description": "brief description" }
        ],
        "warnings": ["warning1", "warning2"],
        "tip_of_the_month": "one specific actionable tip"
      }`,
      },
    ],
    response_format: { type: "json_object" },
    max_tokens: 800,
  })

  const raw = response.choices[0].message.content
  if (!raw) return NextResponse.json({ error: "No response from AI" }, { status: 500 })

  const parsed = JSON.parse(raw) as SeasonalResponse

  return NextResponse.json({ ...parsed, season, month, zone })
}
