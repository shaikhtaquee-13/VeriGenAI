
'use client'

import { useState } from 'react'
import Link from 'next/link'

import { useAuth } from '@/components/auth/AuthContext'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function LoginForm() {
  const { login, isLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    try {
      if (!email.trim() || !password.trim()) {
        setError('Please enter email and password')
        return
      }

      await login(email, password)
    } catch (err: any) {
      console.error('Login failed:', err)
      setError(err?.message || 'Login failed. Please try again.')
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md border border-border bg-card text-card-foreground shadow-2xl shadow-black/20 rounded-none">
      <CardHeader className="space-y-3 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Welcome back
        </p>

        <CardTitle className="text-3xl font-bold tracking-tight">
          Sign in to VeriGenAI
        </CardTitle>

        <CardDescription className="text-muted-foreground">
          Continue verifying claims and examining evidence.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-foreground">
              Email address
            </Label>

            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={isLoading}
              className="h-12 rounded-none border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-foreground">
              Password
            </Label>

            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={isLoading}
              className="h-12 rounded-none border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="h-12 w-full rounded-none bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="mt-7 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link
            href="/signup"
            className="font-semibold text-primary transition-colors hover:text-foreground"
          >
            Create an account
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
