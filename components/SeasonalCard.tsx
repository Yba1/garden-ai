"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface SeasonalTask {
  task: string
  priority: "high" | "medium" | "low"
  description: string
}

interface SeasonalData {
  season: string
  month: string
  overview: string
  tasks: SeasonalTask[]
  warnings: string[]
  tip_of_the_month: string
  zone: string
}

interface SeasonalCardProps {
  species: string
  zone?: string
  onZoneSet?: (zone: string) => void
}

const SEASON_ICONS: Record<string, string> = {
  Spring: "🌱",
  Summer: "☀️",
  Fall: "🍂",
  Winter: "❄️",
}

const PRIORITY_VARIANTS: Record<SeasonalTask["priority"], "destructive" | "default" | "secondary"> = {
  high: "destructive",
  medium: "default",
  low: "secondary",
}

const PRIORITY_CLASSES: Record<SeasonalTask["priority"], string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  low: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
}

export function SeasonalCard({ species, zone: zoneProp, onZoneSet }: SeasonalCardProps) {
  const [data, setData] = useState<SeasonalData | null>(null)
  const [loading, setLoading] = useState(false)
  const [zone, setZone] = useState<string>(() => {
    if (zoneProp) return zoneProp
    if (typeof window !== "undefined") {
      return localStorage.getItem("gardenai_zone") ?? ""
    }
    return ""
  })
  const [zoneInput, setZoneInput] = useState("")

  async function fetchSeasonalAdvice(zoneValue: string) {
    setLoading(true)
    try {
      const res = await fetch("/api/seasonal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species, zone: zoneValue, hemisphere: "northern" }),
      })
      if (!res.ok) throw new Error("Failed to fetch seasonal advice")
      const json = (await res.json()) as SeasonalData
      setData(json)
      localStorage.setItem("gardenai_zone", zoneValue)
      onZoneSet?.(zoneValue)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const resolved = zoneProp ?? (typeof window !== "undefined" ? (localStorage.getItem("gardenai_zone") ?? "") : "")
    if (resolved) {
      setZone(resolved)
      fetchSeasonalAdvice(resolved)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = zoneInput.trim()
    if (!trimmed) return
    setZone(trimmed)
    fetchSeasonalAdvice(trimmed)
  }

  if (!zone && !loading && !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Seasonal Care</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Label htmlFor="zone-input" className="text-sm text-muted-foreground">
              Enter your USDA hardiness zone (e.g. 7b):
            </Label>
            <div className="flex gap-2">
              <Input
                id="zone-input"
                value={zoneInput}
                onChange={(e) => setZoneInput(e.target.value)}
                placeholder="e.g. 7b"
                className="max-w-[140px]"
              />
              <Button type="submit" size="sm" disabled={!zoneInput.trim()}>
                Get Advice
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="h-5 w-36 rounded bg-muted animate-pulse" />
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-4 w-full rounded bg-muted animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-muted animate-pulse" />
          <div className="h-4 w-4/6 rounded bg-muted animate-pulse" />
          <div className="space-y-2 pt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 w-full rounded bg-muted animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data) return null

  const icon = SEASON_ICONS[data.season] ?? "🌿"

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span>{icon}</span>
          <span>
            {data.season} · {data.month}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-muted-foreground">{data.overview}</p>

        <div className="space-y-2">
          <p className="text-sm font-medium">This Month&apos;s Tasks</p>
          <ul className="space-y-2">
            {data.tasks.map((t, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span
                  className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_CLASSES[t.priority]}`}
                >
                  {t.priority}
                </span>
                <span>
                  <span className="font-medium">{t.task}</span>
                  {t.description ? (
                    <span className="text-muted-foreground"> — {t.description}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {data.warnings.length > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-800/50 dark:bg-amber-900/20">
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-amber-800 dark:text-amber-400">
              <span>⚠️</span> Warnings
            </p>
            <ul className="space-y-1">
              {data.warnings.map((w, i) => (
                <li key={i} className="text-sm text-amber-700 dark:text-amber-300">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800/50 dark:bg-emerald-900/20">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            Tip of the Month
          </p>
          <p className="text-sm text-emerald-800 dark:text-emerald-300">{data.tip_of_the_month}</p>
        </div>
      </CardContent>
    </Card>
  )
}
