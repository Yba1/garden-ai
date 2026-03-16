import Link from "next/link"
import {
  Leaf,
  Camera,
  Sparkles,
  Lightbulb,
  Microscope,
  HeartPulse,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="min-h-[90vh] bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 flex items-center">
        <div className="container mx-auto px-4 max-w-6xl grid md:grid-cols-2 gap-12 items-center py-20">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 rounded-full px-4 py-1.5 text-sm font-medium">
              <Leaf className="h-4 w-4" />
              AI-Powered Plant Intelligence
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold text-green-950 leading-tight">
              Know Your Plants,{" "}
              <span className="text-green-600">Grow Your Garden</span>
            </h1>
            <p className="text-lg text-green-800/70 leading-relaxed max-w-lg">
              AI-powered plant identification, health diagnosis, and personalized care insights —
              all from a single photo.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                render={<Link href="/signup" />}
                size="lg"
                className="bg-green-700 hover:bg-green-800 text-white px-8"
              >
                Get Started Free
              </Button>
              <Button
                render={<a href="#features" />}
                size="lg"
                variant="outline"
                className="border-green-700 text-green-700 hover:bg-green-50 px-8"
              >
                See How It Works
              </Button>
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="w-72 rounded-3xl overflow-hidden shadow-2xl bg-white border border-green-100">
              <div className="h-52 bg-gradient-to-br from-green-300 via-emerald-400 to-teal-400 relative flex items-center justify-center">
                <Leaf className="h-24 w-24 text-white/50" />
                <div className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-sm rounded-xl p-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-green-900">Health Score</span>
                    <span className="text-xs font-bold text-green-700">87 / 100</span>
                  </div>
                  <div className="h-1.5 bg-green-100 rounded-full overflow-hidden">
                    <div className="h-full w-[87%] bg-green-500 rounded-full" />
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="font-bold text-green-950">Monstera Deliciosa</p>
                  <p className="text-xs text-muted-foreground italic">
                    Swiss Cheese Plant · 96% match
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <span className="text-xs bg-green-100 text-green-800 rounded-full px-2.5 py-0.5 font-medium">
                    Healthy
                  </span>
                  <span className="text-xs bg-blue-100 text-blue-800 rounded-full px-2.5 py-0.5 font-medium">
                    Low light OK
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your plant looks great! Water every 7 days and keep away from direct sunlight.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-white">
        <div className="container mx-auto px-4 max-w-6xl space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-4xl font-bold text-green-950">Everything your garden needs</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              From identification to diagnosis, GardenAI has you covered.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {(
              [
                {
                  icon: Microscope,
                  title: "Plant Identification",
                  description:
                    "Identify thousands of species with confidence scores using PlantNet's AI",
                },
                {
                  icon: HeartPulse,
                  title: "Health Diagnosis",
                  description:
                    "Detect 548+ disease types, pest infestations, and nutrient deficiencies",
                },
                {
                  icon: TrendingUp,
                  title: "Growth Insights",
                  description:
                    "Track your plant's health over time and get personalized care tips from GPT-4o",
                },
              ] as const
            ).map(({ icon: Icon, title, description }) => (
              <Card key={title} className="border-green-100 hover:shadow-lg transition-shadow">
                <CardContent className="p-6 space-y-4">
                  <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                    <Icon className="h-6 w-6 text-green-700" />
                  </div>
                  <h3 className="text-xl font-bold text-green-950">{title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-gradient-to-b from-green-50 to-white">
        <div className="container mx-auto px-4 max-w-6xl space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-4xl font-bold text-green-950">
              Three steps to a thriving garden
            </h2>
            <p className="text-muted-foreground text-lg">Simple, fast, and surprisingly powerful.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            {(
              [
                {
                  step: 1,
                  icon: Camera,
                  title: "Snap a Photo",
                  description:
                    "Take a clear photo of any plant using your phone or upload from your gallery.",
                },
                {
                  step: 2,
                  icon: Sparkles,
                  title: "AI Analyzes",
                  description:
                    "Our AI models identify the species and scan for health issues in seconds.",
                },
                {
                  step: 3,
                  icon: Lightbulb,
                  title: "Get Insights",
                  description:
                    "Receive a detailed health report, diagnosis, and personalized care recommendations.",
                },
              ] as const
            ).map(({ step, icon: Icon, title, description }) => (
              <div key={step} className="flex flex-col items-center text-center gap-4">
                <div className="relative">
                  <div className="h-16 w-16 rounded-full bg-green-700 flex items-center justify-center shadow-lg">
                    <Icon className="h-8 w-8 text-white" />
                  </div>
                  <span className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-green-100 text-green-800 text-xs font-bold flex items-center justify-center border-2 border-white">
                    {step}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-green-950">{title}</h3>
                <p className="text-muted-foreground leading-relaxed max-w-xs">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-gradient-to-r from-green-700 via-emerald-700 to-teal-700">
        <div className="container mx-auto px-4 max-w-4xl text-center space-y-6">
          <h2 className="text-4xl font-bold text-white">Ready to grow smarter?</h2>
          <p className="text-green-100 text-lg max-w-xl mx-auto">
            Join thousands of gardeners using AI to keep their plants healthy.
          </p>
          <Button
            render={<Link href="/signup" />}
            size="lg"
            className="bg-white text-green-800 hover:bg-green-50 px-10 font-semibold"
          >
            Start Free Today
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t bg-white">
        <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-green-700 font-bold">
            <Leaf className="h-5 w-5" />
            <span>GardenAI</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 GardenAI. All rights reserved.</p>
          <div className="flex gap-4">
            <Link
              href="/login"
              className="text-sm text-muted-foreground hover:text-green-700 transition-colors"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="text-sm text-muted-foreground hover:text-green-700 transition-colors"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
