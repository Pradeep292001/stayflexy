"use client"

import React from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import GuestForm, { GuestFormData } from "@/components/guests/GuestForm"
import { useGuestStore, Guest } from "@/infrastructure/store/guest-store"
import { useLoyaltyStore } from "@/infrastructure/store/loyalty-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"

export default function CreateGuestPage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { addGuest } = useGuestStore()
  const { createBalance } = useLoyaltyStore()
  const { addNotification } = useNotificationStore()

  const handleSubmit = (data: GuestFormData) => {
    const newId = `G-${Math.floor(5000 + Math.random() * 4999)}`
    
    const preferences = data.preferencesInput
      ? data.preferencesInput.split(",").map(p => p.trim()).filter(Boolean)
      : []
    
    const tags = data.tagsInput
      ? data.tagsInput.split(",").map(t => t.trim()).filter(Boolean)
      : []

    const newGuest: Guest = {
      id: newId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      nationality: data.nationality,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      address: data.address,
      loyaltyTier: data.loyaltyTier,
      visitFrequency: 0,
      isVip: data.isVip,
      isActive: data.isActive,
      preferences,
      tags,
      notes: data.notes || "",
      stayHistory: []
    }

    addGuest(newGuest)
    createBalance(newId) // Create default points entry
    addNotification("Profile Registered", `Guest profile ${data.name} added to CRM`, "system")
    
    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "guest.created", payload: newGuest }
    })
    window.dispatchEvent(customEvent)

    router.push(`/${locale}/guests`)
  }

  return (
    <PageContainer
      title="Create Guest Profile"
      description="Add guest personal contact details, documents verification parameters, and comfort tags."
    >
      <div className="max-w-xl mx-auto w-full">
        <Card>
          <CardContent className="p-6">
            <GuestForm
              onSubmit={handleSubmit}
              onCancel={() => router.push(`/${locale}/guests`)}
              submitLabel="Register Profile"
            />
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
