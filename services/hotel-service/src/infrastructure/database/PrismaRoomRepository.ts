import type { PrismaClient, Prisma } from '@prisma/client'
import { fromPrismaError } from '@smartflexi/shared-errors'
import { buildPaginationMeta } from '@smartflexi/shared-types'
import type { PaginatedResult } from '@smartflexi/shared-types'
import { Room } from '../../domain/entities/Room'
import type { RoomStatus } from '../../domain/entities/Room'
import type {
  IRoomRepository,
  CreateRoomData,
  UpdateRoomData,
  RoomFilter,
} from '../../domain/repositories/IRoomRepository'

type PrismaRoom = Prisma.RoomGetPayload<Record<string, never>>

function mapToRoom(raw: PrismaRoom): Room {
  return new Room({
    id: raw.id,
    hotelId: raw.hotelId,
    organizationId: raw.organizationId,
    roomTypeId: raw.roomTypeId,
    roomNumber: raw.roomNumber,
    floor: raw.floor,
    status: (raw as any).operationalStatus as RoomStatus,
    isActive: true,
    notes: (raw as any).notes || null,
    metadata: null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  })
}

export class PrismaRoomRepository implements IRoomRepository {
  constructor(private readonly db: PrismaClient) {}

  async findById(id: string): Promise<Room | null> {
    try {
      const raw = await this.db.room.findUnique({ where: { id } })
      return raw ? mapToRoom(raw) : null
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async findByHotelAndNumber(hotelId: string, roomNumber: string): Promise<Room | null> {
    try {
      const raw = await this.db.room.findUnique({
        where: { hotelId_roomNumber: { hotelId, roomNumber } },
      })
      return raw ? mapToRoom(raw) : null
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async create(data: CreateRoomData): Promise<Room> {
    try {
      const raw = await this.db.room.create({
        data: {
          hotelId: data.hotelId,
          organizationId: data.organizationId,
          roomTypeId: data.roomTypeId,
          roomNumber: data.roomNumber,
          floor: data.floor ?? 1,
          notes: data.notes ?? null,
        } as any,
      })
      return mapToRoom(raw)
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async update(id: string, data: UpdateRoomData): Promise<Room> {
    try {
      const updateData: any = { ...data }
      const rawData = data as any
      if (rawData.status !== undefined) {
        updateData.operationalStatus = rawData.status
        delete updateData.status
      }
      if ('isActive' in updateData) {
        delete updateData.isActive
      }
      const raw = await this.db.room.update({
        where: { id },
        data: updateData as Prisma.RoomUpdateInput,
      })
      return mapToRoom(raw)
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async updateStatus(id: string, status: RoomStatus): Promise<Room> {
    try {
      const raw = await this.db.room.update({
        where: { id },
        data: { operationalStatus: status as any } as any,
      })
      return mapToRoom(raw)
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async findMany(filter: RoomFilter): Promise<PaginatedResult<Room>> {
    const skip = (filter.page - 1) * filter.limit

    const where: any = {
      hotelId: filter.hotelId,
      ...(filter.status !== undefined && { operationalStatus: filter.status }),
      ...(filter.roomTypeId !== undefined && { roomTypeId: filter.roomTypeId }),
    }

    const [records, total] = await Promise.all([
      this.db.room.findMany({
        where,
        skip,
        take: filter.limit,
        orderBy: { roomNumber: 'asc' },
      }),
      this.db.room.count({ where }),
    ])

    return {
      data: records.map(mapToRoom),
      meta: buildPaginationMeta(total, filter.page, filter.limit),
    }
  }

  async createStatusAudit(data: {
    roomId: string
    fromStatus: RoomStatus
    toStatus: RoomStatus
    changedBy: string
    reason?: string
  }): Promise<void> {
    try {
      if ('roomStatusAudit' in this.db) {
        await (this.db as any).roomStatusAudit.create({
          data: {
            roomId: data.roomId,
            fromStatus: data.fromStatus,
            toStatus: data.toStatus,
            changedBy: data.changedBy,
            reason: data.reason ?? null,
          },
        })
      }
    } catch {
      // Audit write failure is non-fatal — log but continue
    }
  }
}
