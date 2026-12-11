
'use client'

import { useState } from 'react'
import { Query } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { QueryDetailModal } from './QueryDetailModal'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface HistoryTableProps {
  queries: Query[]
}

export function HistoryTable({ queries }: HistoryTableProps) {
  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleRowClick = (query: Query) => {
    setSelectedQuery(query)
    setIsModalOpen(true)
  }

  const sortedQueries = [...queries].sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
  )

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="bg-secondary/50 font-semibold text-foreground">
                Question
              </TableHead>
              <TableHead className="bg-secondary/50 font-semibold text-foreground">
                Confidence
              </TableHead>
              <TableHead className="bg-secondary/50 font-semibold text-foreground">
                Date
              </TableHead>
              <TableHead className="bg-secondary/50 font-semibold text-foreground">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {sortedQueries.length === 0 ? (
              <TableRow className="border-border hover:bg-transparent">
                <TableCell colSpan={4} className="py-8 text-center">
                  <p className="text-muted-foreground">
                    No queries yet
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              sortedQueries.map((query) => (
                <TableRow
                  key={query.id}
                  className="cursor-pointer border-border transition-colors hover:bg-secondary/50"
                >
                  <TableCell className="max-w-md truncate font-medium text-foreground">
                    {query.question}
                  </TableCell>

                  <TableCell>
                    <span className="text-sm font-semibold text-foreground">
                      {Math.round(query.confidence * 100)}%
                    </span>
                  </TableCell>

                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(query.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </TableCell>

                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRowClick(query)}
                      className="border-border bg-background text-foreground hover:border-primary/40 hover:bg-secondary"
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedQuery && (
        <QueryDetailModal
          query={selectedQuery}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedQuery(null)
          }}
        />
      )}
    </>
  )
}
