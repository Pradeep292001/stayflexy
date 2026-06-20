"use client"

import React, { use } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import BookingForm, { BookingFormData } from "@/components/bookings/BookingForm"
import { useBookingStore } from "@/infrastructure/store/booking-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"

interface EditBookingProps {
  params: Promise<{ bookingId: string }>
}

export default function EditBookingPage({ params }: EditBookingProps) {
  const { bookingId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"
  const { bookings, updateBooking } = useBookingStore()
  const { addNotification } = useNotificationStore()

  const booking = bookings.find((b) => b.id === bookingId)

  if (!booking) {
    return (
      <PageContainer title="Edit Reservation" description="Modify stay parameters.">
        <div className="text-center py-12 text-slate-400">
          <p>Reservation ID {bookingId} not found in systems.</p>
          <button onClick={() => router.push(`/${locale}/bookings`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Bookings Desk
          </button>
        </div>
      </PageContainer>
    )
  }

  const handleSubmit = (data: BookingFormData) => {
    updateBooking(bookingId, {
      guestName: data.guestName,
      email: data.email,
      phone: data.phone,
      roomNumber: data.roomNumber,
      roomType: data.roomType,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      source: data.source,
      totalAmount: data.totalAmount,
      notes: data.notes
    })

    addNotification("Reservation Modified", `Booking details updated for ${bookingId}`, "booking")
    router.push(`/${locale}/bookings`)
  }

  // Map booking shape to form values
  const initialFormValues = {
    guestId: "g-exist",
    guestName: booking.guestName,
    email: booking.email,
    phone: booking.phone,
    roomType: booking.roomType,
    roomNumber: booking.roomNumber,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    source: booking.source,
    totalAmount: booking.totalAmount,
    notes: booking.notes
  }

  return (
    <PageContainer
      title={`Edit Reservation: ${bookingId}`}
      description="Update guest profiles, change room allocations, or shift dates."
    >
      <div className="max-w-xl mx-auto w-full">
        <Card>
          <CardContent className="p-6">
            <BookingForm
              initialData={initialFormValues}
              onSubmit={handleSubmit}
              onCancel={() => router.push(`/${locale}/bookings`)}
              submitLabel="Save Changes"
            />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
