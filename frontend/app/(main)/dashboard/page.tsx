
"use client";

import { useEffect, useState } from "react";

import {
  Activity,
  RefreshCcw,
} from "lucide-react";

import { toast } from "sonner";

import StatsCards from "@/components/dashboard/StatsCards";
import ConfidenceChart from "@/components/dashboard/ConfidenceChart";
import QueryActivity from "@/components/dashboard/QueryActivity";
import ClaimDistribution from "@/components/dashboard/ClaimDistribution";
import RecentQueries from "@/components/dashboard/RecentQueries";

import {
  getDashboardStats,
  getConfidenceTrend,
  getQueryActivity,
  getClaimDistribution,
  getRecentQueries,
} from "@/lib/api";

import type {
  DashboardStats,
  TrendPoint,
  ActivityPoint,
  DistributionSlice,
  Query,
} from "@/lib/types";

export default function DashboardPage() {

  // STATE
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState<DashboardStats>();
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [activity, setActivity] = useState<ActivityPoint[]>([]);
  const [distribution, setDistribution] = useState<DistributionSlice[]>([]);
  const [recent, setRecent] = useState<Query[]>([]);

  // FETCH DASHBOARD DATA
  const fetchDashboardData = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [
        statsData,
        trendsData,
        activityData,
        distributionData,
        recentData,
      ] = await Promise.all([
        getDashboardStats(),
        getConfidenceTrend(30),
        getQueryActivity(30),
        getClaimDistribution(),
        getRecentQueries(5),
      ]);

      setStats(statsData);
      setTrends(trendsData);
      setActivity(activityData);
      setDistribution(distributionData);
      setRecent(recentData);

    } catch (error) {
      console.error("Dashboard error:", error);
      toast.error("Failed to load dashboard data");

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // INITIAL LOAD
  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <main className="min-h-screen bg-background">

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">

        {/* HEADER */}
        <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Activity className="h-5 w-5" />
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-widest text-primary">
                Analytics
              </p>

              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Dashboard
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                AI verification analytics and activity overview
              </p>
            </div>

          </div>

          {/* REFRESH BUTTON */}
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            aria-label="Refresh dashboard data"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCcw
              className={`h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

        </header>

        {/* STATISTICS */}
        <section aria-label="Dashboard statistics">
          <StatsCards
            stats={stats}
            loading={loading}
          />
        </section>

        {/* VERIFICATION ANALYTICS */}
        <section
          aria-label="Verification analytics"
          className="space-y-4"
        >

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Verification Analytics
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Confidence trends and query activity over the last 30 days.
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">

            <div className="min-w-0 xl:col-span-2">
              <ConfidenceChart
                data={trends}
                loading={loading}
              />
            </div>

            <div className="min-w-0">
              <QueryActivity
                data={activity}
                loading={loading}
              />
            </div>

          </div>
        </section>

        {/* CLAIMS AND RECENT ACTIVITY */}
        <section
          aria-label="Claims and recent queries"
          className="space-y-4"
        >

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Verification Activity
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Claim distribution and your latest verification queries.
            </p>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">

            <div className="min-w-0">
              <ClaimDistribution
                data={distribution}
                loading={loading}
              />
            </div>

            <div className="min-w-0">
              <RecentQueries
                queries={recent}
                loading={loading}
              />
            </div>

          </div>
        </section>

      </div>
    </main>
  );
}
