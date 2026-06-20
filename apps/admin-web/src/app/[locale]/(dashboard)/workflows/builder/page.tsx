"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import NodePalette from "@/components/workflows/NodePalette"
import WorkflowCanvas from "@/components/workflows/WorkflowCanvas"
import { useWorkflowStore, Workflow, WorkflowNode } from "@/infrastructure/store/workflow-store"
import { Button } from "@stayflexi/shared-design-system"
import { Save, Sparkles, HelpCircle } from "lucide-react"

export default function VisualBuilderPage() {
  const { workflows, addWorkflow, updateWorkflowNodes } = useWorkflowStore()
  
  const [selectedWorkflowId, setSelectedWorkflowId] = useState(workflows[0]?.id || "")
  const currentWorkflow = workflows.find((w) => w.id === selectedWorkflowId)

  // Builder states if no workflow or adding
  const [newWorkflowName, setNewWorkflowName] = useState("My Automated Flow")
  const [nodes, setNodes] = useState<WorkflowNode[]>(
    currentWorkflow ? currentWorkflow.nodes : []
  )

  React.useEffect(() => {
    if (currentWorkflow) {
      setNodes(currentWorkflow.nodes)
    }
  }, [selectedWorkflowId, currentWorkflow])

  const handleAddNodeToCanvas = (type: "trigger" | "condition" | "delay" | "action", label: string) => {
    // Generate new node position offset
    const nodeCount = nodes.length
    const newNode: WorkflowNode = {
      id: "node-" + Math.floor(Math.random() * 10000),
      type,
      label,
      config: {},
      position: { x: 50 + nodeCount * 200, y: 150 + (nodeCount % 2) * 50 }
    }

    setNodes([...nodes, newNode])
  }

  const handleSaveFlow = () => {
    if (currentWorkflow) {
      updateWorkflowNodes(currentWorkflow.id, nodes)
      alert(`Workflow ${currentWorkflow.name} successfully updated!`)
    } else {
      const newWf: Workflow = {
        id: "WF-" + Math.floor(100 + Math.random() * 900),
        name: newWorkflowName,
        description: "Custom user-defined automation flow.",
        isActive: true,
        nodes,
        createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
        lastModified: new Date().toISOString().slice(0, 16).replace("T", " ")
      }
      addWorkflow(newWf)
      setSelectedWorkflowId(newWf.id)
      alert(`New workflow ${newWf.name} created and saved.`)
    }
  }

  return (
    <PageContainer
      title="Visual Workflow Builder"
      description="Select workflows to edit, drop nodes onto the grid workspace, and wire actions to build automated dispatches."
      action={
        <div className="flex gap-2">
          <select
            value={selectedWorkflowId}
            onChange={(e) => setSelectedWorkflowId(e.target.value)}
            className="px-2.5 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-808 text-xs font-bold"
          >
            <option value="">-- Create New Flow --</option>
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id}>
                {wf.name}
              </option>
            ))}
          </select>
          <Button
            onClick={handleSaveFlow}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            Save Workflow
          </Button>
        </div>
      }
    >
      <div className="space-y-6 text-left">
        {/* Name Input for New Flow */}
        {!selectedWorkflowId && (
          <div className="max-w-md p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-2">
            <label className="block text-[10px] font-bold text-slate-450 uppercase">New Workflow Description Name</label>
            <input
              type="text"
              value={newWorkflowName}
              onChange={(e) => setNewWorkflowName(e.target.value)}
              className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-bold"
            />
          </div>
        )}

        {/* Builder Workdesk Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Palette (Left) */}
          <div className="lg:col-span-1">
            <NodePalette onAddNode={handleAddNodeToCanvas} />
          </div>

          {/* Interactive Canvas (Right) */}
          <div className="lg:col-span-3 space-y-4">
            <WorkflowCanvas nodes={nodes} onUpdateNodes={setNodes} />
            
            {/* Guide Panel */}
            <div className="p-4 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-150 dark:border-slate-850 flex items-start gap-2.5 text-xs leading-relaxed">
              <HelpCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <div className="text-slate-500">
                <span className="font-bold text-slate-800 dark:text-slate-250">How to construct flows:</span> Add nodes by selecting them in the left palette. Dragged blocks align chronologically in a horizontal SVG line. Click Save Workflow to run the automation logic.
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
