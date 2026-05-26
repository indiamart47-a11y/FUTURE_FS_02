# LeadHub CRM — Product Requirements Document

## Original Problem Statement
Build a full-stack Client Lead Management System (Mini CRM) that helps businesses manage incoming client inquiries from their website contact forms. Admins must be able to capture, view, update, annotate, and export leads through a secure dashboard.

## User Personas
- **Admin / Sales Manager** — primary user, manages full lead pipeline from dashboard
- **Website Visitor / Prospect** — fills public contact form; never logs in

## Architecture
- **Frontend**: React + Tailwind + Shadcn UI + Recharts + React Router (Bearer token in localStorage)
- **Backend**: FastAPI + Motor (MongoDB) + PyJWT + bcrypt
- **Database**: MongoDB collections — `users`, `leads`, `activity_logs`

## Core Requirements (static)
- JWT admin authentication (seeded admin)
- Public contact form (no auth) creates lead
- Admin CRUD on leads
- Status pipeline: New → Contacted → Converted
- Notes with timestamps + author
- Search, status filter, sort
- CSV export
- Activity logs for all key events
- Email notifications (currently MOCKED — logs to backend stdout)

## What's been implemented (2026-02-26)
- ✅ JWT auth (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`)
- ✅ Admin seeding on startup (`admin@crm.com / Admin@123`)
- ✅ Public contact form endpoint (`POST /api/public/leads`)
- ✅ Lead CRUD (`/api/leads` GET/POST, `/api/leads/{id}` GET/DELETE, `/api/leads/{id}/status` PATCH, `/api/leads/{id}/notes` POST)
- ✅ CSV export (`GET /api/leads/export/csv`)
- ✅ Analytics summary endpoint with 7-day timeseries + source breakdown
- ✅ Activity log feed (`GET /api/activity`)
- ✅ React UI: Login, Public Contact, Sidebar dashboard layout, Leads table with search/filter/sort/stats, Lead Detail Sheet, Add Lead Dialog, Analytics charts (Recharts), Activity Log timeline
- ✅ Status badges with design-system colors (blue/amber/green)
- ✅ Toast notifications via sonner
- ✅ Tested end-to-end (16/16 backend pytest, 100% frontend critical flows)

## MOCKED Integrations
- `send_new_lead_email()` logs to console only — no real email is sent

## Backlog
### P0 (next)
- [ ] Real email provider (Resend / SendGrid) — needs API key from user
- [ ] Password change / reset flow for admin

### P1
- [ ] Dark mode toggle
- [ ] Lead assignment to multiple users (multi-user roles)
- [ ] Inline edit of lead fields (currently only status + notes editable post-creation)
- [ ] Tags / custom fields on leads
- [ ] Embeddable contact-form widget for external websites

### P2
- [ ] Bulk actions on table (bulk status change, bulk delete)
- [ ] Saved filters / views
- [ ] Email reply threading per lead
- [ ] Pipeline kanban view
