import type { PrismaClient, Prisma } from '@prisma/client'
import { fromPrismaError } from '@smartflexi/shared-errors'
import { buildPaginationMeta } from '@smartflexi/shared-types'
import type { PaginatedResult } from '@smartflexi/shared-types'
import { RoomType } from '../../domain/entities/RoomType'
import type {
  IRoomTypeRepository,
  CreateRoomTypeData,
  UpdateRoomTypeData,
  RoomTypeFilter,
} from '../../domain/repositories/IRoomTypeRepository'

type PrismaRoomType = Prisma.RoomTypeGetPayload<Record<string, never>>

function mapToRoomType(raw: PrismaRoomType): RoomType {
  return new RoomType({
    id: raw.id,
    hotelId: raw.hotelId,
    organizationId: raw.organizationId,
    name: raw.name,
    description: raw.description,
    basePrice: Number(raw.basePrice),
    maxOccupancy: raw.maxOccupancy,
    amenities: raw.amenities as string[] | null,
    isActive: (raw as any).status === 'ACTIVE',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  })
}

export class PrismaRoomTypeRepository implements IRoomTypeRepository {
  constructor(private readonly db: PrismaClient) {}

  async findById(id: string): Promise<RoomType | null> {
    try {
      const raw = await this.db.roomType.findUnique({ where: { id } })
      return raw ? mapToRoomType(raw) : null
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async findByHotelAndName(hotelId: string, name: string): Promise<RoomType | null> {
    try {
      const raw = await this.db.roomType.findFirst({
        where: { hotelId, name },
      })
      return raw ? mapToRoomType(raw) : null
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async create(data: CreateRoomTypeData): Promise<RoomType> {
    try {
      const raw = await this.db.roomType.create({
        data: {
          hotelId: data.hotelId,
          organizationId: data.organizationId,
          name: data.name,
          slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          description: data.description ?? null,
          basePrice: data.basePrice,
          maxOccupancy: data.maxOccupancy,
          amenities: data.amenities ?? [],
          status: 'ACTIVE',
        } as any,
      })
      return mapToRoomType(raw)
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async update(id: string, data: UpdateRoomTypeData): Promise<RoomType> {
    try {
      const updateData: any = { ...data }
      if ('isActive' in updateData) {
        updateData.status = updateData.isActive ? 'ACTIVE' : 'INACTIVE'
        delete updateData.isActive
      }
      if (data.name !== undefined) {
        updateData.slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      }
      const raw = await this.db.roomType.update({
        where: { id },
        data: updateData as Prisma.RoomTypeUpdateInput,
      })
      return mapToRoomType(raw)
    } catch (err) {
      const mapped = fromPrismaError(err)
      if (mapped) throw mapped
      throw err
    }
  }

  async findMany(filter: RoomTypeFilter): Promise<PaginatedResult<RoomType>> {
    const skip = (filter.page - 1) * filter.limit

    const where: any = {
      hotelId: filter.hotelId,
      ...(filter.isActive !== undefined && { status: filter.isActive ? 'ACTIVE' : 'INACTIVE' }),
    }

    const [records, total] = await Promise.all([
      this.db.roomType.findMany({
        where,
        skip,
        take: filter.limit,
        orderBy: { createdAt: 'asc' },
      }),
      this.db.roomType.count({ where }),
    ])

    return {
      data: records.map(mapToRoomType),
      meta: buildPaginationMeta(total, filter.page, filter.limit),
    }
  }
}
