'use client'

import {
  useState,
  useRef,
  useEffect,
} from 'react'

import {
  Message,
} from '@/lib/types'

import {
  submitQuery,
} from '@/lib/api'

import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { MessageBubble } from './MessageBubble'
import { Loader } from './Loader'

// SAMPLE QUESTIONS

const SAMPLE_QUESTIONS = [
  'What is photosynthesis?',
  'How many planets are in our solar system?',
  'Explain machine learning in simple terms',
  'What causes climate change?',
  'What is quantum computing?',
]

// COMPONENT

export function ChatBox() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)

  // AUTO SCROLL
  useEffect(() => {
    scrollRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages, isLoading])

  // SEND MESSAGE
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    const trimmedInput = input.trim()

    if (!trimmedInput) {
      toast.error('Please enter a question')
      return
    }

    // USER MESSAGE
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: trimmedInput,
      timestamp: new Date(),
    }

    setMessages((prev) => [
      ...prev,
      userMessage,
    ])

    setInput('')
    setIsLoading(true)

    try {
      // The backend now saves successful Chat queries to history.
      const response = await submitQuery(trimmedInput)

      // AI MESSAGE
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'ai',
        content: response.answer,
        timestamp: new Date(),
        response,
      }

      setMessages((prev) => [
        ...prev,
        aiMessage,
      ])

    } catch (error: any) {
      console.error(
        'Chat submission failed:',
        error
      )

      const message =
        error?.message ||
        'Failed to get AI response'

      toast.error(message)

    } finally {
      setIsLoading(false)
    }
  }

  // SAMPLE QUESTION CLICK
  const handleSampleQuestion = (question: string) => {
    setInput(question)
  }

  // ENTER TO SEND
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !isLoading
    ) {
      e.preventDefault()

      const fakeEvent =
        new Event('submit') as unknown as React.FormEvent<HTMLFormElement>

      handleSubmit(fakeEvent)
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">

      {/* MESSAGES */}
      <div className="flex-1 space-y-4 overflow-y-auto scroll-smooth p-4">

        {/* EMPTY STATE */}
        {messages.length === 0 && !isLoading && (
          <div className="flex h-full items-center justify-center">

            <div className="w-full max-w-2xl space-y-6 text-center">

              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Welcome to VeriGen AI
              </h2>

              <p className="text-muted-foreground">
                Ask a question and we&apos;ll verify the response,
                check claims, and provide confidence scores.
              </p>

              {/* SAMPLE QUESTIONS */}
              <div className="space-y-3">

                <p className="text-sm font-medium text-foreground">
                  Try asking:
                </p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SAMPLE_QUESTIONS.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => handleSampleQuestion(question)}
                      className="rounded-xl border border-border bg-card p-3 text-left text-sm text-foreground transition-all hover:border-primary/40 hover:bg-secondary/70"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHAT MESSAGES */}
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
          />
        ))}

        {/* LOADER */}
        <Loader isLoading={isLoading} />

        <div ref={scrollRef} />
      </div>

      {/* INPUT AREA */}
      <div className="border-t border-border bg-card p-4">

        <form
          onSubmit={handleSubmit}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            disabled={isLoading}
            className="flex-1 border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20"
          />

          <Button
            type="submit"
            disabled={
              isLoading ||
              !input.trim()
            }
          >
            {isLoading ? 'Processing...' : 'Send'}
          </Button>

        </form>
      </div>
    </div>
  )
}
