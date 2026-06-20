"use client"

import React from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useGuestStore, Guest } from "@/infrastructure/store/guest-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { Globe, Tags, Award, CheckCircle2, ShieldCheck, Heart, User, Sparkles } from "lucide-react"

export default function GuestProfilesMetadataPage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { guests } = useGuestStore()

  // 1. Calculations
  const totalProfiles = guests.length
  const vipCount = guests.filter(g => g.isVip).length
  const activeCount = guests.filter(g => g.isActive).length
  const inactiveCount = totalProfiles - activeCount

  // Nationality frequency
  const nationalityMap = guests.reduce((acc, curr) => {
    acc[curr.nationality] = (acc[curr.nationality] || 0) + 1
    return acc
  }, {} as Record<string, number>)
  const sortedNationalities = Object.entries(nationalityMap).sort((a, b) => b[1] - a[1])

  // Loyalty tier frequency
  const tierMap = guests.reduce((acc, curr) => {
    acc[curr.loyaltyTier] = (acc[curr.loyaltyTier] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Preferences frequency
  const prefMap = guests.flatMap(g => g.preferences || []).reduce((acc, curr) => {
    acc[curr] = (acc[curr] || 0) + 1
    return acc
  }, {} as Record<string, number>)
  const sortedPreferences = Object.entries(prefMap).sort((a, b) => b[1] - a[1])

  // Tags frequency
  const tagMap = guests.flatMap(g => g.tags || []).reduce((acc, curr) => {
    acc[curr] = (acc[curr] || 0) + 1
    return acc
  }, {} as Record<string, number>)
  const sortedTags = Object.entries(tagMap).sort((a, b) => b[1] - a[1])

  // VIP list
  const vipGuests = guests.filter(g => g.isVip)

  return (
    <PageContainer
      title="Guests CRM Metadata Analytics"
      description="Database breakdown reporting nationalities, loyalty memberships, tags frequencies, and customer comfort preferences."
    >
      {/* 2. KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total CRM Profiles</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalProfiles}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <User className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">VIP Members</span>
              <h3 className="text-2xl font-black text-amber-500">{vipCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Registry</span>
              <h3 className="text-2xl font-black text-green-600 dark:text-green-400">{activeCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inactive Archive</span>
              <h3 className="text-2xl font-black text-slate-400">{inactiveCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-400">
              <User className="w-5 h-5 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Nationality breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-left">
              <Globe className="w-4.5 h-4.5 text-blue-500" />
              Nationalities Distribution
            </CardTitle>
            <CardDescription className="text-xs text-left">Geographical origin classification of registered client accounts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {sortedNationalities.map(([nat, count]) => {
              const percentage = Math.round((count / totalProfiles) * 100)
              return (
                <div key={nat} className="space-y-1 text-left text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{nat}</span>
                    <span className="text-slate-400">{count} guests ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Loyalty Tier Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-left">
              <Award className="w-4.5 h-4.5 text-amber-500" />
              Loyalty Club Breakdown
            </CardTitle>
            <CardDescription className="text-xs text-left">Distribution status counts across metallic card program levels.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {["GOLD", "SILVER", "BRONZE", "NONE"].map((tier) => {
              const count = tierMap[tier] || 0
              const percentage = Math.round((count / totalProfiles) * 100)
              const colors: Record<string, string> = {
                GOLD: "bg-amber-500",
                SILVER: "bg-slate-400",
                BRONZE: "bg-orange-600",
                NONE: "bg-slate-800 dark:bg-slate-700"
              }

              return (
                <div key={tier} className="space-y-1 text-left text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="font-extrabold">{tier}</span>
                    <span className="text-slate-400">{count} accounts ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className={`${colors[tier]} h-2 rounded-full`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Comfort Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-left">
              <Heart className="w-4.5 h-4.5 text-rose-500" />
              Popular Guest Comfort Preferences
            </CardTitle>
            <CardDescription className="text-xs text-left">Aggregate occurrences of room setup requests and services tags.</CardDescription>
          </CardHeader>
          <CardContent>
            {sortedPreferences.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">No preference tags recorded yet.</div>
            ) : (
              <div className="flex flex-wrap gap-2 justify-start">
                {sortedPreferences.map(([pref, freq]) => (
                  <div
                    key={pref}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    <span>{pref}</span>
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[9px] font-black">
                      {freq}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* CRM tags */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-left">
              <Tags className="w-4.5 h-4.5 text-indigo-500" />
              Active CRM Tags Frequencies
            </CardTitle>
            <CardDescription className="text-xs text-left">Classification tags applied manually by staff to customer accounts.</CardDescription>
          </CardHeader>
          <CardContent>
            {sortedTags.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">No CRM tags recorded yet.</div>
            ) : (
              <div className="flex flex-wrap gap-2 justify-start">
                {sortedTags.map(([tag, freq]) => (
                  <div
                    key={tag}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    <span className="font-semibold">{tag}</span>
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[9px] font-black">
                      {freq}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* VIP Registry Quick list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-left">
            <Sparkles className="w-4.5 h-4.5 text-amber-500" />
            VIP Customer Directory Registry
          </CardTitle>
          <CardDescription className="text-xs text-left">Quick registry of accounts flagged with high priority VIP indicators.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
              <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b border-slate-100 dark:border-slate-800/80">
                <tr>
                  <th className="py-2.5 px-4">Guest Name</th>
                  <th className="py-2.5 px-4">Nationality</th>
                  <th className="py-2.5 px-4">Loyalty Tier</th>
                  <th className="py-2.5 px-4">Total Visited</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {vipGuests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-400">
                      No VIP accounts registered in database.
                    </td>
                  </tr>
                ) : (
                  vipGuests.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-slate-200">{g.name}</td>
                      <td className="py-2.5 px-4">{g.nationality}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-extrabold text-amber-600 dark:text-amber-500">{g.loyaltyTier}</span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold">{g.visitFrequency} stays</td>
                      <td className="py-2.5 px-4">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${g.isActive ? "bg-green-500/10 text-green-600 dark:text-green-400" : "bg-slate-100 text-slate-500"}`}>
                          {g.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => router.push(`/${locale}/guests/${g.id}`)}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-[10px] font-bold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
