'use client'

import { useState } from 'react'

import { submitQuery } from '@/lib/api'
import { APIResponse } from '@/lib/types'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

import { ConfidenceBar } from '@/components/chat/ConfidenceBar'
import { ClaimList } from '@/components/chat/ClaimList'
import { SourcesSection } from '@/components/chat/SourcesSection'

import { toast } from 'sonner'

export default function PlaygroundPage() {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] =
    useState<APIResponse | null>(null)

  const [isLoading, setIsLoading] =
    useState(false)

  // ─────────────────────────────────────────────
  // GENERATE RESPONSE
  // ─────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt')
      return
    }

    setIsLoading(true)

    try {
      const response = await submitQuery(prompt)

      setResult(response)

      toast.success('Response generated successfully')

    } catch (error: any) {
      console.error('Playground error:', error)

      const message =
        error?.message ||
        'Failed to generate response'

      toast.error(message)

    } finally {
      setIsLoading(false)
    }
  }

  // ─────────────────────────────────────────────
  // ENTER KEY SUPPORT
  // ─────────────────────────────────────────────
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey
    ) {
      e.preventDefault()

      if (!isLoading) {
        handleGenerate()
      }
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="space-y-8">

        {/* HEADER */}
        <div>
          <h1 className="text-3xl font-bold">
            Playground
          </h1>

          <p className="text-muted-foreground mt-2">
            Test VeriGen AI with custom prompts
            and see verification results
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">

          {/* INPUT SECTION */}
          <Card className="bg-slate-800/50 border-slate-700 h-fit">
            <CardHeader>
              <CardTitle>
                Input
              </CardTitle>

              <CardDescription>
                Ask any question to the AI
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">

              <Textarea
                value={prompt}
                onChange={(e) =>
                  setPrompt(e.target.value)
                }
                onKeyDown={handleKeyDown}
                placeholder="Ask a question..."
                disabled={isLoading}
                className="min-h-32 resize-none bg-slate-900 border-slate-600 focus-visible:ring-1"
              />

              <Button
                onClick={handleGenerate}
                disabled={
                  isLoading ||
                  !prompt.trim()
                }
                className="w-full"
              >
                {isLoading
                  ? 'Generating...'
                  : 'Generate Response'}
              </Button>

            </CardContent>
          </Card>

          {/* RESULT SECTION */}
          <div className="space-y-4">

            {/* LOADING */}
            {isLoading ? (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-4 bg-slate-700 rounded animate-pulse"
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>

            ) : result ? (

              <>
                {/* ANSWER */}
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Answer
                    </CardTitle>
                  </CardHeader>

                  <CardContent>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {result.answer}
                    </p>
                  </CardContent>
                </Card>

                {/* CONFIDENCE */}
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardContent className="pt-6">
                    <ConfidenceBar
                      confidence={result.confidence}
                      reason={result.reason}
                    />
                  </CardContent>
                </Card>

                {/* CLAIMS */}
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardContent className="pt-6">
                    <ClaimList
                      claims={result.claims}
                    />
                  </CardContent>
                </Card>

                {/* SOURCES */}
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardContent className="pt-6">
                    <SourcesSection
                      sources={result.sources}
                    />
                  </CardContent>
                </Card>
              </>

            ) : (

              /* EMPTY STATE */
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground py-8">
                    Enter a prompt and click
                    Generate to see AI responses,
                    confidence scores, claims,
                    and sources.
                  </p>
                </CardContent>
              </Card>

            )}
          </div>
        </div>
      </div>
    </div>
  )
}