import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface SupplyItem {
  id: string
  name: string
  category: "linens" | "toiletries" | "cleaning_agents" | "beverages"
  quantity: number
  minQuantity: number
  unit: string
}

interface SupplyState {
  supplies: SupplyItem[]
  backupSupplies: SupplyItem[] | null

  // Actions
  updateSupplyStock: (id: string, qty: number) => void
  consumeSupply: (id: string, qty: number) => void
  addSupplyItem: (item: SupplyItem) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockSupplies: SupplyItem[] = [
  { id: "S-101", name: "Bedsheets (King)", category: "linens", quantity: 45, minQuantity: 15, unit: "pcs" },
  { id: "S-102", name: "Pillowcases", category: "linens", quantity: 60, minQuantity: 20, unit: "pcs" },
  { id: "S-103", name: "Bath Towels", category: "linens", quantity: 8, minQuantity: 15, unit: "pcs" },
  { id: "S-104", name: "Shampoo (Mini)", category: "toiletries", quantity: 150, minQuantity: 50, unit: "bottles" },
  { id: "S-105", name: "Conditioner (Mini)", category: "toiletries", quantity: 120, minQuantity: 50, unit: "bottles" },
  { id: "S-106", name: "Bar Soap", category: "toiletries", quantity: 30, minQuantity: 40, unit: "pcs" },
  { id: "S-107", name: "All-Purpose Cleaner", category: "cleaning_agents", quantity: 12, minQuantity: 5, unit: "liters" },
  { id: "S-108", name: "Disinfectant Spray", category: "cleaning_agents", quantity: 15, minQuantity: 5, unit: "bottles" }
]

export const useSupplyStore = create<SupplyState>()(
  persist(
    (set) => ({
      supplies: mockSupplies,
      backupSupplies: null,

      updateSupplyStock: (id, qty) =>
        set((state) => ({
          supplies: state.supplies.map((s) => (s.id === id ? { ...s, quantity: qty } : s))
        })),

      consumeSupply: (id, qty) =>
        set((state) => ({
          supplies: state.supplies.map((s) =>
            s.id === id ? { ...s, quantity: Math.max(0, s.quantity - qty) } : s
          )
        })),

      addSupplyItem: (item) =>
        set((state) => ({ supplies: [...state.supplies, item] })),

      saveBackup: () => set((state) => ({ backupSupplies: [...state.supplies] })),
      rollback: () => set((state) => ({ supplies: state.backupSupplies || state.supplies, backupSupplies: null })),
      clearBackup: () => set({ backupSupplies: null })
    }),
    {
      name: "smartflexi-supply-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
