"use client"

import React, { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import GuestSelector from "@/components/bookings/GuestSelector"
import RoomSelector from "@/components/bookings/RoomSelector"
import BookingSummary from "@/components/bookings/BookingSummary"
import { useBookingStore, Booking } from "@/infrastructure/store/booking-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"

export default function WalkInPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const { addBooking } = useBookingStore()
  const { addNotification } = useNotificationStore()

  // Form states
  const [guestId, setGuestId] = useState("")
  const [guestName, setGuestName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [roomType, setRoomType] = useState("Deluxe Suite")
  const [roomNumber, setRoomNumber] = useState("")
  const [baseRate, setBaseRate] = useState(170)
  const [checkOut, setCheckOut] = useState(new Date(Date.now() + 86400000).toISOString().split("T")[0])
  const [totalAmount, setTotalAmount] = useState(0)

  const checkIn = new Date().toISOString().split("T")[0]

  // Recalculate price totals
  useEffect(() => {
    if (checkOut && baseRate) {
      const start = new Date(checkIn)
      const end = new Date(checkOut)
      const diffTime = Math.abs(end.getTime() - start.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1
      const totalCost = Math.round(baseRate * diffDays * 1.18 * 100) / 100
      setTotalAmount(totalCost)
    }
  }, [checkOut, baseRate, checkIn])

  const handleSelectGuest = (guest: { id: string; name: string; email: string; phone: string }) => {
    setGuestId(guest.id)
    setGuestName(guest.name)
    setEmail(guest.email)
    setPhone(guest.phone)
  }

  const handleSelectRoom = (type: string, number: string, rate: number) => {
    setRoomType(type)
    setRoomNumber(number)
    setBaseRate(rate)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!guestName || !roomNumber) {
      alert("Please enter guest name and allocate a room number.")
      return
    }

    const newId = `B-${Math.floor(1000 + Math.random() * 9000)}`
    const walkInBooking: Booking = {
      id: newId,
      guestName,
      email,
      phone,
      roomNumber,
      roomType,
      checkIn,
      checkOut,
      status: "CHECKED_IN", // Walk-in is immediately CHECKED_IN
      paymentStatus: "PAID",   // Walk-in expects instant payments
      source: "WALK_IN",
      totalAmount,
      notes: "Walk-in registration.",
      activityLog: [
        {
          title: "Booking Created (Walk-In)",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          desc: "Walk-in check-in completed at Front Desk."
        },
        {
          title: "Checked In",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          desc: `Assigned Room ${roomNumber}. keys dispatched.`
        }
      ]
    }

    addBooking(walkInBooking)
    addNotification("Walk-In Complete", `Checked in ${guestName} to Room ${roomNumber}`, "booking")
    
    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "booking.checked_in", payload: walkInBooking }
    })
    window.dispatchEvent(customEvent)

    router.push(`/${locale}/bookings`)
  }

  return (
    <PageContainer
      title="Walk-In Booking Desk"
      description="Quick front desk allocation. Perform immediate room assignments and checks guest in today."
    >
      <div className="max-w-2xl mx-auto w-full grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="md:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              {/* Guest Profile selector */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  Guest Lookup
                </label>
                <GuestSelector onSelect={handleSelectGuest} selectedGuestId={guestId} />
              </div>

              {/* Guest Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Guest Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Guest name"
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Email</label>
                  <input
                    type="email"
                    required
                    placeholder="email@example.com"
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Phone Number</label>
                <input
                  type="text"
                  required
                  placeholder="+1 555-0100"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              {/* Room select */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  Select Room
                </label>
                <RoomSelector
                  onSelect={handleSelectRoom}
                  selectedRoomNumber={roomNumber}
                  selectedRoomType={roomType}
                />
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Sidebar Summary */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Check-Out Date</label>
                <input
                  type="date"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                />
              </div>

              <BookingSummary
                baseRate={baseRate}
                checkIn={checkIn}
                checkOut={checkOut}
              />

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" className="w-1/2 text-xs" onClick={() => router.push(`/${locale}/bookings`)}>
                  Cancel
                </Button>
                <Button type="submit" className="w-1/2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold" onClick={handleSubmit}>
                  Check In Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
