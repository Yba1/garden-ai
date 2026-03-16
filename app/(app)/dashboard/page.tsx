export const dynamic = "force-dynamic"

import Link from "next/link"
import { Camera, Sprout } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import PlantCard from "@/components/PlantCard"
import type { Plant, Scan, Insight } from "@/types"

type RawInsight = { health_score: number; summary: string }
type RawScan = { id: string; image_url: string; created_at: string; insights: RawInsight[] }
type RawPlant = {
  id: string
  user_id: string
  name: string
  species: string | null
  created_at: string
  scans: RawScan[]
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: rawData } = await supabase
    .from("plants")
    .select(
      `id, user_id, name, species, created_at, scans(id, image_url, created_at, insights(health_score, summary))`
    )
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })

  const rawPlants = (rawData ?? []) as RawPlant[]

  const plants: Plant[] = rawPlants.map((p) => {
    const sortedScans = [...(p.scans ?? [])].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    const rawLatest = sortedScans[0] ?? null

    const latestScan: (Scan & { insights: Insight[] }) | undefined = rawLatest
      ? {
          id: rawLatest.id,
          plant_id: p.id,
          image_url: rawLatest.image_url,
          plantnet_result: null,
          kindwise_result: null,
          created_at: rawLatest.created_at,
          insights: rawLatest.insights as unknown as Insight[],
        }
      : undefined

    return {
      id: p.id,
      user_id: p.user_id,
      name: p.name,
      species: p.species,
      created_at: p.created_at,
      latest_scan: latestScan,
    }
  })

  const totalScans = rawPlants.reduce((sum, p) => sum + (p.scans?.length ?? 0), 0)
  const healthScores = plants.flatMap((p) =>
    (p.latest_scan?.insights ?? []).map((i) => i.health_score)
  )
  const avgHealth = healthScores.length
    ? Math.round(healthScores.reduce((a, b) => a + b, 0) / healthScores.length)
    : null

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">My Garden</h1>
        <Button
          render={<Link href="/scan" />}
          className="bg-green-700 hover:bg-green-800 text-white gap-2"
        >
          <Camera className="h-4 w-4" />
          Scan New Plant
        </Button>
      </div>

      {plants.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-6">
          <div className="rounded-full bg-green-50 p-8">
            <Sprout className="h-20 w-20 text-green-400" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-semibold">Your garden is empty</h2>
            <p className="text-muted-foreground">Scan your first plant to get started.</p>
          </div>
          <Button
            render={<Link href="/scan" />}
            className="bg-green-700 hover:bg-green-800 text-white gap-2"
          >
            <Camera className="h-4 w-4" />
            Scan your first plant
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {plants.map((plant) => (
              <PlantCard key={plant.id} plant={plant} />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-green-700">{plants.length}</p>
                <p className="text-sm text-muted-foreground mt-1">Total Plants</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-green-700">{totalScans}</p>
                <p className="text-sm text-muted-foreground mt-1">Total Scans</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-green-700">
                  {avgHealth !== null ? avgHealth : "—"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">Avg. Health Score</p>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
