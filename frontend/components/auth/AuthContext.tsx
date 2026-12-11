
'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, AuthContextType } from '@/lib/types'
import * as authAPI from '@/lib/api'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const router = useRouter()

  // Initialize authentication state from localStorage
  useEffect(() => {
    const restoreAuthState = () => {
      const storedToken = localStorage.getItem('token')
      const storedUser = localStorage.getItem('user')

      if (storedUser) {
        try {
          const parsedUser: User = JSON.parse(storedUser)

          setUser(parsedUser)
          setToken(storedToken || null)
        } catch (error) {
          console.error('Failed to restore auth state:', error)

          localStorage.removeItem('token')
          localStorage.removeItem('user')

          setUser(null)
          setToken(null)
        }
      } else {
        setUser(null)
        setToken(null)
      }

      setIsLoading(false)
    }

    restoreAuthState()
  }, [])

  // LOGIN
  const login = async (email: string, password: string) => {
    setIsLoading(true)

    try {
      const response = await authAPI.login(email, password)

      const authToken = response.token ?? ''

      const authUser: User = {
        id: response.user_id,
        email: response.email,
        name: response.name,
      }

      setToken(authToken || null)
      setUser(authUser)

      localStorage.setItem('token', authToken)
      localStorage.setItem('user', JSON.stringify(authUser))

      toast.success('Logged in successfully')

      router.push('/chat')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Login failed'

      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // SIGNUP
  const signup = async (
    name: string,
    email: string,
    password: string
  ) => {
    setIsLoading(true)

    try {
      const response = await authAPI.signup(email, password)

      const authToken = response.token ?? ''

      const authUser: User = {
        id: response.user_id,
        email: response.email,
        name: name,
      }

      setToken(authToken || null)
      setUser(authUser)

      localStorage.setItem('token', authToken)
      localStorage.setItem('user', JSON.stringify(authUser))

      toast.success('Account created successfully')

      router.push('/chat')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Signup failed'

      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // LOGOUT
  const logout = async () => {
    setIsLoading(true)

    try {
      await authAPI.logout()

      setUser(null)
      setToken(null)

      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')

      toast.success('Logged out successfully')

      router.push('/login')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Logout failed'

      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// CUSTOM AUTH HOOK
export const useAuth = () => {
  const context = useContext(AuthContext)

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}
