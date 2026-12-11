
"use client";

import { useState } from "react";

import {
  ChevronDown,
  ChevronUp,
  Trash2,
  Copy,
  Check,
  Clock3,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  ExternalLink,
} from "lucide-react";

import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// TYPES

type QueryIntent = "verification" | "explanation" | "both";

interface HistorySource {
  title: string;
  relevance?: number;
}

interface HistoryQuery {
  id: number;
  question: string;
  answer: string;
  confidence: number;
  intent?: QueryIntent;
  verified_claims: string[];
  weak_claims: string[];
  unverified_claims: string[];
  sources: (string | HistorySource)[];
  response_time: number;
  created_at: string;
}

interface HistoryListProps {
  queries?: HistoryQuery[];
  loading?: boolean;
  onDelete?: (id: number) => void;
  total?: number;
  hasMore?: boolean;
  onLoadMore?: () => void;
}

export default function HistoryList({
  queries = [],
  loading = false,
  onDelete,
  total = 0,
  hasMore = false,
  onLoadMore,
}: HistoryListProps) {
  // STATE

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  // FORMAT DATE

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // FORMAT RESPONSE TIME
  // Backend stores response_time in seconds.

  const formatResponseTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "N/A";
    }

    if (seconds >= 1) {
      return `${seconds.toFixed(2)} s`;
    }

    return `${(seconds * 1000).toFixed(0)} ms`;
  };

  // CONFIDENCE COLOR

  const getConfidenceBadgeColor = (confidence: number) => {
    if (confidence >= 80) {
      return "border-[#78A995]/30 bg-[#78A995]/10 text-[#78A995]";
    }

    if (confidence >= 60) {
      return "border-[#C5A96C]/30 bg-[#C5A96C]/10 text-[#C5A96C]";
    }

    return "border-[#C77D78]/30 bg-[#C77D78]/10 text-[#C77D78]";
  };

  // COPY

  const copyToClipboard = async (text: string, id: number) => {
    try {
      await navigator.clipboard.writeText(text);

      setCopied(id);

      toast.success("Copied to clipboard");

      setTimeout(() => {
        setCopied(null);
      }, 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  // DELETE

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this query?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `/api/v1/history/${id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error();
      }

      toast.success("Query deleted");

      onDelete?.(id);
    } catch {
      toast.error("Failed to delete query");
    }
  };

  // LOADING

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((item) => (
          <Card
            key={item}
            className="animate-pulse border-border bg-card p-6"
          >
            <div className="h-5 w-3/4 rounded bg-secondary" />

            <div className="mt-4 h-3 w-1/3 rounded bg-secondary" />
          </Card>
        ))}
      </div>
    );
  }

  // EMPTY STATE

  if (!queries.length) {
    return (
      <Card className="border-border bg-card p-16 text-center text-card-foreground">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <Clock3 className="h-7 w-7" />
        </div>

        <h3 className="mt-5 text-lg font-semibold text-foreground">
          No query history
        </h3>

        <p className="mt-2 text-sm text-muted-foreground">
          Your previous AI queries will appear here.
        </p>
      </Card>
    );
  }

  // MAIN UI

  return (
    <div className="space-y-4">
      {queries.map((query) => {
        const expanded = expandedId === query.id;

        // Explanation-only queries are not verification results.
        const isExplanation = query.intent === "explanation";

        return (
          <Card
            key={query.id}
            className="overflow-hidden border-border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:border-primary/40"
          >
            {/* HEADER */}

            <button
              onClick={() =>
                setExpandedId(expanded ? null : query.id)
              }
              className="w-full p-6 text-left transition-colors hover:bg-secondary/50"
            >
              <div className="flex items-start justify-between gap-4">
                {/* LEFT */}

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base font-semibold leading-relaxed text-foreground">
                    {query.question}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" />

                      <span>
                        {formatDate(query.created_at)}
                      </span>
                    </div>

                    <span>•</span>

                    <span>
                      {formatResponseTime(query.response_time)}
                    </span>
                  </div>
                </div>

                {/* RIGHT */}

                <div className="flex items-center gap-3">
                  {isExplanation ? (
                    <Badge
                      variant="outline"
                      className="border-border bg-secondary/50 text-muted-foreground"
                    >
                      N/A
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className={`font-semibold ${getConfidenceBadgeColor(
                        query.confidence
                      )}`}
                    >
                      {query.confidence}%
                    </Badge>
                  )}

                  {expanded ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </div>
            </button>

            {/* EXPANDED */}

            {expanded && (
              <div className="space-y-6 border-t border-border bg-secondary/20 p-6">
                {/* RESPONSE TYPE */}

                {query.intent && (
                  <div>
                    <Badge
                      variant="outline"
                      className="border-border bg-background text-muted-foreground"
                    >
                      {query.intent === "explanation"
                        ? "Explanation"
                        : query.intent === "verification"
                          ? "Verification"
                          : "Explanation + Verification"}
                    </Badge>

                    {isExplanation && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        This response was generated for explanation.
                        No factual claim verification was performed.
                      </p>
                    )}
                  </div>
                )}

                {/* ANSWER */}

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-foreground">
                      Generated Answer
                    </h4>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        copyToClipboard(query.answer, query.id)
                      }
                      className="h-8 w-8 p-0 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      {copied === query.id ? (
                        <Check className="h-4 w-4 text-[#78A995]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <div className="rounded-xl border border-border bg-background p-4">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {query.answer}
                    </p>
                  </div>
                </div>

                {/* CLAIMS */}

                {!isExplanation && (
                  <div className="grid gap-4 lg:grid-cols-3">
                    {/* VERIFIED */}

                    {query.verified_claims?.length > 0 && (
                      <div className="rounded-xl border border-[#78A995]/20 bg-[#78A995]/5 p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[#78A995]" />

                          <h4 className="text-sm font-semibold text-[#78A995]">
                            Verified ({query.verified_claims.length})
                          </h4>
                        </div>

                        <ul className="space-y-2">
                          {query.verified_claims.map((claim, index) => (
                            <li
                              key={index}
                              className="text-xs leading-relaxed text-foreground"
                            >
                              • {claim}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* WEAK */}

                    {query.weak_claims?.length > 0 && (
                      <div className="rounded-xl border border-[#C5A96C]/20 bg-[#C5A96C]/5 p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <ShieldAlert className="h-4 w-4 text-[#C5A96C]" />

                          <h4 className="text-sm font-semibold text-[#C5A96C]">
                            Weak ({query.weak_claims.length})
                          </h4>
                        </div>

                        <ul className="space-y-2">
                          {query.weak_claims.map((claim, index) => (
                            <li
                              key={index}
                              className="text-xs leading-relaxed text-foreground"
                            >
                              • {claim}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* UNVERIFIED */}

                    {query.unverified_claims?.length > 0 && (
                      <div className="rounded-xl border border-[#C77D78]/20 bg-[#C77D78]/5 p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <ShieldX className="h-4 w-4 text-[#C77D78]" />

                          <h4 className="text-sm font-semibold text-[#C77D78]">
                            Unverified ({query.unverified_claims.length})
                          </h4>
                        </div>

                        <ul className="space-y-2">
                          {query.unverified_claims.map((claim, index) => (
                            <li
                              key={index}
                              className="text-xs leading-relaxed text-foreground"
                            >
                              • {claim}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {!query.verified_claims?.length &&
                      !query.weak_claims?.length &&
                      !query.unverified_claims?.length && (
                        <p className="col-span-full rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
                          No claims available.
                        </p>
                      )}
                  </div>
                )}

                {/* SOURCES */}

                <div>
                  <h4 className="mb-3 text-sm font-semibold text-foreground">
                    Sources
                  </h4>

                  {query.sources?.length > 0 ? (
                    <div className="space-y-2">
                      {query.sources.map((source, index) => {
                        const sourceTitle =
                          typeof source === "string"
                            ? source
                            : source.title;

                        const relevance =
                          typeof source === "string"
                            ? null
                            : source.relevance;

                        return (
                          <div
                            key={index}
                            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-xs text-primary"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />

                              <span className="break-all">
                                {sourceTitle}
                              </span>
                            </div>

                            {typeof relevance === "number" && (
                              <span className="shrink-0 text-muted-foreground">
                                {(relevance * 100).toFixed(1)}%
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
                      No sources available.
                    </p>
                  )}
                </div>

                {/* FOOTER */}

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    Query ID: #{query.id}
                  </p>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(query.id)}
                    className="gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {/* LOAD MORE */}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button
            onClick={onLoadMore}
            variant="outline"
            className="border-border bg-card text-foreground hover:border-primary/40 hover:bg-secondary"
          >
            Load More
          </Button>
        </div>
      )}

      {/* TOTAL */}

      {total > 0 && (
        <p className="pt-4 text-center text-xs text-muted-foreground">
          Showing {queries.length} of {total} queries
        </p>
      )}
    </div>
  );
}
