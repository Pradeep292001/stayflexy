"use client"

import React, { Component, ErrorInfo, ReactNode } from "react"
import { Button } from "@smartflexi/shared-design-system"

interface Props {
  children: ReactNode
  widgetName: string
}

interface State {
  hasError: boolean
  error: Error | null
}

export class WidgetBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`[Widget Error] Crash in ${this.props.widgetName}:`, error, errorInfo)
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-6 border border-red-200 dark:border-red-950/40 rounded-xl bg-red-50/20 dark:bg-red-950/5 min-h-[180px] text-center">
          <svg className="w-8 h-8 text-red-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{this.props.widgetName} failed</span>
          <p className="text-[10px] text-slate-400 mt-1 max-w-[200px] truncate">{this.state.error?.message}</p>
          <Button size="sm" variant="outline" className="mt-3 text-[10px]" onClick={this.handleRetry}>
            Retry Widget
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}
export default WidgetBoundary
