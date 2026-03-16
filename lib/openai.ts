import OpenAI from "openai"
import { zodResponseFormat } from "openai/helpers/zod"
import { z } from "zod"
import type { PlantNetResult, KindwiseResult, Insight } from "@/types"

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const IssueSchema = z.object({
  name: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  description: z.string(),
  treatment: z.string(),
})

const CareTipSchema = z.object({
  category: z.string().describe("e.g. Watering, Light, Fertilizer, Pruning, Repotting"),
  tip: z.string(),
})

const InsightOutputSchema = z.object({
  health_score: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe("Overall health score from 0 (dead) to 100 (thriving)"),
  summary: z
    .string()
    .describe("2-3 sentence natural language summary of the plant's current condition"),
  issues: z.array(IssueSchema).describe("List of identified problems. Empty if plant is healthy."),
  care_tips: z
    .array(CareTipSchema)
    .min(3)
    .describe("Actionable care recommendations tailored to this plant"),
  growth_notes: z
    .string()
    .describe(
      "Observations about growth stage, patterns, or potential; note seasonal considerations"
    ),
})

export async function generatePlantInsights(params: {
  imageBase64: string
  plantnetResult: PlantNetResult | null
  kindwiseResult: KindwiseResult | null
}): Promise<Omit<Insight, "id" | "scan_id" | "created_at">> {
  const { imageBase64, plantnetResult, kindwiseResult } = params

  const speciesContext = plantnetResult
    ? `Species identified: ${plantnetResult.bestMatch}. Top match: ${
        plantnetResult.results[0]?.species.scientificNameWithoutAuthor ?? "Unknown"
      } (${Math.round((plantnetResult.results[0]?.score ?? 0) * 100)}% confidence). Common names: ${
        plantnetResult.results[0]?.species.commonNames.slice(0, 3).join(", ") ?? "unknown"
      }. Family: ${plantnetResult.results[0]?.species.family.scientificNameWithoutAuthor ?? "unknown"}.`
    : "Species could not be identified automatically."

  const healthContext = kindwiseResult
    ? `Health assessment: Plant appears ${
        kindwiseResult.result.is_healthy.binary ? "healthy" : "unhealthy"
      } (${Math.round(kindwiseResult.result.is_healthy.probability * 100)}% confidence). ${
        kindwiseResult.result.disease.suggestions.length > 0
          ? `Top disease concern: ${kindwiseResult.result.disease.suggestions[0].name} (${Math.round(
              kindwiseResult.result.disease.suggestions[0].probability * 100
            )}% probability).`
          : "No significant diseases detected."
      }`
    : "Health assessment data unavailable."

  const systemPrompt = `You are an expert plant pathologist and master gardener. 
Analyze the provided plant image and diagnostic context to generate precise, actionable insights.
Be specific to the identified species. Use practical, non-technical language for care tips.
Base your health score on visible symptoms and the diagnostic results.`

  const userPrompt = `Analyze this plant image and provide comprehensive insights.

Diagnostic context:
${speciesContext}
${healthContext}

Generate:
1. A health score (0-100) reflecting current plant condition
2. A brief summary of the plant's condition
3. Any identified issues with severity and treatments
4. At least 3 specific care tips for this plant
5. Growth stage observations and notes`

  const response = await client.chat.completions.parse({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${imageBase64}`, detail: "high" },
          },
          { type: "text", text: userPrompt },
        ],
      },
    ],
    response_format: zodResponseFormat(InsightOutputSchema, "plant_insights"),
    max_tokens: 1500,
  })

  const parsed = response.choices[0].message.parsed
  if (!parsed) throw new Error("OpenAI returned no parsed output")

  return parsed
}
