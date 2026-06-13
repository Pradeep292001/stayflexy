"use client"

import React, { useState, useEffect } from "react"
import { useOrganizationStore } from "../infrastructure/store/organization-store"
import { useHotelStore } from "../infrastructure/store/hotel-store"

export default function HotelSwitcher() {
  const { organizations, activeOrganizationId, setActiveOrganizationId, hydrateOrganization } = useOrganizationStore()
  const { hotels, activeHotelId, setActiveHotelId, hydrateHotel } = useHotelStore()
  const [isOrgOpen, setIsOrgOpen] = useState(false)
  const [isHotelOpen, setIsHotelOpen] = useState(false)

  // Initialize and hydrate context from cookies
  useEffect(() => {
    hydrateOrganization()
    hydrateHotel()
  }, [hydrateOrganization, hydrateHotel])

  const activeOrg = organizations.find(o => o.id === activeOrganizationId) || organizations[0]
  
  // Filter hotels by active organization
  const filteredHotels = hotels.filter(h => h.organizationId === activeOrganizationId)
  const activeHotel = filteredHotels.find(h => h.id === activeHotelId) || filteredHotels[0] || hotels.find(h => h.organizationId === activeOrg?.id) || hotels[0]

  // Set default values if not configured
  useEffect(() => {
    if (!activeOrganizationId && activeOrg) {
      setActiveOrganizationId(activeOrg.id)
    }
    if (!activeHotelId && activeHotel) {
      setActiveHotelId(activeHotel.id)
    }
  }, [activeOrganizationId, activeHotelId, activeOrg, activeHotel, setActiveOrganizationId, setActiveHotelId])

  const handleOrgChange = (id: string) => {
    setActiveOrganizationId(id)
    // Automatically switch to first hotel in new org
    const orgHotels = hotels.filter(h => h.organizationId === id)
    if (orgHotels[0]) {
      setActiveHotelId(orgHotels[0].id)
    }
    setIsOrgOpen(false)
  }

  const handleHotelChange = (id: string) => {
    setActiveHotelId(id)
    setIsHotelOpen(false)
  }

  return (
    <div className="flex items-center gap-2">
      {/* Org Dropdown */}
      <div className="relative">
        <button
          onClick={() => setIsOrgOpen(!isOrgOpen)}
          aria-haspopup="listbox"
          aria-expanded={isOrgOpen}
          aria-label="Switch organization context"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors shadow-sm focus:outline-none"
        >
          <span className="text-slate-400 font-normal">Org:</span>
          <span className="truncate max-w-[130px] font-semibold text-slate-800 dark:text-slate-200">
            {activeOrg?.name || "Select Org"}
          </span>
          <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4 4 4-4" />
          </svg>
        </button>

        {isOrgOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setIsOrgOpen(false)} />
            <ul
              role="listbox"
              className="absolute left-0 mt-1.5 w-60 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1 shadow-lg z-40 focus:outline-none"
            >
              {organizations.map((org) => (
                <li
                  key={org.id}
                  role="option"
                  aria-selected={org.id === activeOrganizationId}
                  onClick={() => handleOrgChange(org.id)}
                  className={`px-3 py-1.5 text-xs text-left cursor-pointer rounded select-none hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors ${
                    org.id === activeOrganizationId ? "text-blue-500 font-bold bg-blue-50/50 dark:bg-blue-900/10" : "text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {org.name}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Hotel Dropdown */}
      <div className="relative">
        <button
          onClick={() => setIsHotelOpen(!isHotelOpen)}
          aria-haspopup="listbox"
          aria-expanded={isHotelOpen}
          aria-label="Switch hotel property context"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors shadow-sm focus:outline-none"
        >
          <span className="text-slate-400 font-normal">Hotel:</span>
          <span className="truncate max-w-[130px] font-semibold text-slate-800 dark:text-slate-200">
            {activeHotel?.name || "Select Hotel"}
          </span>
          <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4 4 4-4" />
          </svg>
        </button>

        {isHotelOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setIsHotelOpen(false)} />
            <ul
              role="listbox"
              className="absolute left-0 mt-1.5 w-60 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1 shadow-lg z-40 focus:outline-none"
            >
              {filteredHotels.length === 0 ? (
                <li className="px-3 py-2 text-xs text-slate-400 text-center select-none">No hotels in this Org</li>
              ) : (
                filteredHotels.map((hotel) => (
                  <li
                    key={hotel.id}
                    role="option"
                    aria-selected={hotel.id === activeHotelId}
                    onClick={() => handleHotelChange(hotel.id)}
                    className={`px-3 py-1.5 text-xs text-left cursor-pointer rounded select-none hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors ${
                      hotel.id === activeHotelId ? "text-blue-500 font-bold bg-blue-50/50 dark:bg-blue-900/10" : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {hotel.name}
                  </li>
                ))
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
