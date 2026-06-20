# Interviewaxis™ — Enterprise Internship & Early-Talent Marketplace

> A production-ready, full-stack internship and job marketplace platform built with Next.js 14, NestJS, PostgreSQL, Redis, and Docker.

![Interviewaxis](https://img.shields.io/badge/Interviewaxis-v1.0.0-crimson?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square)
![NestJS](https://img.shields.io/badge/NestJS-10-red?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square)

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [User Roles](#user-roles)
- [API Documentation](#api-documentation)
- [Features](#features)
- [Design System](#design-system)
- [Deployment](#deployment)

---

## Overview

Interviewaxis is a next-generation internship and early-talent marketplace that connects **students/job seekers**, **employers**, and **educational institutes** on a single, trust-first platform. It is designed to be significantly better than Internshala in every dimension: UX, professionalism, trust, speed, scalability, and feature depth.

**Key USPs:**
- AI-powered opportunity matching with match scores
- Real campus placement drives with institute verification
- Role-based dashboards for candidates, employers, TPOs, and admins
- Real-time notifications and chat via WebSockets
- Multi-stage resume builder with templates
- Comprehensive analytics for all user types

---

## Tech Stack

### Frontend (`apps/web`)
| Technology | Version | Purpose |
|---|---|---|
| Next.js | 14.1.0 | React framework with App Router |
| TypeScript | 5.x | Type safety |
| Tailwind CSS | 3.4 | Utility-first styling |
| ShadCN/UI | latest | Accessible component library |
| Framer Motion | 11 | Animations |
| TanStack Query | 5 | Data fetching & caching |
| Zustand | 4 | Client state management |
| React Hook Form + Zod | latest | Form handling & validation |
| Recharts | 2 | Analytics charts |
| Socket.io Client | 4 | Real-time features |

### Backend (`apps/api`)
| Technology | Version | Purpose |
|---|---|---|
| NestJS | 10 | Node.js backend framework |
| TypeScript | 5.x | Type safety |
| Prisma ORM | 5 | Database access |
| PostgreSQL | 16 | Primary database |
| Redis | 7 | Caching & job queues |
| BullMQ | 5 | Background job processing |
| JWT | — | Authentication |
| Socket.io | 4 | WebSocket gateway |
| AWS S3 / Local | — | File storage |
| Nodemailer | — | Email delivery |

### Infrastructure
| Technology | Purpose |
|---|---|
| Docker + Compose | Containerization |
| Nginx | Reverse proxy + SSL |
| PostgreSQL extensions | pgcrypto, pg_trgm, unaccent |

---

## Project Structure

```
interviewaxis/
├── apps/
│   ├── api/                    # NestJS backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma   # 50+ model database schema
│   │   │   └── seed.ts         # Demo data seeder
│   │   └── src/
│   │       ├── modules/
│   │       │   ├── auth/       # JWT auth + refresh token rotation
│   │       │   ├── users/      # User profiles + skills + education
│   │       │   ├── opportunities/ # Job/internship CRUD + AI matching
│   │       │   ├── applications/  # Apply, track, interview scheduling
│   │       │   ├── companies/     # Company profiles + team management
│   │       │   ├── institutes/    # University/college management
│   │       │   ├── campus-drives/ # Campus placement drives
│   │       │   ├── notifications/ # Real-time notifications (WS)
│   │       │   ├── chat/          # Real-time messaging (WS)
│   │       │   ├── upload/        # File upload (S3 + local)
│   │       │   ├── admin/         # Admin panel + moderation
│   │       │   ├── analytics/     # Role-specific analytics
│   │       │   └── health/        # Health check endpoint
│   │       └── common/
│   │           ├── guards/        # JwtAuthGuard, RolesGuard
│   │           ├── decorators/    # @Public(), @Roles(), @CurrentUser()
│   │           ├── filters/       # Global exception filter
│   │           └── interceptors/  # Transform + Logging interceptors
│   └── web/                    # Next.js frontend
│       └── src/
│           ├── app/
│           │   ├── (public)/   # Marketing pages
│           │   ├── (auth)/     # Login, register, verify email
│           │   └── (dashboard)/  # Role-based dashboards
│           ├── components/
│           │   ├── layout/     # Header, Sidebar, Footer
│           │   ├── shared/     # Logo, reusable UI
│           │   └── features/   # Feature-specific components
│           ├── hooks/          # React Query + custom hooks
│           ├── store/          # Zustand auth store
│           └── lib/            # API client, utils
├── packages/
│   ├── shared/                 # Shared types and utilities
│   └── ui/                     # Shared UI components
├── infra/
│   ├── docker/
│   │   ├── docker-compose.yml  # Full stack compose
│   │   └── postgres/init.sql   # PostgreSQL extensions
│   └── nginx/
│       ├── nginx.conf          # Main nginx config
│       └── conf.d/             # Virtual host configs
└── package.json                # Workspace root
```

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker Desktop
- Git

### 1. Clone and Install

```bash
git clone https://github.com/solicitous-business/internship-portal.git
cd internship-portal
npm install
```

### 2. Environment Setup

```bash
# Backend
cp apps/api/.env.example apps/api/.env

# Frontend
cp apps/web/.env.example apps/web/.env
```

Edit `apps/api/.env` with your database credentials and JWT secrets.

### 3. Start Infrastructure

```bash
# Start PostgreSQL + Redis
docker compose -f infra/docker/docker-compose.yml up postgres redis -d
```

### 4. Database Setup

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma db seed
```

### 5. Start Development Servers

```bash
# From root — starts both API and Web concurrently
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:4000
- Swagger: http://localhost:4000/api/docs

### Demo Credentials

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@interviewaxis.com | Admin@123! |
| Candidate | candidate@demo.com | Demo@123! |
| Employer | employer@demo.com | Demo@123! |
| TPO | tpo@demo.com | Demo@123! |

---

## Environment Variables

### Backend (`apps/api/.env`)

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://iauser:interviewaxis_secret@localhost:5432/interviewaxis
JWT_SECRET=<64+ char random string>
JWT_REFRESH_SECRET=<64+ char random string>
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_secret
STORAGE_DRIVER=local          # 'local' or 's3'
SMTP_HOST=smtp.gmail.com
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
```

### Frontend (`apps/web/.env`)

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

---

## User Roles

| Role | Description |
|---|---|
| `CANDIDATE` | Students and job seekers |
| `EMPLOYER` | Company hiring managers |
| `EMPLOYER_ADMIN` | Company administrators |
| `RECRUITER` | Agency/third-party recruiters |
| `TPO` | Training & Placement Officers |
| `INSTITUTE_ADMIN` | University administrators |
| `MENTOR` | Career mentors |
| `ADMIN` | Platform administrators |
| `SUPER_ADMIN` | Full platform access |

---

## API Documentation

The API is fully documented with Swagger UI at `/api/docs` when running locally.

### Key Endpoints

```
POST   /api/v1/auth/register         Register new user
POST   /api/v1/auth/login            Login
POST   /api/v1/auth/refresh          Refresh access token
GET    /api/v1/auth/me               Get current user

GET    /api/v1/opportunities         List opportunities (public)
POST   /api/v1/opportunities         Create opportunity (employer)
GET    /api/v1/opportunities/:slug   Get opportunity details (public)

POST   /api/v1/applications          Apply to opportunity
GET    /api/v1/applications/my       My applications
PATCH  /api/v1/applications/:id/status  Update status (employer)

GET    /api/v1/companies             List verified companies
GET    /api/v1/companies/:slug       Company profile

GET    /api/v1/campus-drives         List campus drives
POST   /api/v1/campus-drives/:id/register  Register for drive

GET    /api/v1/notifications         My notifications
PATCH  /api/v1/notifications/read-all   Mark all read

GET    /api/v1/analytics/candidate   Candidate analytics
GET    /api/v1/analytics/employer    Employer analytics
GET    /api/v1/analytics/institute   Institute analytics

GET    /api/v1/admin/stats           Platform stats (admin)
GET    /api/v1/admin/verifications   Pending verifications (admin)

GET    /api/v1/health                Health check
```

---

## Features

### For Candidates/Students
- AI-powered opportunity matching with match score
- One-click application with cover letter
- Application tracking with timeline
- Profile builder with completion score
- Skills, education, experience management
- Resume upload and builder
- Campus drive registration
- Real-time notifications
- Chat with employers

### For Employers
- Post internships, full-time, contract roles
- Applicant tracking system (ATS)
- Interview scheduling
- Team/recruiter management
- AI-assisted candidate shortlisting
- Campus drive creation
- Hiring pipeline analytics
- Recharts-powered analytics dashboard

### For Institutes/TPOs
- Campus placement drive management
- Student batch management
- Placement statistics (highest/average/median CTC)
- Department-wise placement tracking
- Top recruiter analytics
- Direct company connections

### For Admins
- Full user management with role assignment
- Company verification workflow
- Opportunity moderation
- Audit logs
- Platform growth metrics
- Real-time system health monitoring

---

## Design System

### Brand Colors
| Token | Hex | Usage |
|---|---|---|
| Navy | `#0D1B2A` | Primary brand, sidebar, headings |
| Crimson | `#C41E3A` | CTAs, highlights, primary actions |
| Navy Mid | `#1E3A72` | Gradient secondary |

### CSS Classes
```css
.ia-card          /* Standard card container */
.ia-sidebar       /* Dashboard sidebar */
.btn-primary      /* Crimson primary button */
.btn-outline      /* Outlined secondary button */
.ia-input         /* Form input field */
.tag-internship   /* Purple internship badge */
.tag-remote       /* Green remote badge */
.tag-hybrid       /* Teal hybrid badge */
.text-gradient-brand /* Navy→crimson gradient text */
```

---

## Deployment

### Docker Compose (Production)

```bash
# Build and start all services
docker compose -f infra/docker/docker-compose.yml up -d

# Run migrations
docker compose exec api npx prisma migrate deploy
docker compose exec api node dist/prisma/seed.js
```

### Environment
- API runs on port `4000`
- Web runs on port `3000`
- Nginx proxies `api.interviewaxis.com` → API and `interviewaxis.com` → Web
- SSL termination at Nginx (configure certificates in `/etc/nginx/ssl/`)

---

## License

MIT © 2024 Interviewaxis™
