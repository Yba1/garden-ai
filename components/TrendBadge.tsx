import { TrendingUp, TrendingDown, Minus, BarChart2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface TrendBadgeProps {
  trend: "improving" | "declining" | "stable" | "insufficient_data"
  percentChange: number | null
  latestScore: number | null
  average: number | null
  className?: string
}

const config = {
  improving: {
    icon: TrendingUp,
    label: "Improving",
    containerClass:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    iconClass: "text-green-600 dark:text-green-400",
  },
  declining: {
    icon: TrendingDown,
    label: "Declining",
    containerClass:
      "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    iconClass: "text-red-600 dark:text-red-400",
  },
  stable: {
    icon: Minus,
    label: "Stable",
    containerClass:
      "bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-400",
    iconClass: "text-gray-500 dark:text-gray-400",
  },
  insufficient_data: {
    icon: BarChart2,
    label: "Not enough data",
    containerClass:
      "bg-muted text-muted-foreground",
    iconClass: "text-muted-foreground",
  },
}

export function TrendBadge({
  trend,
  percentChange,
  average,
  className,
}: TrendBadgeProps) {
  const { icon: Icon, label, containerClass, iconClass } = config[trend]

  const showChange = percentChange !== null && trend !== "insufficient_data"
  const changeLabel = showChange
    ? percentChange >= 0
      ? `(+${percentChange}%)`
      : `(${percentChange}%)`
    : null

  return (
    <div
      className={cn(
        "inline-flex flex-col items-start gap-0.5 rounded-full px-3 py-1.5",
        containerClass,
        className
      )}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn("size-3.5 shrink-0", iconClass)} />
        <span className="text-sm font-medium leading-none">{label}</span>
        {changeLabel && (
          <span className="text-xs opacity-75 leading-none">{changeLabel}</span>
        )}
      </div>
      {average !== null && (
        <span className="text-xs opacity-60 pl-5 leading-none">
          Avg: {average}
        </span>
      )}
    </div>
  )
}
