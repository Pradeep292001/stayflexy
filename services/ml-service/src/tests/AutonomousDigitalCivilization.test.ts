import {
  UniversalAgentEcosystem,
  GlobalKnowledgeGraph,
  DigitalMemorySystem,
  AutonomousCoordinator,
  ContinuousLearningEngine,
  GovernanceFramework,
  CivilizationResilienceEngine,
  CivilizationCertification,
  CivWorkflowStep,
  CivAgent
} from '../algorithms/AutonomousDigitalCivilization'

describe('Autonomous Digital Civilization Infrastructure System Tests (v12.0.0)', () => {
  let agents: UniversalAgentEcosystem
  let graph: GlobalKnowledgeGraph
  let memory: DigitalMemorySystem
  let coordinator: AutonomousCoordinator
  let learning: ContinuousLearningEngine
  let governance: GovernanceFramework
  let resilience: CivilizationResilienceEngine
  let certification: CivilizationCertification

  beforeEach(() => {
    agents = new UniversalAgentEcosystem()
    graph = new GlobalKnowledgeGraph()
    memory = new DigitalMemorySystem()
    coordinator = new AutonomousCoordinator()
    learning = new ContinuousLearningEngine()
    governance = new GovernanceFramework()
    resilience = new CivilizationResilienceEngine()
    certification = new CivilizationCertification()
  })

  test('should register agents and query them by type', () => {
    const agent: CivAgent = {
      id: 'agent_civ_01',
      name: 'Global Governance Validator',
      type: 'GOVERNANCE',
      capabilities: ['audit', 'compliance'],
      status: 'IDLE'
    }
    agents.registerAgent(agent)

    const match = agents.getAgent('agent_civ_01')
    expect(match).not.toBeNull()
    expect(match?.name).toBe('Global Governance Validator')

    const list = agents.getAgentsByType('GOVERNANCE')
    expect(list.length).toBe(1)
  })

  test('should build the global knowledge graph and perform path traversals', () => {
    // Register nodes
    graph.addNode({ id: 'tenant_omega', type: 'TENANT', label: 'Omega Corp', properties: {} })
    graph.addNode({ id: 'workflow_audit', type: 'WORKFLOW', label: 'SOC2 Audit Workflow', properties: {} })
    graph.addNode({ id: 'agent_gov_01', type: 'AGENT', label: 'Compliance Agent', properties: {} })

    // Register edges
    graph.addEdge({ sourceId: 'tenant_omega', targetId: 'workflow_audit', relationType: 'CONTAINS', properties: {} })
    graph.addEdge({ sourceId: 'workflow_audit', targetId: 'agent_gov_01', relationType: 'COORDINATES', properties: {} })

    // Verify neighbors
    const neighbors = graph.getNeighbors('workflow_audit')
    expect(neighbors.length).toBe(2)

    // Traverse pathOmega -> Agent
    const path = graph.getPath('tenant_omega', 'agent_gov_01')
    expect(path).not.toBeNull()
    expect(path).toEqual(['tenant_omega', 'workflow_audit', 'agent_gov_01'])
  })

  test('should store episodic logs, semantic contexts, and procedural recipes in memory', () => {
    // Short-term buffer
    memory.writeBuffer('session_civ_10', 'Received audit task request')
    expect(memory.getBuffer('session_civ_10')).toContain('Received audit task request')

    // Semantic search
    memory.saveSemanticMemory('sop:db_failover', 'Primary failover recipe: redirect write queries to region US-WEST.')
    const searchResult = memory.searchSemanticMemory('failover')
    expect(searchResult.length).toBe(1)
    expect(searchResult[0]).toContain('US-WEST')

    // Episodic logs
    const episodeId = memory.logEpisode('tenant_omega', 'SOC2 Audit Workflow', ['step1', 'step2'], true)
    const logs = memory.getEpisodes('tenant_omega')
    expect(logs.length).toBe(1)
    expect(logs[0].runId).toBe(episodeId)

    // Procedural Memory Recipe
    memory.registerRecipe({
      recipeId: 'rec_failover',
      taskName: 'Database Failover Recovery',
      steps: ['Spin replica', 'Promote node', 'Re-route DNS'],
      requiredAgentType: 'EXECUTOR'
    })
    expect(memory.getRecipe('rec_failover')?.taskName).toBe('Database Failover Recovery')
  })

  test('should execute delegation, supervision, escalation, and recovery workflows', () => {
    const agent: CivAgent = {
      id: 'agent_exec_02',
      name: 'SQL Executor',
      type: 'EXECUTOR',
      capabilities: ['sql'],
      status: 'IDLE'
    }
    const step: CivWorkflowStep = {
      stepId: 1,
      task: 'Execute read replica upgrade',
      assignedAgentId: 'agent_exec_02',
      status: 'PENDING'
    }

    // Delegate
    const delegatedMsg = coordinator.delegate(step, agent)
    expect(delegatedMsg).toContain('SQL Executor')
    expect(agent.status).toBe('BUSY')

    // Supervise success
    coordinator.supervise(step, { success: true, data: { status: 'UPGRADED' } })
    expect(step.status).toBe('EXECUTED')
    expect(step.result?.status).toBe('UPGRADED')

    // Supervise fail
    const step2: CivWorkflowStep = {
      stepId: 2,
      task: 'Write logs to lakehouse',
      assignedAgentId: 'agent_exec_02',
      status: 'PENDING'
    }
    coordinator.supervise(step2, { success: false, data: null })
    expect(step2.status).toBe('FAILED')

    // Escalate
    coordinator.escalate(step2, 'Disk space full')
    expect(coordinator.getEscalations().length).toBe(1)

    // Recovery run using a recipe
    const recipe = {
      recipeId: 'rec_clean',
      taskName: 'Clean Disk Space',
      steps: ['Purge log files', 'Prune docker volumes'],
      requiredAgentType: 'EXECUTOR' as const
    }
    const recoveryMsg = coordinator.recoverWorkflow([step2], 2, recipe)
    expect(recoveryMsg).toContain('Purge log files')
    expect(step2.status).toBe('PENDING')
  })

  test('should track prompt A/B variants and adapt continuous learning feedback loops', () => {
    // Variant tracking
    learning.trackRun('exp_pricing', 'VARIANT_A', 0.82)
    learning.trackRun('exp_pricing', 'VARIANT_A', 0.88)
    learning.trackRun('exp_pricing', 'VARIANT_B', 0.94)

    expect(learning.getBestVariant('exp_pricing')).toBe('VARIANT_B')

    // Feedback logs
    const actionNormal = learning.logFeedback(0.95)
    expect(actionNormal).toContain('STABLE')

    const actionAdapt = learning.logFeedback(0.55)
    expect(actionAdapt).toContain('ADAPT_PROMPT')
  })

  test('should validate governance permissions, log audits, and explain decisions via graph paths', () => {
    // Permissions
    const permitted = governance.validateAccess('agent_gov_01', 'PURGE_REPLICAS', ['PURGE_REPLICAS', 'READ_REPLICAS'])
    expect(permitted).toBe(true)

    // Audit logs
    governance.logComplianceAudit('tenant_omega', 'PCI_COMPLIANCE', 'PASSED')
    expect(governance.getAuditLogs().length).toBe(1)

    // Explainability
    const agent: CivAgent = { id: 'a1', name: 'Security Reviewer', type: 'REVIEWER', capabilities: [], status: 'IDLE' }
    const step: CivWorkflowStep = { stepId: 5, task: 'Verify SSL configuration', assignedAgentId: 'a1', status: 'PENDING' }
    const path = ['agent_gov_01', 'ssl_check_sop', 'infrastructure_node']
    
    const explanation = governance.explainDecision(agent, step, path)
    expect(explanation).toContain('Security Reviewer')
    expect(explanation).toContain('ssl_check_sop')
  })

  test('should simulate chaos resilience, score services, and predict failures', () => {
    // Chaos test
    resilience.runChaosTest('database-replica')
    resilience.runChaosTest('database-replica')
    
    expect(resilience.computeResilienceScore('database-replica')).toBe(70)

    // Self healing
    const healMsg = resilience.triggerSelfHealing('database-replica')
    expect(healMsg).toContain('Initiated node cycle')
    expect(resilience.getHealingLogs().length).toBe(1)

    // Predictive failure warning
    const failurePredicted = resilience.predictFailure({ errorTrend: 'up', latencyMs: 4500 })
    expect(failurePredicted).toBe(true)

    // Certification validation
    expect(certification.validateSafety(true)).toBe(true)
    expect(certification.validateReliability(85)).toBe(true)
    expect(certification.validateScalability(12000)).toBe(true)
    expect(certification.validateMaintainability(97)).toBe(true)
  })
})
