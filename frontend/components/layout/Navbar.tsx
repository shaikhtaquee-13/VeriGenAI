
'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

import { useAuth } from '@/components/auth/AuthContext'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const pathname = usePathname()

  const { user, logout, isLoading } = useAuth()

  // NAV ITEMS
  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/chat', label: 'Chat' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/history', label: 'History' },
    { href: '/playground', label: 'Playground' },
    { href: '/about', label: 'About' },
  ]

  // ACTIVE ROUTE
  const isActive = (href: string) => {
    return pathname === href
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="flex h-16 items-center justify-between">

          {/* LOGO */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-80"
          >
            <Image
              src="/logo-shield.png"
              alt="VeriGen AI"
              width={40}
              height={40}
              priority
              className="h-10 w-10 object-contain"
            />

            <span className="hidden text-lg font-bold text-foreground sm:inline">
              VeriGen AI
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200',
                  isActive(item.href)
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* RIGHT SIDE */}
          <div className="flex items-center gap-3">

            {/* AUTHENTICATED */}
            {!isLoading && user ? (
              <>
                {/* USER INFO */}
                <div className="hidden items-center gap-2 sm:flex">

                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    {user.email?.[0]?.toUpperCase() || 'U'}
                  </div>

                  <div className="hidden lg:block">
                    <p className="max-w-[160px] truncate text-xs font-medium text-muted-foreground">
                      {user.email}
                    </p>
                  </div>

                </div>

                {/* LOGOUT */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={logout}
                  className="text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  Logout
                </Button>
              </>
            ) : !isLoading ? (
              <>
                {/* LOGIN */}
                <Link
                  href="/login"
                  className="hidden sm:block"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                  >
                    Sign In
                  </Button>
                </Link>

                {/* SIGNUP */}
                <Link href="/signup">
                  <Button
                    size="sm"
                    className="btn-accent-vibrant"
                  >
                    Sign Up
                  </Button>
                </Link>
              </>
            ) : null}

            {/* MOBILE MENU BUTTON */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>

          </div>
        </div>

        {/* MOBILE NAVIGATION */}
        {mobileMenuOpen && (
          <div className="border-t border-border bg-card md:hidden">

            <div className="space-y-1 px-2 pb-3 pt-2">

              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'block rounded-md px-3 py-2 text-base font-medium transition-colors',
                    isActive(item.href)
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  {item.label}
                </Link>
              ))}

              {/* MOBILE AUTH BUTTONS */}
              {!isLoading && !user && (
                <div className="flex gap-2 px-3 pt-3">

                  <Link
                    href="/login"
                    className="flex-1"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button
                      variant="outline"
                      className="w-full"
                    >
                      Sign In
                    </Button>
                  </Link>

                  <Link
                    href="/signup"
                    className="flex-1"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button className="w-full">
                      Sign Up
                    </Button>
                  </Link>

                </div>
              )}

              {/* MOBILE LOGOUT */}
              {!isLoading && user && (
                <div className="px-3 pt-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      logout()
                    }}
                  >
                    Logout
                  </Button>
                </div>
              )}

            </div>
          </div>
        )}

      </div>
    </nav>
  )
}
