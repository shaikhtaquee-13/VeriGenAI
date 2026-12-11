
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Download,
  Search,
  SlidersHorizontal,
  Trash2,
  History,
  RefreshCcw,
} from "lucide-react";

import { toast } from "sonner";

import HistoryList from "@/components/history/HistoryList";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

interface HistoryQuery {
  id: number;
  question: string;
  answer: string;
  confidence: number;
  verified_claims: string[];
  weak_claims: string[];
  unverified_claims: string[];
  sources: string[];
  response_time: number;
  created_at: string;
}

interface HistoryResponse {
  total: number;
  page: number;
  limit: number;
  pages: number;
  items: HistoryQuery[];
}

export default function HistoryPage() {
  // STATE
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [queries, setQueries] = useState<HistoryQuery[]>([]);
  const [search, setSearch] = useState("");
  const [skip, setSkip] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");

  const limit = 20;

  // FETCH HISTORY
  const fetchHistory = async (
    skipValue = 0,
    refresh = false
  ) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await fetch(
        `${API_BASE}/api/v1/history?skip=${skipValue}&limit=${limit}&sort_by=${sortBy}&order=${sortOrder}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        console.error(
          "History API Error:",
          response.status,
          response.statusText
        );

        throw new Error("Failed to fetch history");
      }

      const raw = await response.json();

      const items = Array.isArray(raw?.data)
        ? raw.data
        : [];

      const totalCount = raw?.pagination?.total ?? 0;
      const hasMorePages = raw?.pagination?.has_more ?? false;

      if (skipValue === 0) {
        setQueries(items);
      } else {
        setQueries((prev) => [
          ...prev,
          ...items,
        ]);
      }

      setTotal(totalCount);
      setHasMore(hasMorePages);
    } catch (error) {
      console.error("History fetch error:", error);
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // INITIAL LOAD
  useEffect(() => {
    setSkip(0);
    fetchHistory(0);
  }, [sortBy, sortOrder]);

  // FILTERED RESULTS
  const filteredQueries = useMemo(() => {
    if (!search.trim()) {
      return queries;
    }

    return queries.filter(
      (query) =>
        query.question
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        query.answer
          ?.toLowerCase()
          .includes(search.toLowerCase())
    );
  }, [queries, search]);

  // LOAD MORE
  const handleLoadMore = () => {
    const nextSkip = skip + limit;

    setSkip(nextSkip);
    fetchHistory(nextSkip);
  };

  // DELETE ONE
  const handleDelete = (id: number) => {
    setQueries((prev) =>
      prev.filter((q) => q.id !== id)
    );

    setTotal((prev) =>
      Math.max(prev - 1, 0)
    );

    toast.success("Query deleted");
  };

  // DELETE ALL
  const handleDeleteAll = async () => {
    const confirmed = window.confirm(
      "Delete all query history? This action cannot be undone."
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE}/api/v1/history`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error();
      }

      setQueries([]);
      setTotal(0);
      setHasMore(false);

      toast.success("History cleared successfully");
    } catch {
      toast.error("Failed to clear history");
    }
  };

  // EXPORT
  const handleExport = () => {
    try {
      const exportData = {
        exported_at: new Date().toISOString(),
        total_queries: filteredQueries.length,
        queries: filteredQueries,
      };

      const blob = new Blob(
        [
          JSON.stringify(exportData, null, 2),
        ],
        {
          type: "application/json",
        }
      );

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `verigen-history-${Date.now()}.json`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      toast.success("History exported successfully");
    } catch {
      toast.error("Export failed");
    }
  };

  // MAIN UI
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">

        {/* HEADER */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <History className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Query History
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                View, manage, and export all AI verification queries
              </p>
            </div>
          </div>

          {/* REFRESH */}
          <Button
            variant="outline"
            onClick={() => fetchHistory(0, true)}
            disabled={refreshing}
            className="gap-2 border-border bg-card text-foreground hover:border-primary/40 hover:bg-secondary"
          >
            <RefreshCcw
              className={`h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        {/* CONTROLS */}
        <div className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            {/* SEARCH */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                placeholder="Search questions or answers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border-border bg-background pl-10 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/20"
              />
            </div>

            {/* FILTERS */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary"
              >
                <option value="created_at">Date</option>
                <option value="confidence">Confidence</option>
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>

          {/* ACTIONS */}
          {total > 0 && (
            <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {filteredQueries.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">
                  {total}
                </span>{" "}
                queries
              </p>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  className="gap-2 border-border bg-background text-foreground hover:border-primary/40 hover:bg-secondary"
                >
                  <Download className="h-4 w-4" />
                  Export
                </Button>

                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDeleteAll}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear All
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* HISTORY LIST */}
        <HistoryList
          queries={filteredQueries}
          loading={loading}
          total={total}
          hasMore={hasMore && !search.trim()}
          onLoadMore={handleLoadMore}
          onDelete={handleDelete}
        />
      </div>
    </main>
  );
}
