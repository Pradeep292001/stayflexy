import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export type CleaningMode = "standard" | "deep" | "eco"

interface HousekeepingState {
  activeMode: CleaningMode
  targetCleanRatio: number
  backupState: { activeMode: CleaningMode; targetCleanRatio: number } | null

  // Actions
  setActiveMode: (mode: CleaningMode) => void
  setTargetCleanRatio: (ratio: number) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

export const useHousekeepingStore = create<HousekeepingState>()(
  persist(
    (set) => ({
      activeMode: "standard",
      targetCleanRatio: 95,
      backupState: null,

      setActiveMode: (activeMode) => set({ activeMode }),
      setTargetCleanRatio: (targetCleanRatio) => set({ targetCleanRatio }),

      saveBackup: () =>
        set((state) => ({
          backupState: { activeMode: state.activeMode, targetCleanRatio: state.targetCleanRatio }
        })),
      rollback: () =>
        set((state) => ({
          activeMode: state.backupState?.activeMode || state.activeMode,
          targetCleanRatio: state.backupState?.targetCleanRatio || state.targetCleanRatio,
          backupState: null
        })),
      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-housekeeping-main-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
