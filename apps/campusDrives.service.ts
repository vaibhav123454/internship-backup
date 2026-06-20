import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'

const DRIVE_INCLUDE = {
  company: { select: { id: true, name: true, logoUrl: true, industry: { select: { name: true } } } },
  institutes: {
    include: {
      institute: { select: { id: true, name: true, logoUrl: true, city: true, state: true } },
    },
  },
  opportunities: {
    include: {
      opportunity: { select: { id: true, title: true, type: true } },
    },
  },
  _count: { select: { registrations: true } },
}

@Injectable()
export class CampusDrivesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    page?: number
    limit?: number
    instituteId?: string
    companyId?: string
    status?: string
    upcoming?: boolean
  }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const { instituteId, companyId, status, upcoming } = filters
    const where: any = {}
    if (instituteId) where.institutes = { some: { instituteId } }
    if (companyId) where.companyId = companyId
    if (status) where.status = status
    if (upcoming) where.driveDate = { gte: new Date() }

    const [data, total] = await Promise.all([
      this.prisma.campusDrive.findMany({
        where,
        include: DRIVE_INCLUDE,
        orderBy: { driveDate: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.campusDrive.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string) {
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id },
      include: {
        ...DRIVE_INCLUDE,
        registrations: {
          include: {
            candidate: {
              select: {
                firstName: true,
                lastName: true,
                user: { select: { email: true } },
              },
            },
          },
          take: 20,
        },
      },
    })
    if (!drive) throw new NotFoundException('Campus drive not found')
    return drive
  }

  async create(
    userId: string,
    data: {
      companyId: string
      opportunityId?: string
      title: string
      driveDate: string
      registrationDeadline?: string
      eligibilityCriteria?: Record<string, unknown>
      branchesAllowed?: string[]
      passoutYears?: number[]
      venue?: string
      description?: string
      metadata?: Record<string, unknown>
      isVirtual?: boolean
    }
  ) {
    const employer = await this.prisma.employerProfile.findFirst({
      where: { userId, companyId: data.companyId },
    })
    if (!employer) throw new ForbiddenException('You are not a member of this company')

    return this.prisma.campusDrive.create({
      data: {
        companyId: data.companyId,
        title: data.title,
        driveDate: new Date(data.driveDate),
        registrationDeadline: data.registrationDeadline
          ? new Date(data.registrationDeadline)
          : undefined,
        eligibilityCriteria: (data.eligibilityCriteria ?? {}) as any,
        branchesAllowed: data.branchesAllowed ?? [],
        passoutYears: data.passoutYears ?? [],
        venueDetails: data.venue ? { address: data.venue } : undefined,
        description: data.description,
        metadata: (data.metadata ?? {}) as any,
        isVirtual: data.isVirtual ?? false,
        status: 'UPCOMING',
      },
      include: DRIVE_INCLUDE,
    })
  }

  async register(driveId: string, studentUserId: string) {
    const drive = await this.prisma.campusDrive.findUnique({ where: { id: driveId } })
    if (!drive) throw new NotFoundException('Campus drive not found')
    if (drive.status !== 'UPCOMING' && drive.status !== 'REGISTRATION_OPEN') {
      throw new BadRequestException('Registration is closed for this drive')
    }
    if (drive.registrationDeadline && new Date() > drive.registrationDeadline) {
      throw new BadRequestException('Registration deadline has passed')
    }

    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { userId: studentUserId },
    })
    if (!candidate) throw new NotFoundException('Candidate profile not found')

    const existing = await this.prisma.driveRegistration.findFirst({
      where: { driveId, candidateId: candidate.id },
    })
    if (existing) throw new BadRequestException('Already registered for this drive')

    return this.prisma.$transaction(async (tx) => {
      const reg = await tx.driveRegistration.create({
        data: { driveId, candidateId: candidate.id },
      })
      await tx.campusDrive.update({
        where: { id: driveId },
        data: { totalRegistered: { increment: 1 } },
      })
      return reg
    })
  }

  async updateStatus(id: string, status: string, userId: string) {
    const drive = await this.prisma.campusDrive.findUnique({
      where: { id },
      include: {
        company: { include: { employerProfiles: { where: { userId } } } },
      },
    })
    if (!drive) throw new NotFoundException('Campus drive not found')

    const hasAccess = drive.company.employerProfiles.length > 0
    if (!hasAccess) throw new ForbiddenException('Access denied')

    return this.prisma.campusDrive.update({
      where: { id },
      data: { status: status as any },
      include: DRIVE_INCLUDE,
    })
  }
}
