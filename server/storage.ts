import {
  type AppUser, type InsertAppUser, appUsers,
  type Employee, type InsertEmployee, employees,
  type Attendance, type InsertAttendance, attendance,
  type SalarySlip, type InsertSalarySlip, salarySlips,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, ne } from "drizzle-orm";

export interface IStorage {
  getAppUserByAuthId(authUserId: string): Promise<AppUser | undefined>;
  getAppUserByEmail(email: string): Promise<AppUser | undefined>;
  createAppUser(user: InsertAppUser): Promise<AppUser>;
  updateAppUserRole(id: string, role: "executive" | "manager"): Promise<AppUser | undefined>;
  linkAppUserToAuth(id: string, authUserId: string): Promise<AppUser | undefined>;
  getAllAppUsers(): Promise<AppUser[]>;
  updateUserPassword(id: string, passwordHash: string): Promise<AppUser | undefined>;
  setUserPasswordLogin(id: string, usePassword: boolean, passwordHash?: string): Promise<AppUser | undefined>;
  
  getEmployee(id: string): Promise<Employee | undefined>;
  getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined>;
  getAllEmployees(): Promise<Employee[]>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee | undefined>;
  deleteEmployee(id: string): Promise<boolean>;
  
  getAttendance(id: string): Promise<Attendance | undefined>;
  getAttendanceByEmployeeAndMonth(employeeId: string, month: number, year: number): Promise<Attendance | undefined>;
  getAllAttendanceByMonth(month: number, year: number): Promise<Attendance[]>;
  createAttendance(attendance: InsertAttendance): Promise<Attendance>;
  updateAttendance(id: string, attendance: Partial<InsertAttendance>): Promise<Attendance | undefined>;
  
  getSalarySlip(id: string): Promise<SalarySlip | undefined>;
  getSalarySlipsByMonth(month: number, year: number): Promise<SalarySlip[]>;
  getSalarySlipsByStatus(status: string): Promise<SalarySlip[]>;
  getPendingSalarySlips(): Promise<SalarySlip[]>;
  createSalarySlip(slip: InsertSalarySlip): Promise<SalarySlip>;
  updateSalarySlip(id: string, slip: Partial<InsertSalarySlip>): Promise<SalarySlip | undefined>;
  getSalarySlipsWithEmployees(month: number, year: number): Promise<(SalarySlip & { employee: Employee })[]>;
  getProcessedSalarySlips(): Promise<SalarySlip[]>;
}

export class DatabaseStorage implements IStorage {
  async getAppUserByAuthId(authUserId: string): Promise<AppUser | undefined> {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.authUserId, authUserId));
    return user;
  }

  async createAppUser(user: InsertAppUser): Promise<AppUser> {
    const [created] = await db.insert(appUsers).values(user).returning();
    return created;
  }

  async updateAppUserRole(id: string, role: "executive" | "manager"): Promise<AppUser | undefined> {
    const [updated] = await db.update(appUsers).set({ role }).where(eq(appUsers.id, id)).returning();
    return updated;
  }

  async getAllAppUsers(): Promise<AppUser[]> {
    return db.select().from(appUsers);
  }

  async getAppUserByEmail(email: string): Promise<AppUser | undefined> {
    const [user] = await db.select().from(appUsers).where(eq(appUsers.email, email));
    return user;
  }

  async linkAppUserToAuth(id: string, authUserId: string): Promise<AppUser | undefined> {
    const [updated] = await db.update(appUsers).set({ authUserId }).where(eq(appUsers.id, id)).returning();
    return updated;
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<AppUser | undefined> {
    const [updated] = await db.update(appUsers).set({ passwordHash }).where(eq(appUsers.id, id)).returning();
    return updated;
  }

  async setUserPasswordLogin(id: string, usePassword: boolean, passwordHash?: string): Promise<AppUser | undefined> {
    const updates: any = { usePassword: usePassword ? "true" : "false" };
    if (passwordHash) {
      updates.passwordHash = passwordHash;
    }
    const [updated] = await db.update(appUsers).set(updates).where(eq(appUsers.id, id)).returning();
    return updated;
  }

  async getEmployee(id: string): Promise<Employee | undefined> {
    const [emp] = await db.select().from(employees).where(eq(employees.id, id));
    return emp;
  }

  async getEmployeeByEmployeeId(employeeId: string): Promise<Employee | undefined> {
    const [emp] = await db.select().from(employees).where(eq(employees.employeeId, employeeId));
    return emp;
  }

  async getAllEmployees(): Promise<Employee[]> {
    return db.select().from(employees).orderBy(desc(employees.createdAt));
  }

  async createEmployee(employee: InsertEmployee): Promise<Employee> {
    const [created] = await db.insert(employees).values(employee).returning();
    return created;
  }

  async updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee | undefined> {
    const [updated] = await db.update(employees).set(employee).where(eq(employees.id, id)).returning();
    return updated;
  }

  async deleteEmployee(id: string): Promise<boolean> {
    const result = await db.delete(employees).where(eq(employees.id, id)).returning();
    return result.length > 0;
  }

  async getAttendance(id: string): Promise<Attendance | undefined> {
    const [att] = await db.select().from(attendance).where(eq(attendance.id, id));
    return att;
  }

  async getAttendanceByEmployeeAndMonth(employeeId: string, month: number, year: number): Promise<Attendance | undefined> {
    const [att] = await db.select().from(attendance).where(
      and(eq(attendance.employeeId, employeeId), eq(attendance.month, month), eq(attendance.year, year))
    );
    return att;
  }

  async getAllAttendanceByMonth(month: number, year: number): Promise<Attendance[]> {
    return db.select().from(attendance).where(
      and(eq(attendance.month, month), eq(attendance.year, year))
    );
  }

  async createAttendance(att: InsertAttendance): Promise<Attendance> {
    const [created] = await db.insert(attendance).values(att).returning();
    return created;
  }

  async updateAttendance(id: string, att: Partial<InsertAttendance>): Promise<Attendance | undefined> {
    const [updated] = await db.update(attendance).set(att).where(eq(attendance.id, id)).returning();
    return updated;
  }

  async getSalarySlip(id: string): Promise<SalarySlip | undefined> {
    const [slip] = await db.select().from(salarySlips).where(eq(salarySlips.id, id));
    return slip;
  }

  async getSalarySlipsByMonth(month: number, year: number): Promise<SalarySlip[]> {
    return db.select().from(salarySlips).where(
      and(eq(salarySlips.month, month), eq(salarySlips.year, year))
    );
  }

  async getSalarySlipsByStatus(status: string): Promise<SalarySlip[]> {
    return db.select().from(salarySlips).where(eq(salarySlips.status, status as any));
  }

  async getPendingSalarySlips(): Promise<SalarySlip[]> {
    return db.select().from(salarySlips).where(eq(salarySlips.status, "pending")).orderBy(desc(salarySlips.createdAt));
  }

  async createSalarySlip(slip: InsertSalarySlip): Promise<SalarySlip> {
    const [created] = await db.insert(salarySlips).values(slip).returning();
    return created;
  }

  async updateSalarySlip(id: string, slip: Partial<InsertSalarySlip>): Promise<SalarySlip | undefined> {
    const [updated] = await db.update(salarySlips).set(slip).where(eq(salarySlips.id, id)).returning();
    return updated;
  }

  async getProcessedSalarySlips(): Promise<SalarySlip[]> {
    return db.select().from(salarySlips)
      .where(ne(salarySlips.status, "pending"))
      .orderBy(desc(salarySlips.approvedAt));
  }

  async getSalarySlipsWithEmployees(month: number, year: number): Promise<(SalarySlip & { employee: Employee })[]> {
    const slips = await db.select().from(salarySlips).where(
      and(eq(salarySlips.month, month), eq(salarySlips.year, year))
    );
    
    const result: (SalarySlip & { employee: Employee })[] = [];
    for (const slip of slips) {
      const [emp] = await db.select().from(employees).where(eq(employees.id, slip.employeeId));
      if (emp) {
        result.push({ ...slip, employee: emp });
      }
    }
    return result;
  }
}

export const storage = new DatabaseStorage();
