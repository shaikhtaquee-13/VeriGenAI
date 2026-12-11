
"use client";

import {
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  type TooltipProps,
} from "recharts";

// TYPES
export interface PieSlice {
  name: string;
  value: number;
  pct?: number;
}

interface PieChartProps {
  data: PieSlice[];
  colors?: string[];
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showLegend?: boolean;
  showCenterTotal?: boolean;
}

// DEFAULT COLORS
const DEFAULT_COLORS = [
  "#78A995",
  "#C5A96C",
  "#C77D78",
];

// CUSTOM TOOLTIP
function CustomTooltip({
  active,
  payload,
}: TooltipProps<number, string>) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0];

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 text-card-foreground shadow-xl">
      <div className="flex items-center gap-2">
        <div
          className="h-2.5 w-2.5 rounded-full"
          style={{
            backgroundColor: item.payload.fill,
          }}
        />

        <p
          className="text-sm font-semibold"
          style={{
            color: item.payload.fill,
          }}
        >
          {item.name}
        </p>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {item.value} claims

        {item.payload.pct !== undefined && (
          <>
            {" "}
            • {item.payload.pct}%
          </>
        )}
      </p>
    </div>
  );
}

// CUSTOM LABEL
function CustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  pct,
}: {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  pct: number;
}) {
  // Hide tiny labels
  if (pct < 0.05) {
    return null;
  }

  const RADIAN = Math.PI / 180;

  const radius =
    innerRadius +
    (outerRadius - innerRadius) * 0.55;

  const x =
    cx +
    radius * Math.cos(-midAngle * RADIAN);

  const y =
    cy +
    radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#E8E9E6"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={700}
    >
      {`${pct.toFixed(1)}%`}
    </text>
  );
}

export default function PieChart({
  data,
  colors = DEFAULT_COLORS,
  height = 300,
  innerRadius = 70,
  outerRadius = 105,
  showLegend = true,
  showCenterTotal = true,
}: PieChartProps) {
  // TOTAL
  const total = data.reduce(
    (sum, item) => sum + item.value,
    0
  );

  // EMPTY STATE
  if (!data.length || total === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        No chart data available
      </div>
    );
  }

  // MAIN CHART
  return (
    <ResponsiveContainer
      width="100%"
      height={height}
    >
      <RechartsPieChart>
        {/* DONUT CHART */}
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={4}
          dataKey="value"
          labelLine={false}
          isAnimationActive
          animationDuration={700}
          label={(props) => (
            <CustomLabel
              {...props}
              pct={props.pct ?? 0}
            />
          )}
        >
          {data.map((_, index) => (
            <Cell
              key={`slice-${index}`}
              fill={colors[index % colors.length]}
              stroke="transparent"
            />
          ))}
        </Pie>

        {/* CENTER TOTAL */}
        {showCenterTotal && (
          <>
            <text
              x="50%"
              y="47%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-foreground text-2xl font-bold"
            >
              {total}
            </text>

            <text
              x="50%"
              y="57%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-muted-foreground text-xs"
            >
              Total Claims
            </text>
          </>
        )}

        {/* TOOLTIP */}
        <Tooltip
          content={<CustomTooltip />}
        />

        {/* LEGEND */}
        {showLegend && (
          <Legend
            verticalAlign="bottom"
            align="center"
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">
                {value}
              </span>
            )}
          />
        )}
      </RechartsPieChart>
    </ResponsiveContainer>
  );
}
