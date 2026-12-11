
'use client'

import { Source } from '@/lib/types'

interface SourcesSectionProps {
  sources: Source[]
}

export function SourcesSection({
  sources,
}: SourcesSectionProps) {

  if (!sources || sources.length === 0) {
    return (
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-foreground">
          Sources
        </h4>

        <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
          No sources available.
        </div>
      </div>
    )
  }

  // Supports relevance values such as 0.85 or 85.
  const normalizeRelevance = (value: number) => {
    if (value <= 1) {
      return Math.round(value * 100)
    }

    return Math.round(value)
  }

  const getSourceLabel = (source: Source) => {
    switch (source.source_type) {
      case 'local':
        return 'Local knowledge base'

      case 'web':
        return 'Web search'

      default:
        return 'Source origin unavailable'
    }
  }

  return (
    <div className="space-y-3">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-foreground">
          Sources
        </h4>

        <span className="text-xs text-muted-foreground">
          {sources.length} source
          {sources.length !== 1 && 's'}
        </span>
      </div>

      {/* SOURCE LIST */}
      <div className="space-y-2">

        {sources.map((source, index) => {

          const relevance = normalizeRelevance(
            source.relevance
          )

          const isWebSource = source.source_type === 'web'

          return (
            <div
              key={`${source.url || source.title}-${index}`}
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
            >

              {/* SOURCE INFORMATION */}
              <div className="min-w-0 flex-1">

                {source.url ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-words text-sm font-medium leading-relaxed text-foreground hover:text-primary hover:underline"
                  >
                    {source.title}
                  </a>
                ) : (
                  <p className="break-words text-sm font-medium leading-relaxed text-foreground">
                    {source.title}
                  </p>
                )}

                <div className="mt-1 flex flex-wrap items-center gap-2">

                  <span
                    className={`text-xs ${
                      isWebSource
                        ? 'text-sky-500'
                        : source.source_type === 'local'
                          ? 'text-emerald-500'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {getSourceLabel(source)}
                  </span>

                  {source.publisher && (
                    <>
                      <span className="text-muted-foreground">
                        ·
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {source.publisher}
                      </span>
                    </>
                  )}

                  {source.published_at && (
                    <>
                      <span className="text-muted-foreground">
                        ·
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {source.published_at}
                      </span>
                    </>
                  )}

                </div>

              </div>

              {/* RELEVANCE SCORE */}
              <div className="flex-shrink-0">
                <span
                  className="rounded-md border border-primary/20 bg-primary/15 px-2 py-1 text-xs font-medium text-primary"
                  title="Retrieval relevance, not factual accuracy"
                >
                  {relevance}%
                </span>
              </div>

            </div>
          )
        })}

      </div>
    </div>
  )
}
