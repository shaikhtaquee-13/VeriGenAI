
'use client'

import {
  useEffect,
  useState,
} from 'react'

interface LoaderProps {
  isLoading: boolean
}

export function Loader({
  isLoading,
}: LoaderProps) {

  const [step, setStep] = useState(0)

  // LOADING STEPS
  const steps = [
    'Generating response…',
    'Retrieving documents…',
    'Verifying claims…',
    'Computing confidence…',
  ]

  // STEP ANIMATION
  useEffect(() => {

    if (!isLoading) {
      setStep(0)
      return
    }

    const interval = setInterval(() => {
      setStep((prev) =>
        (prev + 1) % steps.length
      )
    }, 1200)

    return () => clearInterval(interval)

  }, [isLoading, steps.length])

  // HIDE WHEN NOT LOADING
  if (!isLoading) {
    return null
  }

  return (
    <div className="mb-6 flex justify-start">

      <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">

        {/* DOTS */}
        <div className="flex gap-1">

          <div className="h-2 w-2 animate-bounce rounded-full bg-primary" />

          <div
            className="h-2 w-2 animate-bounce rounded-full bg-primary"
            style={{
              animationDelay: '0.15s',
            }}
          />

          <div
            className="h-2 w-2 animate-bounce rounded-full bg-primary"
            style={{
              animationDelay: '0.3s',
            }}
          />
        </div>

        {/* TEXT */}
        <div className="flex flex-col">

          <span className="text-sm font-medium text-foreground">
            VeriGen AI
          </span>

          <span className="text-xs text-muted-foreground transition-all duration-300">
            {steps[step]}
          </span>
        </div>
      </div>
    </div>
  )
}
