
"use client";

import Link from "next/link";

import {
  ChevronRight,
  Clock3,
  MessageSquare,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Query {
  id: number;
  question: string;
  confidence: number;
  created_at: string;
}

interface RecentQueriesProps {
  queries?: Query[];
  loading?: boolean;
}

export default function RecentQueries({
  queries = [],
  loading = false,
}: RecentQueriesProps) {

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getConfidenceBadgeColor = (confidence: number) => {
    if (confidence >= 80) {
      return "border-[#78A995]/30 bg-[#78A995]/10 text-[#78A995]";
    }

    if (confidence >= 60) {
      return "border-[#C5A96C]/30 bg-[#C5A96C]/10 text-[#C5A96C]";
    }

    return "border-[#C77D78]/30 bg-[#C77D78]/10 text-[#C77D78]";
  };

  // LOADING STATE
  if (loading) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="h-5 w-40 animate-pulse rounded bg-secondary" />
            <div className="mt-2 h-3 w-56 animate-pulse rounded bg-secondary" />
          </div>

          <div className="h-4 w-16 animate-pulse rounded bg-secondary" />
        </div>

        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-xl bg-secondary/60"
            />
          ))}
        </div>
      </Card>
    );
  }

  // MAIN UI
  return (
    <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

      {/* HEADER */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Recent Queries
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Latest AI verification activity
          </p>
        </div>

        <Link
          href="/history"
          className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-[#78A995]"
        >
          View all
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* QUERY LIST */}
      {queries.length > 0 ? (
        <div className="space-y-3">
          {queries.map((query) => (
            <Link
              key={query.id}
              href={`/history?id=${query.id}`}
              className="group block rounded-xl border border-border bg-secondary/30 p-4 transition-all duration-200 hover:border-primary/40 hover:bg-secondary/60"
            >
              <div className="flex items-start justify-between gap-4">

                {/* LEFT */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-3">

                    <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
                      <MessageSquare className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">

                      {/* QUESTION */}
                      <p className="line-clamp-2 text-sm font-medium leading-relaxed text-foreground transition-colors group-hover:text-primary">
                        {query.question}
                      </p>

                      {/* META */}
                      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock3 className="h-3.5 w-3.5" />

                        <span>
                          {formatDate(query.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CONFIDENCE */}
                <Badge
                  variant="outline"
                  className={`whitespace-nowrap font-semibold ${getConfidenceBadgeColor(
                    query.confidence
                  )}`}
                >
                  {query.confidence}%
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      ) : (

        /* EMPTY STATE */
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center">

          <div className="mb-4 rounded-full bg-secondary p-4 text-muted-foreground">
            <MessageSquare className="h-6 w-6" />
          </div>

          <h3 className="text-sm font-medium text-foreground">
            No queries yet
          </h3>

          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Start chatting with VeriGen AI to view your verification history here.
          </p>

          <Link
            href="/chat"
            className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            Start Chatting
          </Link>
        </div>
      )}
    </Card>
  );
}
