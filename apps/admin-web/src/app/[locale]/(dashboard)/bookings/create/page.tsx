"use client"

import React from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import BookingForm, { BookingFormData } from "@/components/bookings/BookingForm"
import { useBookingStore, Booking } from "@/infrastructure/store/booking-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"

export default function CreateBookingPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const { addBooking } = useBookingStore()
  const { addNotification } = useNotificationStore()

  const handleSubmit = (data: BookingFormData) => {
    const newId = `B-${Math.floor(1000 + Math.random() * 9000)}`
    const newBooking: Booking = {
      id: newId,
      guestName: data.guestName,
      email: data.email,
      phone: data.phone,
      roomNumber: data.roomNumber,
      roomType: data.roomType,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      source: data.source,
      totalAmount: data.totalAmount,
      notes: data.notes || "",
      activityLog: [
        {
          title: "Booking Created",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          desc: "Reservation created via the Booking Desk Console."
        }
      ]
    }

    addBooking(newBooking)
    addNotification("New Reservation", `Booking ${newId} confirmed for ${data.guestName}`, "booking")
    
    // Dispatch local custom window event for real-time WebSocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "booking.created", payload: newBooking }
    })
    window.dispatchEvent(customEvent)

    router.push(`/${locale}/bookings`)
  }

  return (
    <PageContainer
      title="Create New Reservation"
      description="Add guest details, choose room category, allocate check-in/out slots, and confirm booking billing rates."
    >
      <div className="max-w-xl mx-auto w-full">
        <Card>
          <CardContent className="p-6">
            <BookingForm
              onSubmit={handleSubmit}
              onCancel={() => router.push(`/${locale}/bookings`)}
              submitLabel="Confirm Booking"
            />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
