import { create } from "zustand"

export interface GuestFilters {
  search: string
  vipStatus: "ALL" | "VIP" | "REGULAR"
  loyaltyTier: "ALL" | "GOLD" | "SILVER" | "BRONZE" | "NONE"
  nationality: string
  visitFrequency: "ALL" | "HIGH" | "LOW" // HIGH >= 3 visits, LOW < 3 visits
  activeStatus: "ALL" | "ACTIVE" | "INACTIVE"
  sortBy: string
  sortOrder: "asc" | "desc"
}

interface FilterState {
  filters: GuestFilters
  setSearch: (search: string) => void
  setVipStatus: (vipStatus: "ALL" | "VIP" | "REGULAR") => void
  setLoyaltyTier: (loyaltyTier: "ALL" | "GOLD" | "SILVER" | "BRONZE" | "NONE") => void
  setNationality: (nationality: string) => void
  setVisitFrequency: (visitFrequency: "ALL" | "HIGH" | "LOW") => void
  setActiveStatus: (activeStatus: "ALL" | "ACTIVE" | "INACTIVE") => void
  setSorting: (sortBy: string, sortOrder: "asc" | "desc") => void
  resetFilters: () => void
}

const defaultFilters: GuestFilters = {
  search: "",
  vipStatus: "ALL",
  loyaltyTier: "ALL",
  nationality: "ALL",
  visitFrequency: "ALL",
  activeStatus: "ALL",
  sortBy: "name",
  sortOrder: "asc"
}

export const useGuestFilterStore = create<FilterState>((set) => ({
  filters: defaultFilters,

  setSearch: (search) => set((state) => ({ filters: { ...state.filters, search } })),
  setVipStatus: (vipStatus) => set((state) => ({ filters: { ...state.filters, vipStatus } })),
  setLoyaltyTier: (loyaltyTier) => set((state) => ({ filters: { ...state.filters, loyaltyTier } })),
  setNationality: (nationality) => set((state) => ({ filters: { ...state.filters, nationality } })),
  setVisitFrequency: (visitFrequency) => set((state) => ({ filters: { ...state.filters, visitFrequency } })),
  setActiveStatus: (activeStatus) => set((state) => ({ filters: { ...state.filters, activeStatus } })),
  
  setSorting: (sortBy, sortOrder) =>
    set((state) => ({ filters: { ...state.filters, sortBy, sortOrder } })),

  resetFilters: () => set({ filters: defaultFilters })
}))
