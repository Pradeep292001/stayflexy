import { io, Socket } from "socket.io-client"
import { v4 as uuidv4 } from "uuid"

export interface WebSocketEvent<T = any> {
  eventId: string
  version: string           // e.g. "v1.0"
  correlationId: string
  timestamp: string
  organizationId: string
  hotelId: string
  eventType: string         // e.g. "booking.created"
  payload: T
}

export class WebSocketClient {
  private socket: Socket | null = null
  private processedEvents = new Set<string>() // Deduplication cache for replay safety
  private reconnectionAttempts = 0
  private maxReconnectionAttempts = 3
  private activeSubscriptions = new Set<string>()

  constructor(
    private readonly url: string,
    private readonly organizationId: string,
    private readonly hotelId: string,
    private readonly onMessage: (event: WebSocketEvent) => void,
    private readonly onError: (err: any) => void
  ) {}

  public connect(): void {
    if (this.socket?.connected) return

    // Configure connection with tenant isolated query params
    this.socket = io(this.url, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      query: {
        organizationId: this.organizationId,
        hotelId: this.hotelId,
      },
    })

    this.socket.on("connect", () => {
      console.log("[WS] Connected to Smartflexi Gateway")
      this.reconnectionAttempts = 0
      // Resubscribe to previous channels on reconnect
      this.activeSubscriptions.forEach(channel => this.subscribe(channel))
    })

    this.socket.on("disconnect", (reason) => {
      console.warn(`[WS] Disconnected: ${reason}`)
    })

    this.socket.on("connect_error", (err) => {
      this.reconnectionAttempts++
      if (this.reconnectionAttempts === 1) {
        console.warn("[WS] Connection Error:", err.message || err)
      }
      this.onError(err)
      if (this.reconnectionAttempts >= this.maxReconnectionAttempts) {
        console.warn("[WS] Max reconnection attempts reached. Real-time updates unavailable — dashboard will still work with REST polling.")
        this.disconnect()
      }
    })

    // Listen to wildcards or main event stream
    this.socket.on("events", (rawEvent: any) => {
      this.handleIncomingEvent(rawEvent)
    })
  }

  public subscribe(channel: string): void {
    if (!this.socket) return
    this.activeSubscriptions.add(channel)
    this.socket.emit("subscribe", {
      channel,
      organizationId: this.organizationId,
      hotelId: this.hotelId
    })
  }

  public unsubscribe(channel: string): void {
    if (!this.socket) return
    this.activeSubscriptions.delete(channel)
    this.socket.emit("unsubscribe", { channel })
  }

  public emitEvent(eventType: string, payload: any, correlationId?: string): void {
    if (!this.socket?.connected) {
      throw new Error("Cannot emit event: WebSocket is not connected.")
    }

    const event: WebSocketEvent = {
      eventId: uuidv4(),
      version: "v1.0",
      correlationId: correlationId || uuidv4(),
      timestamp: new Date().toISOString(),
      organizationId: this.organizationId,
      hotelId: this.hotelId,
      eventType,
      payload
    }

    this.socket.emit("events", event)
  }

  private handleIncomingEvent(event: WebSocketEvent): void {
    // 1. Replay Safety: Deduplicate incoming events by eventId
    if (this.processedEvents.has(event.eventId)) {
      console.warn(`[WS] Deduplicated duplicate event ID: ${event.eventId}`)
      return
    }

    // Tenant Isolation Guard
    if (event.organizationId !== this.organizationId || event.hotelId !== this.hotelId) {
      console.warn(`[WS] Discarding event due to tenant mismatch: ${event.organizationId}/${event.hotelId}`)
      return
    }

    // 2. Add to deduplication cache with a max size
    this.processedEvents.add(event.eventId)
    if (this.processedEvents.size > 1000) {
      const firstEntry = this.processedEvents.values().next().value
      if (firstEntry) this.processedEvents.delete(firstEntry)
    }

    // 3. Trigger callback
    this.onMessage(event)
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }
}
