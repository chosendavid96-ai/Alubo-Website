# Alubo 11 Community Portal

A full-stack web application for the Alubo 11 Nigerian residential community. Members register, log in, pay their monthly security levies (NGN 5,000, due on the 20th) via Paystack, and view receipts. Admins can manage members, track payments, generate debtor/receipt reports, and trigger email reminders.

## Architecture

### Tech Stack
- **Frontend**: React + Vite (TypeScript, Tailwind CSS, shadcn/ui components)
- **Backend**: Express.js (TypeScript, pnpm monorepo)
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: Clerk (via `@clerk/react` and `@clerk/express`)
- **Payments**: Paystack integration
- **Email**: Nodemailer (SMTP)
- **API Client**: Orval-generated React Query hooks from OpenAPI spec
- **Validation**: Zod schemas (auto-generated from OpenAPI spec)

### Project Structure
```
artifacts/
  alubo11/          - React + Vite frontend (previewPath: /)
  api-server/       - Express API backend
  mockup-sandbox/   - Component preview server (design tool)
lib/
  api-spec/         - OpenAPI spec (openapi.yaml)
  api-client-react/ - Generated React Query hooks
  api-zod/          - Generated Zod validation schemas
  db/               - Drizzle ORM schema and client
```

### Database Schema (lib/db/src/schema/index.ts)
- **membersTable**: clerkUserId, fullName, email, phone, address, houseNumber, status, isAdmin
- **paymentsTable**: memberId, amount, paymentMonth, paymentYear, dueDate, status, paymentReference, transactionId, paymentChannel, paidAt
- **receiptsTable**: paymentId, receiptNumber, generatedAt
- **notificationsTable**: memberId, type, subject, message, status, sentAt, relatedMonth, relatedYear
- **settingsTable**: key, value (used for levy_amount setting, default: 5000)

## Key Features

### Member Flow
1. Sign up via Clerk (Google or email)
2. Registration gate: fill in fullName, phone, address, houseNumber → POST /api/members/register
3. Dashboard shows current month levy status (₦5,000, due 20th)
4. "Pay Now" → initiates Paystack payment → redirect to Paystack → callback → receipt
5. Payment history shows all past payments with receipt links
6. Profile management

### Admin Flow
- Admin flag: `isAdmin` boolean on members table
- Admin dashboard with monthly stats, compliance trend (6 months), recent activity
- Member management: list, view, edit, activate/deactivate
- Payment list with filters
- Debtors report with email reminder sending
- Receipts list
- Notifications history

### Payment Flow
1. POST /api/payments/initiate → creates pending payment, returns Paystack authorization URL
2. User redirected to Paystack → completes payment
3. Paystack redirects to /payment/callback?reference=xxx
4. Frontend calls GET /api/payments/verify/:reference
5. If paid: payment updated, receipt generated with format ALB-YYYYMMDD-XXXX

### Automated Reminders
- Cron jobs on 13th, 17th, 20th, 21st of every month at 9am
- Sends email to all active members who haven't paid

## Environment Variables

### Required
- `PORT` - Server port (auto-set by Replit)
- `DATABASE_URL` - PostgreSQL connection string
- `CLERK_SECRET_KEY` - Clerk backend secret
- `VITE_CLERK_PUBLISHABLE_KEY` - Clerk frontend key
- `CLERK_PUBLISHABLE_KEY` - Clerk backend publishable key

### Optional
- `PAYSTACK_SECRET_KEY` - Paystack secret (falls back to demo URL if not set)
- `APP_URL` - Application URL for Paystack callbacks (defaults to http://localhost:80)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` - Email config (reminders skipped if not set)

## API Routes

### Member routes (requireAuth middleware)
- GET /api/members/me
- PATCH /api/members/me
- POST /api/members/register

### Payment routes (requireAuth)
- GET /api/payments/current-status
- GET /api/payments/my-history
- POST /api/payments/initiate
- GET /api/payments/verify/:reference
- POST /api/payments/webhook (Paystack webhook, no auth)

### Receipt routes (requireAuth)
- GET /api/receipts/:paymentId

### Notification routes (requireAuth)
- GET /api/notifications/my-history

### Stats routes (requireAuth)
- GET /api/stats/dashboard

### Admin routes (requireAdmin)
- GET /api/admin/members
- POST /api/admin/members
- GET /api/admin/members/:id
- PATCH /api/admin/members/:id
- POST /api/admin/members/:id/deactivate
- GET /api/admin/payments
- GET /api/admin/stats
- GET /api/admin/debtors
- GET /api/admin/notifications
- POST /api/admin/notifications/send-reminder
- GET /api/admin/receipts
- GET /api/admin/recent-activity
- GET /api/admin/compliance

## Frontend Routes

- `/` - Landing page (redirects to /dashboard if signed in)
- `/sign-in` - Clerk sign-in
- `/sign-up` - Clerk sign-up
- `/dashboard` - Member dashboard (protected)
- `/pay` - Payment page (protected)
- `/payment/callback` - Paystack callback handler (protected)
- `/history` - Payment history (protected)
- `/receipt/:paymentId` - Receipt view/print (protected)
- `/profile` - Member profile (protected)
- `/admin` - Admin dashboard (admin only)
- `/admin/members` - Member management (admin only)
- `/admin/members/:id` - Member detail (admin only)
- `/admin/payments` - All payments (admin only)
- `/admin/debtors` - Debtor report + email reminders (admin only)
- `/admin/receipts` - All receipts (admin only)
- `/admin/notifications` - Notification history (admin only)
- `/admin/settings` - System settings (admin only)

## Development Notes

- To make a user an admin: `UPDATE members SET is_admin = true WHERE email = 'admin@example.com';`
- Default levy amount is seeded in settings table as `levy_amount = 5000`
- Receipt numbers format: `ALB-YYYYMMDD-XXXX`
- Paystack webhook signature verification enabled when PAYSTACK_SECRET_KEY is set
