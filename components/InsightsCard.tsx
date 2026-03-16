"use client"

import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
  PolarAngleAxis,
} from "recharts"
import {
  Leaf,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  FlaskConical,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Insight, PlantNetResult, KindwiseResult, Issue } from "@/types"

interface InsightsCardProps {
  insight: Insight
  plantnetResult?: PlantNetResult | null
  kindwiseResult?: KindwiseResult | null
}

function healthColor(score: number): string {
  if (score >= 70) return "#22c55e"
  if (score >= 40) return "#eab308"
  return "#ef4444"
}

function IssueBadge({ severity }: { severity: Issue["severity"] }) {
  if (severity === "high")
    return <Badge variant="destructive">High</Badge>
  if (severity === "medium")
    return (
      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400">
        Medium
      </Badge>
    )
  return (
    <Badge className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400">
      Low
    </Badge>
  )
}

export function InsightsCard({
  insight,
  plantnetResult,
}: InsightsCardProps) {
  const score = insight.health_score
  const color = healthColor(score)
  const chartData = [{ value: score, fill: color }]

  return (
    <div className="flex flex-col gap-6">
      {/* A. Health Score Ring */}
      <div className="flex flex-col items-center gap-2">
        <div className="relative h-44 w-44">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="70%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              data={chartData}
            >
              <PolarAngleAxis
                type="number"
                domain={[0, 100]}
                angleAxisId={0}
                tick={false}
              />
              <RadialBar
                background={{ fill: "#e5e7eb" }}
                dataKey="value"
                angleAxisId={0}
                cornerRadius={8}
              />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              className="text-4xl font-bold tabular-nums"
              style={{ color }}
            >
              {score}
            </span>
          </div>
        </div>
        <p className="text-sm font-medium text-muted-foreground">Health Score</p>
      </div>

      {/* B. Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Leaf className="size-4 text-green-600" />
            AI Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-sm text-muted-foreground">
            {insight.summary}
          </p>
        </CardContent>
      </Card>

      {/* C. Issues Section */}
      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4 text-orange-500" />
          Detected Issues
        </h3>
        {insight.issues.length === 0 ? (
          <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 dark:bg-green-950/30 dark:border-green-900 dark:text-green-400">
            No issues detected — your plant looks healthy!
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {insight.issues.map((issue, i) => (
              <Card key={i}>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold text-sm">{issue.name}</span>
                    <IssueBadge severity={issue.severity} />
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {issue.description}
                  </p>
                  <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
                    <span className="font-medium text-foreground">Treatment: </span>
                    <span className="text-muted-foreground">{issue.treatment}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* D. Care Tips Section */}
      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-purple-500" />
          Care Recommendations
        </h3>
        <div className="rounded-xl overflow-hidden border border-border">
          {insight.care_tips.map((tip, i) => (
            <div
              key={i}
              className={`flex flex-col sm:flex-row sm:items-start gap-2 px-4 py-3 text-sm ${
                i % 2 === 0 ? "bg-muted/30" : "bg-background"
              }`}
            >
              <Badge variant="secondary" className="shrink-0 w-fit">
                {tip.category}
              </Badge>
              <span className="text-muted-foreground">{tip.tip}</span>
            </div>
          ))}
        </div>
      </div>

      {/* E. Growth Notes */}
      {insight.growth_notes && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4 text-blue-500" />
              Growth Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="leading-relaxed text-sm text-muted-foreground">
              {insight.growth_notes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* F. Species Info */}
      {plantnetResult && plantnetResult.results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="size-4 text-teal-500" />
              Species Identification
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {(() => {
              const top = plantnetResult.results[0]
              const confidence = Math.round(top.score * 100)
              return (
                <>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <span className="text-muted-foreground font-medium">Scientific Name</span>
                    <span className="italic">
                      {top.species.scientificNameWithoutAuthor}
                    </span>
                    <span className="text-muted-foreground font-medium">Common Names</span>
                    <span>
                      {top.species.commonNames.join(", ") || "—"}
                    </span>
                    <span className="text-muted-foreground font-medium">Family</span>
                    <span>{top.species.family.scientificNameWithoutAuthor}</span>
                    <span className="text-muted-foreground font-medium">Confidence</span>
                    <span
                      className="font-semibold"
                      style={{ color: healthColor(confidence) }}
                    >
                      {confidence}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground border-t pt-2 mt-1">
                    Identified by PlantNet
                  </p>
                </>
              )
            })()}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
