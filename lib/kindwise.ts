import type { KindwiseResult } from "@/types"

const KINDWISE_BASE = "https://plant.id/api/v3/health_assessment"

export async function assessPlantHealth(imageBase64: string): Promise<KindwiseResult | null> {
  const apiKey = process.env.KINDWISE_API_KEY
  if (!apiKey) throw new Error("KINDWISE_API_KEY is not set")

  const res = await fetch(`${KINDWISE_BASE}?details=common_names,description,treatment&language=en`, {
    method: "POST",
    headers: {
      "Api-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      images: [`data:image/jpeg;base64,${imageBase64}`],
      latitude: null,
      longitude: null,
      similar_images: true,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    console.error("Kindwise error:", text)
    return null
  }

  const data = await res.json()
  return data as KindwiseResult
}
