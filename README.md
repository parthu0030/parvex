# Parvex

Website and custom admin CMS for Parvex, a creative technology studio offering websites, web applications, UI/UX, branding, photography and film. Visitors browse services, case studies and photo and video portfolios and send project enquiries; the studio manages content, media, enquiries and leads from a role-based admin panel.

![Next.js](https://img.shields.io/badge/Next.js-16.2.9-000000?style=flat&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.2.4-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Status](https://img.shields.io/badge/status-active%20development-blue?style=flat)

**Live demo:** https://parvex-mocha.vercel.app/

## Overview

Parvex is a full-stack Next.js App Router application with two separate halves. The public site (`src/app/(public)`) has Home, Work, Services, About and Contact pages, five case studies and photography and videography showcases. The admin panel (`src/app/admin`) is a private CMS behind Better Auth email and password login with three roles. It manages projects, services, page copy, a Cloudinary media library, contact messages, a lead pipeline, an SEO audit, first-party analytics and users. Content is stored in PostgreSQL through Prisma. If the database cannot be reached, the public pages fall back to the static content in `src/data/`.

**Problem it solves:** a small studio needs a portfolio site it can update without editing code, and a single place to receive and follow up on enquiries. Parvex combines both. Admin edits revalidate the public pages, every enquiry is stored and emailed to the team, and enquiries can be turned into tracked leads.

## Features

**Public site**
- Pages: `/`, `/work`, `/work/[slug]`, `/services`, `/about`, `/contact`, with incremental static regeneration (`revalidate = 3600`) and on-demand revalidation from admin actions.
- Case studies for AuditGPT, Ready4Hire, a Movie Ticket Booking System, a Photography Showcase and a Videography Showcase, written up as challenge, solution, development, technology and results sections.
- Photography portfolio with category layouts and a lightbox; videography portfolio with poster frames, 6-second hover previews and a modal player.
- Contact form validated with React Hook Form and Zod on the client and again on the server. It includes a honeypot field, an IP rate limit (5 per 10 minutes), duplicate-submission protection and an optional attachment up to 4 MB (PDF, DOCX, ZIP, PNG, JPEG) whose type is checked from its file bytes.
- Enquiries are saved to PostgreSQL, the attachment is uploaded to Cloudinary, and a notification email is sent through SMTP (Nodemailer) or Resend.
- SEO: per-page metadata, Open Graph images, `sitemap.xml`, `robots.txt` (blocks `/admin` and `/api`) and JSON-LD structured data.
- Custom cursor, smooth scrolling and page transitions written with CSS and custom hooks, without an animation library.

**Admin panel (`/admin`)**
- Login with Better Auth (email and password, 12-character minimum, public sign-up disabled, 7-day sessions, rate-limited auth endpoints).
- Three-level authorization (`SUPER_ADMIN` > `ADMIN` > `EDITOR`) checked on the server in every Server Action and admin API route (`src/lib/auth/authz.ts`).
- Dashboard with counts of projects, unread messages, active leads, media and SEO gaps.
- Projects: create, edit, duplicate, draft/published/archived workflow, featured flag, ordering, gallery, technology list, results and SEO fields.
- Services: create, edit, publish or unpublish, delete.
- Website Content: hero copy, section headings, final CTA and SEO fields per page (see Limitations for which pages read them).
- Media Library: upload to Cloudinary, categorise, edit alt text, and delete only when the file is not used by a project, service or message.
- Messages: unread, read, replied and archived states, attachments, and conversion into a Lead. Whether the notification email was sent is stored on each message but not yet shown in the admin panel.
- Leads: New, Qualified, Discussion, Proposal, Won and Lost stages with notes.
- SEO audit that flags missing meta titles and descriptions and ones longer than 60 or 160 characters.
- Analytics: counts of enquiries and project page views recorded in the database, plus most-viewed projects.
- Users (Super Admin only): create users, change roles, disable accounts.
- Settings: company details, enquiry recipient and social links. The public site currently reads only the primary email and the enquiry recipient from here; other company details come from `src/data/company.ts`.
- Audit log entries written to the database for content, media, lead, settings and user changes (`src/lib/audit.ts`). There is no audit-log viewer in the admin panel yet.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, Turbopack), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4, lucide-react icons |
| Forms and validation | React Hook Form, Zod |
| Database | PostgreSQL with Prisma ORM 6 |
| Authentication | Better Auth (Prisma adapter) |
| Media storage | Cloudinary |
| Email | Nodemailer (SMTP) or Resend |
| Notifications (admin UI) | Sonner |
| Hosting | Vercel |
| Tooling | ESLint 9 (`eslint-config-next`), tsx for scripts |

## Architecture

```mermaid
flowchart LR
    V["Visitor"] --> PUB["(public) pages"]
    V --> CA["contact/actions.ts<br/>Server Action"]
    A["Admin user"] --> PX["proxy.ts<br/>session-cookie gate"]
    PX --> ADM["admin/(authenticated)<br/>pages + Server Actions"]
    A --> AUTH["/api/auth/[...all]<br/>Better Auth"]
    ADM --> MEDIA["/api/admin/media/*"]
    PUB --> Q["lib/queries"]
    Q -.->|"DB unreachable"| STATIC["src/data (static fallback)"]
    Q --> PR["Prisma Client"]
    ADM --> PR
    AUTH --> PR
    CA --> PR
    PR --> DB[("PostgreSQL")]
    MEDIA --> CL["Cloudinary"]
    CA --> CL
    CA --> MAIL["lib/email/mailer.ts<br/>SMTP or Resend"]
```

A longer write-up (auth layers, role matrix, Server Actions, enquiry pipeline, data model) is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project Structure

```text
parvex/
├── prisma/
│   ├── schema.prisma               # Data model: auth, CMS, media, contact/leads, analytics, settings, audit
│   ├── seed.ts                     # First SUPER_ADMIN + copies src/data content into the database
│   ├── sync-projects.ts            # Overwrites named case studies from src/data/projects.ts
│   └── reset-admin-password.ts     # Resets the initial admin's password from .env
├── public/
│   ├── assets/                     # Logos, project covers, service images, photography
│   └── videos/                     # Showcase films, posters and hover previews
├── src/
│   ├── app/
│   │   ├── (public)/               # Home, work, work/[slug], services, about, contact (+ contact Server Action)
│   │   ├── admin/login/            # Admin sign-in page
│   │   ├── admin/(authenticated)/  # Admin shell and sections, each with its own actions.ts
│   │   ├── api/auth/[...all]/      # Better Auth route handler
│   │   ├── api/admin/media/        # Media upload, list, update and delete
│   │   ├── sitemap.ts, robots.ts   # SEO routes
│   │   └── layout.tsx              # Root layout and site metadata
│   ├── components/                 # UI grouped by page: home, work, casestudy, admin, photography, videography...
│   ├── data/                       # Static content: projects, services, photography, videography, company info
│   ├── hooks/                      # Reveal, hero animation and smooth-scroll hooks
│   ├── lib/
│   │   ├── auth/                   # Better Auth config, client and role checks
│   │   ├── queries/                # Published-only reads with static fallback
│   │   ├── storage/                # Cloudinary provider and media service
│   │   ├── email/                  # Mailer, enquiry email template, attachment checks
│   │   └── rate-limit.ts, analytics.ts, audit.ts, seo.ts
│   ├── types/                      # Shared TypeScript types
│   └── proxy.ts                    # /admin cookie gate and noindex header
├── docs/                           # Architecture notes and original design and coding guidelines
├── SETUP_GUIDE.md                  # Step-by-step setup for Postgres, Cloudinary and email
└── .env.example
```

## Getting Started

### Prerequisites

- Node.js 20.9 or newer (required by Next.js 16)
- npm
- A PostgreSQL database (local, Neon, Supabase, Railway, etc.)
- Optional: a Cloudinary account (needed for admin uploads and stored attachments)
- Optional: SMTP credentials (for example a Gmail App Password) or a Resend API key with a verified domain

[SETUP_GUIDE.md](SETUP_GUIDE.md) walks through creating each of these.

### Installation

```bash
git clone https://github.com/parthu0030/parvex.git
cd parvex
npm install          # also runs `prisma generate` (postinstall)
cp .env.example .env
```

The repository is about 400 MB because of the images and videos in `public/` (see Limitations), so the first clone takes a while.

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string used at runtime. |
| `DIRECT_URL` | Yes | Direct (non-pooled) connection for Prisma CLI commands; `prisma/schema.prisma` requires it. Can equal `DATABASE_URL` locally. |
| `BETTER_AUTH_SECRET` | Yes | Random secret for signing sessions (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | Yes | Base URL of the app, e.g. `http://localhost:3000`. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public site URL; used by the auth client and for canonical URLs, sitemap and Open Graph. |
| `PARVEX_INITIAL_ADMIN_EMAIL` | For seeding | Email of the first `SUPER_ADMIN` created by `npm run db:seed`. |
| `PARVEX_INITIAL_ADMIN_PASSWORD` | For seeding | Password for that account (12+ characters). |
| `PARVEX_INITIAL_ADMIN_NAME` | No | Display name (default "Parvex Admin"). |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret. |
| `CONTACT_NOTIFY_EMAILS` | No | Comma-separated extra recipients for enquiry emails. |
| `CONTACT_FALLBACK_EMAIL` | No | One more recipient; also copied into Settings by the seed. |
| `EMAIL_PROVIDER` | No | `smtp`, `resend`, or `preview` (development only: sends nothing and reports success). Chosen automatically when empty. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | For SMTP email | SMTP server settings. Port defaults to 465; `SMTP_FROM` defaults to `SMTP_USER`. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | For Resend email | Resend key and a sender on a domain verified in Resend. |

`NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL` and `VERCEL_PROJECT_PRODUCTION_URL` are set by Vercel and used as a fallback site URL.

### Database setup

No Prisma migration files are committed, so create the tables with one of:

```bash
npm run db:push                        # prisma db push: sync the schema directly
# or
npm run db:migrate -- --name init      # prisma migrate dev: create a first migration in prisma/migrations
```

Then seed the first admin, default settings and page copy, and copy the static projects and services into the database:

```bash
npm run db:seed
```

Other database scripts: `npm run db:studio` (Prisma Studio), `npm run db:sync-projects -- <slug> ...` (overwrite case-study copy from `src/data/projects.ts`), `npm run db:reset-admin-password` (reset the initial admin's password from `.env`).

### Run locally

```bash
npm run dev          # http://localhost:3000
```

- Public site: http://localhost:3000
- Admin: http://localhost:3000/admin/login (use the `PARVEX_INITIAL_ADMIN_*` credentials from seeding)

Set `EMAIL_PROVIDER="preview"` to test the contact form locally without sending email. For a production build, run `npm run build` (runs `prisma generate` then `next build`) and then `npm run start`.

## API Reference

Most admin writes are Server Actions (listed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)). The HTTP route handlers are:

| Method | Endpoint | Description |
|---|---|---|
| GET, POST | `/api/auth/[...all]` | Better Auth handler (sign-in with email, session, sign-out). Sign-up is disabled. |
| POST | `/api/admin/media/upload` | Multipart upload (`file`, `category`, `altText`) to Cloudinary; returns `{ media }`. Editor or above. |
| GET | `/api/admin/media/list?category=&q=` | Up to 100 media items, newest first, filtered by category or filename/alt text; returns `{ items }`. Editor or above. |
| PATCH | `/api/admin/media/[id]` | Update `altText`, `title` or `category`; returns `{ media }`. Editor or above. |
| DELETE | `/api/admin/media/[id]` | Delete from Cloudinary and the database if the file is not referenced; returns `{ ok: true }`. Editor or above. |

Authorization failures return `403 { "error": "..." }`.

## Testing

No automated tests yet.

`npm run lint` passes with 2 warnings (React Compiler skips components that use React Hook Form's `watch()`). `npm run build` completes without a database: public pages are prerendered from the static fallback and Prisma logs a missing `DATABASE_URL` during the build.

## Screenshots

Screenshots to be added:

- [ ] Homepage hero, services and selected work: `docs/screenshots/home.png`
- [ ] Work page project grid: `docs/screenshots/work.png`
- [ ] Case study page (AuditGPT): `docs/screenshots/case-study.png`
- [ ] Photography showcase with the lightbox open: `docs/screenshots/photography.png`
- [ ] Videography showcase with poster frames: `docs/screenshots/videography.png`
- [ ] Contact form with an attachment: `docs/screenshots/contact.png`
- [ ] Admin dashboard with counts: `docs/screenshots/admin-dashboard.png`
- [ ] Admin project editor: `docs/screenshots/admin-project-editor.png`
- [ ] Admin messages and lead pipeline: `docs/screenshots/admin-leads.png`
- [ ] Admin media library: `docs/screenshots/admin-media.png`

## Limitations / Known Issues

- **Repository size (about 400 MB).** `public/assets/photography/` holds about 215 MB of original full-resolution photos, including a 12 MB RAW `.DNG` file and a screenshot. The site does not reference them; it serves the resized copies in `public/assets/photography/web/`. `public/videos/` adds about 131 MB of MP4 files that the site does play. Moving originals out of the repository (or to Git LFS or Cloudinary) would shrink clones and deployments.
- **No migration history.** `prisma/migrations/` does not exist, so `npm run db:migrate:deploy` creates no tables on a new database.
- **Analytics is partial.** Google Analytics, Microsoft Clarity and Vercel Analytics IDs can be saved in the admin panel, but nothing on the public site loads them. Project and service CTA click counters are shown but no code records those events, so they stay at 0.
- **Website Content coverage.** The Homepage uses the hero, heading and CTA fields. Work uses only the SEO fields, and Services uses the SEO and final-CTA fields. The Contact tab saves, but the public Contact page does not read it. The About page is static.
- **Email is required for a successful enquiry.** With no SMTP or Resend configuration, the visitor sees an error. The message is still saved when the database is reachable.
- **In-memory rate limiting and duplicate protection** (`src/lib/rate-limit.ts`, `contact/actions.ts`) do not share state across serverless instances.
- **Admin uploads are capped at 4 MB**, videos included, because they share the contact form's validator (`src/lib/storage/media-service.ts`). Admin uploads trust the browser-reported MIME type; contact attachments are checked by file signature.
- The Editor role can delete unused media and manage messages and leads. Deleting projects or services, settings and analytics config require Admin; users require Super Admin.

## Roadmap

- Commit an initial Prisma migration and use `migrate deploy` in production.
- Load the configured analytics providers on the public site and record CTA click events.
- Wire the Contact page to its Website Content fields.
- Move original photos and large videos out of the Git repository.
- Add tests for the contact Server Action, attachment checks and role checks.

## Further documentation

- [SETUP_GUIDE.md](SETUP_GUIDE.md): beginner-friendly setup for Postgres, Cloudinary and email.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is organised and how requests flow.
- [docs/00_PROJECT_RULES.md](docs/00_PROJECT_RULES.md), [docs/01_DESIGN_SYSTEM.md](docs/01_DESIGN_SYSTEM.md), [docs/02_CODING_STANDARDS.md](docs/02_CODING_STANDARDS.md), [docs/03_COMPONENT_LIBRARY.md](docs/03_COMPONENT_LIBRARY.md): the original brand, design and coding guidelines written before the build. Their tech-stack lists include tools that were not used (GSAP, Framer Motion, Lenis, shadcn/ui, Express), so the code and this README are the reference for the actual stack.

## Contributing

Fork the repository, create a feature branch, and open a pull request describing the change. Please run `npm run lint` and `npm run build` before submitting.

## License

No license has been selected yet, so all rights are reserved by the author. Please open an issue before reusing this code.

---
Built by **Parth Panchal** · [GitHub](https://github.com/parthu0030) · [LinkedIn](https://www.linkedin.com/in/panchal-parth-5414b6320)
