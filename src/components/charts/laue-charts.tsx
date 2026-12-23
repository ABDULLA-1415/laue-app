"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const emptySubscribe = () => () => {};

function useIsClientMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function CategoryBarChart({
  data,
}: {
  data: { name: string; count: number }[];
}) {
  const mounted = useIsClientMounted();

  if (!mounted) {
    return <div className="h-[260px] w-full rounded-lg bg-neutral-50 animate-pulse" />;
  }

  const hasValues = data.some((d) => d.count > 0);
  if (!hasValues) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed border-neutral-200 text-sm text-neutral-500">
        No categorized submissions recorded in this scope yet.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#64748b" }}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={52}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#e5e7eb",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="count" name="Submissions" fill="#2563eb" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendAreaChart({
  data,
}: {
  data: { date: string; count: number }[];
}) {
  const mounted = useIsClientMounted();

  if (!mounted) {
    return <div className="h-[260px] w-full rounded-lg bg-neutral-50 animate-pulse" />;
  }

  if (data.length === 0 || !data.some((d) => d.count > 0)) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed border-neutral-200 text-sm text-neutral-500">
        No reporting activity recorded in this period yet.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
          <defs>
            <linearGradient id="laueBlueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickFormatter={(v) => String(v).slice(5)}
            axisLine={{ stroke: "#e5e7eb" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#e5e7eb",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name="Reports"
            stroke="#2563eb"
            strokeWidth={2}
            fill="url(#laueBlueGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
