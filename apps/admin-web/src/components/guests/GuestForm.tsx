import React, { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@smartflexi/shared-design-system"

// Validation schema
const guestSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(5, "Please enter a valid phone number"),
  nationality: z.string().min(2, "Nationality is required"),
  documentType: z.enum(["Passport", "ID Card", "Driver License"]),
  documentNumber: z.string().min(2, "Document number is required"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  loyaltyTier: z.enum(["GOLD", "SILVER", "BRONZE", "NONE"]),
  isVip: z.boolean().default(false),
  isActive: z.boolean().default(true),
  preferencesInput: z.string().optional(),
  tagsInput: z.string().optional(),
  notes: z.string().optional()
})

export type GuestFormData = z.infer<typeof guestSchema>

interface GuestFormProps {
  initialData?: Partial<GuestFormData>
  onSubmit: (data: GuestFormData) => void
  onCancel: () => void
  submitLabel?: string
}

export default function GuestForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel = "Save Guest Profile"
}: GuestFormProps) {
  const [step, setStep] = useState(1)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      name: initialData?.name || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      nationality: initialData?.nationality || "USA",
      documentType: initialData?.documentType || "Passport",
      documentNumber: initialData?.documentNumber || "",
      address: initialData?.address || "",
      loyaltyTier: initialData?.loyaltyTier || "NONE",
      isVip: initialData?.isVip || false,
      isActive: initialData?.isActive !== undefined ? initialData?.isActive : true,
      preferencesInput: initialData?.preferencesInput || "",
      tagsInput: initialData?.tagsInput || "",
      notes: initialData?.notes || ""
    }
  })

  const handleFormSubmit = (data: GuestFormData) => {
    onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 text-left">
      {/* Step Indicator */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Step {step} of 2</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep(prev => prev - 1)}
            className="px-2.5 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={step === 2}
            onClick={() => setStep(prev => prev + 1)}
            className="px-2.5 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* STEP 1: Personal & Verification */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">First & Last Name</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="Guest name"
                {...register("name")}
              />
              {errors.name && <p className="text-[10px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Email Account</label>
              <input
                type="email"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="email@example.com"
                {...register("email")}
              />
              {errors.email && <p className="text-[10px] text-red-500 mt-1">{errors.email.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Contact Phone</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="+1 555-0100"
                {...register("phone")}
              />
              {errors.phone && <p className="text-[10px] text-red-500 mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Nationality</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="e.g. USA, UK, Greece"
                {...register("nationality")}
              />
              {errors.nationality && <p className="text-[10px] text-red-500 mt-1">{errors.nationality.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Verification ID Doc</label>
              <select
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                {...register("documentType")}
              >
                <option value="Passport">Passport</option>
                <option value="ID Card">National ID Card</option>
                <option value="Driver License">Driver License</option>
              </select>
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Document Number</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="Doc registration number"
                {...register("documentNumber")}
              />
              {errors.documentNumber && <p className="text-[10px] text-red-500 mt-1">{errors.documentNumber.message}</p>}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Address & Preferences */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Registered Mailing Address</label>
            <input
              type="text"
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              placeholder="e.g. 101 Broadway Ave, City, Country"
              {...register("address")}
            />
            {errors.address && <p className="text-[10px] text-red-500 mt-1">{errors.address.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Loyalty Club Tier</label>
              <select
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                {...register("loyaltyTier")}
              >
                <option value="NONE">None</option>
                <option value="GOLD">Gold</option>
                <option value="SILVER">Silver</option>
                <option value="BRONZE">Bronze</option>
              </select>
            </div>
            
            {/* VIP Checkbox toggles */}
            <div className="flex items-center gap-6 pt-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isVip"
                  className="rounded border-slate-200 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  {...register("isVip")}
                />
                <label htmlFor="isVip" className="text-xs font-bold text-slate-700 dark:text-slate-300 select-none">
                  Flag as VIP Account
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  className="rounded border-slate-200 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  {...register("isActive")}
                />
                <label htmlFor="isActive" className="text-xs font-bold text-slate-700 dark:text-slate-300 select-none">
                  Profile Active
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Comfort Preferences (comma-separated)</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="e.g. Quiet Room, High floor, Soft pillows"
                {...register("preferencesInput")}
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">CRM Tags (comma-separated)</label>
              <input
                type="text"
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                placeholder="e.g. Regular, CEO, High Spender"
                {...register("tagsInput")}
              />
            </div>
          </div>

          <div>
            <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Internal Observations & Notes</label>
            <textarea
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none min-h-[60px]"
              placeholder="Internal remarks for Front Desk staff..."
              {...register("notes")}
            />
          </div>
        </div>
      )}

      {/* Footer controls */}
      <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        <Button type="button" variant="outline" className="w-1/2 text-xs" onClick={onCancel}>
          Cancel
        </Button>
        {step === 2 ? (
          <Button type="submit" className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold">
            {submitLabel}
          </Button>
        ) : (
          <Button
            type="button"
            className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
            onClick={() => setStep(2)}
          >
            Continue Form
          </Button>
        )}
      </div>
    </form>
  )
}
