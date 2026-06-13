import { WebSocketClient, WebSocketEvent } from "../infrastructure/websocket/WebSocketClient"

// Mock socket.io-client
const mockSocketEmit = jest.fn()
const mockSocketOn = jest.fn()
const mockSocketDisconnect = jest.fn()
const mockSocketConnect = jest.fn()

jest.mock("socket.io-client", () => {
  return {
    io: jest.fn().mockImplementation(() => ({
      emit: mockSocketEmit,
      on: mockSocketOn,
      disconnect: mockSocketDisconnect,
      connect: mockSocketConnect,
      connected: true
    }))
  }
})

describe("WebSocketClient Foundation Tests", () => {
  let client: WebSocketClient
  let mockOnMessage: jest.Mock
  let mockOnError: jest.Mock

  const mockOrgId = "org-123"
  const mockHotelId = "hotel-456"

  beforeEach(() => {
    jest.clearAllMocks()
    mockOnMessage = jest.fn()
    mockOnError = jest.fn()
    client = new WebSocketClient(
      "http://localhost:8080",
      mockOrgId,
      mockHotelId,
      mockOnMessage,
      mockOnError
    )
  })

  test("should successfully connect and configure socket parameters", () => {
    client.connect()
    expect(mockSocketOn).toHaveBeenCalledWith("connect", expect.any(Function))
    expect(mockSocketOn).toHaveBeenCalledWith("disconnect", expect.any(Function))
    expect(mockSocketOn).toHaveBeenCalledWith("connect_error", expect.any(Function))
    expect(mockSocketOn).toHaveBeenCalledWith("events", expect.any(Function))
  })

  test("should emit event with correlation ID and tenant context", () => {
    client.connect()
    // Inject mock connection status
    ;(client as any).socket.connected = true

    client.emitEvent("booking.created", { bookingId: "b-001" }, "corr-999")

    expect(mockSocketEmit).toHaveBeenCalledWith(
      "events",
      expect.objectContaining({
        eventType: "booking.created",
        correlationId: "corr-999",
        organizationId: mockOrgId,
        hotelId: mockHotelId,
        payload: { bookingId: "b-001" }
      })
    )
  })

  test("should enforce tenant isolation and discard mismatching events", () => {
    client.connect()

    const wrongEvent: WebSocketEvent = {
      eventId: "evt-001",
      version: "v1.0",
      correlationId: "corr-1",
      timestamp: new Date().toISOString(),
      organizationId: "wrong-org",
      hotelId: mockHotelId,
      eventType: "room.cleaned",
      payload: { roomNumber: "101" }
    }

    // Direct invocation of incoming event handler
    ;(client as any).handleIncomingEvent(wrongEvent)

    expect(mockOnMessage).not.toHaveBeenCalled()
  })

  test("should enforce replay safety and deduplicate identical events", () => {
    client.connect()

    const event: WebSocketEvent = {
      eventId: "evt-002",
      version: "v1.0",
      correlationId: "corr-2",
      timestamp: new Date().toISOString(),
      organizationId: mockOrgId,
      hotelId: mockHotelId,
      eventType: "room.cleaned",
      payload: { roomNumber: "101" }
    }

    // Direct invocation twice
    ;(client as any).handleIncomingEvent(event)
    ;(client as any).handleIncomingEvent(event)

    expect(mockOnMessage).toHaveBeenCalledTimes(1)
  })
})
