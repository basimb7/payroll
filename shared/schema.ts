import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, numeric, timestamp, pgEnum, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const userRoleEnum = pgEnum("user_role", ["executive", "manager"]);
export const salarySlipStatusEnum = pgEnum("salary_slip_status", ["draft", "pending", "approved", "rejected"]);

export const appUsers = pgTable("app_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authUserId: varchar("auth_user_id").notNull().unique(),
  role: userRoleEnum("role").notNull().default("executive"),
  name: varchar("name").notNull(),
  email: varchar("email").notNull(),
  passwordHash: varchar("password_hash"),
  usePassword: varchar("use_password").default("false"),
});

export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().unique(),
  name: varchar("name").notNull(),
  designation: varchar("designation").notNull(),
  department: varchar("department").notNull(),
  dateOfJoining: date("date_of_joining").notNull(),
  email: varchar("email").notNull(),
  accountNo: varchar("account_no"),
  pan: varchar("pan"),
  pfNo: varchar("pf_no"),
  esiNo: varchar("esi_no"),
  grossWages: numeric("gross_wages", { precision: 12, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"),
});

export const attendance = pgTable("attendance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  totalWorkingDays: integer("total_working_days").notNull(),
  leaves: integer("leaves").default(0),
  lopDays: integer("lop_days").default(0),
  paidDays: integer("paid_days"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"),
});

export const salarySlips = pgTable("salary_slips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => employees.id),
  attendanceId: varchar("attendance_id").notNull().references(() => attendance.id),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  basicDa: numeric("basic_da", { precision: 12, scale: 2 }),
  hra: numeric("hra", { precision: 12, scale: 2 }),
  conveyanceAllowance: numeric("conveyance_allowance", { precision: 12, scale: 2 }),
  specialAllowance: numeric("special_allowance", { precision: 12, scale: 2 }),
  otherAllowances: numeric("other_allowances", { precision: 12, scale: 2 }),
  wellnessReimbursement: numeric("wellness_reimbursement", { precision: 12, scale: 2 }),
  wellnessVoucherNo: varchar("wellness_voucher_no"),
  totalEarnings: numeric("total_earnings", { precision: 12, scale: 2 }),
  pt: numeric("pt", { precision: 12, scale: 2 }),
  lopDeduction: numeric("lop_deduction", { precision: 12, scale: 2 }),
  tds: numeric("tds", { precision: 12, scale: 2 }),
  esi: numeric("esi", { precision: 12, scale: 2 }),
  pf: numeric("pf", { precision: 12, scale: 2 }),
  totalDeductions: numeric("total_deductions", { precision: 12, scale: 2 }),
  netSalary: numeric("net_salary", { precision: 12, scale: 2 }),
  amountInWords: text("amount_in_words"),
  status: salarySlipStatusEnum("status").notNull().default("draft"),
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  rejectionReason: text("rejection_reason"),
  emailSent: timestamp("email_sent"),
  pdfPath: varchar("pdf_path"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"),
});

export const employeesRelations = relations(employees, ({ many }) => ({
  attendance: many(attendance),
  salarySlips: many(salarySlips),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, {
    fields: [attendance.employeeId],
    references: [employees.id],
  }),
}));

export const salarySlipsRelations = relations(salarySlips, ({ one }) => ({
  employee: one(employees, {
    fields: [salarySlips.employeeId],
    references: [employees.id],
  }),
  attendance: one(attendance, {
    fields: [salarySlips.attendanceId],
    references: [attendance.id],
  }),
}));

export const insertAppUserSchema = createInsertSchema(appUsers).omit({ id: true });
export const insertEmployeeSchema = createInsertSchema(employees).omit({ id: true, createdAt: true });
export const insertAttendanceSchema = createInsertSchema(attendance).omit({ id: true, createdAt: true });
export const insertSalarySlipSchema = createInsertSchema(salarySlips).omit({ id: true, createdAt: true });

export type AppUser = typeof appUsers.$inferSelect;
export type InsertAppUser = z.infer<typeof insertAppUserSchema>;
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type SalarySlip = typeof salarySlips.$inferSelect;
export type InsertSalarySlip = z.infer<typeof insertSalarySlipSchema>;
