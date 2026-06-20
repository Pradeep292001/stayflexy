"use client"

import React, { use } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import StatusBadge from "@/components/bookings/StatusBadge"
import BookingTimeline from "@/components/bookings/BookingTimeline"
import { useBookingStore } from "@/infrastructure/store/booking-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"
import { Calendar, User, ChevronLeft, Trash2, Edit2, CheckCircle2, XCircle, ArrowRightLeft } from "lucide-react"

interface BookingDetailsProps {
  params: Promise<{ bookingId: string }>
}

export default function BookingDetailsPage({ params }: BookingDetailsProps) {
  const { bookingId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"
  const { bookings, checkInBooking, checkOutBooking, cancelBooking, deleteBooking } = useBookingStore()
  const { addNotification } = useNotificationStore()

  const booking = bookings.find((b) => b.id === bookingId)

  if (!booking) {
    return (
      <PageContainer title="Booking Profile" description="Inspect stay logs.">
        <div className="text-center py-12 text-slate-400">
          <p>Booking Reference ID {bookingId} not found in database.</p>
          <button onClick={() => router.push(`/${locale}/bookings`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Bookings Desk
          </button>
        </div>
      </PageContainer>
    )
  }

  const handleCheckIn = () => {
    checkInBooking(bookingId, booking.roomNumber)
    addNotification("Guest Checked In", `${booking.guestName}checked in to Room ${booking.roomNumber}`, "room")
  }

  const handleCheckOut = () => {
    checkOutBooking(bookingId)
    addNotification("Guest Checked Out", `${booking.guestName} checked out of Room ${booking.roomNumber}`, "room")
  }

  const handleCancel = () => {
    cancelBooking(bookingId)
    addNotification("Booking Cancelled", `Booking ${bookingId} has been cancelled`, "booking")
  }

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this booking record?")) {
      deleteBooking(bookingId)
      addNotification("Booking Deleted", `Booking ${bookingId} record deleted`, "booking")
      router.push(`/${locale}/bookings`)
    }
  }

  return (
    <PageContainer
      title={`Booking Details: ${bookingId}`}
      description="Inspect guest history, allocated property units, invoices, and stay timeline audits."
      action={
        <div className="flex gap-2">
          {/* Back button */}
          <button
            onClick={() => router.push(`/${locale}/bookings`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to list
          </button>

          {/* Edit button */}
          <button
            onClick={() => router.push(`/${locale}/bookings/edit/${bookingId}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit
          </button>

          {/* Delete button */}
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-950/40 bg-red-50/20 text-red-600 dark:text-red-400 hover:bg-red-50 hover:text-red-700 text-xs font-semibold shadow-sm transition-colors focus:outline-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      }
    >
      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Main Details block */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest profile card */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-500" />
                Guest Profile & Contact Info
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">First & Last Name</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{booking.guestName}</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Contact Email</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{booking.email}</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Phone Number</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{booking.phone}</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Reservation Source</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block uppercase">{booking.source || "DIRECT"}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Stay Status Badge</span>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={booking.status} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Room Allocation Info */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-500" />
                Room Allocation & Stay Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Assigned Room Unit</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">Room {booking.roomNumber} ({booking.roomType})</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Check-In / Out Dates</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{booking.checkIn} to {booking.checkOut}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Stay Notes & Requests</span>
                <p className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 border leading-relaxed">
                  {booking.notes || "No requests logged for this stay."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar logs */}
        <div className="space-y-6">
          {/* Operations Actions Card */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900">
              <CardTitle className="text-sm font-bold">Front-Desk Operations</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {booking.status === "CONFIRMED" && (
                <Button className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5" onClick={handleCheckIn}>
                  <CheckCircle2 className="w-4 h-4" />
                  Perform Check In
                </Button>
              )}
              {booking.status === "CHECKED_IN" && (
                <Button className="w-full text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center justify-center gap-1.5" onClick={handleCheckOut}>
                  <ArrowRightLeft className="w-4 h-4" />
                  Perform Check Out
                </Button>
              )}
              {booking.status !== "CANCELLED" && booking.status !== "CHECKED_OUT" && (
                <Button variant="outline" className="w-full text-xs border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 font-bold flex items-center justify-center gap-1.5" onClick={handleCancel}>
                  <XCircle className="w-4 h-4" />
                  Cancel Reservation
                </Button>
              )}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border text-[11px] space-y-2 mt-2">
                <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
                  <span>Billing Subtotal:</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">${booking.totalAmount}</span>
                </div>
                <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
                  <span>Billing Status:</span>
                  <span className="font-extrabold"><StatusBadge status={booking.paymentStatus} /></span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline audit log card */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Timeline Audit Logs
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <BookingTimeline activityLog={booking.activityLog} />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
