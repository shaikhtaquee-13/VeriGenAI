
'use client'

interface ConfidenceBarProps {
  confidence: number
  reason: string
}

export function ConfidenceBar({
  confidence,
  reason,
}: ConfidenceBarProps) {

  // NORMALIZE VALUE
  // Supports: 0.54 OR 54
  const normalized =
    confidence <= 1
      ? confidence * 100
      : confidence

  const percentage = Math.max(
    0,
    Math.min(
      100,
      Math.round(normalized)
    )
  )

  // COLORS
  const getColor = (value: number) => {
    if (value >= 80)
      return 'bg-[#78A995]'

    if (value >= 50)
      return 'bg-[#C5A96C]'

    return 'bg-[#C77D78]'
  }

  const getTextColor = (value: number) => {
    if (value >= 80)
      return 'text-[#78A995]'

    if (value >= 50)
      return 'text-[#C5A96C]'

    return 'text-[#C77D78]'
  }

  // LABELS
  const getConfidenceLabel = (value: number) => {
    if (value >= 80)
      return 'High'

    if (value >= 50)
      return 'Moderate'

    return 'Low'
  }

  return (
    <div className="space-y-3">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-medium text-foreground">
            Confidence Score
          </h4>

          <p className="text-xs text-muted-foreground">
            {getConfidenceLabel(percentage)} reliability
          </p>
        </div>

        <span
          className={`text-lg font-bold ${getTextColor(
            percentage
          )}`}
        >
          {percentage}%
        </span>
      </div>

      {/* BAR */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${getColor(
            percentage
          )}`}
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>

      {/* REASON */}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {reason}
      </p>
    </div>
  )
}
