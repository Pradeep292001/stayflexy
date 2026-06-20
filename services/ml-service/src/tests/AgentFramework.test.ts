import { AgentOrchestrator, EnterpriseOSCertification } from '../agent/AgentFramework'

describe('Autonomous Hospitality Cloud System Tests (v8.0.0)', () => {
  let orchestrator: AgentOrchestrator

  beforeEach(() => {
    orchestrator = new AgentOrchestrator()
  })

  test('should execute planning, tool delegation, and semantic memory search under tenant isolation', async () => {
    const tenantA = 'tenant_alpha'
    const tenantB = 'tenant_beta'

    // Seed long term memory
    orchestrator.memory.saveLongTerm(tenantA, 'sop:checkin', 'Standard checkout time is 11 AM.')
    orchestrator.memory.saveLongTerm(tenantB, 'sop:checkin', 'Standard checkout time is 12 PM.')

    // Semantic search query
    const resultsA = orchestrator.memory.searchSemanticMemory(tenantA, 'checkout time policy')
    const resultsB = orchestrator.memory.searchSemanticMemory(tenantB, 'checkout time policy')

    expect(resultsA.length).toBe(1)
    expect(resultsA[0]).toContain('11 AM')

    expect(resultsB.length).toBe(1)
    expect(resultsB[0]).toContain('12 PM')
  })

  test('should trigger self-healing automated pod scale-up remediation upon service anomaly detection', async () => {
    const service = 'booking-service'
    
    // Anomaly detected due to 12% error rate
    const anomalyDetected = orchestrator.selfHealing.detectServiceAnomaly(service, 0.12)
    expect(anomalyDetected).toBe(true)

    // Trigger healing remediation
    const action = await orchestrator.selfHealing.triggerRemediation(service)
    expect(action).toContain('scaled up')

    const logs = orchestrator.selfHealing.getRemediations()
    expect(logs.length).toBe(1)
    expect(logs[0]).toBe('SCALE_UP_REPLICA_POOL:booking-service')
  })

  test('should support human-in-the-loop overrides and approval gates', async () => {
    const sessionId = 'session_101'
    const tenantId = 'tenant_alpha'
    const query = 'book a room for guest Bob'

    const runPromise = orchestrator.run(sessionId, tenantId, query)

    // Wait a brief tick for execution to block at the approval gate
    await new Promise(resolve => setTimeout(resolve, 50))

    const approvalKey = `${sessionId}_2` // createBooking is step 2 in booking plan
    
    // Operator approves the blocked action
    const approved = orchestrator.approvalGate.approve(approvalKey)
    expect(approved).toBe(true)

    const result = await runPromise
    expect(result.success).toBe(true)
    expect(result.evalResult.answerAccuracy).toBe(1.0)
    expect(result.evalResult.hallucinationRate).toBe(0.0)
  })

  test('should support self-healing workflow execution retries when a tool fails transiently', async () => {
    const sessionId = 'session_102'
    const tenantId = 'tenant_alpha'
    const query = 'get revenue report statistics'

    let attempts = 0
    // Overwrite queryAnalytics tool to fail once, then succeed
    orchestrator.tools.registerTool(
      {
        name: 'queryAnalytics',
        description: 'Mock query analytics',
        parameters: { metric: { type: 'string', required: true, description: 'KPI' } }
      },
      async () => {
        attempts++
        if (attempts < 2) {
          throw new Error('Connection timed out')
        }
        return { value: 250.0 }
      }
    )

    const result = await orchestrator.run(sessionId, tenantId, query)

    expect(result.success).toBe(true)
    expect(attempts).toBe(2) // Retried once and succeeded on 2nd attempt
    expect(result.plan[0]?.status).toBe('EXECUTED')
  })

  // v11.0.0 Enterprise OS tests
  test('should register multi-type agents and save episodes in memory', async () => {
    // Agent platform check
    orchestrator.agents.registerAgent({
      id: 'agent_learner',
      name: 'Central Learning Engine',
      role: 'OSLearner',
      type: 'LEARNING',
      status: 'IDLE',
      capabilities: ['optimize', 'train']
    })

    const learners = orchestrator.agents.getAgentsByType('LEARNING')
    expect(learners.length).toBe(1)
    expect(learners[0].name).toBe('Central Learning Engine')

    // Run task to verify episodic recording
    const result = await orchestrator.run('sess_episodic_1', 'tenant_alpha', 'get revenue reports')
    expect(result.success).toBe(true)

    const episodes = orchestrator.memory.getEpisodes('tenant_alpha')
    expect(episodes.length).toBe(1)
    expect(episodes[0].outcome).toBe('SUCCESS')
    expect(episodes[0].requestText).toBe('get revenue reports')
  })

  test('should support governance compliance, explainability, overrides, and feedback loops', async () => {
    // Governance permission check
    const permissions = ['READ_ANALYTICS', 'WRITE_BOOKINGS']
    const hasPerm = orchestrator.governance.validatePermissions('user_alice', 'READ_ANALYTICS', permissions)
    expect(hasPerm).toBe(true)

    // Log compliance audit
    orchestrator.governance.logAuditCompliance('tenant_alpha', 'EXCEL_EXPORT', 'PASSED')
    expect(orchestrator.governance.getAuditLogs().length).toBe(1)

    // Continuous learning feedback
    orchestrator.feedback.logEvaluationScore(0.8) // Good score
    expect(orchestrator.feedback.getPromptTemplate()).toBe('System Default prompt')
    orchestrator.feedback.logEvaluationScore(0.4) // Bad score triggers strict mode
    expect(orchestrator.feedback.getPromptTemplate()).toContain('STRICT_VALIDATION')

    // Model Registry
    const routedModel = orchestrator.models.routeTaskToOptimalModel('high')
    expect(routedModel).toContain('Opus')

    // Overrides
    const planStep = {
      stepId: 1,
      assignedAgent: 'BookingAgent' as const,
      toolName: 'createBooking',
      args: { guestName: 'Alice' },
      requiresApproval: false,
      status: 'PENDING' as const,
      retriesRemaining: 3
    }
    orchestrator.overrides.overrideStepArguments(planStep, { guestName: 'Bob' })
    expect(planStep.args.guestName).toBe('Bob')

    // Explainability
    const explanation = orchestrator.governance.explainDecision(planStep)
    expect(explanation).toContain('Bob')
  })

  test('should support reliability scoring, chaos, rollbacks, and org knowledge platforms', () => {
    // RAG and SOPs
    orchestrator.rag.registerSOP({
      sopId: 'sop_reboot',
      title: 'Pod Reboot SOP',
      steps: ['Drain node', 'Restart pod'],
      vertical: 'HOSPITALITY'
    })
    expect(orchestrator.rag.getSOP('sop_reboot')?.title).toBe('Pod Reboot SOP')

    // Incidents & Org Memory
    orchestrator.rag.logIncident('database disconnect', 'reconnected node replica')
    expect(orchestrator.rag.getIncidentHistory().length).toBe(1)

    orchestrator.rag.setOrgEntity('user_alice', { entityId: 'user_alice', role: 'ADMIN', permissions: ['*'] })
    expect(orchestrator.rag.getOrgEntity('user_alice')?.role).toBe('ADMIN')

    // Self healing rollback
    const rollbackAction = orchestrator.selfHealing.triggerRollback('deploy_102')
    expect(rollbackAction).toContain('Rollback completed')
    expect(orchestrator.selfHealing.getRollbacks().length).toBe(1)

    // Reliability & Chaos
    orchestrator.reliability.runChaosSimulation('redis-cache')
    expect(orchestrator.reliability.computeResilienceScorecard('redis-cache')).toBeLessThan(100)

    // Predictive failure analysis
    const failureRisk = orchestrator.reliability.predictFailure({ errorRateTrend: 'up', memoryUsagePct: 95 })
    expect(failureRisk).toBe(true)

    // OS Certification
    const cert = new EnterpriseOSCertification()
    expect(cert.validateScalability(6000)).toBe(true)
    expect(cert.validateReliability(85)).toBe(true)
  })
})
