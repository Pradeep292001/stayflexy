export interface RoomTypeProps {
  id: string
  hotelId: string
  organizationId: string
  name: string
  description: string | null
  basePrice: number
  maxOccupancy: number
  amenities: string[] | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export class RoomType {
  constructor(private readonly props: RoomTypeProps) {}

  get id(): string { return this.props.id }
  get hotelId(): string { return this.props.hotelId }
  get organizationId(): string { return this.props.organizationId }
  get name(): string { return this.props.name }
  get description(): string | null { return this.props.description }
  get basePrice(): number { return this.props.basePrice }
  get maxOccupancy(): number { return this.props.maxOccupancy }
  get amenities(): string[] | null { return this.props.amenities }
  get isActive(): boolean { return this.props.isActive }
  get createdAt(): Date { return this.props.createdAt }
  get updatedAt(): Date { return this.props.updatedAt }

  belongsTo(organizationId: string): boolean {
    return this.props.organizationId === organizationId
  }

  toJSON(): RoomTypeProps {
    return { ...this.props }
  }
}
