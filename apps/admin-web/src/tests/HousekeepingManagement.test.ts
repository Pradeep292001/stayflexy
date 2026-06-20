import { useTaskStore, HousekeepingTask } from "../infrastructure/store/task-store"
import { useAssignmentStore, HousekeepingStaff } from "../infrastructure/store/assignment-store"
import { useInspectionStore, RoomInspection } from "../infrastructure/store/inspection-store"
import { useHousekeepingStore } from "../infrastructure/store/housekeeping-store"
import { useSupplyStore } from "../infrastructure/store/supply-store"

describe("Housekeeping Operations UI Core System Tests", () => {
  beforeEach(() => {
    // Reset Task Store mock baseline
    useTaskStore.setState({
      tasks: [
        {
          id: "HK-101",
          title: "Deep Room Clean",
          description: "Vacuum and sanitize bathroom.",
          roomId: "R-102",
          roomNumber: "102",
          priority: "high",
          status: "pending",
          assignedStaffId: null,
          dueDate: "2026-06-13 14:00",
          createdDate: "2026-06-13 10:00"
        }
      ],
      backupTasks: null
    })

    // Reset Assignment Store mock baseline
    useAssignmentStore.setState({
      staff: [
        { id: "ST-01", name: "David Miller", role: "housekeeper", status: "active", shift: "morning", weeklyHours: 36 }
      ],
      backupStaff: null
    })

    // Reset Inspection Store mock baseline
    useInspectionStore.setState({
      inspections: [
        {
          id: "INSP-1001",
          roomId: "R-101",
          roomNumber: "101",
          inspectorId: "ST-04",
          inspectorName: "Ellen Ripley (Supervisor)",
          status: "passed",
          notes: "Spotless turn clean.",
          issuesLogged: [],
          inspectionDate: "2026-06-13 11:30"
        }
      ],
      backupInspections: null
    })

    // Reset Housekeeping General Config Store
    useHousekeepingStore.setState({
      activeMode: "standard",
      targetCleanRatio: 95,
      backupState: null
    })

    // Reset Supply Store mock baseline
    useSupplyStore.setState({
      supplies: [
        { id: "S-101", name: "Bedsheets (King)", category: "linens", quantity: 45, minQuantity: 15, unit: "pcs" }
      ],
      backupSupplies: null
    })
  })

  describe("Housekeeping Task Store Operations", () => {
    test("should support registering a new housekeeping task", () => {
      const store = useTaskStore.getState()
      const newTask: HousekeepingTask = {
        id: "HK-105",
        title: "Standard Dusting",
        description: "Dust surfaces and vacuum.",
        roomId: "R-103",
        roomNumber: "103",
        priority: "low",
        status: "pending",
        assignedStaffId: null,
        dueDate: "2026-06-13 18:00",
        createdDate: "2026-06-13 12:00"
      }

      store.createTask(newTask)

      const updated = useTaskStore.getState()
      expect(updated.tasks.length).toBe(2)
      expect(updated.tasks[0].id).toBe("HK-105")
    })

    test("should support updating task statuses", () => {
      const store = useTaskStore.getState()
      store.updateTaskStatus("HK-101", "in_progress")

      const updated = useTaskStore.getState()
      expect(updated.tasks[0].status).toBe("in_progress")
    })

    test("should assign staff to a cleaning task", () => {
      const store = useTaskStore.getState()
      store.assignTask("HK-101", "ST-01")

      const updated = useTaskStore.getState()
      expect(updated.tasks[0].assignedStaffId).toBe("ST-01")
      expect(updated.tasks[0].status).toBe("assigned")
    })

    test("should support deleting a task", () => {
      const store = useTaskStore.getState()
      store.deleteTask("HK-101")

      const updated = useTaskStore.getState()
      expect(updated.tasks.length).toBe(0)
    })

    test("should support task store optimistic rollback", () => {
      const store = useTaskStore.getState()
      store.saveBackup()

      store.updateTaskStatus("HK-101", "verified")
      expect(useTaskStore.getState().tasks[0].status).toBe("verified")

      store.rollback()
      expect(useTaskStore.getState().tasks[0].status).toBe("pending")
    })
  })

  describe("Staff Assignment Store Operations", () => {
    test("should add new housekeeper staff member", () => {
      const store = useAssignmentStore.getState()
      const newStaff: HousekeepingStaff = {
        id: "ST-09",
        name: "Arthur Dent",
        role: "housekeeper",
        status: "active",
        shift: "afternoon",
        weeklyHours: 40
      }

      store.addStaff(newStaff)

      const updated = useAssignmentStore.getState()
      expect(updated.staff.length).toBe(2)
      expect(updated.staff[1].id).toBe("ST-09")
    })

    test("should update staff duty status and shift parameters", () => {
      const store = useAssignmentStore.getState()
      store.updateStaffStatus("ST-01", "on_break")
      store.updateStaffShift("ST-01", "night")

      const updated = useAssignmentStore.getState()
      expect(updated.staff[0].status).toBe("on_break")
      expect(updated.staff[0].shift).toBe("night")
    })
  })

  describe("Cleanliness Inspections Store Operations", () => {
    test("should log a new room inspection report", () => {
      const store = useInspectionStore.getState()
      const newInsp: RoomInspection = {
        id: "INSP-1005",
        roomId: "R-102",
        roomNumber: "102",
        inspectorId: "ST-04",
        inspectorName: "Ellen Ripley (Supervisor)",
        status: "failed",
        notes: "Restroom mirrors are smudged.",
        issuesLogged: ["Restroom mirror smudges"],
        inspectionDate: "2026-06-13 15:00"
      }

      store.logInspection(newInsp)

      const updated = useInspectionStore.getState()
      expect(updated.inspections.length).toBe(2)
      expect(updated.inspections[0].id).toBe("INSP-1005")
    })
  })

  describe("Housekeeping General Config Store Operations", () => {
    test("should configure active cleaning mode and ratios", () => {
      const store = useHousekeepingStore.getState()
      store.setActiveMode("deep")
      store.setTargetCleanRatio(98)

      const updated = useHousekeepingStore.getState()
      expect(updated.activeMode).toBe("deep")
      expect(updated.targetCleanRatio).toBe(98)
    })

    test("should execute optimistic rollback on config actions", () => {
      const store = useHousekeepingStore.getState()
      store.saveBackup()

      store.setActiveMode("eco")
      expect(useHousekeepingStore.getState().activeMode).toBe("eco")

      store.rollback()
      expect(useHousekeepingStore.getState().activeMode).toBe("standard")
    })
  })

  describe("Supply Store Operations", () => {
    test("should update stock count and consume supplies", () => {
      const store = useSupplyStore.getState()
      
      // Update quantity
      store.updateSupplyStock("S-101", 100)
      expect(useSupplyStore.getState().supplies[0].quantity).toBe(100)

      // Consume quantity
      store.consumeSupply("S-101", 10)
      expect(useSupplyStore.getState().supplies[0].quantity).toBe(90)
    })

    test("should execute optimistic rollback on stock actions", () => {
      const store = useSupplyStore.getState()
      store.saveBackup()

      store.updateSupplyStock("S-101", 200)
      expect(useSupplyStore.getState().supplies[0].quantity).toBe(200)

      store.rollback()
      expect(useSupplyStore.getState().supplies[0].quantity).toBe(45)
    })
  })

  describe("WebSocket Event Integrations", () => {
    test("should handle WS housekeeping.task.created", () => {
      const store = useTaskStore.getState()
      const payload = {
        id: "HK-999",
        title: "Clean Glass Doors",
        roomNumber: "Lobby"
      }

      store.handleWSTaskEvent("housekeeping.task.created", payload)

      const updated = useTaskStore.getState()
      expect(updated.tasks.length).toBe(2)
      expect(updated.tasks[0].title).toBe("Clean Glass Doors")
    })

    test("should handle WS housekeeping.task.assigned", () => {
      const store = useTaskStore.getState()
      store.handleWSTaskEvent("housekeeping.task.assigned", { id: "HK-101", assignedStaffId: "ST-01" })

      const updated = useTaskStore.getState()
      expect(updated.tasks[0].assignedStaffId).toBe("ST-01")
      expect(updated.tasks[0].status).toBe("assigned")
    })

    test("should handle WS housekeeping.task.completed", () => {
      const store = useTaskStore.getState()
      store.handleWSTaskEvent("housekeeping.task.completed", { id: "HK-101" })

      const updated = useTaskStore.getState()
      expect(updated.tasks[0].status).toBe("completed")
    })
  })
})
