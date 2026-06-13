import { create } from "zustand"

export interface BookingFilters {
  search: string
  status: string
  source: string
  roomType: string
  paymentStatus: string
  startDate: string
  endDate: string
  sortBy: string
  sortOrder: "asc" | "desc"
}

interface FilterState {
  filters: BookingFilters
  setSearch: (search: string) => void
  setStatus: (status: string) => void
  setSource: (source: string) => void
  setRoomType: (roomType: string) => void
  setPaymentStatus: (paymentStatus: string) => void
  setDateRange: (start: string, end: string) => void
  setSorting: (sortBy: string, sortOrder: "asc" | "desc") => void
  resetFilters: () => void
  syncFromParams: (params: URLSearchParams) => void
  getURLString: () => string
}

const defaultFilters: BookingFilters = {
  search: "",
  status: "ALL",
  source: "ALL",
  roomType: "ALL",
  paymentStatus: "ALL",
  startDate: "",
  endDate: "",
  sortBy: "checkIn",
  sortOrder: "asc"
}

export const useBookingFilterStore = create<FilterState>((set, get) => ({
  filters: defaultFilters,

  setSearch: (search) => set((state) => ({ filters: { ...state.filters, search } })),
  setStatus: (status) => set((state) => ({ filters: { ...state.filters, status } })),
  setSource: (source) => set((state) => ({ filters: { ...state.filters, source } })),
  setRoomType: (roomType) => set((state) => ({ filters: { ...state.filters, roomType } })),
  setPaymentStatus: (paymentStatus) => set((state) => ({ filters: { ...state.filters, paymentStatus } })),
  
  setDateRange: (startDate, endDate) =>
    set((state) => ({ filters: { ...state.filters, startDate, endDate } })),

  setSorting: (sortBy, sortOrder) =>
    set((state) => ({ filters: { ...state.filters, sortBy, sortOrder } })),

  resetFilters: () => set({ filters: defaultFilters }),

  syncFromParams: (params) => {
    set({
      filters: {
        search: params.get("search") || defaultFilters.search,
        status: params.get("status") || defaultFilters.status,
        source: params.get("source") || defaultFilters.source,
        roomType: params.get("roomType") || defaultFilters.roomType,
        paymentStatus: params.get("paymentStatus") || defaultFilters.paymentStatus,
        startDate: params.get("startDate") || defaultFilters.startDate,
        endDate: params.get("endDate") || defaultFilters.endDate,
        sortBy: params.get("sortBy") || defaultFilters.sortBy,
        sortOrder: (params.get("sortOrder") as "asc" | "desc") || defaultFilters.sortOrder
      }
    })
  },

  getURLString: () => {
    const f = get().filters
    const params = new URLSearchParams()
    
    if (f.search) params.set("search", f.search)
    if (f.status !== "ALL") params.set("status", f.status)
    if (f.source !== "ALL") params.set("source", f.source)
    if (f.roomType !== "ALL") params.set("roomType", f.roomType)
    if (f.paymentStatus !== "ALL") params.set("paymentStatus", f.paymentStatus)
    if (f.startDate) params.set("startDate", f.startDate)
    if (f.endDate) params.set("endDate", f.endDate)
    params.set("sortBy", f.sortBy)
    params.set("sortOrder", f.sortOrder)

    return params.toString()
  }
}))
