"use client"

export const dynamic = "force-dynamic"

import { useState, useEffect, useCallback } from "react"
import { Users, ChevronDown, ChevronUp, ThumbsUp, Loader2, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CommunityTip } from "@/types"

const CATEGORIES = [
  "Watering",
  "Light",
  "Fertilizer",
  "Pruning",
  "Pest Control",
  "Soil",
  "Repotting",
  "General",
]

const CATEGORY_COLORS: Record<string, string> = {
  Watering: "bg-blue-100 text-blue-800 border-blue-200",
  Light: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Fertilizer: "bg-green-100 text-green-800 border-green-200",
  Pruning: "bg-orange-100 text-orange-800 border-orange-200",
  "Pest Control": "bg-red-100 text-red-800 border-red-200",
  Soil: "bg-amber-100 text-amber-800 border-amber-200",
  Repotting: "bg-purple-100 text-purple-800 border-purple-200",
  General: "bg-gray-100 text-gray-800 border-gray-200",
}

const LIMIT = 20

export default function CommunityPage() {
  const [tips, setTips] = useState<CommunityTip[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [speciesSearch, setSpeciesSearch] = useState("")
  const [debouncedSpecies, setDebouncedSpecies] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")

  const [formOpen, setFormOpen] = useState(false)
  const [formSpecies, setFormSpecies] = useState("")
  const [formCategory, setFormCategory] = useState("General")
  const [formTipText, setFormTipText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const [upvotingIds, setUpvotingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSpecies(speciesSearch), 400)
    return () => clearTimeout(timer)
  }, [speciesSearch])

  const fetchTips = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (replace) setLoading(true)
      else setLoadingMore(true)

      const params = new URLSearchParams({
        page: String(pageNum),
        limit: String(LIMIT),
      })
      if (debouncedSpecies) params.set("species", debouncedSpecies)
      if (categoryFilter && categoryFilter !== "all") params.set("category", categoryFilter)

      const res = await fetch(`/api/community?${params.toString()}`)
      const json = await res.json() as { tips: CommunityTip[]; total: number }

      setTotal(json.total)
      setTips((prev) => (replace ? json.tips : [...prev, ...json.tips]))

      if (replace) setLoading(false)
      else setLoadingMore(false)
    },
    [debouncedSpecies, categoryFilter]
  )

  useEffect(() => {
    setPage(0)
    fetchTips(0, true)
  }, [fetchTips])

  function handleLoadMore() {
    const nextPage = page + 1
    setPage(nextPage)
    fetchTips(nextPage, false)
  }

  async function handleUpvote(id: string) {
    if (upvotingIds.has(id)) return
    setUpvotingIds((prev) => new Set(prev).add(id))

    const res = await fetch(`/api/community/${id}/upvote`, { method: "POST" })
    if (res.ok) {
      const json = await res.json() as { upvotes: number }
      setTips((prev) =>
        prev.map((t) => (t.id === id ? { ...t, upvotes: json.upvotes } : t))
      )
    }

    setUpvotingIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError("")
    setSubmitting(true)

    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        species: formSpecies,
        tip_text: formTipText,
        category: formCategory,
      }),
    })

    const json = await res.json() as { tip?: CommunityTip; error?: string }

    if (!res.ok) {
      setSubmitError(json.error ?? "Something went wrong")
      setSubmitting(false)
      return
    }

    if (json.tip) {
      setTips((prev) => [json.tip!, ...prev])
      setTotal((prev) => prev + 1)
    }

    setFormSpecies("")
    setFormCategory("General")
    setFormTipText("")
    setSubmitSuccess(true)
    setSubmitting(false)

    setTimeout(() => {
      setSubmitSuccess(false)
      setFormOpen(false)
    }, 2000)
  }

  const hasMore = tips.length < total

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Users className="h-7 w-7 text-green-700" />
          <h1 className="text-2xl font-bold tracking-tight">Community Garden Tips</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Browse and share plant care tips from the GardenAI community
        </p>
      </div>

      <Separator />

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search by species…"
          value={speciesSearch}
          onChange={(e) => setSpeciesSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select
          value={categoryFilter || "all"}
          onValueChange={(v) => setCategoryFilter(v === "all" || !v ? "" : v)}
        >
          <SelectTrigger className="sm:max-w-[180px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant={formOpen ? "outline" : "default"}
          className="sm:ml-auto gap-2"
          onClick={() => setFormOpen((prev) => !prev)}
        >
          {formOpen ? (
            <>
              <X className="h-4 w-4" />
              Cancel
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Share a Tip
            </>
          )}
        </Button>
      </div>

      {formOpen && (
        <Card className="border-green-200 bg-green-50/40 dark:bg-green-950/20">
          <CardHeader className="pb-3 pt-5 px-5">
            <h2 className="text-base font-semibold">Share a Plant Care Tip</h2>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="form-species">Plant species *</Label>
                  <Input
                    id="form-species"
                    placeholder="e.g. Monstera deliciosa"
                    value={formSpecies}
                    onChange={(e) => setFormSpecies(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="form-category">Category</Label>
                  <Select value={formCategory} onValueChange={(v) => { if (v) setFormCategory(v) }}>
                    <SelectTrigger id="form-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="form-tip">
                  Tip{" "}
                  <span className="text-muted-foreground text-xs">
                    ({formTipText.length}/500)
                  </span>
                </Label>
                <Textarea
                  id="form-tip"
                  placeholder="Share what worked for you…"
                  value={formTipText}
                  onChange={(e) => setFormTipText(e.target.value)}
                  maxLength={500}
                  rows={3}
                  required
                />
              </div>
              {submitError && (
                <p className="text-sm text-red-600">{submitError}</p>
              )}
              {submitSuccess && (
                <p className="text-sm text-green-700 font-medium">
                  Tip shared successfully!
                </p>
              )}
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Tip
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : tips.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
          <Users className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground font-medium">
            No tips yet for this species. Be the first to share one!
          </p>
          <Button variant="outline" onClick={() => setFormOpen(true)}>
            Share a Tip
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tips.map((tip) => (
              <CommunityTipCard
                key={tip.id}
                tip={tip}
                onUpvote={handleUpvote}
                upvoting={upvotingIds.has(tip.id)}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="gap-2"
              >
                {loadingMore ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                Load More
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function CommunityTipCard({
  tip,
  onUpvote,
  upvoting,
}: {
  tip: CommunityTip
  onUpvote: (id: string) => void
  upvoting: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const colorClass = CATEGORY_COLORS[tip.category] ?? CATEGORY_COLORS.General
  const isLong = tip.tip_text.length > 160

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <Badge variant="outline" className={`text-xs font-medium ${colorClass}`}>
            {tip.category}
          </Badge>
          <span className="text-xs text-muted-foreground shrink-0">
            {new Date(tip.created_at).toLocaleDateString()}
          </span>
        </div>
        <p className="text-sm italic text-muted-foreground mt-1">{tip.species}</p>
      </CardHeader>
      <CardContent className="px-4 pb-4 flex flex-col gap-3 flex-1">
        <p className="text-sm leading-relaxed">
          {isLong && !expanded ? `${tip.tip_text.slice(0, 160)}…` : tip.tip_text}
        </p>
        {isLong && (
          <button
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs text-green-700 hover:underline self-start flex items-center gap-0.5"
          >
            {expanded ? (
              <>
                Show less <ChevronUp className="h-3 w-3" />
              </>
            ) : (
              <>
                Read more <ChevronDown className="h-3 w-3" />
              </>
            )}
          </button>
        )}
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-xs text-muted-foreground">contributed by the community</span>
          <button
            onClick={() => onUpvote(tip.id)}
            disabled={upvoting}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-green-700 transition-colors disabled:opacity-50"
            aria-label={`Upvote tip (${tip.upvotes})`}
          >
            {upvoting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ThumbsUp className="h-4 w-4" />
            )}
            <span className="font-medium">{tip.upvotes}</span>
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
