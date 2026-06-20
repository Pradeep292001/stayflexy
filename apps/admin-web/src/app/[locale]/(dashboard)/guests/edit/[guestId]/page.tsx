"use client"

import React, { use } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import GuestForm, { GuestFormData } from "@/components/guests/GuestForm"
import { useGuestStore, Guest } from "@/infrastructure/store/guest-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"

interface EditGuestPageProps {
  params: Promise<{ guestId: string }>
}

export default function EditGuestPage({ params }: EditGuestPageProps) {
  const { guestId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { guests, updateGuest } = useGuestStore()
  const { addNotification } = useNotificationStore()

  const guest = guests.find((g) => g.id === guestId)

  if (!guest) {
    return (
      <PageContainer title="Edit Guest Profile" description="Modify guest details.">
        <div className="text-center py-12 text-slate-400">
          <p>Guest Profile ID {guestId} not found in database.</p>
          <button onClick={() => router.push(`/${locale}/guests`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Guests CRM
          </button>
        </div>
      </PageContainer>
    )
  }

  const initialData: Partial<GuestFormData> = {
    name: guest.name,
    email: guest.email,
    phone: guest.phone,
    nationality: guest.nationality,
    documentType: guest.documentType,
    documentNumber: guest.documentNumber,
    address: guest.address,
    loyaltyTier: guest.loyaltyTier,
    isVip: guest.isVip,
    isActive: guest.isActive,
    preferencesInput: guest.preferences?.join(", ") || "",
    tagsInput: guest.tags?.join(", ") || "",
    notes: guest.notes || ""
  }

  const handleSubmit = (data: GuestFormData) => {
    const preferences = data.preferencesInput
      ? data.preferencesInput.split(",").map(p => p.trim()).filter(Boolean)
      : []
    
    const tags = data.tagsInput
      ? data.tagsInput.split(",").map(t => t.trim()).filter(Boolean)
      : []

    const updates: Partial<Guest> = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      nationality: data.nationality,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      address: data.address,
      loyaltyTier: data.loyaltyTier,
      isVip: data.isVip,
      isActive: data.isActive,
      preferences,
      tags,
      notes: data.notes || ""
    }

    updateGuest(guestId, updates)
    addNotification("Profile Updated", `Guest profile ${data.name} details modified`, "system")

    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "guest.updated", payload: { id: guestId, ...updates } }
    })
    window.dispatchEvent(customEvent)

    router.push(`/${locale}/guests/${guestId}`)
  }

  return (
    <PageContainer
      title={`Edit Profile: ${guest.name}`}
      description="Update guest contact numbers, addresses, verification parameters, and comfort settings."
    >
      <div className="max-w-xl mx-auto w-full">
        <Card>
          <CardContent className="p-6">
            <GuestForm
              initialData={initialData}
              onSubmit={handleSubmit}
              onCancel={() => router.push(`/${locale}/guests/${guestId}`)}
              submitLabel="Update Profile"
            />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
