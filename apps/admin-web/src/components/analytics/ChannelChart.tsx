"use client"

import React from "react"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts"
import { ChannelEntry } from "@/infrastructure/store/analytics-store"

interface ChannelChartProps {
  data: ChannelEntry[]
}

export default function ChannelChart({ data }: ChannelChartProps) {
  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#6366f1"]

  return (
    <div className="w-full h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
            nameKey="channel"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "#1e293b",
              border: "none",
              borderRadius: "8px",
              color: "#f8fafc",
              fontSize: "11px"
            }}
            formatter={(value: any, name: any, props: any) => [
              `${value}% ($${props.payload.revenue.toLocaleString()})`,
              name
            ]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: "10px", fill: "#64748b" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
