"use client"

import React, { use } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import GuestProfile from "@/components/guests/GuestProfile"
import { useGuestStore } from "@/infrastructure/store/guest-store"
import { ChevronLeft, Edit2, Trash2 } from "lucide-react"

interface GuestDetailsPageProps {
  params: Promise<{ guestId: string }>
}

export default function GuestDetailsPage({ params }: GuestDetailsPageProps) {
  const { guestId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { guests, deleteGuest } = useGuestStore()
  const guest = guests.find((g) => g.id === guestId)

  if (!guest) {
    return (
      <PageContainer title="Guest Profile" description="Inspect stays history.">
        <div className="text-center py-12 text-slate-400">
          <p>Guest Profile ID {guestId} not found in database.</p>
          <button onClick={() => router.push(`/${locale}/guests`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Guests CRM
          </button>
        </div>
      </PageContainer>
    )
  }

  const handleDelete = () => {
    if (confirm(`Delete guest profile ${guest.name} permanently?`)) {
      deleteGuest(guestId)
      router.push(`/${locale}/guests`)
    }
  }

  return (
    <PageContainer
      title={`Guest Profile: ${guest.name}`}
      description="Inspect stays histories, document identification audits, preferences, and loyalty program balances."
      action={
        <div className="flex gap-2">
          {/* Back button */}
          <button
            onClick={() => router.push(`/${locale}/guests`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to registry
          </button>

          {/* Edit button */}
          <button
            onClick={() => router.push(`/${locale}/guests/edit/${guestId}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Profile
          </button>

          {/* Delete button */}
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-950/40 bg-red-50/20 text-red-600 dark:text-red-400 hover:bg-red-50 hover:text-red-700 text-xs font-semibold shadow-sm transition-colors focus:outline-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Profile
          </button>
        </div>
      }
    >
      <GuestProfile guest={guest} />
    </PageContainer>
  )
}
