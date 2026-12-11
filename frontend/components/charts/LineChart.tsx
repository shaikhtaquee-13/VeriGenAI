
"use client";

import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  ComposedChart,
  type TooltipProps,
} from "recharts";

interface LineChartProps<T extends object = Record<string, string | number>> {
  data: T[];
  xKey: keyof T & string;
  yKey: keyof T & string;
  color?: string;
  height?: number;
  unit?: string;
  label?: string;
  showLegend?: boolean;
  smooth?: boolean;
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

      <p className="mb-2 text-xs text-muted-foreground">
        {label}
      </p>

      {payload.map((item) => (
        <div
          key={item.name}
          className="flex items-center gap-2"
        >
          <div
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: item.color,
            }}
          />

          <p
            className="text-sm font-semibold"
            style={{
              color: item.color,
            }}
          >
            {item.value}
            {item.unit ?? ""}
          </p>
        </div>
      ))}
    </div>
  );
}

export default function LineChart<T extends object = Record<string, string | number>>({
  data,
  xKey,
  yKey,
  color = "#A7B7B1",
  height = 300,
  unit = "",
  label,
  showLegend = false,
  smooth = true,
}: LineChartProps<T>) {

  return (
    <ResponsiveContainer
      width="100%"
      height={height}
    >
      <ComposedChart
        data={data as Record<string, string | number>[]}
        margin={{
          top: 10,
          right: 10,
          left: -20,
          bottom: 0,
        }}
      >

        {/* GRADIENT */}
        <defs>
          <linearGradient
            id="lineGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor={color}
              stopOpacity={0.25}
            />

            <stop
              offset="100%"
              stopColor={color}
              stopOpacity={0}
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
          dataKey={xKey}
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
          unit={unit}
        />

        {/* TOOLTIP */}
        <Tooltip
          content={<CustomTooltip />}
          cursor={{
            stroke: color,
            strokeOpacity: 0.15,
          }}
        />

        {/* LEGEND */}
        {showLegend && (
          <Legend
            wrapperStyle={{
              fontSize: "12px",
              color: "#A6AAA8",
            }}
          />
        )}

        {/* AREA GLOW */}
        <Area
          type={smooth ? "monotone" : "linear"}
          dataKey={yKey}
          stroke="none"
          fill="url(#lineGradient)"
        />

        {/* MAIN LINE */}
        <Line
          type={smooth ? "monotone" : "linear"}
          dataKey={yKey}
          name={label ?? yKey}
          stroke={color}
          strokeWidth={3}
          unit={unit}
          dot={{
            fill: color,
            r: 3,
            strokeWidth: 0,
          }}
          activeDot={{
            r: 6,
            fill: color,
            stroke: "#191E20",
            strokeWidth: 2,
          }}
        />

      </ComposedChart>
    </ResponsiveContainer>
  );
}
