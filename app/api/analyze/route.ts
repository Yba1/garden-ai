import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { identifyPlant } from "@/lib/plantnet"
import { assessPlantHealth } from "@/lib/kindwise"
import { generatePlantInsights } from "@/lib/openai"

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const { imageBase64, plantId } = body as { imageBase64: string; plantId: string }

  if (!imageBase64 || !plantId) {
    return NextResponse.json({ error: "imageBase64 and plantId are required" }, { status: 400 })
  }

  // Verify the plant belongs to the user
  const { data: plant, error: plantError } = await supabase
    .from("plants")
    .select("*")
    .eq("id", plantId)
    .eq("user_id", user.id)
    .single()

  if (plantError || !plant) {
    return NextResponse.json({ error: "Plant not found" }, { status: 404 })
  }

  // Upload image to Supabase Storage
  const imageBuffer = Buffer.from(imageBase64, "base64")
  const fileName = `${user.id}/${plantId}/${Date.now()}.jpg`

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("plant-images")
    .upload(fileName, imageBuffer, {
      contentType: "image/jpeg",
      upsert: false,
    })

  if (uploadError) {
    console.error("Upload error:", uploadError)
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 })
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("plant-images").getPublicUrl(uploadData.path)

  // Run PlantNet and Kindwise in parallel
  const [plantnetResult, kindwiseResult] = await Promise.allSettled([
    identifyPlant(imageBase64),
    assessPlantHealth(imageBase64),
  ])

  const plantnet = plantnetResult.status === "fulfilled" ? plantnetResult.value : null
  const kindwise = kindwiseResult.status === "fulfilled" ? kindwiseResult.value : null

  if (plantnetResult.status === "rejected") {
    console.error("PlantNet failed:", plantnetResult.reason)
  }
  if (kindwiseResult.status === "rejected") {
    console.error("Kindwise failed:", kindwiseResult.reason)
  }

  // Generate GPT-4o insights
  const insightData = await generatePlantInsights({
    imageBase64,
    plantnetResult: plantnet,
    kindwiseResult: kindwise,
  })

  // Save scan to DB
  const { data: scan, error: scanError } = await supabase
    .from("scans")
    .insert({
      plant_id: plantId,
      image_url: publicUrl,
      plantnet_result: plantnet,
      kindwise_result: kindwise,
    })
    .select()
    .single()

  if (scanError || !scan) {
    console.error("Scan insert error:", scanError)
    return NextResponse.json({ error: "Failed to save scan" }, { status: 500 })
  }

  // Save insight to DB
  const { data: insight, error: insightError } = await supabase
    .from("insights")
    .insert({ scan_id: scan.id, ...insightData })
    .select()
    .single()

  if (insightError || !insight) {
    console.error("Insight insert error:", insightError)
    return NextResponse.json({ error: "Failed to save insights" }, { status: 500 })
  }

  // Update plant species if identified and not yet set
  if (plantnet && !plant.species) {
    const topSpecies = plantnet.results[0]?.species.scientificNameWithoutAuthor
    if (topSpecies) {
      await supabase
        .from("plants")
        .update({ species: topSpecies })
        .eq("id", plantId)
    }
  }

  return NextResponse.json({ scan: { ...scan, insights: [insight] }, insight })
}
