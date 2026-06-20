"use client"

import React, { useState } from "react"
import { usePOSStore, CartItem } from "@/infrastructure/store/pos-store"
import { useFolioStore, FolioCharge } from "@/infrastructure/store/folio-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { Trash2, Plus, Minus, CreditCard, Receipt, User, DollarSign } from "lucide-react"

export default function POSCart() {
  const { cart, discountAmount, taxRate, updateCartItemQty, removeFromCart, clearCart, setDiscountAmount } = usePOSStore()
  const { folios, addChargeToFolio } = useFolioStore()

  const [selectedBookingId, setSelectedBookingId] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0)
  const taxAmount = subtotal * taxRate
  const total = Math.max(0, subtotal + taxAmount - discountAmount)

  const handleChargeToRoom = () => {
    if (!selectedBookingId) {
      alert("Please select a guest folio first.")
      return
    }

    setIsProcessing(true)

    // Add each cart item as a folio charge
    cart.forEach((item) => {
      const charge: FolioCharge = {
        id: "FC-" + Math.floor(Math.random() * 10000),
        description: `POS: ${item.name} x${item.quantity}`,
        amount: item.price * item.quantity,
        category: "addon",
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
      }
      addChargeToFolio(selectedBookingId, charge)
    })

    // Add tax
    if (taxAmount > 0) {
      const taxCharge: FolioCharge = {
        id: "FC-" + Math.floor(Math.random() * 10000),
        description: `POS Tax (${Math.round(taxRate * 100)}%)`,
        amount: taxAmount,
        category: "addon",
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
      }
      addChargeToFolio(selectedBookingId, taxCharge)
    }

    // Add discount
    if (discountAmount > 0) {
      const discountCharge: FolioCharge = {
        id: "FC-" + Math.floor(Math.random() * 10000),
        description: `POS Discount Deduct`,
        amount: -discountAmount,
        category: "adjustment",
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
      }
      addChargeToFolio(selectedBookingId, discountCharge)
    }

    setTimeout(() => {
      setIsProcessing(false)
      clearCart()
      alert("POS order successfully charged to room folio!")
    }, 800)
  }

  const handleDirectCheckout = (method: "cash" | "card") => {
    if (cart.length === 0) return
    setIsProcessing(true)

    setTimeout(() => {
      setIsProcessing(false)
      clearCart()
      alert(`POS checkout cleared via direct ${method.toUpperCase()} payment!`)
    }, 800)
  }

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-800 text-left h-full flex flex-col justify-between">
      <CardContent className="p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-850">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Checkout Cart ({cart.reduce((a, c) => a + c.quantity, 0)})
            </h3>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-[9px] font-bold text-rose-500 uppercase hover:underline"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Cart list items */}
          {cart.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              POS cart is empty. Click items in the catalog list to add them here.
            </div>
          ) : (
            <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-850"
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h4 className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                      {item.name}
                    </h4>
                    <span className="text-[9px] text-slate-450">
                      ${item.price} each
                    </span>
                  </div>
                  {/* Quantity controls */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateCartItemQty(item.productId, item.quantity - 1)}
                      className="p-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateCartItemQty(item.productId, item.quantity + 1)}
                      className="p-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                      title="Remove product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Breakdown & checkout options */}
        {cart.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-850 mt-4">
            {/* Discount Input */}
            <div className="flex items-center justify-between gap-4">
              <label className="text-[10px] font-bold text-slate-450 uppercase">Apply Discount ($)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={discountAmount || ""}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-20 px-2 py-1 text-right border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-mono"
              />
            </div>

            {/* Calculations */}
            <div className="space-y-1 text-xs text-slate-500">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax ({Math.round(taxRate * 100)}%)</span>
                <span>${taxAmount.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-rose-500 font-bold">
                  <span>Discount</span>
                  <span>-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                <span className="font-extrabold uppercase text-slate-800 dark:text-slate-100">Grand Total</span>
                <span className="text-base font-black text-blue-600 dark:text-blue-400">
                  ${total.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Folio selection dropdown */}
            <div className="space-y-1.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-150 dark:border-slate-850">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-450">
                Charge to Room Folio
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs"
                >
                  <option value="">-- Select Guest --</option>
                  {folios.map((fol) => (
                    <option key={fol.bookingId} value={fol.bookingId}>
                      Room {fol.roomNumber} - {fol.guestName}
                    </option>
                  ))}
                </select>
                <Button
                  onClick={handleChargeToRoom}
                  disabled={isProcessing || !selectedBookingId}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-3"
                >
                  Charge
                </Button>
              </div>
            </div>

            {/* Direct Pay Options */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => handleDirectCheckout("cash")}
                disabled={isProcessing}
                className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-bold py-2 flex items-center justify-center gap-1.5"
              >
                <DollarSign className="w-3.5 h-3.5" />
                Direct Cash
              </Button>
              <Button
                onClick={() => handleDirectCheckout("card")}
                disabled={isProcessing}
                className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-bold py-2 flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Direct Card
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
