
// ─────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────

export interface User {
  id: number
  email: string
  name?: string
  created_at?: string
}

export interface AuthResponse {
  user_id: number
  id?: number
  email: string
  name?: string
  message: string
  token?: string
}


// ─────────────────────────────────────────────
// CLAIMS
// ─────────────────────────────────────────────

export type ClaimStatus =
  | 'verified'
  | 'weak'
  | 'unverified'

export type ClaimVerdict =
  | 'supported'
  | 'contradicted'
  | 'mixed'
  | 'insufficient'

export type EvidenceStance =
  | 'supports'
  | 'contradicts'
  | 'unclear'

export interface Evidence {
  text: string
  source_title?: string | null
  source_url?: string | null
  publisher?: string | null
  published_at?: string | null
  relevance?: number | null
  source_type?: 'local' | 'web' | null
  stance: EvidenceStance
}

export interface Claim {
  text: string

  status: ClaimStatus

  verdict?: ClaimVerdict

  evidence?: Evidence[]

  // Legacy fields retained for compatibility.
  similarity?: number | null
  wiki_support?: string | null
}


// ─────────────────────────────────────────────
// SOURCES
// ─────────────────────────────────────────────

export type SourceType = 'local' | 'web'

export interface Source {
  title: string

  relevance: number

  url?: string | null

  publisher?: string | null

  published_at?: string | null

  excerpt?: string | null

  source_type?: SourceType | null

  // Legacy field retained for compatibility.
  snippet?: string | null
}


// ─────────────────────────────────────────────
// API RESPONSE
// ─────────────────────────────────────────────

export type QueryIntent =
  | 'verification'
  | 'explanation'
  | 'both'

export interface APIResponse {
  answer: string

  intent?: QueryIntent

  confidence: number

  reason: string

  claims: Claim[]

  sources: Source[]

  overall_verdict?: ClaimVerdict
}


// ─────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────

export interface Message {
  id: string

  type: 'user' | 'ai'

  content: string

  timestamp: Date

  response?: APIResponse
}


// ─────────────────────────────────────────────
// QUERY HISTORY
// ─────────────────────────────────────────────

export interface Query {
  id: number

  user_id?: number

  question: string

  answer: string

  intent?: QueryIntent | null

  confidence: number

  reason?: string

  claims?: Claim[]

  sources?: Source[]

  verified_claims?: string[] | number

  weak_claims?: string[] | number

  unverified_claims?: string[] | number

  response_time?: number

  response_time_ms?: number | null

  created_at: string
}


// ─────────────────────────────────────────────
// QUERY RECORD
// ─────────────────────────────────────────────

export interface QueryRecord {
  id: number

  user_id: number

  question: string

  answer: string

  intent?: QueryIntent | null

  confidence: number

  verified_claims: number

  weak_claims: number

  unverified_claims: number

  response_time_ms?: number | null

  created_at: string
}


// ─────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────

export interface DashboardStats {
  total_queries: number

  avg_confidence: number

  total_verified: number

  total_weak: number

  total_unverified: number
}


// ─────────────────────────────────────────────
// CHARTS
// ─────────────────────────────────────────────

export interface TrendPoint {
  date: string

  confidence: number

  queries: number
}

export interface ActivityPoint {
  day: string

  queries: number
}

export interface DistributionSlice {
  name: string

  value: number

  pct: number
}


// ─────────────────────────────────────────────
// PIE CHART
// ─────────────────────────────────────────────

export interface PieSlice {
  name: string

  value: number

  pct?: number
}


// ─────────────────────────────────────────────
// HISTORY RESPONSE
// ─────────────────────────────────────────────

export interface HistoryResponse {
  total: number

  page: number

  limit: number

  pages: number

  items: QueryRecord[]
}


// ─────────────────────────────────────────────
// AUTH CONTEXT
// ─────────────────────────────────────────────

export interface AuthContextType {
  user: User | null

  token: string | null

  isLoading: boolean

  login: (
    email: string,
    password: string
  ) => Promise<void>

  signup: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>

  logout: () => void
}


// ─────────────────────────────────────────────
// PAGINATED RESPONSE
// ─────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]

  pagination: {
    total: number

    skip: number

    limit: number

    has_more: boolean
  }
}


// ─────────────────────────────────────────────
// DASHBOARD RESPONSE
// ─────────────────────────────────────────────

export interface DashboardResponse<T> {
  data: T
}
