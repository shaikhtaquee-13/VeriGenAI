
"use client";

import PieChart from "@/components/charts/PieChart";
import { Card } from "@/components/ui/card";

import type { DistributionSlice } from "@/lib/types";

interface ClaimDistributionProps {
  data?: DistributionSlice[] | null;
  loading?: boolean;
}

// Chart colours matching the VeriGenAI theme
const COLORS = [
  "#78A995", // Sage green
  "#C5A96C", // Muted gold
  "#C77D78", // Muted red
];

const LABELS: Record<
  string,
  {
    dot: string;
    text: string;
  }
> = {
  Verified: {
    dot: "bg-[#78A995]",
    text: "text-[#78A995]",
  },

  Weak: {
    dot: "bg-[#C5A96C]",
    text: "text-[#C5A96C]",
  },

  Unverified: {
    dot: "bg-[#C77D78]",
    text: "text-[#C77D78]",
  },
};

export default function ClaimDistribution({
  data = [],
  loading = false,
}: ClaimDistributionProps) {

  // SAFETY
  const safeData = Array.isArray(data) ? data : [];

  // TOTAL CLAIMS
  const total = safeData.reduce(
    (sum, item) => sum + (item.value ?? 0),
    0
  );

  // LOADING STATE
  if (loading) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <div className="h-5 w-40 animate-pulse rounded bg-secondary" />

          <div className="mt-2 h-3 w-56 animate-pulse rounded bg-secondary" />
        </div>

        <div className="h-[320px] animate-pulse rounded-xl bg-secondary/60" />

      </Card>
    );
  }

  // EMPTY STATE
  if (total === 0) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Claims Distribution
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Breakdown of verified claim categories
          </p>
        </div>

        <div className="flex h-[320px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          No claims data available
        </div>

      </Card>
    );
  }

  // MAIN UI
  return (
    <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

      {/* HEADER */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-foreground">
          Claims Distribution
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Verification status breakdown across analysed claims
        </p>
      </div>

      {/* CHART */}
      <PieChart
        data={safeData}
        colors={COLORS}
        height={300}
        showLegend={false}
      />

      {/* STATS */}
      <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-3">

        {safeData.map((slice) => {

          const style = LABELS[slice.name] ?? {
            dot: "bg-muted-foreground",
            text: "text-muted-foreground",
          };

          return (
            <div
              key={slice.name}
              className="rounded-xl border border-border bg-secondary/50 p-4 text-center transition-colors hover:bg-accent/50"
            >

              <div className="mb-2 flex items-center justify-center gap-2">

                <span
                  className={`h-2.5 w-2.5 rounded-full ${style.dot}`}
                />

                <span className="text-sm text-muted-foreground">
                  {slice.name}
                </span>

              </div>

              <p className={`text-3xl font-bold ${style.text}`}>
                {slice.value}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {slice.pct ?? 0}%
              </p>

            </div>
          );
        })}

      </div>

    </Card>
  );
}
