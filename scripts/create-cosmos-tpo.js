const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  const email = 'cosmoscreativeacademy@gmail.com'
  const name = 'Cosmos Creative Academy'
  const password = 'CAA@123'

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    console.log(JSON.stringify({
      status: 'exists',
      email,
      userId: existing.id,
      role: existing.role,
    }, null, 2))
    return
  }

  const baseSlug = 'cosmos-creative-academy'
  let slug = baseSlug
  let suffix = 1

  while (await prisma.institute.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix++}`
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase()

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        role: 'TPO',
        status: 'ACTIVE',
        emailVerified: true,
        firstName: 'Cosmos',
        lastName: 'Creative Academy',
        referralCode,
      },
    })

    const institute = await tx.institute.create({
      data: {
        name,
        slug,
        instituteType: 'COLLEGE',
        contactEmail: email,
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    })

    const profile = await tx.instituteProfile.create({
      data: {
        userId: user.id,
        instituteId: institute.id,
        designation: 'TPO',
        isAdmin: true,
      },
    })

    return { user, institute, profile }
  })

  console.log(JSON.stringify({
    status: 'created',
    email,
    password,
    role: 'TPO',
    instituteName: name,
    userId: result.user.id,
    instituteId: result.institute.id,
    slug: result.institute.slug,
  }, null, 2))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
