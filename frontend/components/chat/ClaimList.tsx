
'use client'

import { Claim } from '@/lib/types'
import { Badge } from '@/components/ui/badge'

interface ClaimListProps {
  claims: Claim[]
}

export function ClaimList({
  claims,
}: ClaimListProps) {

  // STATUS COLOR
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-[#78A995]/15 text-[#78A995] border-[#78A995]/30'

      case 'weak':
        return 'bg-[#C5A96C]/15 text-[#C5A96C] border-[#C5A96C]/30'

      case 'unverified':
        return 'bg-[#C77D78]/15 text-[#C77D78] border-[#C77D78]/30'

      default:
        return 'bg-muted text-muted-foreground border-border'
    }
  }

  // STATUS LABEL
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'verified':
        return 'Verified'

      case 'weak':
        return 'Weak'

      case 'unverified':
        return 'Not Verified'

      default:
        return status
    }
  }

  // EMPTY STATE
  if (!claims || claims.length === 0) {
    return (
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-foreground">
          Claim Breakdown
        </h4>

        <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
          No claims available.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-foreground">
          Claim Breakdown
        </h4>

        <span className="text-xs text-muted-foreground">
          {claims.length} claim
          {claims.length !== 1 && 's'}
        </span>
      </div>

      {/* CLAIM LIST */}
      <div className="space-y-2">
        {claims.map((claim, index) => (
          <div
            key={index}
            className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-secondary/60"
          >
            {/* STATUS */}
            <Badge
              className={`mt-0.5 flex-shrink-0 border ${getStatusColor(
                claim.status
              )}`}
            >
              {getStatusLabel(claim.status)}
            </Badge>

            {/* CLAIM TEXT */}
            <p className="flex-1 break-words text-sm leading-relaxed text-foreground">
              {claim.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
