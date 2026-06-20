const bcrypt = require('bcryptjs')
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const PASSWORD = '12345678'

const CANDIDATES = [
  { email: 'tanvikadam21@gmail.com', phone: '9137594388' },
  { email: 'vaishupatil0415@gmail.com' },
  { email: 'kasarpooja468@gmail.com', phone: '8928571583' },
  { email: 'navjyotgaikwad17@gmail.com', phone: '8625093903' },
  { email: 'rohit.ravate.design@gmail.com' },
  { email: 'rockborhadade37@gmail.com' },
  { email: 'umtolvedika@gmail.com', phone: '8698183960' },
  { email: 'dishaghanwat@gmail.com', phone: '9892769902' },
  { email: 'deepauralaxurycandles@gmail.com', phone: '9890980515' },
]

function titleCase(value) {
  return String(value || '')
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

function deriveName(email) {
  const localPart = String(email).split('@')[0] || ''
  const cleaned = localPart.replace(/[0-9]+/g, ' ').trim()
  const parts = cleaned
    .split(/[._-]+|\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return { firstName: 'Candidate', lastName: '' }
  }

  const firstName = titleCase(parts[0])
  const lastName = titleCase(parts.slice(1).join(' '))
  return { firstName, lastName }
}

function generateReferralCode() {
  return Math.random().toString(36).substring(2, 10).toUpperCase()
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12)
  const results = []

  for (const candidate of CANDIDATES) {
    const email = candidate.email.toLowerCase()
    const existing = await prisma.user.findUnique({ where: { email } })

    if (existing) {
      results.push({
        email,
        status: 'exists',
        userId: existing.id,
        role: existing.role,
      })
      continue
    }

    const { firstName, lastName } = deriveName(email)

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          phone: candidate.phone || null,
          passwordHash,
          role: 'CANDIDATE',
          status: 'ACTIVE',
          emailVerified: true,
          phoneVerified: Boolean(candidate.phone),
          firstName,
          lastName: lastName || null,
          referralCode: generateReferralCode(),
        },
      })

      const profile = await tx.candidateProfile.create({
        data: {
          userId: user.id,
          firstName,
          lastName,
          displayName: [firstName, lastName].filter(Boolean).join(' ').trim() || firstName,
          isOpenToWork: true,
          isPublic: true,
        },
      })

      return { user, profile }
    })

    results.push({
      email,
      status: 'created',
      userId: created.user.id,
      candidateProfileId: created.profile.id,
      name: [firstName, lastName].filter(Boolean).join(' ').trim(),
      password: PASSWORD,
    })
  }

  console.log(JSON.stringify(results, null, 2))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
