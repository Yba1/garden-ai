export const dynamic = "force-dynamic"

import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Calendar, Leaf } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { InsightsCard } from "@/components/InsightsCard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Scan, Insight, Plant } from "@/types"

type ScanRow = Scan & {
  insights: Insight[]
  plant: Plant | null
}

interface PageProps {
  params: Promise<{ id: string }>
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

export default async function ScanPage({ params }: PageProps) {
  const { id } = await params

  const supabase = await createClient()
  const { data: scan } = await supabase
    .from("scans")
    .select("*, insights(*), plant:plants(id, name, species, user_id, created_at)")
    .eq("id", id)
    .single()

  if (!scan) notFound()

  const typedScan = scan as ScanRow
  const insight: Insight | undefined = typedScan.insights?.[0]
  const plant = typedScan.plant

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Back link */}
        <Link
          href={`/plants/${typedScan.plant_id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="size-4" />
          Back to {plant?.name ?? "Plant"}
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Scan Results
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Calendar className="size-3.5" />
            {formatDate(typedScan.created_at)}
          </p>
        </div>

        {/* Two-column hero */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 mb-10">
          {/* Left: image */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="relative h-80 w-full rounded-xl overflow-hidden ring-1 ring-foreground/10">
              <Image
                src={typedScan.image_url}
                alt={plant?.name ?? "Plant scan"}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 60vw"
                priority
              />
            </div>
            <div className="flex items-center gap-2">
              <Leaf className="size-4 text-green-600 shrink-0" />
              <span className="font-semibold">{plant?.name}</span>
              {plant?.species && (
                <Badge variant="secondary" className="italic">
                  {plant.species}
                </Badge>
              )}
            </div>
          </div>

          {/* Right: quick health + summary */}
          {insight && (
            <div className="lg:col-span-2 flex flex-col items-center justify-center gap-4 rounded-xl bg-card ring-1 ring-foreground/10 p-6">
              {(() => {
                const score = insight.health_score
                const color =
                  score >= 70
                    ? "text-green-600"
                    : score >= 40
                    ? "text-yellow-500"
                    : "text-red-500"
                return (
                  <>
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-6xl font-bold tabular-nums ${color}`}>
                        {score}
                      </span>
                      <span className="text-sm font-medium text-muted-foreground">
                        Health Score
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground text-center leading-relaxed line-clamp-4">
                      {insight.summary}
                    </p>
                  </>
                )
              })()}
            </div>
          )}
        </div>

        {/* Full insights panel */}
        {insight ? (
          <InsightsCard
            insight={insight}
            plantnetResult={typedScan.plantnet_result}
            kindwiseResult={typedScan.kindwise_result}
          />
        ) : (
          <div className="rounded-xl bg-muted/40 border border-border px-6 py-10 text-center text-sm text-muted-foreground">
            No AI insights available for this scan yet.
          </div>
        )}

        {/* Footer action */}
        <div className="mt-10 flex justify-center">
          <Button variant="outline" size="lg" render={<Link href={`/plants/${typedScan.plant_id}`} />}>
            View Plant History
          </Button>
        </div>
      </div>
    </div>
  )
}
