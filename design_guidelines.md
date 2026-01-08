# Design Guidelines: Payroll Salary Slip Management System

## Design Approach

**Selected Framework:** Material Design  
**Justification:** Enterprise productivity tool requiring efficient data entry, clear information hierarchy, and role-based workflows. Material Design excels at form-heavy applications with complex data tables and approval processes.

## Typography System

**Font Family:** Roboto (via Google Fonts CDN)

**Hierarchy:**
- Page Titles: text-3xl, font-medium (32px)
- Section Headers: text-xl, font-medium (24px)
- Card Titles: text-lg, font-medium (20px)
- Body Text: text-base, font-normal (16px)
- Labels/Captions: text-sm, font-medium (14px)
- Table Headers: text-sm, font-semibold, uppercase, tracking-wide

## Layout System

**Spacing Primitives:** Tailwind units of 4, 6, 8, 12, 16
- Component padding: p-6
- Section margins: mb-8
- Card spacing: gap-6
- Form field gaps: space-y-4
- Table cell padding: px-6 py-4

**Container Structure:**
- Main content: max-w-7xl mx-auto px-8
- Forms/Cards: max-w-3xl for single column, max-w-6xl for multi-column
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

## Component Library

### Navigation
**Role-Based Sidebar (Fixed Left)**
- Width: w-64, collapsed: w-20
- Logo/Branding at top (h-16)
- Role indicator badge below logo
- Navigation items with icons (Heroicons) + text
- Active state: Subtle background treatment
- Logout at bottom

### Dashboard Components
**Stats Cards (3-column grid on desktop)**
- Elevated cards with rounded-lg
- Icon + numerical stat + label structure
- Compact: p-6, h-32

**Data Tables**
- Sticky header row
- Alternating row treatment for readability
- Action buttons column (right-aligned)
- Pagination controls at bottom
- Search/filter bar above table
- 10-15 rows per page optimal

### Forms
**Employee Details Form (Executive View)**
- Two-column layout (lg:grid-cols-2 gap-6)
- Grouped sections with section headers
- Material-style floating labels
- Input fields: h-12, rounded-md, border-2
- Required field indicators (asterisk)
- Save/Cancel buttons: Fixed bottom on mobile, inline on desktop

**Attendance Entry (Executive View)**
- Month selector dropdown
- Employee selector with search
- Days worked input (numeric, 0-31 validation)
- Quick actions: Bulk entry, copy from previous month

**Payment Details Form (Manager View)**
- Excel sheet column mapping display
- Read-only employee info section
- Editable payment fields matching Excel structure
- Calculation preview (gross, deductions, net)
- Approve/Reject buttons (prominent, right-aligned)

### Approval Workflow
**Pending Approvals List (Manager Dashboard)**
- Card-based layout with employee summary
- Quick view of attendance + calculated amounts
- Expand/collapse details
- Batch approval checkbox selection
- Status badges: Pending, Approved, Rejected

### PDF & Email Actions
**Salary Slip Preview Modal**
- Full-screen overlay
- PDF preview iframe
- Download + Email buttons
- Close action (top-right)

**Email Confirmation Toast**
- Bottom-right positioned
- Success/error states with icons
- Auto-dismiss after 5 seconds
- List of recipients when batch sending

## Page Structures

### Executive Dashboard
- Stats row: Total employees, This month entries, Pending submissions
- Recent activity table
- Quick action: Add new employee button (floating action button, bottom-right)

### Manager Dashboard  
- Stats row: Pending approvals, Approved this month, Emails sent
- Pending approvals table (prioritized)
- Recent approvals section
- Bulk action toolbar when items selected

### Employee Management (Executive)
- Search + Filter bar
- Add Employee button (top-right, elevated)
- Employee table: Name, ID, Email, Department, Status, Actions
- Edit modal: Full employee form overlay

### Attendance Management (Executive)
- Month/Year selector (sticky top)
- Employee list with attendance input grid
- Save button (sticky bottom on mobile, fixed top-right on desktop)

### Approval Queue (Manager)
- Filter by department/status
- Expandable approval cards
- Salary calculation breakdown visible
- Payment details entry inline
- Approve/Reject with optional notes

## Navigation Flow
- Login → Role-based dashboard
- Sidebar always accessible
- Breadcrumb navigation for nested views
- Back buttons on detail pages

## Accessibility
- Keyboard navigation for all tables and forms
- ARIA labels on all interactive elements
- Focus states on all inputs and buttons
- Error messages announced to screen readers
- Consistent tab order throughout application

## Icons
**Library:** Heroicons (outline for navigation, solid for actions)
- Dashboard: ChartBarIcon
- Employees: UsersIcon
- Attendance: CalendarIcon
- Approvals: CheckCircleIcon
- PDF: DocumentTextIcon
- Email: MailIcon
- Settings: CogIcon

## Animations
Minimal, functional only:
- Modal enter/exit: fade + scale
- Toast notifications: slide from bottom-right
- Table row hover: subtle lift (no transition, instant feedback)
- Loading states: spinner only, no skeleton screens