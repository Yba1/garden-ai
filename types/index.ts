export interface Plant {
  id: string
  user_id: string
  name: string
  species: string | null
  created_at: string
  latest_scan?: Scan & { insights: Insight[] }
}

export interface Scan {
  id: string
  plant_id: string
  image_url: string
  plantnet_result: PlantNetResult | null
  kindwise_result: KindwiseResult | null
  created_at: string
  plant?: Plant
  insights?: Insight[]
}

export interface Insight {
  id: string
  scan_id: string
  health_score: number
  summary: string
  issues: Issue[]
  care_tips: CareTip[]
  growth_notes: string
  created_at: string
}

export interface Issue {
  name: string
  severity: "low" | "medium" | "high"
  description: string
  treatment: string
}

export interface CareTip {
  category: string
  tip: string
}

export interface PlantNetResult {
  bestMatch: string
  results: {
    score: number
    species: {
      scientificNameWithoutAuthor: string
      scientificNameAuthorship: string
      commonNames: string[]
      family: { scientificNameWithoutAuthor: string }
    }
  }[]
}

export interface KindwiseResult {
  result: {
    is_healthy: { binary: boolean; probability: number }
    disease: {
      suggestions: {
        name: string
        probability: number
        similar_images: { url: string }[]
        details?: {
          common_names: string[]
          description: string
          treatment?: { chemical: string[]; biological: string[]; prevention: string[] }
        }
      }[]
    }
  }
}

export interface AnalyzeResponse {
  scan: Scan
  insight: Insight
}

export interface CommunityTip {
  id: string
  user_id: string
  species: string
  tip_text: string
  category: string
  upvotes: number
  created_at: string
  author_email?: string
}
