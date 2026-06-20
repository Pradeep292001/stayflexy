import { v4 as uuidv4 } from 'uuid'

// ============================================================================
// 1. Universal Agent Platform
// ============================================================================

export type AgentRole =
  | 'BookingAgent'
  | 'RevenueAgent'
  | 'PricingAgent'
  | 'HousekeepingAgent'
  | 'InventoryAgent'
  | 'OTAAgent'
  | 'NotificationAgent'
  | 'AnalyticsAgent'
  | 'OSCoordinator'
  | 'OSReviewer'
  | 'OSLearner'

export type AgentType = 'PLANNER' | 'EXECUTOR' | 'REVIEWER' | 'COORDINATOR' | 'LEARNING'

export interface EnterpriseAgent {
  id: string
  name: string
  role: AgentRole
  type: AgentType
  status: 'IDLE' | 'BUSY'
  capabilities: string[]
}

export class AgentRegistry {
  private agents = new Map<string, EnterpriseAgent>()

  registerAgent(agent: EnterpriseAgent): void {
    this.agents.set(agent.id, agent)
  }

  getAgents(): EnterpriseAgent[] {
    return Array.from(this.agents.values())
  }

  getAgentsByType(type: AgentType): EnterpriseAgent[] {
    return this.getAgents().filter(a => a.type === type)
  }

  getAgentByRole(role: AgentRole): EnterpriseAgent | null {
    return this.getAgents().find(a => a.role === role) ?? null
  }
}

export interface AgentPlanStep {
  stepId: number
  assignedAgent: AgentRole
  toolName: string
  args: any
  requiresApproval: boolean
  status: 'PENDING' | 'EXECUTED' | 'FAILED' | 'BLOCKED_APPROVAL' | 'REPLAYED' | 'SUPERVISED_PASS' | 'SUPERVISED_FAIL'
  result?: any
  retriesRemaining: number
  explanation?: string
}

// ============================================================================
// 2. Memory Architecture (Short-term, Long-term, Semantic, Episodic)
// ============================================================================

export interface MemoryMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  timestamp: string
  toolName?: string
}

export interface LongTermMemory {
  key: string
  value: string
  tenantId: string
  lastAccessed: string
}

export interface EpisodicRecord {
  episodeId: string
  tenantId: string
  requestText: string
  steps: AgentPlanStep[]
  outcome: 'SUCCESS' | 'FAILED'
  timestamp: string
}

export class MemorySystem {
  private shortTermHistory = new Map<string, MemoryMessage[]>()
  private longTermStore: LongTermMemory[] = []
  private episodicStore: EpisodicRecord[] = []

  // Short-Term Memory
  getShortTerm(sessionId: string): MemoryMessage[] {
    return this.shortTermHistory.get(sessionId) ?? []
  }

  addShortTerm(sessionId: string, message: Omit<MemoryMessage, 'timestamp'>): void {
    const history = this.getShortTerm(sessionId)
    this.shortTermHistory.set(sessionId, [
      ...history,
      { ...message, timestamp: new Date().toISOString() }
    ])
  }

  // Long-Term Semantic Memory (with Tenant Isolation)
  saveLongTerm(tenantId: string, key: string, value: string): void {
    this.longTermStore.push({
      key,
      value,
      tenantId,
      lastAccessed: new Date().toISOString()
    })
  }

  searchSemanticMemory(tenantId: string, query: string): string[] {
    const tenantMemories = this.longTermStore.filter(m => m.tenantId === tenantId)
    const queryTokens = query.toLowerCase().split(/\W+/)
    
    return tenantMemories
      .filter(m => {
        const text = (m.key + ' ' + m.value).toLowerCase()
        return queryTokens.some(token => token && text.includes(token))
      })
      .map(m => m.value)
  }

  clearShortTerm(sessionId: string): void {
    this.shortTermHistory.delete(sessionId)
  }

  // Episodic Memory
  saveEpisode(tenantId: string, requestText: string, steps: AgentPlanStep[], outcome: 'SUCCESS' | 'FAILED'): string {
    const episodeId = uuidv4()
    this.episodicStore.push({
      episodeId,
      tenantId,
      requestText,
      steps: JSON.parse(JSON.stringify(steps)), // Deep copy steps state
      outcome,
      timestamp: new Date().toISOString()
    })
    return episodeId
  }

  getEpisodes(tenantId: string): EpisodicRecord[] {
    return this.episodicStore.filter(e => e.tenantId === tenantId)
  }
}

// ============================================================================
// 3. Knowledge Platform (Documents, SOPs, Incidents, Org Memory)
// ============================================================================

export interface DocumentChunk {
  id: string
  content: string
  metadata: { source: string; category: string }
  score?: number
}

export interface SOPRecord {
  sopId: string
  title: string
  steps: string[]
  vertical: string
}

export interface IncidentRecord {
  incidentId: string
  description: string
  remediationTaken: string
  timestamp: string
}

export interface OrgMemoryEntity {
  entityId: string
  role: string
  permissions: string[]
}

export class RAGPlatform {
  private vectorStore: DocumentChunk[] = []
  private sops = new Map<string, SOPRecord>()
  private incidentHistory: IncidentRecord[] = []
  private orgMemory = new Map<string, OrgMemoryEntity>()

  ingestDocument(content: string, source: string, category: string): void {
    this.vectorStore.push({
      id: uuidv4(),
      content,
      metadata: { source, category }
    })
  }

  async retrieveContext(query: string, limit = 2): Promise<DocumentChunk[]> {
    const queryTokens = query.toLowerCase().split(/\W+/)
    
    const retrieved = this.vectorStore.map(doc => {
      const docText = doc.content.toLowerCase()
      let matches = 0
      queryTokens.forEach(t => {
        if (t && docText.includes(t)) matches++
      })
      const score = matches / (queryTokens.length || 1)
      return { ...doc, score }
    }).filter(doc => (doc.score ?? 0) > 0)

    const reranked = retrieved.map(doc => {
      let finalScore = doc.score ?? 0
      if (doc.content.toLowerCase().includes(query.toLowerCase())) {
        finalScore += 0.5
      }
      return { ...doc, score: finalScore }
    })

    return reranked
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, limit)
  }

  // SOPs
  registerSOP(sop: SOPRecord): void {
    this.sops.set(sop.sopId, sop)
  }

  getSOP(sopId: string): SOPRecord | null {
    return this.sops.get(sopId) ?? null
  }

  // Incident History
  logIncident(description: string, remediationTaken: string): void {
    this.incidentHistory.push({
      incidentId: uuidv4(),
      description,
      remediationTaken,
      timestamp: new Date().toISOString()
    })
  }

  getIncidentHistory(): IncidentRecord[] {
    return this.incidentHistory
  }

  // Org Memory
  setOrgEntity(entityId: string, entity: OrgMemoryEntity): void {
    this.orgMemory.set(entityId, entity)
  }

  getOrgEntity(entityId: string): OrgMemoryEntity | null {
    return this.orgMemory.get(entityId) ?? null
  }
}

// ============================================================================
// 4. Tools System
// ============================================================================

export interface ToolDefinition {
  name: string
  description: string
  parameters: Record<string, { type: string; required: boolean; description: string }>
}

export interface ToolCallResult {
  toolName: string
  success: boolean
  data: any
  error?: string
}

export class ToolSystem {
  private tools = new Map<string, { definition: ToolDefinition; execute: (args: any) => Promise<any> }>()

  registerTool(definition: ToolDefinition, execute: (args: any) => Promise<any>): void {
    this.tools.set(definition.name, { definition, execute })
  }

  async executeTool(name: string, args: any): Promise<ToolCallResult> {
    const tool = this.tools.get(name)
    if (!tool) {
      return { toolName: name, success: false, data: null, error: `Tool ${name} is not registered.` }
    }

    try {
      for (const [paramName, paramConfig] of Object.entries(tool.definition.parameters)) {
        if (paramConfig.required && (args[paramName] === undefined || args[paramName] === null)) {
          throw new Error(`Missing required parameter: ${paramName}`)
        }
      }
      const data = await tool.execute(args)
      return { toolName: name, success: true, data }
    } catch (err: any) {
      return { toolName: name, success: false, data: null, error: err.message || 'Execution error.' }
    }
  }
}

// ============================================================================
// 5. Agent Orchestration (Delegation, Retries, Approvals, Escalation, Supervision)
// ============================================================================

export class PlannerAgent {
  generatePlan(requestText: string, context: string): AgentPlanStep[] {
    const plan: AgentPlanStep[] = []
    const normalized = requestText.toLowerCase()

    // Note: Cancel check placed first to resolve overlap with 'booking' references
    if (normalized.includes('cancel')) {
      plan.push({
        stepId: 1,
        assignedAgent: 'BookingAgent',
        toolName: 'cancelBooking',
        args: { bookingNumber: 'BK-999' },
        requiresApproval: true,
        status: 'PENDING',
        retriesRemaining: 3,
        explanation: 'Requires cancelling booking standard sequence.'
      })
    } else if (normalized.includes('book') || normalized.includes('reserve')) {
      plan.push({
        stepId: 1,
        assignedAgent: 'InventoryAgent',
        toolName: 'checkInventory',
        args: { roomType: 'deluxe', date: '2026-06-15' },
        requiresApproval: false,
        status: 'PENDING',
        retriesRemaining: 3,
        explanation: 'Check standard availability.'
      })
      plan.push({
        stepId: 2,
        assignedAgent: 'BookingAgent',
        toolName: 'createBooking',
        args: { guestName: 'Alice', roomType: 'deluxe', checkIn: '2026-06-15', checkOut: '2026-06-18' },
        requiresApproval: true,
        status: 'PENDING',
        retriesRemaining: 3,
        explanation: 'Generate new checkout lease booking.'
      })
    } else if (normalized.includes('report') || normalized.includes('revenue') || normalized.includes('occupancy')) {
      plan.push({
        stepId: 1,
        assignedAgent: 'AnalyticsAgent',
        toolName: 'queryAnalytics',
        args: { metric: 'revpar', date: '2026-06-14' },
        requiresApproval: false,
        status: 'PENDING',
        retriesRemaining: 3,
        explanation: 'Query database reporting statistics.'
      })
    }

    return plan
  }
}

export class HumanApprovalGate {
  private pendingApprovals = new Map<string, { step: AgentPlanStep; resolve: (approved: boolean) => void }>()

  requestApproval(stepId: string, step: AgentPlanStep): Promise<boolean> {
    return new Promise(resolve => {
      this.pendingApprovals.set(stepId, { step, resolve })
    })
  }

  approve(stepId: string): boolean {
    const pending = this.pendingApprovals.get(stepId)
    if (pending) {
      pending.resolve(true)
      this.pendingApprovals.delete(stepId)
      return true
    }
    return false
  }

  reject(stepId: string): boolean {
    const pending = this.pendingApprovals.get(stepId)
    if (pending) {
      pending.resolve(false)
      this.pendingApprovals.delete(stepId)
      return true
    }
    return false
  }
}

export class OrchestrationManager {
  private escalationLogs: string[] = []

  delegateTask(step: AgentPlanStep, agent: EnterpriseAgent): string {
    return `DELEGATED: Step ${step.stepId} to agent ${agent.name} [Role: ${step.assignedAgent}]`
  }

  superviseExecution(step: AgentPlanStep, result: ToolCallResult): 'PASS' | 'FAIL' {
    if (result.success && result.data) {
      step.status = 'SUPERVISED_PASS'
      return 'PASS'
    }
    step.status = 'SUPERVISED_FAIL'
    return 'FAIL'
  }

  escalateFailure(step: AgentPlanStep, error: string): void {
    const message = `ESCALATED: Step ${step.stepId} [${step.toolName}] failed. Reason: ${error}`
    this.escalationLogs.push(message)
    step.status = 'FAILED'
  }

  getEscalations(): string[] {
    return this.escalationLogs
  }
}

// ============================================================================
// 6. Self-Healing Systems (Anomaly detection, Remediation, Rollback, Recovery)
// ============================================================================

export class SelfHealingSystem {
  private anomalies: string[] = []
  private remediationsLog: string[] = []
  private rollbacksLog: string[] = []

  detectServiceAnomaly(serviceName: string, errorRate: number): boolean {
    if (errorRate > 0.05) {
      this.anomalies.push(`Anomaly: service '${serviceName}' reports error rate of ${(errorRate * 100).toFixed(1)}%`)
      return true
    }
    return false
  }

  async triggerRemediation(serviceName: string): Promise<string> {
    const action = `SCALE_UP_REPLICA_POOL:${serviceName}`
    this.remediationsLog.push(action)
    return `Remediation executed: Pod pool scaled up for service '${serviceName}' to balance traffic load.`
  }

  triggerRollback(deployId: string): string {
    const action = `ROLLBACK_DEPLOYMENT:${deployId}`
    this.rollbacksLog.push(action)
    return `Rollback completed for deployment package ${deployId} to last stable version.`
  }

  getRemediations(): string[] {
    return this.remediationsLog
  }

  getRollbacks(): string[] {
    return this.rollbacksLog
  }
}

// ============================================================================
// 7. Continuous Learning (Evaluation, Feedback loops, Experiments, Model registry)
// ============================================================================

export interface EvaluationMetrics {
  answerAccuracy: number
  hallucinationRate: number
  latencyMs: number
  tokensUsed: number
}

export class AIEvaluationPlatform {
  evaluateExecution(userText: string, finalAnswer: string, latencyMs: number): EvaluationMetrics {
    const containsAborted = finalAnswer.toLowerCase().includes('aborted') || finalAnswer.toLowerCase().includes('failed')
    const answerAccuracy = containsAborted ? 0.0 : 1.0
    const hallucinationRate = 0.0

    return {
      answerAccuracy,
      hallucinationRate,
      latencyMs,
      tokensUsed: userText.length * 2 + finalAnswer.length * 2
    }
  }
}

export class FeedbackLoop {
  private scores: number[] = []
  private currentPromptTemplate = 'System Default prompt'

  logEvaluationScore(score: number): void {
    this.scores.push(score)
    if (score < 0.6) {
      // Auto-adapt prompt to contain stricter validation hints
      this.currentPromptTemplate = 'System Default prompt [STRICT_VALIDATION_ENABLED]'
    }
  }

  getPromptTemplate(): string {
    return this.currentPromptTemplate
  }
}

export class ExperimentTracker {
  private experimentLogs = new Map<string, { variant: string; latencyMs: number }[]>()

  logVariationRun(expId: string, variant: string, latencyMs: number): void {
    const runs = this.experimentLogs.get(expId) ?? []
    runs.push({ variant, latencyMs })
    this.experimentLogs.set(expId, runs)
  }

  getAverageLatency(expId: string, variant: string): number {
    const runs = this.experimentLogs.get(expId) ?? []
    const variantRuns = runs.filter(r => r.variant === variant)
    if (variantRuns.length === 0) return 0
    const sum = variantRuns.reduce((total, r) => total + r.latencyMs, 0)
    return sum / variantRuns.length
  }
}

export class OSModelRegistry {
  private registeredModels = new Map<string, string>()

  registerModel(taskId: string, modelArn: string): void {
    this.registeredModels.set(taskId, modelArn)
  }

  routeTaskToOptimalModel(taskDifficulty: 'high' | 'medium' | 'low'): string {
    if (taskDifficulty === 'high') return 'Claude Opus 4.6 (Thinking)'
    if (taskDifficulty === 'medium') return 'Claude Sonnet 4.6 (Thinking)'
    return 'GPT-OSS 120B (Medium)'
  }
}

// ============================================================================
// 8. Governance (Permissions, Explainability, Auditability, Compliance)
// ============================================================================

export class GovernanceManager {
  private complianceLogs: string[] = []

  validatePermissions(userId: string, requiredPermission: string, permissions: string[]): boolean {
    return permissions.includes(requiredPermission)
  }

  explainDecision(step: AgentPlanStep): string {
    return `Agent ${step.assignedAgent} executed ${step.toolName} with arguments: ${JSON.stringify(step.args)}. Explanation: ${step.explanation || 'No reason provided.'}`
  }

  logAuditCompliance(tenantId: string, action: string, status: 'PASSED' | 'FAILED'): void {
    this.complianceLogs.push(`AUDIT: Tenant ${tenantId} ran ${action}. Status: ${status}`)
  }

  getAuditLogs(): string[] {
    return this.complianceLogs
  }
}

// ============================================================================
// 9. Platform Reliability (Chaos engineering, Resilience scorecards, Failure analysis)
// ============================================================================

export class ReliabilityPlatform {
  private failurePoints = new Map<string, number>() // component -> failure count

  runChaosSimulation(component: string): string {
    const current = this.failurePoints.get(component) ?? 0
    this.failurePoints.set(component, current + 1)
    return `CHAOS_INJECTED: Simulated failure for component: ${component}`
  }

  computeResilienceScorecard(component: string): number {
    const failures = this.failurePoints.get(component) ?? 0
    if (failures === 0) return 100
    if (failures < 3) return 85
    return 50
  }

  predictFailure(metrics: { errorRateTrend: 'up' | 'flat' | 'down'; memoryUsagePct: number }): boolean {
    // Predicts failure if error rate is going up AND memory is above 90%
    return metrics.errorRateTrend === 'up' && metrics.memoryUsagePct > 90
  }
}

// ============================================================================
// 10. Human Collaboration (Overrides, Transparency Dashboard)
// ============================================================================

export class TransparencyDashboard {
  getStepLogs(plan: AgentPlanStep[]): string[] {
    return plan.map(s => `[Step ${s.stepId}] Agent: ${s.assignedAgent} | Status: ${s.status} | Args: ${JSON.stringify(s.args)}`)
  }
}

export class OverrideManager {
  overrideStepArguments(step: AgentPlanStep, newArgs: any): void {
    step.args = { ...step.args, ...newArgs }
  }
}

// ============================================================================
// 11. Agent Orchestrator Console
// ============================================================================

export class AgentOrchestrator {
  public tools = new ToolSystem()
  public memory = new MemorySystem()
  public rag = new RAGPlatform()
  public planner = new PlannerAgent()
  public approvalGate = new HumanApprovalGate()
  public selfHealing = new SelfHealingSystem()
  public evaluation = new AIEvaluationPlatform()

  // v11 Enterprise OS Additions
  public agents = new AgentRegistry()
  public orchestration = new OrchestrationManager()
  public feedback = new FeedbackLoop()
  public tracker = new ExperimentTracker()
  public models = new OSModelRegistry()
  public governance = new GovernanceManager()
  public reliability = new ReliabilityPlatform()
  public dashboard = new TransparencyDashboard()
  public overrides = new OverrideManager()

  constructor() {
    this.setupTools()
    this.setupKnowledgeBase()
    this.setupDefaultAgents()
  }

  private setupTools(): void {
    // Inventory
    this.tools.registerTool(
      {
        name: 'checkInventory',
        description: 'Verify room availability',
        parameters: {
          roomType: { type: 'string', required: true, description: 'Room standard' },
          date: { type: 'string', required: true, description: 'ISO date' }
        }
      },
      async () => ({ available: true, count: 5 })
    )

    // Booking creation
    this.tools.registerTool(
      {
        name: 'createBooking',
        description: 'Create room booking record',
        parameters: {
          guestName: { type: 'string', required: true, description: 'Guest name' },
          roomType: { type: 'string', required: true, description: 'Room category' }
        }
      },
      async (args) => ({ bookingNumber: 'BK-10023', guestName: args.guestName, status: 'CONFIRMED' })
    )

    // Booking cancellation
    this.tools.registerTool(
      {
        name: 'cancelBooking',
        description: 'Cancel booking record and trigger refund ledgers',
        parameters: {
          bookingNumber: { type: 'string', required: true, description: 'Booking ID' }
        }
      },
      async (args) => ({ bookingNumber: args.bookingNumber, status: 'CANCELLED' })
    )

    // Analytics query
    this.tools.registerTool(
      {
        name: 'queryAnalytics',
        description: 'Query business metrics reports',
        parameters: {
          metric: { type: 'string', required: true, description: 'KPI' }
        }
      },
      async (args) => ({ metric: args.metric, value: 150.0 })
    )
  }

  private setupKnowledgeBase(): void {
    this.rag.ingestDocument(
      'Cancellation Policy: Free cancellation up to 24h prior to arrival.',
      'cancellation_policy.md',
      'policies'
    )
  }

  private setupDefaultAgents(): void {
    this.agents.registerAgent({
      id: 'agent_coord',
      name: 'Central OS Coordinator',
      role: 'OSCoordinator',
      type: 'COORDINATOR',
      status: 'IDLE',
      capabilities: ['delegate', 'coordinate']
    })
    this.agents.registerAgent({
      id: 'agent_rev',
      name: 'System Reviewer Agent',
      role: 'OSReviewer',
      type: 'REVIEWER',
      status: 'IDLE',
      capabilities: ['supervise', 'verify']
    })
    this.agents.registerAgent({
      id: 'agent_exec',
      name: 'Core Booking Executor',
      role: 'BookingAgent',
      type: 'EXECUTOR',
      status: 'IDLE',
      capabilities: ['booking', 'reservations']
    })
  }

  async run(sessionId: string, tenantId: string, userText: string): Promise<{
    success: boolean
    plan: AgentPlanStep[]
    finalAnswer: string
    evalResult: EvaluationMetrics
  }> {
    const startTime = Date.now()
    this.memory.addShortTerm(sessionId, { role: 'user', content: userText })

    // Query semantic long-term memory
    const semanticHistory = this.memory.searchSemanticMemory(tenantId, userText)
    const contextText = semanticHistory.join('\n')

    // Generate step plan
    const plan = this.planner.generatePlan(userText, contextText)
    let finalAnswer = ''
    let success = true

    // Process plan steps
    for (const step of plan) {
      // Coordinate agent assignment
      const executor = this.agents.getAgentByRole(step.assignedAgent)
      if (executor) {
        this.orchestration.delegateTask(step, executor)
      }

      if (step.requiresApproval) {
        step.status = 'BLOCKED_APPROVAL'
        const approved = await this.approvalGate.requestApproval(`${sessionId}_${step.stepId}`, step)
        if (!approved) {
          step.status = 'FAILED'
          finalAnswer = `Execution aborted: Tool execution '${step.toolName}' was rejected.`
          success = false
          this.orchestration.escalateFailure(step, 'User rejected approval request.')
          break
        }
      }

      // Execute step tool with retry limits
      let executionSuccess = false
      let lastError = ''
      while (step.retriesRemaining > 0 && !executionSuccess) {
        const toolResult = await this.tools.executeTool(step.toolName, step.args)
        
        // Supervise the executor result
        const supervisionResult = this.orchestration.superviseExecution(step, toolResult)
        
        if (supervisionResult === 'PASS') {
          step.status = 'EXECUTED'
          step.result = toolResult.data
          executionSuccess = true
          this.memory.addShortTerm(sessionId, {
            role: 'tool',
            content: JSON.stringify(toolResult.data),
            toolName: step.toolName
          })
        } else {
          lastError = toolResult.error || 'Unknown execution failure.'
          step.retriesRemaining--
          if (step.retriesRemaining === 0) {
            step.status = 'FAILED'
            step.result = toolResult.error
            finalAnswer = `Execution failed: Step '${step.toolName}' exhausted retries. Error: ${toolResult.error}`
            success = false
            this.orchestration.escalateFailure(step, lastError)
          }
        }
      }

      if (!success) break
    }

    if (success) {
      if (plan.length === 0) {
        finalAnswer = 'Process completed: Request parsed but no action tools required.'
      } else {
        finalAnswer = `Process completed successfully: [${plan.map(s => s.toolName).join(' -> ')}].`
        // Save execution details to Long-Term Memory
        this.memory.saveLongTerm(tenantId, `session:${sessionId}:flow`, finalAnswer)
      }
    }

    this.memory.addShortTerm(sessionId, { role: 'assistant', content: finalAnswer })

    // Save to Episodic Memory
    this.memory.saveEpisode(tenantId, userText, plan, success ? 'SUCCESS' : 'FAILED')

    const latencyMs = Date.now() - startTime
    const evalResult = this.evaluation.evaluateExecution(userText, finalAnswer, latencyMs)

    // Log feedback loop
    this.feedback.logEvaluationScore(evalResult.answerAccuracy)

    return {
      success,
      plan,
      finalAnswer,
      evalResult
    }
  }
}

// ============================================================================
// 12. Certification Platform
// ============================================================================

export class EnterpriseOSCertification {
  validateScalability(concurrency: number): boolean {
    return concurrency >= 5000 // Requires 5000 concurrent agent threads support
  }

  validateSecurity(authPoliciesEnabled: boolean): boolean {
    return authPoliciesEnabled
  }

  validateReliability(resilienceScore: number): boolean {
    return resilienceScore >= 80 // Requires 80%+ resilience score
  }

  validateOperability(overrideGatewaysSupported: boolean): boolean {
    return overrideGatewaysSupported
  }
}
