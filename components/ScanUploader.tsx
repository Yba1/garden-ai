"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { Upload, Camera, X, CheckCircle, Loader2, Leaf } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { AnalyzeResponse } from "@/types"

interface ScanUploaderProps {
  plantId: string
  onSuccess: (data: AnalyzeResponse) => void
  onError?: (msg: string) => void
}

type Mode = "upload" | "camera"

const ANALYSIS_STEPS = [
  "Identifying species...",
  "Analyzing health...",
  "Generating insights...",
] as const

function resizeImageToBase64(source: File | Blob, maxPx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(source)
    img.onload = () => {
      let { width, height } = img
      if (width > maxPx || height > maxPx) {
        if (width >= height) {
          height = Math.round((height * maxPx) / width)
          width = maxPx
        } else {
          width = Math.round((width * maxPx) / height)
          height = maxPx
        }
      }
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error("Canvas context unavailable"))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      URL.revokeObjectURL(objectUrl)
      resolve(canvas.toDataURL("image/jpeg", 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error("Failed to load image"))
    }
    img.src = objectUrl
  })
}

export default function ScanUploader({ plantId, onSuccess, onError }: ScanUploaderProps) {
  const [mode, setMode] = useState<Mode>("upload")
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [progressStep, setProgressStep] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }, [])

  const startCamera = useCallback(async () => {
    setCameraError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setCameraActive(true)
    } catch {
      setCameraError("Camera access denied. Please allow camera permissions and try again.")
    }
  }, [])

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera])

  useEffect(() => {
    if (mode === "camera" && !previewUrl) {
      void startCamera()
    } else if (mode === "upload") {
      stopCamera()
    }
  }, [mode, previewUrl, startCamera, stopCamera])

  async function processImage(source: File | Blob) {
    try {
      const base64 = await resizeImageToBase64(source, 1200)
      setImageBase64(base64)
      setPreviewUrl(base64)
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to process image")
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) void processImage(file)
    e.target.value = ""
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file?.type.startsWith("image/")) void processImage(file)
  }

  function handleCapture() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) {
          stopCamera()
          void processImage(blob)
        }
      },
      "image/jpeg",
      0.92
    )
  }

  function reset() {
    setPreviewUrl(null)
    setImageBase64(null)
    setProgressStep(0)
    setLoading(false)
    if (mode === "camera") {
      void startCamera()
    }
  }

  async function handleSubmit() {
    if (!imageBase64) return
    setLoading(true)
    setProgressStep(1)

    const delay = (ms: number) => new Promise<void>((res) => setTimeout(res, ms))

    try {
      const fetchPromise = fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, plantId }),
      })

      await delay(1400)
      setProgressStep(2)
      await delay(1400)
      setProgressStep(3)

      const res = await fetchPromise
      const data: unknown = await res.json()

      if (!res.ok) {
        const errData = data as { error?: string }
        throw new Error(errData.error ?? "Analysis failed")
      }

      onSuccess(data as AnalyzeResponse)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong"
      onError?.(msg)
      reset()
    }
  }

  const progressPercent = (progressStep / 3) * 100

  return (
    <div className="space-y-5">
      {!previewUrl && (
        <div className="flex rounded-lg border border-border overflow-hidden w-fit self-start">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
              mode === "upload"
                ? "bg-green-600 text-white"
                : "bg-background text-muted-foreground hover:bg-muted"
            )}
          >
            <Upload className="h-4 w-4" />
            Upload
          </button>
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={cn(
              "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors",
              mode === "camera"
                ? "bg-green-600 text-white"
                : "bg-background text-muted-foreground hover:bg-muted"
            )}
          >
            <Camera className="h-4 w-4" />
            Camera
          </button>
        </div>
      )}

      {mode === "upload" && !previewUrl && (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-12 cursor-pointer transition-all duration-200",
              dragOver
                ? "border-green-500 bg-green-50 dark:bg-green-950/20 scale-[1.01]"
                : "border-border hover:border-green-400 hover:bg-green-50/50 dark:hover:bg-green-950/10"
            )}
          >
            <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-4">
              <Upload className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-base font-semibold text-foreground">Drop your plant photo here</p>
              <p className="text-sm text-muted-foreground">or click to browse files</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="border-green-300 text-green-700 hover:bg-green-50 dark:text-green-400 dark:border-green-700 dark:hover:bg-green-950/30"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
            >
              Browse files
            </Button>
            <p className="text-xs text-muted-foreground">PNG, JPG, WEBP · max 20 MB</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </>
      )}

      {mode === "camera" && !previewUrl && (
        <div className="relative rounded-2xl overflow-hidden bg-black min-h-64">
          {cameraError ? (
            <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
              <Camera className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{cameraError}</p>
              <Button variant="outline" size="sm" onClick={() => void startCamera()}>
                Try again
              </Button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="absolute bottom-5 inset-x-0 flex justify-center">
                <button
                  type="button"
                  onClick={handleCapture}
                  disabled={!cameraActive}
                  className="h-16 w-16 rounded-full border-4 border-white bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors disabled:opacity-40 flex items-center justify-center"
                  aria-label="Capture photo"
                >
                  <div className="h-11 w-11 rounded-full bg-white" />
                </button>
              </div>
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {previewUrl && !loading && (
        <div className="relative rounded-2xl overflow-hidden ring-2 ring-green-200 dark:ring-green-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Plant preview"
            className="w-full max-h-80 object-cover"
          />
          <button
            type="button"
            onClick={reset}
            className="absolute top-3 right-3 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70 transition-colors"
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20 p-6 space-y-5">
          <Progress
            value={progressPercent}
            className="h-2 bg-green-100 dark:bg-green-900/40 [&>div]:bg-green-500 [&>div]:transition-all [&>div]:duration-700"
          />
          <div className="grid grid-cols-3 gap-3">
            {ANALYSIS_STEPS.map((step, i) => {
              const stepNum = i + 1
              const done = progressStep > stepNum
              const active = progressStep === stepNum
              return (
                <div
                  key={step}
                  className={cn(
                    "flex flex-col items-center gap-2 text-center p-3 rounded-xl transition-all duration-300",
                    done ? "opacity-60" : active ? "opacity-100" : "opacity-25"
                  )}
                >
                  <div
                    className={cn(
                      "h-9 w-9 rounded-full flex items-center justify-center transition-all duration-300",
                      done
                        ? "bg-green-500 text-white"
                        : active
                          ? "bg-green-100 dark:bg-green-900/50 border-2 border-green-500"
                          : "bg-muted"
                    )}
                  >
                    {done ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 text-green-600 dark:text-green-400 animate-spin" />
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground">{stepNum}</span>
                    )}
                  </div>
                  <span className="text-xs font-medium text-foreground leading-tight">{step}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {previewUrl && !loading && (
        <Button
          onClick={() => void handleSubmit()}
          className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-base font-semibold shadow-sm"
        >
          <Leaf className="h-4 w-4 mr-2" />
          Analyze Plant
        </Button>
      )}
    </div>
  )
}
