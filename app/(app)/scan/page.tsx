"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Leaf, Plus, Loader2, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import ScanUploader from "@/components/ScanUploader"
import { toast } from "sonner"
import type { Plant, AnalyzeResponse } from "@/types"

export default function ScanPage() {
  const router = useRouter()

  const [plants, setPlants] = useState<Plant[]>([])
  const [plantsLoading, setPlantsLoading] = useState(true)
  const [selectedPlantId, setSelectedPlantId] = useState<string>("")
  const [creatingNew, setCreatingNew] = useState(false)
  const [newPlantName, setNewPlantName] = useState("")
  const [addingPlant, setAddingPlant] = useState(false)

  useEffect(() => {
    async function fetchPlants() {
      try {
        const res = await fetch("/api/plants")
        if (!res.ok) throw new Error("Failed to load plants")
        const data = (await res.json()) as Plant[]
        setPlants(data)
        if (data.length > 0) setSelectedPlantId(data[0].id)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load plants")
      } finally {
        setPlantsLoading(false)
      }
    }
    void fetchPlants()
  }, [])

  async function handleAddPlant() {
    if (!newPlantName.trim()) return
    setAddingPlant(true)
    try {
      const res = await fetch("/api/plants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPlantName.trim() }),
      })
      if (!res.ok) throw new Error("Failed to create plant")
      const plant = (await res.json()) as Plant
      setPlants((prev) => [plant, ...prev])
      setSelectedPlantId(plant.id)
      setNewPlantName("")
      setCreatingNew(false)
      toast.success(`"${plant.name}" added!`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create plant")
    } finally {
      setAddingPlant(false)
    }
  }

  function handleSelectChange(value: string) {
    if (value === "__new__") {
      setCreatingNew(true)
      setSelectedPlantId("")
    } else {
      setSelectedPlantId(value)
    }
  }

  function handleSuccess(data: AnalyzeResponse) {
    router.push(`/scan/${data.scan.id}`)
  }

  function handleError(msg: string) {
    toast.error(msg)
  }

  const activePlantId = creatingNew ? "" : selectedPlantId

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50/40 to-background dark:from-green-950/10">
      <div className="container max-w-2xl mx-auto py-10 px-4 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 rounded-xl p-2 shadow-sm">
              <Leaf className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Scan a Plant</h1>
          </div>
          <p className="text-muted-foreground text-sm pl-[52px]">
            Upload or capture a photo for instant AI analysis
          </p>
        </div>

        <Card className="shadow-sm border-border/60">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Select Plant</CardTitle>
            <CardDescription>Choose which plant you&apos;re scanning</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5">
            {plantsLoading ? (
              <div className="space-y-3">
                <div className="h-4 w-20 rounded bg-muted animate-pulse" />
                <div className="h-10 rounded-md bg-muted animate-pulse" />
              </div>
            ) : creatingNew ? (
              <div className="space-y-1.5">
                <Label htmlFor="new-plant-name">New plant name</Label>
                <div className="flex gap-2">
                  <Input
                    id="new-plant-name"
                    value={newPlantName}
                    onChange={(e) => setNewPlantName(e.target.value)}
                    placeholder="e.g. Fiddle leaf fig"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleAddPlant()
                    }}
                    autoFocus
                    className="focus-visible:ring-green-500"
                  />
                  <Button
                    onClick={() => void handleAddPlant()}
                    disabled={addingPlant || !newPlantName.trim()}
                    className="bg-green-600 hover:bg-green-700 text-white shrink-0"
                  >
                    {addingPlant ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Add Plant
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setCreatingNew(false)
                      setNewPlantName("")
                    }}
                    className="shrink-0"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="plant-select">Plant</Label>
                <div className="relative">
                  <select
                    id="plant-select"
                    value={selectedPlantId}
                    onChange={(e) => handleSelectChange(e.target.value)}
                    className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {plants.length === 0 && (
                      <option value="" disabled>
                        No plants yet — create one below
                      </option>
                    )}
                    {plants.map((plant) => (
                      <option key={plant.id} value={plant.id}>
                        {plant.name}
                        {plant.species ? ` · ${plant.species}` : ""}
                      </option>
                    ))}
                    <option value="__new__">+ Create new plant</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border/60">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Scan Plant</CardTitle>
            <CardDescription>Upload a photo or use your camera</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-6">
            {!activePlantId ? (
              <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                <div className="rounded-full bg-muted p-5">
                  <Leaf className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">No plant selected</p>
                  <p className="text-sm text-muted-foreground">
                    Select or create a plant above to begin scanning
                  </p>
                </div>
              </div>
            ) : (
              <ScanUploader
                plantId={activePlantId}
                onSuccess={handleSuccess}
                onError={handleError}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
