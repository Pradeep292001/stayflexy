import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { FileText, MapPin, Globe } from "lucide-react"

interface IdentityCardProps {
  documentType: "Passport" | "ID Card" | "Driver License"
  documentNumber: string
  nationality: string
  address: string
}

export default function IdentityCard({
  documentType,
  documentNumber,
  nationality,
  address
}: IdentityCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-blue-500" />
          Identification & Addresses
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-left">
        <div>
          <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-emerald-500" />
            Nationality / Country
          </span>
          <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{nationality}</span>
        </div>

        <div>
          <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            {documentType} Doc Number
          </span>
          <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{documentNumber}</span>
        </div>

        <div className="sm:col-span-2">
          <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-red-500" />
            Registered Mailing Address
          </span>
          <p className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium mt-1">
            {address || "No address data loaded."}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
