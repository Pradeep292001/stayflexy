import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

interface RequestHeader {
  key: string
  value: string
}

interface PlaygroundState {
  method: "GET" | "POST" | "PUT" | "DELETE"
  path: string
  headers: RequestHeader[]
  requestBody: string
  responseStatus: number | null
  responseBody: string
  isLoading: boolean

  // Actions
  setMethod: (method: "GET" | "POST" | "PUT" | "DELETE") => void
  setPath: (path: string) => void
  setHeaders: (headers: RequestHeader[]) => void
  setRequestBody: (body: string) => void
  setResponse: (status: number | null, body: string) => void
  setIsLoading: (loading: boolean) => void
  clearPlayground: () => void
}

export const usePlaygroundStore = create<PlaygroundState>()(
  persist(
    (set) => ({
      method: "GET",
      path: "/v1/bookings",
      headers: [
        { key: "Authorization", value: "Bearer sk_live_51O2aB...3kY9" },
        { key: "Content-Type", value: "application/json" }
      ],
      requestBody: JSON.stringify({ guestName: "Sarah Connor", roomType: "Standard Queen" }, null, 2),
      responseStatus: null,
      responseBody: "",
      isLoading: false,

      setMethod: (method) => set({ method }),
      setPath: (path) => set({ path }),
      setHeaders: (headers) => set({ headers }),
      setRequestBody: (requestBody) => set({ requestBody }),
      setResponse: (responseStatus, responseBody) => set({ responseStatus, responseBody }),
      setIsLoading: (isLoading) => set({ isLoading }),
      clearPlayground: () =>
        set({
          method: "GET",
          path: "/v1/bookings",
          responseStatus: null,
          responseBody: "",
          isLoading: false
        })
    }),
    {
      name: "smartflexi-dev-playground-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
