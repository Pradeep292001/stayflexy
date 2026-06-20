import { FinOpsEngine, CostAllocation, ResourceUtilization } from '../../algorithms/FinOpsEngine'

describe('FinOps & Cost Intelligence Platform Unit Tests', () => {
  let engine: FinOpsEngine

  beforeEach(() => {
    engine = new FinOpsEngine()
  })

  test('should allocate infrastructure cost to regions and services proportionally', () => {
    const rawCosts: Omit<CostAllocation, 'allocatedCostUsd'>[] = [
      { serviceName: 'booking-service', region: 'us-east-1', environment: 'production', tenantId: 'org-01', rawCostUsd: 100 },
      { serviceName: 'payment-service', region: 'us-east-1', environment: 'production', tenantId: 'org-01', rawCostUsd: 150 },
      { serviceName: 'analytics-service', region: 'eu-west-1', environment: 'production', tenantId: 'org-02', rawCostUsd: 250 }
    ]

    const allocated = engine.allocateCosts(1000, rawCosts)

    expect(allocated.length).toBe(3)
    // booking-service = 100 / 500 * 1000 = 200
    expect(allocated[0]?.allocatedCostUsd).toBe(200)
    // payment-service = 150 / 500 * 1000 = 300
    expect(allocated[1]?.allocatedCostUsd).toBe(300)
    // analytics-service = 250 / 500 * 1000 = 500
    expect(allocated[2]?.allocatedCostUsd).toBe(500)
  })

  test('should forecast capacity trends using historical metric data points', () => {
    // Upward trend: 10, 20, 30, 40, 50 vCPUs
    const history = [10, 20, 30, 40, 50]
    const unitCost = 2.0 // $2 per vCPU per day
    const result = engine.forecastCapacity('compute_vcpu', history, unitCost)

    expect(result.currentValue).toBe(50)
    expect(result.forecast30Days).toBeGreaterThan(50)
    expect(result.estimatedCostIncreaseUsd).toBeGreaterThan(0)
  })

  test('should recommend rightsizing for low utilization and spot nodes for workers', () => {
    const services = [
      {
        name: 'booking-service',
        tier: 'large',
        utilization: { cpuUsagePercent: 5, memoryUsageGb: 2, storageUsageGb: 50, networkTrafficInGb: 1, networkTrafficOutGb: 1 }
      },
      {
        name: 'notification-service',
        tier: 'ON_DEMAND',
        utilization: { cpuUsagePercent: 35, memoryUsageGb: 1, storageUsageGb: 10, networkTrafficInGb: 5, networkTrafficOutGb: 5 }
      },
      {
        name: 'test-idle-service',
        tier: 'small',
        utilization: { cpuUsagePercent: 0, memoryUsageGb: 0.05, storageUsageGb: 5, networkTrafficInGb: 0, networkTrafficOutGb: 0 }
      }
    ]

    const recs = engine.generateRecommendations(services)

    // Should recommend: Rightsizing booking-service, Spot instance for notification-service, Shutdown for idle-service
    expect(recs.length).toBe(3)
    expect(recs.some(r => r.recommendationType === 'RIGHTSIZE' && r.serviceName === 'booking-service')).toBe(true)
    expect(recs.some(r => r.recommendationType === 'SPOT_INSTANCE' && r.serviceName === 'notification-service')).toBe(true)
    expect(recs.some(r => r.recommendationType === 'IDLE_SHUTDOWN' && r.serviceName === 'test-idle-service')).toBe(true)
  })

  test('should detect abnormal cost anomalies compared to standard deviation threshold', () => {
    const history = [100, 102, 98, 101, 99] // Mean is 100, stdDev is ~1.41
    const anomaly = engine.detectAnomalies(history, 150, 'booking-service', 'us-east-1')

    expect(anomaly).not.toBeNull()
    expect(anomaly?.serviceName).toBe('booking-service')
    expect(anomaly?.anomalyScore).toBeGreaterThan(0)
    expect(anomaly?.actualCostUsd).toBe(150)
  })

  test('should generate structured AI financial summaries and cost recommendations', () => {
    const anomalies = [
      { serviceName: 'payment-service', region: 'us-east-1', anomalyScore: 0.8, expectedCostUsd: 100, actualCostUsd: 220, explanation: 'Spike due to batch database query runs.' }
    ]
    const recommendations = [
      { resourceId: 'eks-pod-1', serviceName: 'booking-service', recommendationType: 'RIGHTSIZE' as const, currentTier: 'large', recommendedTier: 'medium', estimatedSavingsUsd: 120, justification: 'Underutilized CPU.' }
    ]

    const summary = engine.generateAICostInsights(anomalies, recommendations)

    expect(summary).toContain('### 🚨 AI Anomaly Explanations')
    expect(summary).toContain('### 💡 AI Optimization Strategy')
    expect(summary).toContain('payment-service')
    expect(summary).toContain('booking-service')
    expect(summary).toContain('120')
  })
})
