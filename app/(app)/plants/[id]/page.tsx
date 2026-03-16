export const dynamic = "force-dynamic"

import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Camera, Lightbulb, ArrowLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { HealthTimeline } from "@/components/HealthTimeline"
import { TrendBadge } from "@/components/TrendBadge"
import { cn } from "@/lib/utils"
import type { Plant, Scan, Insight } from "@/types"

type PlantWithScans = Omit<Plant, "latest_scan"> & {
  scans: Array<Omit<Scan, "plant"> & { insights: Insight[] }>
}

interface PlantPageProps {
  params: Promise<{ id: string }>
}

function healthScoreColor(score: number) {
  if (score >= 70) return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
  if (score >= 40) return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
  return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
}

export default async function PlantPage({ params }: PlantPageProps) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: rawPlant } = await supabase
    .from("plants")
    .select(
      "*, scans(id, image_url, created_at, plantnet_result, kindwise_result, insights(*))"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!rawPlant) notFound()

  const plant = rawPlant as PlantWithScans

  const scans = (plant.scans ?? []).sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const latestInsight = scans[0]?.insights?.[0]

  // Compute trend data inline (ascending order for trend calculation)
  const scoredScans = [...scans]
    .filter((s) => (s.insights?.[0]?.health_score ?? null) !== null)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((s) => ({ score: s.insights![0].health_score, date: s.created_at }))

  const trendLatestScore = scoredScans.at(-1)?.score ?? null
  const trendPreviousScore = scoredScans.at(-2)?.score ?? null
  const trendAverage =
    scoredScans.length > 0
      ? Math.round(scoredScans.reduce((sum, s) => sum + s.score, 0) / scoredScans.length)
      : null

  type Trend = "improving" | "declining" | "stable" | "insufficient_data"
  let trend: Trend = "insufficient_data"
  let percentChange: number | null = null
  if (trendLatestScore !== null && trendPreviousScore !== null) {
    const diff = trendLatestScore - trendPreviousScore
    trend = diff >= 5 ? "improving" : diff <= -5 ? "declining" : "stable"
    percentChange = Math.round(((trendLatestScore - trendPreviousScore) / trendPreviousScore) * 100)
  }

  const now = new Date()
  const daysTracked = Math.floor(
    (now.getTime() - new Date(plant.created_at).getTime()) / (1000 * 60 * 60 * 24)
  )

  const recentCareTips = scans[0]?.insights?.[0]?.care_tips ?? []
  const uniqueCareTips = recentCareTips.filter(
    (tip, i, arr) => arr.findIndex((t) => t.tip === tip.tip) === i
  )

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            My Garden
          </Link>
          <h1 className="text-3xl font-bold">{plant.name}</h1>
          {plant.species ? (
            <p className="mt-1 text-sm italic text-muted-foreground">
              {plant.species}
            </p>
          ) : (
            <p className="mt-1 text-sm italic text-muted-foreground">
              Species not yet identified
            </p>
          )}
        </div>
        <Link
          href={`/scan?plantId=${id}`}
          className={cn(
            buttonVariants({ variant: "default" }),
            "shrink-0 gap-1.5"
          )}
        >
          <Camera className="size-4" />
          Scan Again
        </Link>
      </div>

      {/* Info bar */}
      <div className="grid grid-cols-3 gap-3">
        <Card size="sm">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold">{scans.length}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Total Scans
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold">
              {latestInsight ? `${latestInsight.health_score}` : "—"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Latest Health
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold">{daysTracked}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Days Tracked
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trend badge in info bar */}
      {trend !== "insufficient_data" && (
        <TrendBadge
          trend={trend}
          percentChange={percentChange}
          latestScore={trendLatestScore}
          average={trendAverage}
        />
      )}

      {/* Trend Summary card */}
      {trend !== "insufficient_data" && (
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <TrendBadge
              trend={trend}
              percentChange={percentChange}
              latestScore={trendLatestScore}
              average={trendAverage}
            />
            <div className="text-sm text-muted-foreground">
              {trend === "improving" &&
                "Great news — your plant's health has been improving across recent scans."}
              {trend === "declining" &&
                "Your plant's health has been declining. Review the latest care recommendations."}
              {trend === "stable" &&
                "Your plant's health is holding steady. Keep up the current care routine."}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Health Timeline */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Health Trend</h2>
        <HealthTimeline scans={scans} />
      </div>

      {/* Scan History */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Scan History</h2>
        {scans.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No scans yet. Scan your plant to start tracking its health.
          </p>
        ) : (
          <div className="space-y-3">
            {scans.map((scan) => {
              const insight = scan.insights?.[0]
              const healthScore = insight?.health_score

              return (
                <Card key={scan.id} size="sm">
                  <CardContent className="flex items-center gap-3 py-3">
                    <div className="relative shrink-0 size-[60px] rounded-lg overflow-hidden">
                      <Image
                        src={scan.image_url}
                        alt="Plant scan"
                        fill
                        className="object-cover"
                        sizes="60px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-muted-foreground">
                        {new Date(scan.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      {insight && (
                        <p className="text-sm mt-0.5 truncate text-foreground">
                          {insight.summary.length > 80
                            ? `${insight.summary.slice(0, 80)}…`
                            : insight.summary}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {healthScore != null && (
                          <Badge
                            className={cn(healthScoreColor(healthScore))}
                            variant="outline"
                          >
                            {healthScore}/100
                          </Badge>
                        )}
                        {insight && insight.issues.length > 0 && (
                          <Badge variant="destructive">
                            {insight.issues.length}{" "}
                            {insight.issues.length !== 1 ? "issues" : "issue"}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Link
                      href={`/scan/${scan.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "shrink-0"
                      )}
                    >
                      View Details
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Care Tips */}
      {uniqueCareTips.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
            <Lightbulb className="size-4 text-yellow-500" />
            Care Recommendations
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {uniqueCareTips.map((tip, i) => (
              <Card key={i} size="sm">
                <CardContent className="py-3">
                  <Badge variant="secondary" className="mb-1.5 text-xs">
                    {tip.category}
                  </Badge>
                  <p className="text-sm">{tip.tip}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
