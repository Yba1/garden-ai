import type { PlantNetResult } from "@/types"

const PLANTNET_BASE = "https://my-api.plantnet.org/v2/identify/all"

export async function identifyPlant(imageBase64: string): Promise<PlantNetResult | null> {
  const apiKey = process.env.PLANTNET_API_KEY
  if (!apiKey) throw new Error("PLANTNET_API_KEY is not set")

  const imageBuffer = Buffer.from(imageBase64, "base64")
  const blob = new Blob([imageBuffer], { type: "image/jpeg" })

  const form = new FormData()
  form.append("images", blob, "plant.jpg")
  form.append("lang", "en")

  const url = `${PLANTNET_BASE}?api-key=${apiKey}&nb-results=3`

  const res = await fetch(url, {
    method: "POST",
    body: form,
  })

  if (!res.ok) {
    const text = await res.text()
    console.error("PlantNet error:", text)
    return null
  }

  const data = await res.json()

  return {
    bestMatch: data.bestMatch ?? "Unknown",
    results: (data.results ?? []).map((r: PlantNetApiResult) => ({
      score: r.score,
      species: {
        scientificNameWithoutAuthor: r.species?.scientificNameWithoutAuthor ?? "",
        scientificNameAuthorship: r.species?.scientificNameAuthorship ?? "",
        commonNames: r.species?.commonNames ?? [],
        family: {
          scientificNameWithoutAuthor: r.species?.family?.scientificNameWithoutAuthor ?? "",
        },
      },
    })),
  }
}

interface PlantNetApiResult {
  score: number
  species?: {
    scientificNameWithoutAuthor?: string
    scientificNameAuthorship?: string
    commonNames?: string[]
    family?: { scientificNameWithoutAuthor?: string }
  }
}
