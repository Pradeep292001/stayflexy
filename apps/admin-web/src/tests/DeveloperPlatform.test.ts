import { useApiKeyStore, ApiKey } from "../infrastructure/store/api-key-store"
import { useWebhookStore, WebhookEndpoint, WebhookDeliveryLog } from "../infrastructure/store/webhook-store"
import { usePlaygroundStore } from "../infrastructure/store/playground-store"
import { useDeveloperStore, ApiRequestLog } from "../infrastructure/store/developer-store"

describe("Developer Platform & API Management Core UI System Tests", () => {
  beforeEach(() => {
    // Reset API Key Store Baseline
    useApiKeyStore.setState({
      apiKeys: [
        {
          id: "key_001",
          name: "Test API Key",
          secretKey: "sk_live_1234...",
          status: "active",
          permissions: "read",
          createdDate: "2026-06-14 10:00",
          expirationDate: "2027-06-14 10:00"
        }
      ],
      backupApiKeys: null
    })

    // Reset Webhook Store Baseline
    useWebhookStore.setState({
      endpoints: [
        {
          id: "wh_001",
          url: "https://example.com/webhook",
          status: "active",
          secretSignature: "whsec_9999",
          events: ["booking.created"],
          description: "Test endpoint"
        }
      ],
      deliveryHistory: [],
      backupEndpoints: null
    })

    // Reset Playground Store Baseline
    usePlaygroundStore.setState({
      method: "GET",
      path: "/v1/bookings",
      headers: [],
      requestBody: "",
      responseStatus: null,
      responseBody: "",
      isLoading: false
    })

    // Reset Developer Store Baseline
    useDeveloperStore.setState({
      logs: [],
      dailyRequestCount: 1000,
      averageLatencyMs: 50,
      successRate: 99.0,
      backupLogs: null
    })
  })

  describe("API Key Store Operations", () => {
    test("should generate and revoke API keys", () => {
      const store = useApiKeyStore.getState()
      const newKey: ApiKey = {
        id: "key_002",
        name: "Dev Key",
        secretKey: "sk_test_5555...",
        status: "active",
        permissions: "write",
        createdDate: "2026-06-14 10:00",
        expirationDate: "2026-12-14 10:00"
      }

      store.createApiKey(newKey)
      expect(useApiKeyStore.getState().apiKeys.length).toBe(2)

      store.revokeApiKey("key_002")
      expect(useApiKeyStore.getState().apiKeys[0].status).toBe("revoked")
    })

    test("should support API key rotation and rollback", () => {
      const store = useApiKeyStore.getState()
      store.saveBackup()

      store.rotateApiKey("key_001")
      expect(useApiKeyStore.getState().apiKeys[0].secretKey).not.toBe("sk_live_1234...")

      store.rollback()
      expect(useApiKeyStore.getState().apiKeys[0].secretKey).toBe("sk_live_1234...")
    })

    test("should handle WS api.key.created event", () => {
      const store = useApiKeyStore.getState()
      store.handleWSApiKeyEvent("api.key.created", {
        id: "key_9999",
        name: "WS Generated Key",
        secretKey: "sk_live_ws_9999",
        permissions: "admin"
      })

      expect(useApiKeyStore.getState().apiKeys.length).toBe(2)
      expect(useApiKeyStore.getState().apiKeys[0].id).toBe("key_9999")
    })
  })

  describe("Webhook Store Operations", () => {
    test("should add, delete, and toggle webhooks endpoints", () => {
      const store = useWebhookStore.getState()
      const newEp: WebhookEndpoint = {
        id: "wh_002",
        url: "https://test.com/web",
        status: "active",
        secretSignature: "whsec_2222",
        events: ["payment.completed"],
        description: "Billing hook"
      }

      store.addEndpoint(newEp)
      expect(useWebhookStore.getState().endpoints.length).toBe(2)

      store.toggleEndpointActive("wh_002")
      expect(useWebhookStore.getState().endpoints[0].status).toBe("disabled")

      store.removeEndpoint("wh_002")
      expect(useWebhookStore.getState().endpoints.length).toBe(1)
    })

    test("should handle WS webhook.sent and webhook.failed events", () => {
      const store = useWebhookStore.getState()
      store.handleWSWebhookEvent("webhook.sent", {
        url: "https://example.com/webhook",
        event: "booking.created"
      })

      expect(useWebhookStore.getState().deliveryHistory.length).toBe(1)
      expect(useWebhookStore.getState().deliveryHistory[0].status).toBe("success")

      store.handleWSWebhookEvent("webhook.failed", {
        url: "https://example.com/webhook",
        event: "payment.completed",
        code: 503
      })

      expect(useWebhookStore.getState().deliveryHistory.length).toBe(2)
      expect(useWebhookStore.getState().deliveryHistory[0].status).toBe("failed")
      expect(useWebhookStore.getState().deliveryHistory[0].responseCode).toBe(503)
    })
  })

  describe("Playground Store Operations", () => {
    test("should update playground method, path, and responses", () => {
      const store = usePlaygroundStore.getState()
      store.setMethod("POST")
      store.setPath("/v1/charges")
      store.setRequestBody("{\n  \"amount\": 100\n}")

      expect(usePlaygroundStore.getState().method).toBe("POST")
      expect(usePlaygroundStore.getState().path).toBe("/v1/charges")
      expect(usePlaygroundStore.getState().requestBody).toContain("amount")
    })
  })

  describe("Developer Store Operations", () => {
    test("should log request telemetry logs and edit statistics", () => {
      const store = useDeveloperStore.getState()
      const log: ApiRequestLog = {
        id: "req_001",
        method: "GET",
        path: "/v1/bookings",
        statusCode: 200,
        latencyMs: 35,
        ipAddress: "127.0.0.1",
        timestamp: "2026-06-14 10:00"
      }

      store.logRequest(log)
      expect(useDeveloperStore.getState().logs.length).toBe(1)

      store.setStats(2000, 45, 99.5)
      expect(useDeveloperStore.getState().dailyRequestCount).toBe(2000)
    })
  })
})
