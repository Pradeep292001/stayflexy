"use client"

import React from "react"
import { WorkflowNode } from "@/infrastructure/store/workflow-store"
import { Trash2, Zap, Sliders, Clock, PlayCircle, PlusCircle } from "lucide-react"

interface WorkflowCanvasProps {
  nodes: WorkflowNode[]
  onUpdateNodes: (nodes: WorkflowNode[]) => void
}

export default function WorkflowCanvas({ nodes, onUpdateNodes }: WorkflowCanvasProps) {
  const handleDeleteNode = (id: string) => {
    onUpdateNodes(nodes.filter((node) => node.id !== id))
  }

  const categoryIcons = {
    trigger: Zap,
    condition: Sliders,
    delay: Clock,
    action: PlayCircle
  }

  const nodeColorStyles = {
    trigger: "border-amber-400 bg-amber-500/5 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400",
    condition: "border-purple-400 bg-purple-500/5 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400",
    delay: "border-teal-400 bg-teal-500/5 dark:bg-teal-950/20 text-teal-600 dark:text-teal-400",
    action: "border-blue-400 bg-blue-500/5 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400"
  }

  // Draw lines between sequential nodes
  // Let's sort nodes by their index (or position X) to render connection paths
  const sortedNodes = [...nodes].sort((a, b) => a.position.x - b.position.x)

  return (
    <div className="relative w-full h-[500px] border border-slate-200 dark:border-slate-808 rounded-xl bg-slate-50 dark:bg-slate-900/50 shadow-sm overflow-hidden select-none">
      {/* Grid Pattern Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

      {/* SVG Connections Lines layer */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {sortedNodes.map((node, idx) => {
          if (idx === sortedNodes.length - 1) return null
          const nextNode = sortedNodes[idx + 1]

          // Calculate middle coordinates
          const startX = node.position.x + 140
          const startY = node.position.y + 40
          const endX = nextNode.position.x
          const endY = nextNode.position.y + 40

          // Render curve SVG line
          const controlX1 = startX + (endX - startX) / 2
          const controlY1 = startY
          const controlX2 = startX + (endX - startX) / 2
          const controlY2 = endY

          return (
            <g key={idx}>
              <path
                d={`M ${startX} ${startY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${endX} ${endY}`}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="4,4"
                className="stroke-blue-500 dark:stroke-blue-400 opacity-60"
              />
              <circle cx={startX} cy={startY} r="3" className="fill-blue-500" />
              <circle cx={endX} cy={endY} r="3" className="fill-blue-500" />
            </g>
          )
        })}
      </svg>

      {/* Nodes layer */}
      <div className="absolute inset-0 overflow-auto p-6 flex flex-row items-center gap-12 min-w-max">
        {sortedNodes.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
            <PlusCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
            <span>Canvas empty. Click nodes in the palette list to build your flow.</span>
          </div>
        ) : (
          sortedNodes.map((node) => {
            const Icon = categoryIcons[node.type]
            return (
              <div
                key={node.id}
                style={{
                  transform: `translate(${node.position.x - 50}px, ${node.position.y - 100}px)`,
                  transition: "transform 0.2s ease"
                }}
                className={`relative w-44 p-4 border rounded-xl shadow-sm bg-white dark:bg-slate-950 text-left space-y-3 shrink-0 ${nodeColorStyles[node.type]}`}
              >
                {/* Node type badge */}
                <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-850">
                  <span className="text-[8px] font-black uppercase tracking-wider">{node.type}</span>
                  <button
                    onClick={() => handleDeleteNode(node.id)}
                    className="p-1 rounded text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Node details */}
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded bg-current/10 shrink-0">
                    <Icon className="w-4 h-4 text-current" />
                  </div>
                  <h4 className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-snug truncate">
                    {node.label}
                  </h4>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
