
'use client'

import { Message } from '@/lib/types'

import { ConfidenceBar } from './ConfidenceBar'
import { ClaimList } from './ClaimList'
import { SourcesSection } from './SourcesSection'

interface MessageBubbleProps {
  message: Message
}

type ResponseWithIntent = NonNullable<Message['response']> & {
  intent?: 'verification' | 'explanation' | 'both' | string
}

export function MessageBubble({
  message,
}: MessageBubbleProps) {

  // USER MESSAGE
  if (message.type === 'user') {
    return (
      <div className="mb-6 flex justify-end">
        <div className="max-w-xl break-words rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-sm">
          <p className="text-sm leading-relaxed">
            {message.content}
          </p>

          <div className="mt-2 text-right text-[10px] opacity-70">
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </div>
      </div>
    )
  }

  // AI RESPONSE
  const response = message.response as ResponseWithIntent | undefined

  // DETERMINE RESPONSE TYPE
  const isExplanation =
    response?.intent === 'explanation' ||
    (
      !response?.intent &&
      /explanatory response|no factual claim was submitted for verification/i.test(
        response?.reason ?? ''
      )
    )

  const hasClaims =
    (response?.claims?.length ?? 0) > 0

  const hasSources =
    (response?.sources?.length ?? 0) > 0

  return (
    <div className="mb-6 flex justify-start">
      <div className="w-full max-w-3xl space-y-4">

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">

          {/* HEADER */}
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                VeriGen AI
              </h4>

              <p className="text-xs text-muted-foreground">
                {isExplanation
                  ? 'AI-generated explanation'
                  : 'AI-generated response'}
              </p>
            </div>

            <div className="text-[10px] text-muted-foreground">
              {new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>

          {/* ANSWER */}
          <div className="space-y-2">
            <h5 className="text-sm font-medium text-foreground">
              Response
            </h5>

            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {message.content}
            </p>
          </div>

          {/* ANALYTICS */}
          {response && (
            <div className="mt-6 space-y-6">

              {/* CONFIDENCE / VERIFICATION STATUS */}
              <div className="border-t border-border pt-4">

                {isExplanation ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="text-sm font-medium text-foreground">
                          Verification Status
                        </h5>

                        <p className="text-xs text-muted-foreground">
                          Explanation only
                        </p>
                      </div>

                      <span className="text-sm font-semibold text-muted-foreground">
                        N/A
                      </span>
                    </div>

                    <div className="rounded-lg border border-border bg-secondary/30 p-3">
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        This response was generated as an explanation.
                        No factual claim verification or confidence
                        assessment was performed.
                      </p>
                    </div>
                  </div>
                ) : (
                  <ConfidenceBar
                    confidence={response.confidence}
                    reason={response.reason}
                  />
                )}

              </div>

              {/* CLAIMS */}
              <div className="border-t border-border pt-4">
                {isExplanation ? (
                  <div className="space-y-2">
                    <h5 className="text-sm font-medium text-foreground">
                      Claim Breakdown
                    </h5>

                    <div className="rounded-lg border border-border bg-secondary/30 p-3">
                      <p className="text-sm text-muted-foreground">
                        Claim verification was not performed for this
                        explanation.
                      </p>
                    </div>
                  </div>
                ) : hasClaims ? (
                  <ClaimList
                    claims={response.claims}
                  />
                ) : (
                  <div className="space-y-2">
                    <h5 className="text-sm font-medium text-foreground">
                      Claim Breakdown
                    </h5>

                    <div className="rounded-lg border border-border bg-secondary/30 p-3">
                      <p className="text-sm text-muted-foreground">
                        No factual claims were extracted for verification.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* SOURCES */}
              <div className="border-t border-border pt-4">
                {hasSources ? (
                  <SourcesSection
                    sources={response.sources}
                  />
                ) : (
                  <div className="space-y-2">
                    <h5 className="text-sm font-medium text-foreground">
                      Sources
                    </h5>

                    <div className="rounded-lg border border-border bg-secondary/30 p-3">
                      <p className="text-sm text-muted-foreground">
                        No sources were retrieved for this response.
                      </p>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  )
}
