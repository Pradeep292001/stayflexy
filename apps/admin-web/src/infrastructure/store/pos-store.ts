import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Product {
  id: string
  name: string
  category: "restaurant" | "spa" | "minibar" | "laundry"
  price: number
}

export interface CartItem {
  productId: string
  name: string
  price: number
  quantity: number
}

interface POSState {
  catalog: Product[]
  cart: CartItem[]
  discountAmount: number
  taxRate: number
  backupCart: CartItem[] | null

  // Actions
  addToCart: (product: Product) => void
  removeFromCart: (productId: string) => void
  updateCartItemQty: (productId: string, quantity: number) => void
  clearCart: () => void
  setDiscountAmount: (discount: number) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockCatalog: Product[] = [
  { id: "P-801", name: "Club Sandwich", category: "restaurant", price: 12 },
  { id: "P-802", name: "Orange Juice", category: "restaurant", price: 5 },
  { id: "P-803", name: "Mini Bar Soda", category: "minibar", price: 4 },
  { id: "P-804", name: "Laundry (Express Suit)", category: "laundry", price: 25 },
  { id: "P-805", name: "Aromatherapy Spa (30m)", category: "spa", price: 50 },
  { id: "P-806", name: "Mineral Water", category: "minibar", price: 2 }
]

export const usePOSStore = create<POSState>()(
  persist(
    (set) => ({
      catalog: mockCatalog,
      cart: [],
      discountAmount: 0,
      taxRate: 0.15,
      backupCart: null,

      addToCart: (product) =>
        set((state) => {
          const existing = state.cart.find((item) => item.productId === product.id)
          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
              )
            }
          }
          return {
            cart: [...state.cart, { productId: product.id, name: product.name, price: product.price, quantity: 1 }]
          }
        }),

      removeFromCart: (productId) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.productId !== productId)
        })),

      updateCartItemQty: (productId, quantity) =>
        set((state) => ({
          cart: state.cart.map((item) =>
            item.productId === productId ? { ...item, quantity: Math.max(1, quantity) } : item
          )
        })),

      clearCart: () => set({ cart: [], discountAmount: 0 }),
      setDiscountAmount: (discountAmount) => set({ discountAmount }),

      saveBackup: () => set((state) => ({ backupCart: [...state.cart] })),
      rollback: () => set((state) => ({ cart: state.backupCart || state.cart, backupCart: null })),
      clearBackup: () => set({ backupCart: null })
    }),
    {
      name: "smartflexi-pos-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
