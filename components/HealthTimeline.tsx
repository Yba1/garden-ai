"use client"

import { TrendingUp } from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface HealthTimelineProps {
  scans: Array<{
    id: string
    created_at: string
    insights?: Array<{ health_score: number }>
  }>
}

export function HealthTimeline({ scans }: HealthTimelineProps) {
  const data = scans
    .filter((s) => s.insights?.[0])
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    .map((s) => ({
      date: new Date(s.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      score: s.insights![0].health_score,
      scanId: s.id,
    }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="size-4 text-green-600" />
          Health Over Time
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.length < 2 ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <TrendingUp className="size-4 opacity-40" />
            Scan your plant at least twice to see health trends
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}`}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => [`${value}/100`, "Health Score"]}
              />
              <ReferenceLine
                y={70}
                stroke="#22c55e"
                strokeDasharray="4 4"
                label={{ value: "Healthy", position: "right", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#16a34a"
                strokeWidth={2}
                dot={{ fill: "#16a34a", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
