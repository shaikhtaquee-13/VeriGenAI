
"use client";

import { Card } from "@/components/ui/card";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  type TooltipProps,
} from "recharts";

import type { ActivityPoint } from "@/lib/types";

interface QueryActivityProps {
  data?: ActivityPoint[] | null;
  loading?: boolean;
}

// CUSTOM TOOLTIP
function CustomTooltip({
  active,
  payload,
  label,
}: TooltipProps<number, string>) {

  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-xl">

      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold text-primary">
        {payload[0].value} queries
      </p>

    </div>
  );
}

export default function QueryActivity({
  data = [],
  loading = false,
}: QueryActivityProps) {

  // SAFETY
  const safeData = Array.isArray(data) ? data : [];

  // TOTAL QUERIES
  const totalQueries = safeData.reduce(
    (sum, item) => sum + (item.queries ?? 0),
    0
  );

  // PEAK DAY
  const peakDay =
    safeData.length > 0
      ? safeData.reduce((max, item) =>
          item.queries > max.queries ? item : max
        )
      : null;

  // LOADING STATE
  if (loading) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <div className="h-5 w-40 animate-pulse rounded bg-secondary" />
          <div className="mt-2 h-3 w-56 animate-pulse rounded bg-secondary" />
        </div>

        <div className="h-[260px] animate-pulse rounded-xl bg-secondary/60" />

      </Card>
    );
  }

  // EMPTY STATE
  if (safeData.length === 0) {
    return (
      <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Query Activity
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Queries submitted over time
          </p>
        </div>

        <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          No activity data available
        </div>

      </Card>
    );
  }

  // MAIN UI
  return (
    <Card className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">

      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Query Activity
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Daily AI verification activity
          </p>
        </div>

        {/* QUICK STATS */}
        <div className="flex gap-3">

          <div className="rounded-xl border border-border bg-secondary/50 px-4 py-2">
            <p className="text-xs text-muted-foreground">
              Total
            </p>

            <p className="text-lg font-bold text-primary">
              {totalQueries}
            </p>
          </div>

          {peakDay && (
            <div className="rounded-xl border border-border bg-secondary/50 px-4 py-2">
              <p className="text-xs text-muted-foreground">
                Peak Day
              </p>

              <p className="text-lg font-bold text-[#78A995]">
                {peakDay.queries}
              </p>
            </div>
          )}

        </div>
      </div>

      {/* CHART */}
      <ResponsiveContainer width="100%" height={260}>
        <BarChart
          data={safeData}
          margin={{
            top: 10,
            right: 10,
            left: -25,
            bottom: 0,
          }}
        >

          {/* GRADIENT */}
          <defs>
            <linearGradient
              id="queryBarGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#A7B7B1"
                stopOpacity={0.95}
              />

              <stop
                offset="100%"
                stopColor="#547A6C"
                stopOpacity={0.55}
              />
            </linearGradient>
          </defs>

          {/* GRID */}
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#343B3B"
            vertical={false}
          />

          {/* X AXIS */}
          <XAxis
            dataKey="day"
            tick={{
              fontSize: 11,
              fill: "#A6AAA8",
            }}
            axisLine={false}
            tickLine={false}
          />

          {/* Y AXIS */}
          <YAxis
            tick={{
              fontSize: 11,
              fill: "#A6AAA8",
            }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />

          {/* TOOLTIP */}
          <Tooltip
            content={<CustomTooltip />}
            cursor={{
              fill: "rgba(167,183,177,0.06)",
            }}
          />

          {/* BARS */}
          <Bar
            dataKey="queries"
            fill="url(#queryBarGradient)"
            radius={[6, 6, 0, 0]}
            maxBarSize={42}
          />

        </BarChart>
      </ResponsiveContainer>

    </Card>
  );
}
