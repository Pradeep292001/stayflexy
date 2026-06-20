"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import RequestEditor from "@/components/developer/RequestEditor"
import ResponseViewer from "@/components/developer/ResponseViewer"
import PlaygroundPanel from "@/components/developer/PlaygroundPanel"
import { usePlaygroundStore } from "@/infrastructure/store/playground-store"
import { useDeveloperStore, ApiRequestLog } from "@/infrastructure/store/developer-store"
import { Button } from "@smartflexi/shared-design-system"
import { PlayCircle, Globe, Terminal } from "lucide-react"

export default function ApiPlaygroundPortalPage() {
  const { method, setMethod, path, setPath, setResponse, setIsLoading, isLoading, requestBody } = usePlaygroundStore()
  const { logRequest } = useDeveloperStore()

  const handleSendRequest = () => {
    setIsLoading(true)

    // Simulate API REST response
    setTimeout(() => {
      let status = 200
      let responseObj = { status: "success", data: {} }

      try {
        const bodyParsed = JSON.parse(requestBody)
        if (method === "POST" && path === "/v1/bookings") {
          status = 201
          responseObj = {
            status: "success",
            data: {
              id: "B-" + Math.floor(1000 + Math.random() * 9000),
              guestName: bodyParsed.guestName || "John Doe",
              roomType: bodyParsed.roomType || "Standard Queen",
              status: "confirmed"
            }
          }
        } else if (method === "GET" && path === "/v1/bookings") {
          status = 200
          responseObj = {
            status: "success",
            data: [
              { id: "B-1001", guestName: "Alice Smith", status: "confirmed" },
              { id: "B-1002", guestName: "Bruce Wayne", status: "checked_in" }
            ]
          } as any
        } else {
          status = 200
          responseObj = {
            status: "success",
            data: { path, method, info: "Custom endpoint mock hit." }
          }
        }
      } catch (err) {
        status = 400
        responseObj = {
          status: "error",
          data: { message: "Invalid JSON format payload." }
        } as any
      }

      // Log request in telemetry store
      const newLog: ApiRequestLog = {
        id: "req_" + Math.floor(9000 + Math.random() * 1000),
        method,
        path,
        statusCode: status,
        latencyMs: Math.floor(40 + Math.random() * 100),
        ipAddress: "127.0.0.1 (Playground)",
        timestamp: new Date().toISOString().slice(0, 19).replace("T", " ")
      }

      logRequest(newLog)
      setResponse(status, JSON.stringify(responseObj, null, 2))
      setIsLoading(false)
    }, 800)
  }

  return (
    <PageContainer
      title="API Playground"
      description="Build HTTP requests, mock REST client payloads, attach auth keys, and test Smartflexi Open API outputs."
    >
      <div className="space-y-6 text-left">
        {/* Request Address Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
          <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="px-2.5 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 text-xs font-bold text-blue-600 dark:text-blue-400"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 font-mono text-xs pointer-events-none">
                /api
              </span>
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                className="w-full pl-10 pr-4 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 text-xs font-mono font-medium focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <Button
            onClick={handleSendRequest}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1.5 w-full sm:w-auto justify-center"
          >
            <PlayCircle className="w-4 h-4" />
            {isLoading ? "Executing..." : "Send Request"}
          </Button>
        </div>

        {/* Playground Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Request Section */}
          <div className="space-y-6">
            <PlaygroundPanel />
            <RequestEditor />
          </div>

          {/* Response Section */}
          <div>
            <ResponseViewer />
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
