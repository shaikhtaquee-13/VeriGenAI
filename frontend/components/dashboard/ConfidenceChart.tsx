
"use client";

import { Card } from "@/components/ui/card";
import LineChart from "@/components/charts/LineChart";

import type { TrendPoint } from "@/lib/types";

interface ConfidenceChartProps {
  data?: TrendPoint[] | null;
  loading?: boolean;
}

// LOADING SKELETON
function Skeleton() {
  return (
    <div className="h-[320px] w-full animate-pulse rounded-xl bg-secondary/60" />
  );
}

export default function ConfidenceChart({
  data = [],
  loading = false,
}: ConfidenceChartProps) {

  // SAFETY
  const safeData = Array.isArray(data) ? data : [];

  // SAFE CALCULATIONS
  const averageConfidence =
    safeData.length > 0
      ? Math.round(
          safeData.reduce(
            (sum, item) => sum + (item.confidence ?? 0),
            0
          ) / safeData.length
        )
      : 0;

  const latestConfidence =
    safeData.length > 0
      ? safeData[safeData.length - 1]?.confidence ?? 0
      : 0;

  const totalQueries = safeData.reduce(
    (sum, item) => sum + (item.queries ?? 0),
    0
  );

  // LOADING STATE
  if (loading) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <div className="h-5 w-52 animate-pulse rounded bg-secondary" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-secondary" />
        </div>

        <Skeleton />

      </Card>
    );
  }

  // EMPTY STATE
  if (safeData.length === 0) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Confidence Trend
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Daily verification confidence analytics
          </p>
        </div>

        <div className="flex h-[320px] items-center justify-center rounded-xl border border-dashed border-border bg-secondary/30 text-sm text-muted-foreground">
          No confidence data available yet
        </div>

      </Card>
    );
  }

  // MAIN UI
  return (
    <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-colors duration-300">

      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        {/* TITLE */}
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Confidence Trend
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Daily average confidence score over time
          </p>
        </div>

        {/* STATS */}
        <div className="flex flex-wrap gap-3">

          {/* AVERAGE */}
          <div className="rounded-xl border border-border bg-secondary/50 px-4 py-2">
            <p className="text-xs text-muted-foreground">
              Average
            </p>

            <p className="text-lg font-bold text-primary">
              {averageConfidence}%
            </p>
          </div>

          {/* LATEST */}
          <div className="rounded-xl border border-border bg-secondary/50 px-4 py-2">
            <p className="text-xs text-muted-foreground">
              Latest
            </p>

            <p className="text-lg font-bold text-[#78A995]">
              {latestConfidence}%
            </p>
          </div>

          {/* TOTAL */}
          <div className="rounded-xl border border-border bg-secondary/50 px-4 py-2">
            <p className="text-xs text-muted-foreground">
              Queries
            </p>

            <p className="text-lg font-bold text-foreground">
              {totalQueries}
            </p>
          </div>

        </div>
      </div>

      {/* CHART */}
      <LineChart
        data={safeData}
        xKey="date"
        yKey="confidence"
        color="#78A995"
        unit="%"
        label="Confidence"
        height={320}
      />

    </Card>
  );
}
