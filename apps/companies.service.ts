import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common'
import { PrismaService } from '@/database/prisma.service'

const COMPANY_PUBLIC_SELECT = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  websiteUrl: true,
  about: true,
  companySize: true,
  verificationStatus: true,
  industry: { select: { id: true, name: true, iconUrl: true } },
  _count: { select: { opportunities: true } },
}

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: { page?: number; limit?: number; search?: string; industryId?: string }) {
    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const { search, industryId } = filters
    const where: any = { deletedAt: null, verificationStatus: 'VERIFIED' }
    if (search) where.name = { contains: search, mode: 'insensitive' }
    if (industryId) where.industryId = industryId

    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        select: COMPANY_PUBLIC_SELECT,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(slug: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: {
        industry: true,
        opportunities: {
          where: { status: 'ACTIVE', deletedAt: null },
          select: {
            id: true,
            title: true,
            type: true,
            workMode: true,
            salaryMin: true,
            salaryMax: true,
            publishedAt: true,
            applicationCount: true,
          },
          orderBy: { publishedAt: 'desc' },
          take: 10,
        },
        _count: {
          select: { opportunities: true, campusDrives: true },
        },
      },
    })
    if (!company) throw new NotFoundException('Company not found')
    return company
  }

  async create(userId: string, data: {
    name: string
    slug?: string
    website?: string
    about?: string
    industryId?: string
    size?: string
    headquarters?: string
    foundedYear?: number
  }) {
    const slug = data.slug ?? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const existing = await this.prisma.company.findUnique({ where: { slug } })
    if (existing) throw new ConflictException('A company with this name already exists')

    return this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: data.name,
          slug,
          websiteUrl: data.website,
          about: data.about,
          industryId: data.industryId,
          companySize: data.size as any,
          headquarters: data.headquarters,
          foundedYear: data.foundedYear,
          verificationStatus: 'PENDING',
        },
      })
      await tx.employerProfile.create({
        data: { companyId: company.id, userId, isAdmin: true },
      })
      return company
    })
  }

  async update(slug: string, userId: string, data: Record<string, unknown>) {
    const company = await this.prisma.company.findUnique({
      where: { slug },
      include: { employerProfiles: { where: { userId } } },
    })
    if (!company) throw new NotFoundException('Company not found')
    if (!company.employerProfiles.length) throw new ForbiddenException('Access denied')

    const { id: _id, createdAt: _c, updatedAt: _u, ...safeData } = data as any
    return this.prisma.company.update({ where: { slug }, data: safeData })
  }

  async getMyCompany(userId: string) {
    const member = await this.prisma.employerProfile.findFirst({
      where: { userId },
      include: {
        company: {
          include: {
            industry: true,
            _count: { select: { opportunities: true, campusDrives: true, employerProfiles: true } },
          },
        },
      },
    })
    if (!member) throw new NotFoundException('No company found for this user')
    return member.company
  }

  async addMember(companySlug: string, ownerId: string, email: string, role: string) {
    const company = await this.prisma.company.findUnique({
      where: { slug: companySlug },
      include: { employerProfiles: { where: { userId: ownerId, isAdmin: true } } },
    })
    if (!company) throw new NotFoundException('Company not found')
    if (!company.employerProfiles.length) throw new ForbiddenException('Only admins can add members')

    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) throw new NotFoundException(`No user found with email ${email}`)

    const existing = await this.prisma.employerProfile.findFirst({
      where: { companyId: company.id, userId: user.id },
    })
    if (existing) throw new ConflictException('User is already a member')

    return this.prisma.employerProfile.create({
      data: { companyId: company.id, userId: user.id, isAdmin: role === 'ADMIN' },
    })
  }

  async getMyOpportunities(userId: string, filters: {
    page?: number; limit?: number; status?: string; search?: string
  }) {
    const member = await this.prisma.employerProfile.findFirst({
      where: { userId },
      select: { companyId: true },
    })
    if (!member) throw new NotFoundException('No company found for this user')

    const page = Math.max(1, Number(filters.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20))
    const where: any = { companyId: member.companyId, deletedAt: null }
    if (filters.status) where.status = filters.status
    if (filters.search) where.title = { contains: filters.search, mode: 'insensitive' }

    const [data, total] = await Promise.all([
      this.prisma.opportunity.findMany({
        where,
        select: {
          id: true, title: true, type: true, status: true, slug: true,
          applicationCount: true, viewCount: true, applicationDeadline: true,
          createdAt: true, publishedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.opportunity.count({ where }),
    ])

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
  }
}
