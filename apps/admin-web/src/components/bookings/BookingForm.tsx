"use client"

import React, { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import GuestSelector from "./GuestSelector"
import RoomSelector from "./RoomSelector"
import BookingSummary from "./BookingSummary"
import { Button } from "@smartflexi/shared-design-system"

// Zod Validation Schema
const bookingSchema = z.object({
  guestId: z.string().min(1, "Please select or search a guest profile"),
  guestName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(5, "Please enter a valid phone number"),
  roomType: z.string().min(1, "Please select a room category"),
  roomNumber: z.string().min(1, "Please select a room number"),
  checkIn: z.string().min(1, "Please select check-in date"),
  checkOut: z.string().min(1, "Please select check-out date"),
  source: z.enum(["OTA", "WALK_IN", "DIRECT", "OTHER"]),
  totalAmount: z.number().min(0),
  notes: z.string().optional()
})

export type BookingFormData = z.infer<typeof bookingSchema>

interface BookingFormProps {
  initialData?: Partial<BookingFormData>
  onSubmit: (data: BookingFormData) => void
  onCancel: () => void
  submitLabel?: string
}

export default function BookingForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel = "Save Reservation"
}: BookingFormProps) {
  
  const [step, setStep] = useState(1)
  const [baseRate, setBaseRate] = useState(initialData?.totalAmount ? initialData.totalAmount / 1.18 : 120)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      guestId: initialData?.guestId || "",
      guestName: initialData?.guestName || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      roomType: initialData?.roomType || "",
      roomNumber: initialData?.roomNumber || "",
      checkIn: initialData?.checkIn || new Date().toISOString().split("T")[0],
      checkOut: initialData?.checkOut || new Date(Date.now() + 86400000).toISOString().split("T")[0],
      source: initialData?.source || "DIRECT",
      totalAmount: initialData?.totalAmount || 0,
      notes: initialData?.notes || ""
    }
  })

  const watchCheckIn = watch("checkIn")
  const watchCheckOut = watch("checkOut")
  const watchRoomNumber = watch("roomNumber")
  const watchRoomType = watch("roomType")
  const watchGuestId = watch("guestId")

  // Recalculate billing amount totals on rate/nights updates
  useEffect(() => {
    if (watchCheckIn && watchCheckOut && baseRate) {
      const start = new Date(watchCheckIn)
      const end = new Date(watchCheckOut)
      const diffTime = Math.abs(end.getTime() - start.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1
      const totalCost = Math.round(baseRate * diffDays * 1.18 * 100) / 100
      setValue("totalAmount", totalCost)
    }
  }, [watchCheckIn, watchCheckOut, baseRate, setValue])

  const handleSelectGuest = (guest: { id: string; name: string; email: string; phone: string }) => {
    setValue("guestId", guest.id)
    setValue("guestName", guest.name)
    setValue("email", guest.email)
    setValue("phone", guest.phone)
  }

  const handleSelectRoom = (roomType: string, roomNumber: string, rate: number) => {
    setValue("roomType", roomType)
    setValue("roomNumber", roomNumber)
    setBaseRate(rate)
  }

  const handleFormSubmit = (data: BookingFormData) => {
    onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 text-left">
      {/* Dynamic Multi-Step header navigation */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Step {step} of 3</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep(prev => prev - 1)}
            className="px-2.5 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={step === 3}
            onClick={() => setStep(prev => prev + 1)}
            className="px-2.5 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* STEP 1: Guest Information Lookup */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">
              Guest Profile Lookup
            </label>
            <GuestSelector onSelect={handleSelectGuest} selectedGuestId={watchGuestId} />
            {errors.guestId && <p className="text-[10px] text-red-500 mt-1">{errors.guestId.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">First & Last Name</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="Full name"
                {...register("guestName")}
              />
              {errors.guestName && <p className="text-[10px] text-red-500 mt-1">{errors.guestName.message}</p>}
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Email Account</label>
              <input
                type="email"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="email@example.com"
                {...register("email")}
              />
              {errors.email && <p className="text-[10px] text-red-500 mt-1">{errors.email.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Contact Phone</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="+1 555-0100"
                {...register("phone")}
              />
              {errors.phone && <p className="text-[10px] text-red-500 mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Reservation Source</label>
              <select
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                {...register("source")}
              >
                <option value="DIRECT">Direct Website</option>
                <option value="OTA">Online Travel Agent (OTA)</option>
                <option value="WALK_IN">Walk-In Desk</option>
                <option value="OTHER">Other Channels</option>
              </select>
              {errors.source && <p className="text-[10px] text-red-500 mt-1">{errors.source.message}</p>}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Room Allocation & Dates */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Check-in Date</label>
              <input
                type="date"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                {...register("checkIn")}
              />
              {errors.checkIn && <p className="text-[10px] text-red-500 mt-1">{errors.checkIn.message}</p>}
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Check-out Date</label>
              <input
                type="date"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                {...register("checkOut")}
              />
              {errors.checkOut && <p className="text-[10px] text-red-500 mt-1">{errors.checkOut.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">
              Property Rooms Selector
            </label>
            <RoomSelector
              onSelect={handleSelectRoom}
              selectedRoomNumber={watchRoomNumber}
              selectedRoomType={watchRoomType}
            />
            {(errors.roomType || errors.roomNumber) && (
              <p className="text-[10px] text-red-500 mt-1">Please select both category and specific room number</p>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: Billing Summary & Notes */}
      {step === 3 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <BookingSummary
            baseRate={baseRate}
            checkIn={watchCheckIn}
            checkOut={watchCheckOut}
          />

          <div>
            <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Stay notes & Special Requests</label>
            <textarea
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none min-h-[60px]"
              placeholder="Prefers high floor, quiet room, late check-in..."
              {...register("notes")}
            />
          </div>
        </div>
      )}

      {/* Footer controls */}
      <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        <Button type="button" variant="outline" className="w-1/2 text-xs" onClick={onCancel}>
          Cancel
        </Button>
        {step === 3 ? (
          <Button type="submit" className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold">
            {submitLabel}
          </Button>
        ) : (
          <Button
            type="button"
            className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
            onClick={() => setStep(prev => Math.min(3, prev + 1))}
          >
            Continue Form
          </Button>
        )}
      </div>
    </form>
  )
}
