"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { useBillingStore, TaxConfiguration } from "@/infrastructure/store/billing-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { Settings, Percent, CheckCircle, ShieldAlert, Sparkles } from "lucide-react"

export default function TaxesManagementPage() {
  const { taxes, updateTaxRate } = useBillingStore()
  
  // Custom edit states
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingRate, setEditingRate] = useState<number>(0)

  // Sandbox calculations states
  const [sampleSubtotal, setSampleSubtotal] = useState<number>(200)

  const handleSaveRate = (id: string) => {
    updateTaxRate(id, editingRate / 100)
    setEditingId(null)
    alert("Tax configuration updated successfully.")
  }

  const handleStartEdit = (tax: TaxConfiguration) => {
    setEditingId(tax.id)
    setEditingRate(Math.round(tax.rate * 100 * 100) / 100)
  }

  // Calculate sandbox output
  const activeTaxes = taxes.filter((t) => t.isActive)
  const combinedRate = activeTaxes.reduce((a, c) => a + c.rate, 0)
  const calculatedTaxSum = sampleSubtotal * combinedRate
  const calculatedGrandTotal = sampleSubtotal + calculatedTaxSum

  return (
    <PageContainer
      title="Taxes Configurations"
      description="Configure city lodging taxes, state sales percentages, active tourism levies, and audit fee structures."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left/Middle: Tax Configuration List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-blue-500" />
                Active Tax Registry
              </h3>
            </div>
            
            <div className="divide-y divide-slate-150 dark:divide-slate-850">
              {taxes.map((tax) => (
                <div key={tax.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-250">{tax.name}</h4>
                      <span className="font-mono text-[9px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">
                        {tax.id}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-450">
                      <span className="flex items-center gap-1">
                        {tax.isActive ? (
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        {tax.isActive ? "Active Duty" : "Disabled"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {editingId === tax.id ? (
                      <div className="flex items-center gap-1.5">
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={editingRate}
                            onChange={(e) => setEditingRate(parseFloat(e.target.value) || 0)}
                            className="w-16 px-2 py-1 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-bold text-right pr-6"
                          />
                          <span className="absolute inset-y-0 right-1.5 flex items-center text-slate-400 font-bold text-[10px]">%</span>
                        </div>
                        <Button
                          onClick={() => handleSaveRate(tax.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2 py-1"
                        >
                          Save
                        </Button>
                        <Button
                          onClick={() => setEditingId(null)}
                          className="bg-transparent text-slate-500 hover:bg-slate-100 text-[10px] px-2 py-1"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-800 dark:text-slate-100 font-mono">
                          {Math.round(tax.rate * 100 * 100) / 100}%
                        </span>
                        <Button
                          onClick={() => handleStartEdit(tax)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold py-1 px-2.5"
                        >
                          Edit Rate
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Tax Calculator Sandbox */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-800">
            <CardHeader className="p-5 pb-0">
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1">
                <Percent className="w-4 h-4 text-blue-500" />
                Calculator Sandbox
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">
                  Sample Lodging Subtotal ($)
                </label>
                <input
                  type="number"
                  min="1"
                  value={sampleSubtotal || ""}
                  onChange={(e) => setSampleSubtotal(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>

              {/* Formula details */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-450">Lodging Subtotal:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">${sampleSubtotal.toLocaleString()}</span>
                </div>
                {activeTaxes.map((tax) => (
                  <div key={tax.id} className="flex justify-between text-[11px]">
                    <span className="text-slate-450">{tax.name} ({Math.round(tax.rate * 100 * 100) / 100}%):</span>
                    <span className="text-slate-600 dark:text-slate-400">+${(sampleSubtotal * tax.rate).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-dashed border-slate-200 dark:border-slate-850 pt-2 font-bold">
                  <span className="text-slate-450">Combined Tax Sum:</span>
                  <span className="text-slate-800 dark:text-slate-200">${calculatedTaxSum.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-sm font-black uppercase text-slate-800 dark:text-slate-100">Estimated Total:</span>
                  <span className="text-base font-black text-blue-600 dark:text-blue-450">
                    ${calculatedGrandTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="text-[10px] text-slate-450 leading-relaxed italic">
                * Note: Sandbox changes are for validation purposes. Active taxes are dynamically applied to new folios during invoice generation.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
