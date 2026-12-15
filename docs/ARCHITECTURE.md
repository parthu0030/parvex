# Parvex architecture

This document describes how the code in this repository is organised and how requests flow through it. For setup, see the [README](../README.md) and [SETUP_GUIDE.md](../SETUP_GUIDE.md).

## Route groups

| Path | Folder | Notes |
|---|---|---|
| `/`, `/work`, `/work/[slug]`, `/services`, `/about`, `/contact` | `src/app/(public)/` | Public site. Own layout with Navbar, Footer, custom cursor, smooth scroll and page transitions. ISR with `revalidate = 3600`. |
| `/admin/login` | `src/app/admin/login/` | Sign-in page. Outside the authenticated group, so it renders without the admin shell. |
| `/admin/*` | `src/app/admin/(authenticated)/` | Admin shell (sidebar, toaster). All pages render dynamically per request. |
| `/api/auth/*` | `src/app/api/auth/[...all]/route.ts` | Better Auth handler. |
| `/api/admin/media/*` | `src/app/api/admin/media/` | Media upload, list, update and delete. |
| `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` | Sitemap includes published, indexable case studies. |

The root `src/app/layout.tsx` only sets global metadata and the `<body>`; public and admin chrome never mix.

## Public read path

1. A page calls a function in `src/lib/queries/` (`projects.ts`, `services.ts`, `content.ts`).
2. Those functions query Prisma and only return published records (`status: "PUBLISHED"` / `published: true`).
3. If the query throws (for example no `DATABASE_URL` or the database is down), they log a warning and return the equivalent static data from `src/data/`. This is why `npm run build` succeeds without a database.
4. `src/lib/queries/adapters.ts` maps database records to the props the case-study components expect.
5. Admin Server Actions call `revalidatePath()` for the affected public paths (`/`, `/work`, `/work/[slug]`, `/services`, or the edited page) after changes, so edits appear without waiting for the hourly revalidation.

`/work/photography-showcase` and `/work/videography-showcase` are ordinary case studies, but `work/[slug]/page.tsx` renders the photo or video portfolio (`src/components/photography`, `src/components/videography`) above the write-up. Their media lists come from `src/data/photography.ts` and `src/data/videography.ts`, not from the database.

## Admin authentication and authorization

Three layers, each one stricter than the last:

1. **`src/proxy.ts`** (Next.js 16 proxy, formerly middleware) runs on `/admin/:path*`. It adds `X-Robots-Tag: noindex, nofollow` and redirects to `/admin/login?next=...` when no `parvex_admin` session cookie is present. It does not validate the session.
2. **`src/app/admin/(authenticated)/layout.tsx`** loads the session through Better Auth and redirects to `/admin/login` if there is no session or the user is `disabled`.
3. **`src/lib/auth/authz.ts`** `requireRole(minRole)` is called at the start of every Server Action and admin API route. It re-checks the session and compares role rank (`EDITOR` 0, `ADMIN` 1, `SUPER_ADMIN` 2), throwing `AuthzError` (HTTP 403 in route handlers).

Better Auth configuration (`src/lib/auth/auth.ts`): email and password only, `disableSignUp: true`, 12-character minimum password, 7-day sessions refreshed daily, 5-minute cookie cache, built-in rate limit of 10 requests per 60 seconds, and `role` / `disabled` user fields that clients cannot set. Users are created only by `prisma/seed.ts` (first `SUPER_ADMIN`) or by a Super Admin in `/admin/users`.

### Role matrix (from the `requireRole` calls)

| Action | Minimum role |
|---|---|
| Create, edit, duplicate, publish/unpublish projects | EDITOR |
| Create, edit, publish/unpublish services | EDITOR |
| Edit page content | EDITOR |
| Upload, edit, delete media | EDITOR |
| Change message status, convert message to lead | EDITOR |
| Change lead stage, add lead note | EDITOR |
| Delete projects or services | ADMIN |
| Update settings, update analytics config | ADMIN |
| View users page, create users, change roles, disable users | SUPER_ADMIN |

## Server Actions

| File (under `src/app/admin/(authenticated)/`) | Actions |
|---|---|
| `projects/actions.ts` | `createProject`, `updateProject`, `setProjectStatus`, `duplicateProject`, `deleteProject` |
| `services/actions.ts` | `createService`, `updateService`, `toggleServicePublished`, `deleteService` |
| `content/actions.ts` | `updatePageContent` |
| `messages/actions.ts` | `setMessageStatus`, `convertMessageToLead` |
| `leads/actions.ts` | `setLeadStage`, `addLeadNote` |
| `settings/actions.ts` | `updateSettings` |
| `analytics/actions.ts` | `updateAnalyticsConfig` |
| `users/actions.ts` | `createUser`, `setUserRole`, `setUserDisabled` |

Create and update actions for projects, services, content, settings, analytics and users validate their input with Zod. Most actions write an `AuditLog` row through `src/lib/audit.ts`.

The only public Server Action is `submitContactForm` in `src/app/(public)/contact/actions.ts`.

## Contact enquiry pipeline

`submitContactForm` handles one enquiry in this order:

1. **Honeypot:** if the hidden `company_website` field is filled, return success without doing anything.
2. **Validation:** Zod schema from `src/lib/validations/contact.ts`; free text is stripped of control and bidi-override characters.
3. **Duplicate guard:** a client-generated `submissionId` plus a SHA-256 hash of the fields. A repeat within 10 minutes returns the first result instead of sending again. This state is in memory.
4. **Attachment checks:** size up to 4 MB and allowed MIME type (`src/lib/storage/media-service.ts`), then `src/lib/email/attachment.ts` checks the file signature (PDF, PNG, JPEG, ZIP/DOCX) and rebuilds a safe filename.
5. **Rate limit:** 5 enquiries per IP per 10 minutes (`src/lib/rate-limit.ts`, in memory). Failures on the server side refund the attempt.
6. **Storage:** the attachment is uploaded to Cloudinary (`parvex/attachments`) and a `Media` row is created. The enquiry is saved as a `ContactMessage` and a `CONTACT_ENQUIRY_CREATED` analytics event is recorded. Each of these is skipped with a logged error if Cloudinary or the database is unavailable.
7. **Email:** `src/lib/email/mailer.ts` sends the message built by `enquiry-email.ts` to the studio inbox, `CONTACT_NOTIFY_EMAILS`, `CONTACT_FALLBACK_EMAIL` and the Settings recipient, with the attachment and `Reply-To` set to the visitor. The result (`SENT` or `FAILED`) is stored on the message.
8. The visitor sees success only if the email was accepted by the provider.

Email provider selection: `EMAIL_PROVIDER` if set (`smtp`, `resend`, or `preview` outside production), otherwise SMTP when `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` are set, otherwise Resend when `RESEND_API_KEY` is set. Provider errors are logged with email addresses redacted.

## Media

- `src/lib/storage/cloudinary.ts` is the only place Cloudinary credentials are read. It implements the `StorageProvider` interface in `src/lib/storage/types.ts`.
- `src/lib/storage/media-service.ts` validates files (4 MB, image/video/document MIME allowlist), uploads them into category folders (`parvex/projects`, `parvex/services`, ...), creates `Media` rows, and refuses to delete media that a project, gallery, service or contact attachment still uses.
- Images that ship with the repository (`public/assets/...`) are recorded by the seed as `provider: "external"` media pointing at their `/public` path, so seeding needs no Cloudinary account.
- `next.config.ts` allows remote images from `res.cloudinary.com` and `images.unsplash.com`.

## Data model

Defined in `prisma/schema.prisma` (PostgreSQL):

| Area | Models |
|---|---|
| Auth (Better Auth) | `User` (with `role`, `disabled`), `Session`, `Account`, `Verification` |
| Media | `Media` |
| CMS | `Project`, `ProjectTechnology`, `ProjectGalleryImage`, `ProjectResult`, `Service`, `PageContent` |
| Business | `ContactMessage`, `ContactAttachment`, `Lead`, `LeadNote` |
| Analytics | `AnalyticsEvent`, `AnalyticsConfig` (singleton) |
| System | `Setting` (singleton), `AuditLog` |

No migration files are committed; see the README for `db push` / `migrate dev`.

## Static content and scripts

- `src/data/` holds the original site content: projects, services, photography, videography, FAQ, company details and social links. It is both the static fallback and the seed source.
- `prisma/seed.ts` is idempotent: it creates the first `SUPER_ADMIN` from `PARVEX_INITIAL_ADMIN_*`, the `Setting` and `AnalyticsConfig` singletons, default `PageContent`, and copies services and projects that are not yet in the database.
- `prisma/sync-projects.ts` overwrites the content fields of the case studies named on the command line from `src/data/projects.ts` (publishing state and SEO fields are kept).
- `prisma/reset-admin-password.ts` resets the initial admin's password from `.env`, clears their sessions and re-enables the account.

## Not yet wired up

- `AnalyticsConfig` (Google Analytics, Clarity, Vercel Analytics) is stored but not rendered on the public site.
- `PROJECT_CTA_CLICKED` and `SERVICE_CTA_CLICKED` events are counted on the analytics page but never recorded.
- `PageContent` for `CONTACT` and `ABOUT` is not read by those public pages.
- `AuditLog` and `ContactMessage.notificationState` are written but not shown in the admin panel.
- `src/data/team.ts` and `src/data/testimonials.ts` contain placeholder entries and are not rendered.
