import React, { useState } from "react"
import { Guest } from "@/infrastructure/store/guest-store"
import { useLoyaltyStore } from "@/infrastructure/store/loyalty-store"
import IdentityCard from "./IdentityCard"
import PreferenceCard from "./PreferenceCard"
import LoyaltyCard from "./LoyaltyCard"
import GuestTimeline from "./GuestTimeline"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Calendar, User, CreditCard, Award, Heart, ShieldCheck, ArrowRightLeft } from "lucide-react"

interface GuestProfileProps {
  guest: Guest
}

export default function GuestProfile({ guest }: GuestProfileProps) {
  const { transactions } = useLoyaltyStore()
  const [activeTab, setActiveTab] = useState<"overview" | "stays" | "loyalty" | "preferences">("overview")

  const guestLoyaltyTransactions = transactions.filter(t => t.guestId === guest.id)

  return (
    <div className="space-y-6 text-left">
      {/* Visual Tiers Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Core name */}
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 flex flex-col justify-between h-40">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
              CRM Profile ID: {guest.id}
            </span>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-1">
              <User className="w-5 h-5 text-blue-500" />
              {guest.name}
            </h3>
          </div>

          <div className="flex gap-2">
            {guest.isVip && (
              <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-500 font-extrabold text-[9px] uppercase tracking-wider border border-red-500/10">
                VIP Account
              </span>
            )}
            <span className={`px-2 py-0.5 rounded border text-[9px] font-extrabold ${
              guest.isActive 
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/10"
                : "bg-slate-100 text-slate-400 border-slate-200"
            }`}>
              {guest.isActive ? "ACTIVE PROFILE" : "INACTIVE PROFILE"}
            </span>
          </div>
        </div>

        {/* Loyalty card rendering */}
        <LoyaltyCard guestId={guest.id} tier={guest.loyaltyTier} />

        {/* Dynamic statistics */}
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 flex flex-col justify-between h-40">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
              Stay statistics
            </span>
            <div className="text-3xl font-black text-slate-800 dark:text-slate-100 mt-2">
              {guest.visitFrequency} stays
            </div>
          </div>
          <div className="text-[10px] text-slate-400 font-semibold uppercase">
            Active history timeline synced
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-bold gap-4">
        {([
          { key: "overview", label: "Overview & ID", icon: ShieldCheck },
          { key: "stays", label: "Stay History", icon: Calendar },
          { key: "loyalty", label: "Loyalty Ledger", icon: Award },
          { key: "preferences", label: "Comfort Preferences", icon: Heart }
        ] as const).map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 pb-2 border-b-2 transition-colors focus:outline-none ${
                isActive
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tabs Contents */}
      <div className="space-y-6">
        {activeTab === "overview" && (
          <IdentityCard
            documentType={guest.documentType}
            documentNumber={guest.documentNumber}
            nationality={guest.nationality}
            address={guest.address}
          />
        )}

        {activeTab === "stays" && (
          <Card>
            <CardContent className="p-4">
              <GuestTimeline stayHistory={guest.stayHistory} />
            </CardContent>
          </Card>
        )}

        {activeTab === "loyalty" && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Points Transactions Ledger
              </h4>
              
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                      <th className="p-3">Transaction ID</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Ledger Action</th>
                      <th className="p-3 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                    {guestLoyaltyTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400 select-none">
                          No loyalty ledger transactions recorded.
                        </td>
                      </tr>
                    ) : (
                      guestLoyaltyTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-300">
                          <td className="p-3 font-mono font-bold">{tx.id}</td>
                          <td className="p-3 font-medium text-slate-400">{tx.date}</td>
                          <td className="p-3 font-medium text-slate-600 dark:text-slate-300">{tx.description}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold border ${
                              tx.type === "earn" 
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/10"
                                : "bg-red-500/10 text-red-600 border-red-500/10"
                            }`}>
                              {tx.type === "earn" ? "EARNED" : "REDEEMED"}
                            </span>
                          </td>
                          <td className={`p-3 text-right font-black ${
                            tx.type === "earn" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                          }`}>
                            {tx.type === "earn" ? `+${tx.points}` : `-${tx.points}`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "preferences" && (
          <PreferenceCard preferences={guest.preferences} notes={guest.notes} />
        )}
      </div>
    </div>
  )
}
