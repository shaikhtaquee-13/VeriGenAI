
"use client";

import { useEffect, useState } from "react";

import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DashboardStats } from "@/lib/types";

interface StatCardProps {
  title: string;
  value: number;
  suffix?: string;
  icon: React.ReactNode;
  sub?: string;
  accent: "teal" | "sage" | "green" | "gold";
  loading?: boolean;
}

// Subtle count-up animation for numeric statistics
function useCountUp(value: number, loading: boolean) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (loading) {
      setDisplayValue(0);
      return;
    }

    const target = Number.isFinite(value) ? value : 0;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayValue(target);
      return;
    }

    let frameId = 0;
    let startTime: number | null = null;

    const duration = 650;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;

      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);

      setDisplayValue(target * easedProgress);

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        setDisplayValue(target);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frameId);
  }, [value, loading]);

  return displayValue;
}

function StatCard({
  title,
  value,
  suffix = "",
  icon,
  sub,
  accent,
  loading = false,
}: StatCardProps) {
  const animatedValue = useCountUp(value, loading);

  const accentStyles = {
    teal: {
      iconBg: "bg-[#547A6C]/10",
      iconText: "text-[#547A6C] dark:text-[#7FA99A]",
      border: "hover:border-[#547A6C]/30",
    },
    sage: {
      iconBg: "bg-[#A7B7B1]/15",
      iconText: "text-[#547A6C] dark:text-[#A7B7B1]",
      border: "hover:border-[#A7B7B1]/40",
    },
    green: {
      iconBg: "bg-[#78A995]/10",
      iconText: "text-[#78A995]",
      border: "hover:border-[#78A995]/35",
    },
    gold: {
      iconBg: "bg-[#C5A96C]/10",
      iconText: "text-[#C5A96C]",
      border: "hover:border-[#C5A96C]/35",
    },
  };

  const style = accentStyles[accent];

  const formattedValue = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 1,
  }).format(animatedValue);

  return (
    <Card
      className={`
        rounded-xl
        border border-border
        bg-card
        p-6
        text-card-foreground
        shadow-sm
        transition-[border-color,box-shadow,transform]
        duration-200
        hover:-translate-y-0.5
        hover:shadow-md
        ${style.border}
      `}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {title}
          </p>

          {loading ? (
            <div className="mt-4 h-10 w-24 animate-pulse rounded-md bg-secondary" />
          ) : (
            <h3
              className="mt-3 text-4xl font-semibold tracking-tight text-foreground tabular-nums"
              aria-label={`${title}: ${value}${suffix}`}
            >
              {formattedValue}
              {suffix}
            </h3>
          )}

          {sub && !loading && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {sub}
            </p>
          )}
        </div>

        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-lg
            ${style.iconBg}
            ${style.iconText}
          `}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

interface StatsCardsProps {
  stats?: DashboardStats;
  loading?: boolean;
}

export default function StatsCards({
  stats,
  loading = false,
}: StatsCardsProps) {
  const totalQueries = stats?.total_queries ?? 0;
  const avgConfidence = stats?.avg_confidence ?? 0;
  const totalVerified = stats?.total_verified ?? 0;
  const totalWeak = stats?.total_weak ?? 0;

  const cards: StatCardProps[] = [
    {
      title: "Total Queries",
      value: totalQueries,
      icon: <BarChart3 className="h-5 w-5" />,
      sub: "all-time verification requests",
      accent: "teal",
    },
    {
      title: "Avg Confidence",
      value: avgConfidence,
      suffix: "%",
      icon: <TrendingUp className="h-5 w-5" />,
      sub: "average AI reliability score",
      accent: "sage",
    },
    {
      title: "Verified Claims",
      value: totalVerified,
      icon: <CheckCircle2 className="h-5 w-5" />,
      sub: "strong evidence-backed claims",
      accent: "green",
    },
    {
      title: "Weak Claims",
      value: totalWeak,
      icon: <AlertTriangle className="h-5 w-5" />,
      sub: "uncertain or partially supported",
      accent: "gold",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <StatCard
          key={card.title}
          {...card}
          loading={loading}
        />
      ))}
    </div>
  );
}
