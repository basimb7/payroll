# PaySlip Pro - Salary Slip Management System

## Overview
PaySlip Pro is a production-grade payroll management application for people teams. It features two levels of users (Manager and Executive), employee management, attendance tracking, salary slip generation, PDF export, and email distribution.

## User Roles
- **Executive**: Can add employees, enter attendance, and submit for approval
- **Manager**: Can approve/reject salary slips, enter payment details, download PDFs, send emails, and manage user roles

## Tech Stack
- **Frontend**: React, TypeScript, TanStack Query, Wouter, Tailwind CSS, Shadcn UI
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth (OpenID Connect)

## Project Structure
```
├── client/src/
│   ├── components/       # Reusable UI components
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Utilities and constants
│   ├── pages/           # Page components
│   └── App.tsx          # Main application with routing
├── server/
│   ├── db.ts            # Database connection
│   ├── routes.ts        # API endpoints
│   ├── storage.ts       # Database storage layer
│   └── replit_integrations/auth/  # Authentication module
├── shared/
│   ├── schema.ts        # Drizzle schemas and types
│   └── models/auth.ts   # Auth-related schemas
└── design_guidelines.md # Design system documentation
```

## Key Features
1. **Employee Management**: Add, edit, delete employees with all payroll-related fields
2. **Attendance Tracking**: Monthly attendance entry with working days, leaves, LOP
3. **Approval Workflow**: Two-level approval (Executive submits → Manager approves)
4. **Salary Calculations**: Automatic calculation of earnings, deductions, and net salary
5. **PDF Generation**: Generate salary slip PDFs
6. **Email Distribution**: Send salary slips to employees via email

## API Endpoints
- `GET /api/app-user` - Get current user profile
- `GET/POST/PATCH/DELETE /api/employees` - Employee CRUD
- `GET /api/attendance/:month/:year` - Get attendance by month
- `POST /api/attendance/bulk` - Save attendance draft
- `POST /api/attendance/submit` - Submit for approval
- `GET /api/salary-slips/pending` - Get pending approvals
- `GET /api/salary-slips/:month/:year` - Get slips by month
- `POST /api/salary-slips/:id/approve` - Approve slip
- `POST /api/salary-slips/:id/reject` - Reject slip
- `POST /api/salary-slips/:id/email` - Send email

## Database Schema
- `users` - Auth users (Replit Auth)
- `sessions` - Auth sessions
- `app_users` - Application users with roles
- `employees` - Employee details
- `attendance` - Monthly attendance records
- `salary_slips` - Generated salary slips

## Running the Application
```bash
npm run dev        # Start development server
npm run db:push    # Push database schema changes
```

## Email Integration (Configured with Resend)
Email sending is now fully functional using Resend API. Salary slips are sent as PDF attachments.
- RESEND_API_KEY secret is configured
- Emails include professional HTML template with salary slip PDF attachment
- Note: For production, update the "from" address in server/emailService.ts with your verified domain

## Recent Changes
- Initial implementation with Replit Auth integration
- Complete employee management with CRUD operations
- Attendance entry with monthly tracking
- Salary slip approval workflow with payment details
- PDF generation and download for approved salary slips
- Role-based access control (Executive/Manager)
- Zod validation for all API routes
