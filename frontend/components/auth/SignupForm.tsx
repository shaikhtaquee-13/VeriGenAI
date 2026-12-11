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

export function SignupForm() {
  const { signup, isLoading } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState('')

  // ─────────────────────────────────────────────
  // FORM SUBMIT
  // ─────────────────────────────────────────────
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    setError('')

    try {
      // Basic validation
      if (
        !name.trim() ||
        !email.trim() ||
        !password.trim()
      ) {
        setError('All fields are required')
        return
      }

      if (password.length < 6) {
        setError(
          'Password must be at least 6 characters'
        )
        return
      }

      await signup(name, email, password)

    } catch (err: any) {
      console.error('Signup failed:', err)

      setError(
        err?.message ||
        'Signup failed. Please try again.'
      )
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto border-border bg-card">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl font-bold">
          Create Account
        </CardTitle>

        <CardDescription>
          Join VeriGen AI to verify AI responses
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          {/* NAME */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Full Name
            </Label>

            <Input
              id="name"
              type="text"
              placeholder="John Doe"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              required
              autoComplete="name"
              disabled={isLoading}
            />
          </div>

          {/* EMAIL */}
          <div className="space-y-2">
            <Label htmlFor="email">
              Email
            </Label>

            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
              autoComplete="email"
              disabled={isLoading}
            />
          </div>

          {/* PASSWORD */}
          <div className="space-y-2">
            <Label htmlFor="password">
              Password
            </Label>

            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
              autoComplete="new-password"
              disabled={isLoading}
            />
          </div>

          {/* ERROR */}
          {error && (
            <div className="text-sm text-red-500">
              {error}
            </div>
          )}

          {/* SUBMIT */}
          <Button
            type="submit"
            className="w-full font-semibold"
            disabled={isLoading}
          >
            {isLoading
              ? 'Creating account...'
              : 'Create Account'}
          </Button>
        </form>

        {/* FOOTER */}
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}