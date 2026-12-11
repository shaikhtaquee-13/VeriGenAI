
'use client'

import { Query } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfidenceBar } from '@/components/chat/ConfidenceBar'
import { ClaimList } from '@/components/chat/ClaimList'
import { SourcesSection } from '@/components/chat/SourcesSection'

interface QueryDetailModalProps {
  query: Query
  isOpen: boolean
  onClose: () => void
}

export function QueryDetailModal({
  query,
  isOpen,
  onClose,
}: QueryDetailModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto border-border bg-card text-card-foreground">

        <DialogHeader>
          <DialogTitle className="text-foreground">
            Query Details
          </DialogTitle>

          <DialogDescription className="text-muted-foreground">
            {new Date(query.created_at).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">

          {/* QUESTION */}
          <div>
            <h4 className="mb-2 font-medium text-foreground">
              Question
            </h4>

            <p className="rounded-lg border border-border bg-secondary/50 p-3 text-sm leading-relaxed text-foreground">
              {query.question}
            </p>
          </div>

          {/* ANSWER */}
          <div>
            <h4 className="mb-2 font-medium text-foreground">
              Answer
            </h4>

            <p className="whitespace-pre-wrap rounded-lg border border-border bg-secondary/50 p-3 text-sm leading-relaxed text-foreground">
              {query.answer}
            </p>
          </div>

          {/* CONFIDENCE */}
          <div className="border-t border-border pt-4">
            <ConfidenceBar
              confidence={query.confidence}
              reason={query.reason ?? ''}
            />
          </div>

          {/* CLAIMS */}
          <div className="border-t border-border pt-4">
            <ClaimList claims={query.claims ?? []} />
          </div>

          {/* SOURCES */}
          <div className="border-t border-border pt-4">
            <SourcesSection sources={query.sources ?? []} />
          </div>

          {/* CLOSE */}
          <Button
            onClick={onClose}
            className="w-full"
          >
            Close
          </Button>

        </div>
      </DialogContent>
    </Dialog>
  )
}
