import Link from "next/link"
import Image from "next/image"
import { Leaf } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Plant } from "@/types"

interface PlantCardProps {
  plant: Plant
}

function formatDaysAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  if (days === 0) return "today"
  if (days === 1) return "1 day ago"
  return `${days} days ago`
}

function HealthBadge({ score }: { score: number | undefined }) {
  if (score === undefined) {
    return (
      <Badge variant="secondary" className="text-xs">
        Not scanned yet
      </Badge>
    )
  }
  if (score >= 70) {
    return (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-100 text-xs">
        Healthy · {score}
      </Badge>
    )
  }
  if (score >= 40) {
    return (
      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-xs">
        Fair · {score}
      </Badge>
    )
  }
  return (
    <Badge className="bg-red-100 text-red-800 hover:bg-red-100 text-xs">
      Needs Care · {score}
    </Badge>
  )
}

export default function PlantCard({ plant }: PlantCardProps) {
  const latestScan = plant.latest_scan
  const healthScore = latestScan?.insights?.[0]?.health_score

  return (
    <Link href={`/plants/${plant.id}`} className="block group">
      <Card className="overflow-hidden hover:scale-105 transition-transform duration-200 hover:shadow-lg rounded-2xl">
        <div className="h-[180px] relative overflow-hidden">
          {latestScan?.image_url ? (
            <Image
              src={latestScan.image_url}
              alt={plant.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-green-100 via-emerald-100 to-teal-200 flex items-center justify-center">
              <Leaf className="h-16 w-16 text-green-500 opacity-60" />
            </div>
          )}
        </div>
        <CardContent className="p-4 space-y-2">
          <h3 className="font-bold text-lg leading-tight truncate">{plant.name}</h3>
          <p className="text-sm text-muted-foreground italic truncate">
            {plant.species ?? "Species unknown"}
          </p>
          <HealthBadge score={healthScore} />
          <p className="text-xs text-muted-foreground">
            {latestScan
              ? `Last scanned ${formatDaysAgo(latestScan.created_at)}`
              : "Never scanned"}
          </p>
        </CardContent>
      </Card>
    </Link>
  )
}
