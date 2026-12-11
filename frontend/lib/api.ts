
"use client";

import axios, {
  AxiosError,
  AxiosRequestConfig,
} from "axios";

import type {
  User,
  AuthResponse,
  APIResponse,
  Query,
  DashboardStats,
  HistoryResponse,
  TrendPoint,
  ActivityPoint,
  DistributionSlice,
} from "./types";

// ─────────────────────────────────────────────────────────────
// API CONFIG
// ─────────────────────────────────────────────────────────────

export const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

export const API_PREFIX = "/api/v1";

const API = axios.create({
  baseURL: BASE_URL,

  // Required for cookie-based authentication
  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },

  timeout: 120000,
});

// ─────────────────────────────────────────────────────────────
// REQUEST INTERCEPTOR
// ─────────────────────────────────────────────────────────────

API.interceptors.request.use(
  (config) => {
    // Keep existing token support for compatibility.
    // Cookie authentication is handled by withCredentials.

    if (
      typeof window !== "undefined"
    ) {
      const token = localStorage.getItem("token");

      if (token && config.headers) {
        config.headers.Authorization =
          `Bearer ${token}`;
      }
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────
// RESPONSE INTERCEPTOR
// ─────────────────────────────────────────────────────────────

API.interceptors.response.use(
  (response) => response,

  (error: AxiosError<any>) => {
    console.error(
      "API Error:",
      error.response?.data ||
      error.message
    );

    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────
// ERROR HELPER
// ─────────────────────────────────────────────────────────────

function getErrorMessage(
  err: unknown,
  fallback = "Something went wrong"
): string {

  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.detail ||
      err.message ||
      fallback
    );
  }

  if (err instanceof Error) {
    return err.message;
  }

  return fallback;
}

// ─────────────────────────────────────────────────────────────
// GENERIC API CALL
// ─────────────────────────────────────────────────────────────

export async function apiCall<T>(
  endpoint: string,
  options: AxiosRequestConfig = {}
): Promise<T> {

  try {
    const response = await API({
      url: endpoint,
      ...options,
    });

    return response.data;

  } catch (err) {
    console.error(
      "API call failed:",
      err
    );

    throw new Error(
      getErrorMessage(
        err,
        "API request failed"
      )
    );
  }
}

// ─────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────

function extractAuth(
  res: any
): { token: string | null; user: any } {

  const token =
    res?.token ??
    res?.access_token ??
    res?.data?.token ??
    res?.data?.access_token ??
    null;

  const user =
    res?.user ??
    res?.data?.user ??
    (
      res?.user_id || res?.id || res?.email
        ? {
            id: res.user_id ?? res.id,
            user_id: res.user_id ?? res.id,
            email: res.email,
          }
        : null
    );

  return { token, user };
}

function saveAuth(res: any): void {

  if (typeof window === "undefined") return;

  const { token, user } = extractAuth(res);

  // Remove stale authentication data
  localStorage.removeItem("auth_token");
  localStorage.removeItem("auth_user");

  if (token) {
    localStorage.setItem("token", token);
    localStorage.setItem("auth_token", token);
  } else {
    // Cookie authentication does not require a JWT.
    localStorage.removeItem("token");
  }

  if (user) {
    localStorage.setItem(
      "user",
      JSON.stringify(user)
    );

    localStorage.setItem(
      "auth_user",
      JSON.stringify(user)
    );
  }
}

// ─────────────────────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────────────────────

export async function login(
  email: string,
  password: string
): Promise<AuthResponse> {

  try {
    const res = await apiCall<AuthResponse>(
      `${API_PREFIX}/login`,
      {
        method: "POST",
        data: { email, password },
      }
    );

    // Backend sets the HttpOnly session cookie.
    saveAuth(res);

    return res;

  } catch (err) {
    console.error("Login error:", err);

    throw new Error(
      getErrorMessage(err, "Login failed")
    );
  }
}

// ─────────────────────────────────────────────────────────────
// SIGNUP
// ─────────────────────────────────────────────────────────────

export async function signup(
  email: string,
  password: string
): Promise<AuthResponse> {

  try {
    const res = await apiCall<AuthResponse>(
      `${API_PREFIX}/signup`,
      {
        method: "POST",
        data: { email, password },
      }
    );

    // Backend automatically creates a session.
    saveAuth(res);

    return res;

  } catch (err) {
    console.error("Signup error:", err);

    throw new Error(
      getErrorMessage(err, "Signup failed")
    );
  }
}

// ─────────────────────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────────────────────

export async function logout(): Promise<void> {

  try {
    // Delete the session from the backend.
    await apiCall(
      `${API_PREFIX}/logout`,
      {
        method: "POST",
      }
    );

  } catch (err) {
    console.error("Logout API error:", err);

  } finally {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
    }
  }
}

// ─────────────────────────────────────────────────────────────
// AI / CHAT
// ─────────────────────────────────────────────────────────────

export async function submitQuery(
  question: string
): Promise<APIResponse> {

  try {
    if (!question.trim()) {
      throw new Error(
        "Question cannot be empty"
      );
    }

    const res = await apiCall<any>(
      `${API_PREFIX}/ask`,
      {
        method: "POST",
        data: {
          question: question.trim(),
        },
      }
    );

    return {
      answer: res?.answer || "",

      confidence:
        typeof res?.confidence === "number"
          ? res.confidence
          : 0,

      reason: res?.reason || "",

      claims: Array.isArray(res?.claims)
        ? res.claims
        : [],

      sources: Array.isArray(res?.sources)
        ? res.sources
        : [],
    };

  } catch (err) {
    console.error(
      "AI query error:",
      err
    );

    throw new Error(
      getErrorMessage(
        err,
        "Failed to get AI response"
      )
    );
  }
}

// ─────────────────────────────────────────────────────────────
// SAVE QUERY
// ─────────────────────────────────────────────────────────────

interface SaveQueryPayload {
  id?: string;
  question: string;
  response: APIResponse;
  createdAt?: Date;
}

export async function saveQuery(
  payload: SaveQueryPayload
): Promise<void> {

  try {
    await apiCall(
      `${API_PREFIX}/history`,
      {
        method: "POST",

        data: {
          question: payload.question,

          answer: payload.response.answer,

          confidence: payload.response.confidence,

          reason: payload.response.reason,

          claims: Array.isArray(
            payload.response.claims
          )
            ? payload.response.claims
            : [],

          sources: Array.isArray(
            payload.response.sources
          )
            ? payload.response.sources
            : [],

          created_at:
            payload.createdAt?.toISOString(),
        },
      }
    );

  } catch (err) {
    console.error(
      "Save query error:",
      err
    );
  }
}

// ─────────────────────────────────────────────────────────────
// PLAYGROUND
// ─────────────────────────────────────────────────────────────

export async function runPlayground(
  question: string
): Promise<APIResponse> {

  try {
    return await apiCall<APIResponse>(
      `${API_PREFIX}/playground`,
      {
        method: "POST",
        data: {
          question,
        },
      }
    );

  } catch (err) {
    console.error(
      "Playground error:",
      err
    );

    throw new Error(
      getErrorMessage(
        err,
        "Playground request failed"
      )
    );
  }
}

// ─────────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {

  const res = await apiCall<any>(
    `${API_PREFIX}/dashboard/stats`
  );

  // Backend returns { status, data: {...} }
  return res?.data ?? res;
}

export async function getConfidenceTrend(
  days = 14
): Promise<TrendPoint[]> {

  const res = await apiCall<any>(
    `${API_PREFIX}/dashboard/trends?days=${days}`
  );

  const data = res?.data ?? res;

  return Array.isArray(data)
    ? data
    : [];
}

export async function getQueryActivity(
  days = 7
): Promise<ActivityPoint[]> {

  const res = await apiCall<any>(
    `${API_PREFIX}/dashboard/activity?days=${days}`
  );

  const data = res?.data ?? res;

  return Array.isArray(data)
    ? data
    : [];
}

export async function getClaimDistribution(): Promise<DistributionSlice[]> {

  const res = await apiCall<any>(
    `${API_PREFIX}/dashboard/distribution`
  );

  const data = res?.data ?? res;

  return Array.isArray(data)
    ? data
    : [];
}

export async function getRecentQueries(
  limit = 5
): Promise<Query[]> {

  const res = await apiCall<any>(
    `${API_PREFIX}/dashboard/recent?limit=${limit}`
  );

  const data = res?.data ?? res;

  return Array.isArray(data)
    ? data
    : [];
}

// ─────────────────────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────────────────────

export async function getHistory(
  page = 1,
  limit = 20,
  search = "",
  sortBy = "created_at",
  order = "desc"
): Promise<HistoryResponse> {

  try {
    // Backend uses skip/limit, not page.
    const skip = (page - 1) * limit;

    const params = new URLSearchParams({
      skip: String(skip),
      limit: String(limit),
      sort_by: sortBy,
      order,
    });

    if (search.trim()) {
      params.append(
        "search",
        search
      );
    }

    const res = await apiCall<any>(
      `${API_PREFIX}/history?${params.toString()}`
    );

    // Backend returns { data: [...], pagination: { total } }
    const total =
      typeof res?.pagination?.total === "number"
        ? res.pagination.total
        : 0;

    const pages = Math.ceil(
      total / limit
    );

    return {
      items: Array.isArray(res?.data)
        ? res.data
        : [],

      total,
      page,
      limit,
      pages,
    };

  } catch (err) {
    console.error(
      "History fetch error:",
      err
    );

    throw new Error(
      getErrorMessage(
        err,
        "Failed to fetch history"
      )
    );
  }
}

export async function deleteHistoryItem(
  id: number
): Promise<void> {

  await apiCall(
    `${API_PREFIX}/history/${id}`,
    {
      method: "DELETE",
    }
  );
}

// ─────────────────────────────────────────────────────────────
// QUERY HELPERS
// ─────────────────────────────────────────────────────────────

export async function getQueryById(
  id: number
): Promise<Query | null> {

  try {
    const history = await getHistory(
      1,
      100
    );

    return (
      history.items.find(
        (q) => q.id === id
      ) || null
    );

  } catch (err) {
    console.error(
      "Get query error:",
      err
    );

    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// EXPORT DEFAULT
// ─────────────────────────────────────────────────────────────

export default API;
