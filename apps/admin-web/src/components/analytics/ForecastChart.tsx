"use client"

import React from "react"
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Line, ComposedChart } from "recharts"
import { ForecastEntry } from "@/infrastructure/store/forecast-store"

interface ForecastChartProps {
  data: ForecastEntry[]
}

export default function ForecastChart({ data }: ForecastChartProps) {
  // Format data to expose flat properties for Recharts ComposedChart
  const chartData = data.map((d) => ({
    date: d.date,
    predicted: d.predictedOccupancy,
    min: d.confidenceInterval.min,
    max: d.confidenceInterval.max
  }))

  return (
    <div className="w-full h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickFormatter={(value) => `${value}%`}
            domain={[50, 100]}
          />
          <Tooltip
            contentStyle={{
              background: "#1e293b",
              border: "none",
              borderRadius: "8px",
              color: "#f8fafc",
              fontSize: "11px"
            }}
            formatter={(value: any, name: any) => {
              if (name === "predicted") return [`${value}%`, "Predicted Occupancy"]
              if (name === "range") return [`${value[0]}% - ${value[1]}%`, "Confidence Range"]
              return [value, name]
            }}
          />
          {/* Shaded area for confidence interval */}
          <Area
            name="range"
            type="monotone"
            dataKey="max"
            stroke="none"
            fill="#3b82f6"
            fillOpacity={0.15}
          />
          {/* Shaded line for prediction */}
          <Area
            name="predicted"
            type="monotone"
            dataKey="predicted"
            stroke="#2563eb"
            strokeWidth={2}
            fill="none"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
