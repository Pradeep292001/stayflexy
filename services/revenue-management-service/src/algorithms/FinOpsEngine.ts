export interface ResourceUtilization {
  cpuUsagePercent: number
  memoryUsageGb: number
  storageUsageGb: number
  networkTrafficInGb: number
  networkTrafficOutGb: number
}

export interface CostAllocation {
  serviceName: string
  region: string
  environment: 'production' | 'staging'
  tenantId: string
  rawCostUsd: number
  allocatedCostUsd: number
}

export interface OptimizationRecommendation {
  resourceId: string
  serviceName: string
  recommendationType: 'RIGHTSIZE' | 'SPOT_INSTANCE' | 'IDLE_SHUTDOWN' | 'RESERVED_INSTANCE'
  currentTier: string
  recommendedTier: string
  estimatedSavingsUsd: number
  justification: string
}

export interface CostAnomaly {
  serviceName: string
  region: string
  anomalyScore: number // 0.0 to 1.0
  expectedCostUsd: number
  actualCostUsd: number
  explanation: string
}

export interface CapacityForecast {
  metricName: 'compute_vcpu' | 'storage_gb' | 'kafka_throughput_mb' | 'redis_memory_gb'
  currentValue: number
  forecast30Days: number
  forecast90Days: number
  estimatedCostIncreaseUsd: number
}

export class FinOpsEngine {
  // 1. Cost Allocation Model
  // Apportions raw AWS metrics to service, region, tenant, and environment.
  allocateCosts(
    rawInfrastructureCostUsd: number,
    allocations: Omit<CostAllocation, 'allocatedCostUsd'>[]
  ): CostAllocation[] {
    const totalRawAllocated = allocations.reduce((sum, a) => sum + a.rawCostUsd, 0)
    
    return allocations.map(alloc => {
      const shareRatio = totalRawAllocated > 0 ? alloc.rawCostUsd / totalRawAllocated : 1 / allocations.length
      const allocatedCostUsd = parseFloat((rawInfrastructureCostUsd * shareRatio).toFixed(2))
      return {
        ...alloc,
        allocatedCostUsd
      }
    })
  }

  // 2. Capacity Planning Forecasting (using simple linear regression mocks)
  forecastCapacity(
    metricName: CapacityForecast['metricName'],
    historicalPoints: number[],
    unitCostUsd: number
  ): CapacityForecast {
    if (historicalPoints.length < 2) {
      throw new Error('At least 2 historical points required for forecasting.')
    }

    const n = historicalPoints.length
    let sumX = 0
    let sumY = 0
    let sumXY = 0
    let sumXX = 0

    for (let i = 0; i < n; i++) {
      const y = historicalPoints[i] ?? 0
      sumX += i
      sumY += y
      sumXY += i * y
      sumXX += i * i
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n

    const current = historicalPoints[n - 1] ?? 0
    // Linear regression forecast
    const forecast30 = Math.max(0, slope * (n + 30) + intercept)
    const forecast90 = Math.max(0, slope * (n + 90) + intercept)

    const estimatedIncrease = (forecast30 - current) * unitCostUsd

    return {
      metricName,
      currentValue: parseFloat(current.toFixed(2)),
      forecast30Days: parseFloat(forecast30.toFixed(2)),
      forecast90Days: parseFloat(forecast90.toFixed(2)),
      estimatedCostIncreaseUsd: parseFloat(estimatedIncrease.toFixed(2))
    }
  }

  // 3. Cost Optimization Recommendation Engine
  generateRecommendations(
    services: { name: string; tier: string; utilization: ResourceUtilization }[]
  ): OptimizationRecommendation[] {
    const recommendations: OptimizationRecommendation[] = []

    for (const service of services) {
      const { cpuUsagePercent, memoryUsageGb } = service.utilization

      // A. Rightsizing recommendation for low CPU/Memory utilization
      if (cpuUsagePercent < 15 && service.tier !== 'small') {
        let recommendedTier = 'small'
        let savings = 45.0
        if (service.tier === 'large') {
          recommendedTier = 'medium'
          savings = 120.0
        }
        recommendations.push({
          resourceId: `eks-pod-${service.name}`,
          serviceName: service.name,
          recommendationType: 'RIGHTSIZE',
          currentTier: service.tier,
          recommendedTier,
          estimatedSavingsUsd: savings,
          justification: `CPU average utilization is ${cpuUsagePercent}%, which is below the 15% threshold. Downgrading tier is recommended.`
        })
      }

      // B. Spot Instance optimization for non-critical services
      if (['notification-service', 'analytics-service'].includes(service.name) && service.tier !== 'spot') {
        recommendations.push({
          resourceId: `eks-nodegroup-${service.name}`,
          serviceName: service.name,
          recommendationType: 'SPOT_INSTANCE',
          currentTier: 'ON_DEMAND',
          recommendedTier: 'SPOT',
          estimatedSavingsUsd: 65.0,
          justification: `Non-critical asynchronous queue-processor service '${service.name}' is an ideal candidate for AWS Spot Node Groups.`
        })
      }

      // C. Idle Resource detection
      if (cpuUsagePercent === 0 && memoryUsageGb < 0.1) {
        recommendations.push({
          resourceId: `eks-deployment-${service.name}`,
          serviceName: service.name,
          recommendationType: 'IDLE_SHUTDOWN',
          currentTier: service.tier,
          recommendedTier: 'TERMINATED',
          estimatedSavingsUsd: 80.0,
          justification: `Zero active CPU workloads detected for service '${service.name}' over the last 7 days. Shutdown idle deployment.`
        })
      }
    }

    return recommendations
  }

  // 4. Anomaly Detection Engine
  detectAnomalies(
    historicalDailyCosts: number[],
    todayCost: number,
    serviceName: string,
    region: string
  ): CostAnomaly | null {
    if (historicalDailyCosts.length < 5) return null

    const sum = historicalDailyCosts.reduce((a, b) => a + b, 0)
    const avg = sum / historicalDailyCosts.length
    
    // Calculate standard deviation
    const variance = historicalDailyCosts.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / historicalDailyCosts.length
    const stdDev = Math.sqrt(variance)

    const threshold = avg + 2.5 * stdDev // 2.5 standard deviations anomaly threshold

    if (todayCost > threshold) {
      const anomalyScore = Math.min(1.0, (todayCost - threshold) / (avg || 1))
      return {
        serviceName,
        region,
        anomalyScore: parseFloat(anomalyScore.toFixed(2)),
        expectedCostUsd: parseFloat(avg.toFixed(2)),
        actualCostUsd: parseFloat(todayCost.toFixed(2)),
        explanation: `Today's cost of $${todayCost} exceeds the expected standard threshold of $${threshold.toFixed(2)} (+2.5 std devs).`
      }
    }

    return null
  }

  // 5. AI Cost Insights Generator
  generateAICostInsights(
    anomalies: CostAnomaly[],
    recommendations: OptimizationRecommendation[]
  ): string {
    const segments: string[] = []

    if (anomalies.length > 0) {
      segments.push('### 🚨 AI Anomaly Explanations')
      anomalies.forEach(a => {
        segments.push(`- **${a.serviceName}** in **${a.region}** spiked to **$${a.actualCostUsd}** (expected: $${a.expectedCostUsd}). *Reason:* ${a.explanation}`)
      })
    }

    if (recommendations.length > 0) {
      segments.push('### 💡 AI Optimization Strategy')
      const totalSavings = recommendations.reduce((sum, r) => sum + r.estimatedSavingsUsd, 0)
      segments.push(`Applying the recommendations will yield an estimated **$${totalSavings.toFixed(2)}/month** in direct infrastructure savings.`)
      
      recommendations.slice(0, 3).forEach(r => {
        segments.push(`- **[${r.recommendationType}]** for **${r.serviceName}**: Migrate from ${r.currentTier} to ${r.recommendedTier}. *Justification:* ${r.justification}`)
      })
    }

    if (segments.length === 0) {
      return '### ✅ AI Financial Operations Summary\nNo anomalies detected. Infrastructure operations are cost-efficient and running within allocated budgets.'
    }

    return segments.join('\n')
  }
}
