"use client"

import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useLoyaltyStore } from "@/infrastructure/store/loyalty-store"
import { useGuestStore } from "@/infrastructure/store/guest-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Award, Search, Coins, ArrowUpRight, ArrowDownRight, Gift, PlusCircle, ChevronRight } from "lucide-react"
import LoyaltyCard from "@/components/guests/LoyaltyCard"

export default function LoyaltyDashboardPage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { balances, transactions, addTransaction } = useLoyaltyStore()
  const { guests } = useGuestStore()

  // State variables
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedGuestId, setSelectedGuestId] = useState("")
  const [actionType, setActionType] = useState<"earn" | "redeem">("earn")
  const [pointsAmount, setPointsAmount] = useState(100)
  const [descriptionInput, setDescriptionInput] = useState("")

  // Filtered members
  const loyaltyGuests = guests.filter(g => g.loyaltyTier !== "NONE")
  
  const filteredBalances = balances.filter(b => {
    const guest = guests.find(g => g.id === b.guestId)
    if (!guest) return false
    const matchSearch = guest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        guest.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        guest.email.toLowerCase().includes(searchTerm.toLowerCase())
    return matchSearch
  })

  // Summary counts
  const totalMembers = loyaltyGuests.length
  const totalPointsBalance = balances.reduce((acc, curr) => acc + curr.pointsBalance, 0)
  const totalPointsEarned = balances.reduce((acc, curr) => acc + curr.pointsEarned, 0)
  const totalPointsRedeemed = balances.reduce((acc, curr) => acc + curr.pointsRedeemed, 0)

  // Handle transaction submit
  const handleTransactionSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGuestId || pointsAmount <= 0) return

    const selectedGuest = guests.find(g => g.id === selectedGuestId)
    if (!selectedGuest) return

    // If redeeming, check if guest has sufficient points
    if (actionType === "redeem") {
      const balance = balances.find(b => b.guestId === selectedGuestId)
      const currentPoints = balance ? balance.pointsBalance : 0
      if (currentPoints < pointsAmount) {
        alert(`Insufficient points! Guest only has ${currentPoints} PTS. Cannot redeem ${pointsAmount} PTS.`)
        return
      }
    }

    const txId = `TX-${Math.floor(1000 + Math.random() * 9000)}`
    const desc = descriptionInput || (actionType === "earn" ? "Staff manual points grant" : "Staff manual points redemption")

    addTransaction({
      id: txId,
      guestId: selectedGuestId,
      type: actionType,
      points: pointsAmount,
      description: desc,
      date: new Date().toISOString().slice(0, 16).replace("T", " ")
    })

    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: {
        type: "loyalty.updated",
        payload: {
          guestId: selectedGuestId,
          points: pointsAmount,
          type: actionType,
          description: desc
        }
      }
    })
    window.dispatchEvent(customEvent)

    // Reset forms
    setDescriptionInput("")
    setPointsAmount(100)
    alert(`Success: ${actionType === "earn" ? "Rewarded" : "Redeemed"} ${pointsAmount} points for ${selectedGuest.name}`)
  }

  // Quick rewards catalogs
  const rewardCatalog = [
    { title: "Complimentary Late Check-out", points: 500, desc: "Extended departure till 4:00 PM" },
    { title: "Free Room Spa Service", points: 1200, desc: "A 45-minute therapeutic massage package" },
    { title: "Dining Credit Voucher ($50)", points: 1500, desc: "To be used in the hotel's gourmet restaurant" },
    { title: "Luxury Suite Room Upgrade", points: 2500, desc: "Upgrade one night stay to Executive suite" }
  ]

  const applyCatalogRedemption = (guestId: string, item: typeof rewardCatalog[0]) => {
    const balance = balances.find(b => b.guestId === guestId)
    const currentPoints = balance ? balance.pointsBalance : 0
    if (currentPoints < item.points) {
      alert(`Insufficient points! ${item.title} requires ${item.points} PTS but guest only has ${currentPoints} PTS.`)
      return
    }

    const txId = `TX-${Math.floor(1000 + Math.random() * 9000)}`
    addTransaction({
      id: txId,
      guestId,
      type: "redeem",
      points: item.points,
      description: `Redeemed: ${item.title}`,
      date: new Date().toISOString().slice(0, 16).replace("T", " ")
    })

    // Dispatch local custom event
    window.dispatchEvent(new CustomEvent("ws-event-received", {
      detail: {
        type: "loyalty.updated",
        payload: {
          guestId,
          points: item.points,
          type: "redeem",
          description: `Redeemed: ${item.title}`
        }
      }
    }))

    alert(`Successfully redeemed ${item.title} for guest.`)
  }

  return (
    <PageContainer
      title="Loyalty & Club Rewards Dashboard"
      description="Track metallic tiers, manage points adjustments, and process reward redemptions."
    >
      {/* 1. Header summary stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Club Members</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalMembers}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Award className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Active Points</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalPointsBalance}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
              <Coins className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">All-Time Earned</span>
              <h3 className="text-2xl font-black text-green-600 dark:text-green-400">+{totalPointsEarned}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">All-Time Redeemed</span>
              <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">-{totalPointsRedeemed}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <ArrowDownRight className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2. Left and center columns: Members list & Catalog */}
        <div className="lg:col-span-2 space-y-6">
          {/* Members search & metallic loyalty card list */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle className="text-sm font-bold">Loyalty Accounts Directory</CardTitle>
                <CardDescription className="text-xs">Search client balances and view virtual credit-grade loyalty cards.</CardDescription>
              </div>
              <div className="relative w-48 sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search guest name or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                />
              </div>
            </CardHeader>
            <CardContent>
              {filteredBalances.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  No active loyalty accounts matched the filters.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredBalances.map((b) => {
                    const guest = guests.find(g => g.id === b.guestId)
                    if (!guest) return null

                    return (
                      <div
                        key={b.guestId}
                        onClick={() => setSelectedGuestId(b.guestId)}
                        className={`cursor-pointer transition-all duration-200 rounded-2xl relative ${
                          selectedGuestId === b.guestId
                            ? "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-950"
                            : "opacity-85 hover:opacity-100"
                        }`}
                      >
                        <LoyaltyCard guestId={b.guestId} tier={guest.loyaltyTier} />
                        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-b-xl border-t border-slate-200 dark:border-slate-800 text-left -mt-2 flex items-center justify-between text-[10px]">
                          <div>
                            <span className="font-bold text-slate-700 dark:text-slate-300">{guest.name}</span>
                            <span className="text-slate-400 ml-1.5">{guest.email}</span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick redemption catalog */}
          {selectedGuestId && (
            <Card className="animate-in fade-in duration-300">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-blue-500" />
                      Redemption Catalog for: {guests.find(g => g.id === selectedGuestId)?.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Redeem client rewards vouchers directly against their points balance.
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    className="text-[10px] h-7 px-2.5"
                    onClick={() => setSelectedGuestId("")}
                  >
                    Deselect
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rewardCatalog.map((item, index) => {
                    const balance = balances.find(b => b.guestId === selectedGuestId)
                    const currentPoints = balance ? balance.pointsBalance : 0
                    const isAffordable = currentPoints >= item.points

                    return (
                      <div
                        key={index}
                        className={`p-3 rounded-lg border flex flex-col justify-between text-left text-xs ${
                          isAffordable
                            ? "bg-slate-50/55 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800"
                            : "bg-slate-100/30 dark:bg-slate-900/5 border-slate-100 dark:border-slate-900 opacity-60"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex justify-between items-start">
                            <span className="font-bold text-slate-700 dark:text-slate-200">{item.title}</span>
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                              {item.points} PTS
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400">{item.desc}</p>
                        </div>
                        <div className="pt-3 flex justify-end">
                          <button
                            disabled={!isAffordable}
                            onClick={() => applyCatalogRedemption(selectedGuestId, item)}
                            className="text-[9px] font-extrabold uppercase bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 px-2 py-1 rounded disabled:opacity-40 disabled:pointer-events-none transition-colors"
                          >
                            Redeem Reward
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Transactions Ledger */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Rewards Activity Ledger</CardTitle>
              <CardDescription className="text-xs">Chronological timeline audits of earning activities and vouchers redemptions.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
                  <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80">
                    <tr>
                      <th className="py-2.5 px-3">Date / Time</th>
                      <th className="py-2.5 px-3">Guest Name</th>
                      <th className="py-2.5 px-3">Transaction Description</th>
                      <th className="py-2.5 px-3 text-right">Points Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {transactions.map((tx) => {
                      const guestName = guests.find((g) => g.id === tx.guestId)?.name || `Guest (${tx.guestId})`
                      const isEarn = tx.type === "earn"

                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="py-2.5 px-3 font-medium text-slate-400">{tx.date}</td>
                          <td className="py-2.5 px-3">
                            <span
                              onClick={() => router.push(`/${locale}/guests/${tx.guestId}`)}
                              className="font-bold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
                            >
                              {guestName}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 max-w-[200px] truncate">{tx.description}</td>
                          <td className={`py-2.5 px-3 font-black text-right ${isEarn ? "text-green-600 dark:text-green-400" : "text-rose-600 dark:text-rose-400"}`}>
                            {isEarn ? "+" : "-"}{tx.points}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 3. Right column: Manual points adjustment panel */}
        <div className="space-y-6">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <PlusCircle className="w-4.5 h-4.5 text-blue-500" />
                Staff points adjustment
              </CardTitle>
              <CardDescription className="text-xs">
                Manually record rewards accrual or apply points redemption vouchers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTransactionSubmit} className="space-y-4 text-left">
                {/* Guest dropdown selector */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Select Target Guest</label>
                  <select
                    value={selectedGuestId}
                    onChange={(e) => setSelectedGuestId(e.target.value)}
                    required
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  >
                    <option value="">-- Choose guest --</option>
                    {guests.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.id} - {g.loyaltyTier})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Adjustment Mode */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Adjustment Type</label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setActionType("earn")}
                      className={`py-1.5 text-xs font-semibold rounded border transition-colors ${
                        actionType === "earn"
                          ? "bg-green-500/10 border-green-500 text-green-600 dark:text-green-400"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                      }`}
                    >
                      Earn Points (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionType("redeem")}
                      className={`py-1.5 text-xs font-semibold rounded border transition-colors ${
                        actionType === "redeem"
                          ? "bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-400"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                      }`}
                    >
                      Redeem Points (-)
                    </button>
                  </div>
                </div>

                {/* Amount input */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Points Value</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={pointsAmount}
                    onChange={(e) => setPointsAmount(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  />
                </div>

                {/* Description input */}
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Transaction remark</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Earned during checking-in package promotion"
                    value={descriptionInput}
                    onChange={(e) => setDescriptionInput(e.target.value)}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  />
                </div>

                {/* Apply button */}
                <Button
                  type="submit"
                  disabled={!selectedGuestId}
                  className="w-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white pt-2.5 pb-2.5"
                >
                  Record Adjustment
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
