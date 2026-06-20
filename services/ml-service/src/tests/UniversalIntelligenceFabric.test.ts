import {
  IntelligenceFederation,
  UniversalMemorySystem,
  AdaptiveCoordinator,
  FabricGovernanceManager,
  HumanOversightGateway,
  ExtremeResilienceEngine,
  ContinuousLearningEngine,
  FabricCertificationSuite,
  FabricTask,
  FabricNode
} from '../algorithms/UniversalIntelligenceFabric'

describe('Universal Autonomous Intelligence Fabric System Tests (v15.0.0)', () => {
  let federation: IntelligenceFederation
  let memory: UniversalMemorySystem
  let coordinator: AdaptiveCoordinator
  let governance: FabricGovernanceManager
  let oversight: HumanOversightGateway
  let resilience: ExtremeResilienceEngine
  let learning: ContinuousLearningEngine
  let certification: FabricCertificationSuite

  beforeEach(() => {
    federation = new IntelligenceFederation()
    memory = new UniversalMemorySystem()
    coordinator = new AdaptiveCoordinator()
    governance = new FabricGovernanceManager()
    oversight = new HumanOversightGateway()
    resilience = new ExtremeResilienceEngine()
    learning = new ContinuousLearningEngine()
    certification = new FabricCertificationSuite()
  })

  test('should register federation nodes and allocate task based on scope priority', () => {
    const nodeLocal: FabricNode = { id: 'node_01', name: 'Earth Scheduler', type: 'AI', scope: 'LOCAL', capabilities: ['scheduling'], status: 'IDLE' }
    const nodeInterstellar: FabricNode = { id: 'node_02', name: 'Deep Space Core', type: 'ECOSYSTEM', scope: 'INTERSTELLAR', capabilities: ['scheduling'], status: 'IDLE' }

    federation.registerNode(nodeLocal)
    federation.registerNode(nodeInterstellar)

    // Local task should match Earth Scheduler because it is lower scope index (LOCAL vs INTERSTELLAR)
    const match = federation.findCapableNode('scheduling', 'INTERSTELLAR')
    expect(match).not.toBeNull()
    expect(match?.id).toBe('node_01')

    // Matched node by scope limit
    const matchLocal = federation.findCapableNode('scheduling', 'LOCAL')
    expect(matchLocal?.id).toBe('node_01')
  })

  test('should support universal memory layers: semantic, episodic, historical, and provenance tracing', () => {
    // Semantic
    memory.saveSemantic('rule_pci', 'PCI compliance blocks plain text credit card storage.')
    expect(memory.searchSemantic('pci').length).toBe(1)

    // Episodic
    const runId = memory.logEpisode('tenant_alpha', 'PCI Audit Check', 'SUCCESS')
    const episodes = memory.getEpisodes('tenant_alpha')
    expect(episodes.length).toBe(1)
    expect(episodes[0].runId).toBe(runId)

    // Historical
    memory.logHistoricalEvent('Spun up Earth node cluster')
    expect(memory.getHistoricalEvents().length).toBe(1)

    // Provenance
    memory.addProvenance('node_child', 'node_parent', 'agent_exec')
    const chain = memory.getProvenanceChain('node_child')
    expect(chain).toEqual(['node_child', 'node_parent'])
  })

  test('should coordinate tasks adaptively, resolve version conflicts, and trigger recovery loops', () => {
    const node: FabricNode = { id: 'node_01', name: 'Earth Scheduler', type: 'AI', scope: 'LOCAL', capabilities: [], status: 'IDLE' }
    const task: FabricTask = { id: 'task_01', taskName: 'Analyze logs', status: 'PENDING', assignedNodeId: '', retriesRemaining: 2 }

    // Delegate
    coordinator.delegate(task, node)
    expect(node.status).toBe('BUSY')
    expect(task.status).toBe('RUNNING')

    // Supervise fail
    coordinator.supervise(task, false)
    expect(task.status).toBe('FAILED')

    // Recovery
    const recoveryMsg = coordinator.adaptiveRecovery(task)
    expect(recoveryMsg).toContain('Retrying')
    expect(task.status).toBe('PENDING')
    expect(task.retriesRemaining).toBe(1)

    // Conflict Resolution (Version comparison wins over timestamps)
    const winner = coordinator.resolveStateConflict(5, 3, '2026-06-14T10:00:00Z', '2026-06-14T11:00:00Z')
    expect(winner).toBe('A')

    const winnerTimestamp = coordinator.resolveStateConflict(3, 3, '2026-06-14T10:00:00Z', '2026-06-14T11:00:00Z')
    expect(winnerTimestamp).toBe('B')
  })

  test('should validate governance policies, explain actions, and support human override approvals', async () => {
    // Governance
    const ok = governance.validatePermissions('node_01', 'READ', ['READ', 'WRITE'])
    expect(ok).toBe(true)

    governance.logAudit('tenant_alpha', 'UPGRADE_CORE', 'PASSED')
    expect(governance.getAuditLogs().length).toBe(1)

    const explanation = governance.explainAction('Earth Scheduler', 'Analyze logs', ['node_child', 'node_parent'])
    expect(explanation).toContain('Earth Scheduler')
    expect(explanation).toContain('node_parent')

    // Oversight override args
    oversight.registerOverride('task_01', { skipWarmup: true })
    expect(oversight.getOverrideArgs('task_01').skipWarmup).toBe(true)

    // Approval gate
    const approvalPromise = oversight.requestHumanApproval('task_01')
    oversight.approve('task_01')
    const approved = await approvalPromise
    expect(approved).toBe(true)
  })

  test('should handle extreme resilience failovers, failure predictions, and continuous model learning loops', () => {
    // Chaos test
    resilience.runResilienceTest('routing-gateway')
    expect(resilience.computeResilienceScore('routing-gateway')).toBe(80)

    // Self healing
    const healMsg = resilience.triggerSelfHealing('routing-gateway')
    expect(healMsg).toContain('Redeployed container')
    expect(resilience.getRecoveryLogs().length).toBe(1)

    // Predictive failure warning
    const failWarning = resilience.predictFailure({ errorTrend: 'up', latencyMs: 5000 })
    expect(failWarning).toBe(true)

    // Continuous learning models
    learning.registerModel({ modelId: 'm1', name: 'Claude Opus', accuracy: 0.91, status: 'ACTIVE' })
    learning.registerModel({ modelId: 'm2', name: 'Claude Sonnet', accuracy: 0.94, status: 'ACTIVE' })
    
    expect(learning.getOptimalModel()?.modelId).toBe('m2')

    // Feedback loops
    learning.logEvaluationFeedback(0.85) // Stable
    expect(learning.getPromptTemplate()).toBe('Default Base Prompt Template')
    
    learning.logEvaluationFeedback(0.40) // Adapts template
    expect(learning.getPromptTemplate()).toContain('STRICT_COMPLIANCE')

    // Certifications
    expect(certification.validateSafety(true)).toBe(true)
    expect(certification.validateScalability(150000)).toBe(true)
    expect(certification.validateReliability(85)).toBe(true)
    expect(certification.validateMaintainability(96)).toBe(true)
  })
})
