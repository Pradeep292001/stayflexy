import { useWorkflowStore, Workflow, WorkflowNode } from "../infrastructure/store/workflow-store"
import { useExecutionStore, WorkflowExecution } from "../infrastructure/store/execution-store"
import { useScheduleStore, AutomationSchedule } from "../infrastructure/store/schedule-store"
import { useTriggerStore, AutomationTrigger } from "../infrastructure/store/trigger-store"

describe("Workflow Builder & Automation Core UI System Tests", () => {
  beforeEach(() => {
    // Reset Workflow Store Baseline
    useWorkflowStore.setState({
      workflows: [
        {
          id: "WF-101",
          name: "Automated Check-in Task Assignment",
          description: "Assign check-in concierge task.",
          isActive: true,
          nodes: [
            { id: "node-1", type: "trigger", label: "Booking Checked In", config: { event: "booking.checked_in" }, position: { x: 50, y: 150 } }
          ],
          createdDate: "2026-06-13 14:00",
          lastModified: "2026-06-14 10:00"
        }
      ],
      backupWorkflows: null
    })

    // Reset Execution Store Baseline
    useExecutionStore.setState({
      executions: [
        {
          id: "EX-9001",
          workflowId: "WF-101",
          workflowName: "Automated Check-in Task Assignment",
          status: "completed",
          startedTime: "2026-06-14 10:00:01",
          finishedTime: "2026-06-14 10:00:03",
          triggeredBy: "booking.checked_in",
          details: "Task successfully assigned."
        }
      ],
      backupExecutions: null
    })

    // Reset Schedule Store Baseline
    useScheduleStore.setState({
      schedules: [
        {
          id: "SCH-301",
          name: "Daily Night-Audit Report Compile",
          workflowId: "WF-101",
          workflowName: "Automated Check-in Task Assignment",
          cronExpression: "0 0 * * *",
          isActive: true,
          lastTriggered: "2026-06-14 00:00",
          nextTriggered: "2026-06-15 00:00"
        }
      ],
      backupSchedules: null
    })

    // Reset Trigger Store Baseline
    useTriggerStore.setState({
      triggers: [
        { id: "TR-201", eventCode: "booking.created", name: "Booking Created", description: "First trigger.", isActive: true, usageCount: 45 }
      ],
      backupTriggers: null
    })
  })

  describe("Workflow Store Operations", () => {
    test("should add a new workflow and delete it", () => {
      const store = useWorkflowStore.getState()
      const newWf: Workflow = {
        id: "WF-102",
        name: "Test Flow",
        description: "Desc",
        isActive: true,
        nodes: [],
        createdDate: "2026-06-14 10:00",
        lastModified: "2026-06-14 10:00"
      }

      store.addWorkflow(newWf)
      expect(useWorkflowStore.getState().workflows.length).toBe(2)

      store.deleteWorkflow("WF-102")
      expect(useWorkflowStore.getState().workflows.length).toBe(1)
    })

    test("should toggle workflow active state and support rollback", () => {
      const store = useWorkflowStore.getState()
      store.saveBackup()

      store.toggleWorkflowActive("WF-101")
      expect(useWorkflowStore.getState().workflows[0].isActive).toBe(false)

      store.rollback()
      expect(useWorkflowStore.getState().workflows[0].isActive).toBe(true)
    })

    test("should update workflow node allocations", () => {
      const store = useWorkflowStore.getState()
      const newNodes: WorkflowNode[] = [
        { id: "node-1", type: "trigger", label: "Checked In", config: {}, position: { x: 10, y: 10 } },
        { id: "node-2", type: "action", label: "Send Mail", config: {}, position: { x: 200, y: 10 } }
      ]

      store.updateWorkflowNodes("WF-101", newNodes)
      expect(useWorkflowStore.getState().workflows[0].nodes.length).toBe(2)
      expect(useWorkflowStore.getState().workflows[0].nodes[1].id).toBe("node-2")
    })

    test("should handle WS workflow.created event", () => {
      const store = useWorkflowStore.getState()
      store.handleWSWorkflowEvent("workflow.created", {
        id: "WF-9999",
        name: "WS Auto Flow",
        isActive: true,
        nodes: []
      })

      expect(useWorkflowStore.getState().workflows.length).toBe(2)
      expect(useWorkflowStore.getState().workflows[0].id).toBe("WF-9999")
    })
  })

  describe("Execution Store Operations", () => {
    test("should log workflow execution status", () => {
      const store = useExecutionStore.getState()
      const exec: WorkflowExecution = {
        id: "EX-9002",
        workflowId: "WF-101",
        workflowName: "Automated Check-in Task Assignment",
        status: "running",
        startedTime: "2026-06-14 10:05:00",
        finishedTime: null,
        triggeredBy: "booking.checked_in",
        details: "Dispatching clean tasks..."
      }

      store.logExecution(exec)
      expect(useExecutionStore.getState().executions.length).toBe(2)

      store.updateExecutionStatus("EX-9002", "completed", "2026-06-14 10:05:02", "Finished OK.")
      expect(useExecutionStore.getState().executions[0].status).toBe("completed")
    })

    test("should handle WS workflow.executed and workflow.failed events", () => {
      const store = useExecutionStore.getState()
      store.handleWSExecutionEvent("workflow.executed", {
        id: "EX-WS-99",
        workflowId: "WF-101",
        workflowName: "Task Sync",
        triggeredBy: "booking.checked_in"
      })

      expect(useExecutionStore.getState().executions.length).toBe(2)
      expect(useExecutionStore.getState().executions[0].status).toBe("completed")

      store.handleWSExecutionEvent("workflow.failed", {
        id: "EX-WS-100",
        workflowId: "WF-101",
        workflowName: "Task Sync",
        triggeredBy: "booking.checked_in",
        failureNodeId: "node-3"
      })

      expect(useExecutionStore.getState().executions.length).toBe(3)
      expect(useExecutionStore.getState().executions[0].status).toBe("failed")
      expect(useExecutionStore.getState().executions[0].failureNodeId).toBe("node-3")
    })
  })

  describe("Schedule Store Operations", () => {
    test("should add, delete, and toggle schedules active states", () => {
      const store = useScheduleStore.getState()
      const newSch: AutomationSchedule = {
        id: "SCH-302",
        name: "Hourly Task",
        workflowId: "WF-101",
        workflowName: "Checkin concierge",
        cronExpression: "0 */1 * * *",
        isActive: true,
        lastTriggered: null,
        nextTriggered: "2026-06-14 11:00"
      }

      store.addSchedule(newSch)
      expect(useScheduleStore.getState().schedules.length).toBe(2)

      store.toggleScheduleActive("SCH-302")
      expect(useScheduleStore.getState().schedules[0].isActive).toBe(false)

      store.deleteSchedule("SCH-302")
      expect(useScheduleStore.getState().schedules.length).toBe(1)
    })
  })

  describe("Trigger Store Operations", () => {
    test("should toggle trigger hook and increment usage counters", () => {
      const store = useTriggerStore.getState()
      store.toggleTrigger("TR-201")
      expect(useTriggerStore.getState().triggers[0].isActive).toBe(false)

      store.incrementUsage("booking.created")
      expect(useTriggerStore.getState().triggers[0].usageCount).toBe(46)
    })
  })
})
