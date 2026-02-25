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
- **Authentication**: Custom email OTP (using Resend for email delivery)

## Authentication Flow
1. User selects role (Executive or Manager) and enters email
2. System sends 6-digit OTP to the email via Resend
3. User enters OTP to complete login
4. Session token stored in localStorage for subsequent requests
5. Session expires after 24 hours

## Role Provisioning
- **New users** can only self-register as Executives
- **Manager accounts** must be pre-provisioned:
  1. An existing Manager goes to User Management
  2. Changes the user's role from Executive to Manager
  3. Or create the user directly in the database with role="manager"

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
- `POST /api/employees/bulk` - Bulk upload employees from Excel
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
- Excel bulk upload for employees with sample template download
- Department field changed to dropdown (Software Engineering, People & Finance, Operations)
- UAN field renamed to PAN across schema, forms, and PDF generator
- Attendance entry with monthly tracking
- Salary slip approval workflow with payment details
- PDF generation and download for approved salary slips
- Role-based access control (Executive/Manager)
- Zod validation for all API routes
