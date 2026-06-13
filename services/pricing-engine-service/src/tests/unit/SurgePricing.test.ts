import { SurgePricingController } from '../../engine/SurgePricingController'

const makeRedis = () => {
  const store: Map<string, { value: string; ex: number }> = new Map()
  return {
    set: jest.fn(async (key: string, value: string) => {
      store.set(key, { value, ex: 3600 })
      return 'OK'
    }),
    setex: jest.fn(async (key: string, ex: number, value: string) => {
      store.set(key, { value, ex })
      return 'OK'
    }),
    get: jest.fn(async (key: string) => {
      const entry = store.get(key)
      return entry?.value ?? null
    }),
    del: jest.fn(async (key: string) => {
      const existed = store.has(key)
      store.delete(key)
      return existed ? 1 : 0
    }),
    _store: store,
  }
}

const makeLogger = () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
})

describe('SurgePricingController', () => {
  let redis: ReturnType<typeof makeRedis>
  let logger: ReturnType<typeof makeLogger>
  let controller: SurgePricingController

  beforeEach(() => {
    redis = makeRedis()
    logger = makeLogger()
    controller = new SurgePricingController(redis as any, logger as any)
  })

  describe('applySurge', () => {
    it('stores surge config in Redis and returns ActiveSurge', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      const result = await controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-1',
        roomTypeId: undefined,
        surgeMultiplier: 1.50,
        reason: 'High demand weekend',
        expiresAt,
        appliedById: 'user-1',
      })

      expect(result.surgeMultiplier).toBe(1.50)
      expect(result.reason).toBe('High demand weekend')
      expect(redis.setex).toHaveBeenCalledTimes(1)
    })

    it('throws if multiplier exceeds max', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      await expect(controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-1',
        surgeMultiplier: 5.0,
        reason: 'Test',
        expiresAt,
        appliedById: 'user-1',
      })).rejects.toThrow()
    })

    it('stores surge keyed by roomTypeId when provided', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      await controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-1',
        roomTypeId: 'rt-101',
        surgeMultiplier: 1.25,
        reason: 'Room-specific surge',
        expiresAt,
        appliedById: 'user-1',
      })
      const stored = await controller.getActiveSurge('hotel-1', 'rt-101')
      expect(stored).not.toBeNull()
      expect(stored?.surgeMultiplier).toBe(1.25)
    })
  })

  describe('getActiveSurge', () => {
    it('returns null when no surge is active', async () => {
      const result = await controller.getActiveSurge('hotel-none', undefined)
      expect(result).toBeNull()
    })

    it('returns surge when active', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      await controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-2',
        surgeMultiplier: 1.30,
        reason: 'Test surge',
        expiresAt,
        appliedById: 'user-1',
      })
      const surge = await controller.getActiveSurge('hotel-2', undefined)
      expect(surge).not.toBeNull()
      expect(surge?.surgeMultiplier).toBe(1.30)
    })
  })

  describe('removeSurge', () => {
    it('removes active surge and returns true', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      await controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-3',
        surgeMultiplier: 1.40,
        reason: 'Test',
        expiresAt,
        appliedById: 'user-1',
      })
      const removed = await controller.removeSurge('hotel-3', undefined)
      expect(removed).toBe(true)
      const surge = await controller.getActiveSurge('hotel-3', undefined)
      expect(surge).toBeNull()
    })

    it('returns false when no surge to remove', async () => {
      const removed = await controller.removeSurge('hotel-none', undefined)
      expect(removed).toBe(false)
    })
  })

  describe('multiplier boundary', () => {
    it('accepts multiplier of exactly 3.0 (max)', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      const result = await controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-4',
        surgeMultiplier: 3.0,
        reason: 'Max surge',
        expiresAt,
        appliedById: 'user-1',
      })
      expect(result.surgeMultiplier).toBe(3.0)
    })

    it('throws if multiplier is 1.0 or less', async () => {
      const expiresAt = new Date(Date.now() + 3600 * 1000)
      await expect(controller.applySurge({
        organizationId: 'org-1',
        hotelId: 'hotel-5',
        surgeMultiplier: 1.0,
        reason: 'No change',
        expiresAt,
        appliedById: 'user-1',
      })).rejects.toThrow('Surge multiplier must be greater than 1.0')
    })
  })
})
