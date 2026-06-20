"use client"

import React, { useState } from "react"
import { useApiKeyStore, ApiKey } from "@/infrastructure/store/api-key-store"
import { Button } from "@smartflexi/shared-design-system"
import { Key, ShieldAlert, Plus, RefreshCw, Trash, Copy, Check, Calendar } from "lucide-react"

export default function ApiKeyTable() {
  const { apiKeys, createApiKey, rotateApiKey, revokeApiKey } = useApiKeyStore()
  
  const [isCreating, setIsCreating] = useState(false)
  const [name, setName] = useState("")
  const [permissions, setPermissions] = useState<ApiKey["permissions"]>("read")
  const [expiryDays, setExpiryDays] = useState("365")

  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) return

    const randomString = "sk_live_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
    const expiryDate = new Date(Date.now() + parseInt(expiryDays) * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16)
      .replace("T", " ")

    const newKey: ApiKey = {
      id: "key_" + Math.floor(100 + Math.random() * 900),
      name,
      secretKey: randomString.slice(0, 16) + "...",
      status: "active",
      permissions,
      createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      expirationDate: expiryDate
    }

    createApiKey(newKey)
    setName("")
    setIsCreating(false)
    alert(`API token generated! Token value: ${randomString}`)
  }

  const handleCopyToClipboard = (id: string, text: string) => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    }
  }

  return (
    <div className="space-y-4 text-left">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        <div className="space-y-0.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
            <Key className="w-4 h-4 text-blue-500" />
            Extranet Token Credentials
          </h3>
          <p className="text-[10px] text-slate-450">
            Use API keys to authenticate requests with the Smartflexi Open PMS Server API.
          </p>
        </div>

        <Button
          onClick={() => setIsCreating(!isCreating)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1.5 w-full sm:w-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Generate API Key
        </Button>
      </div>

      {/* Create key Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateKey}
          className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-4 max-w-xl"
        >
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Configure Token Parameters
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Key Description Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Channel Sync client"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Role Permissions</label>
              <select
                value={permissions}
                onChange={(e) => setPermissions(e.target.value as ApiKey["permissions"])}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs"
              >
                <option value="read">Read Only</option>
                <option value="write">Read & Write</option>
                <option value="admin">Full Administrator</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Token Expiration</label>
              <select
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs"
              >
                <option value="30">Expires in 30 Days</option>
                <option value="90">Expires in 90 Days</option>
                <option value="365">Expires in 1 Year</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              onClick={() => setIsCreating(false)}
              className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px]"
            >
              Save Credentials
            </Button>
          </div>
        </form>
      )}

      {/* Keys Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
              <th className="py-3 px-4">Key Name</th>
              <th className="py-3 px-4">Token Secret</th>
              <th className="py-3 px-4 text-center">Permissions</th>
              <th className="py-3 px-4 text-center">Expiry</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
            {apiKeys.map((key) => (
              <tr
                key={key.id}
                className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium"
              >
                <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-250">{key.name}</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-550 dark:text-slate-350">{key.secretKey}</span>
                    {key.status === "active" && (
                      <button
                        onClick={() => handleCopyToClipboard(key.id, key.secretKey)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500"
                        title="Copy Key"
                      >
                        {copiedId === key.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span className="inline-block px-2 py-0.5 rounded text-[8px] uppercase tracking-wider font-extrabold bg-blue-50 text-blue-600 border border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/50">
                    {key.permissions}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center text-[10px] text-slate-450">
                  <span className="flex items-center justify-center gap-1 font-mono">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {key.expirationDate.split(" ")[0]}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
                      key.status === "active"
                        ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-550 border-slate-200 dark:bg-slate-900 dark:text-slate-500"
                    }`}
                  >
                    {key.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  {key.status === "active" ? (
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => rotateApiKey(key.id)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 transition-colors"
                        title="Rotate Key"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => revokeApiKey(key.id)}
                        className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 transition-colors"
                        title="Revoke Key"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Revoked</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
