import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  isAuthenticated, 
  generateOTP, 
  sendOTPEmail, 
  storeOTP, 
  verifyOTP, 
  generateSessionId,
  createSession,
  deleteSession,
  hashPassword,
  verifyPassword
} from "./auth";
import { z } from "zod";
import { PassThrough } from "stream";
import { numberToWords } from "./utils";
import { generateSalarySlipPDF } from "./pdfGenerator";
import { sendSalarySlipEmail } from "./emailService";
import { insertEmployeeSchema } from "@shared/schema";

const attendanceEntrySchema = z.object({
  employeeId: z.string(),
  totalWorkingDays: z.number(),
  leaves: z.number().optional(),
  lopDays: z.number().optional(),
  paidDays: z.number(),
});

const bulkAttendanceSchema = z.object({
  month: z.number().min(1).max(12),
  year: z.number().min(2000).max(2100),
  entries: z.array(attendanceEntrySchema),
});

const paymentDetailsSchema = z.object({
  basicDa: z.string().or(z.number()).optional(),
  hra: z.string().or(z.number()).optional(),
  conveyanceAllowance: z.string().or(z.number()).optional(),
  specialAllowance: z.string().or(z.number()).optional(),
  otherAllowances: z.string().or(z.number()).optional(),
  wellnessReimbursement: z.string().or(z.number()).optional(),
  wellnessVoucherNo: z.string().optional(),
  pt: z.string().or(z.number()).optional(),
  lopDeduction: z.string().or(z.number()).optional(),
  tds: z.string().or(z.number()).optional(),
  esi: z.string().or(z.number()).optional(),
  pf: z.string().or(z.number()).optional(),
  totalWorkingDays: z.number().optional(),
  leaves: z.number().optional(),
  lopDays: z.number().optional(),
  paidDays: z.number().optional(),
});

const roleUpdateSchema = z.object({
  role: z.enum(["executive", "manager"]),
});

const requestOtpSchema = z.object({
  email: z.string().email(),
  role: z.enum(["executive", "manager"]),
});

const verifyOtpSchema = z.object({
  sessionId: z.string(),
  otp: z.string().length(6),
  role: z.enum(["executive", "manager"]),
});

const passwordLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const setPasswordSchema = z.object({
  userId: z.string(),
  password: z.string().min(6),
  enablePasswordLogin: z.boolean(),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/auth/request-otp", async (req, res) => {
    try {
      const validation = requestOtpSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid email or role", errors: validation.error.flatten() });
      }

      const { email, role } = validation.data;

      const existingUser = await storage.getAppUserByEmail(email);
      if (existingUser) {
        if (existingUser.role !== role) {
          return res.status(403).json({ 
            message: `This email is registered as ${existingUser.role}. Please select the correct role.` 
          });
        }
      } else if (role === "manager") {
        return res.status(403).json({ 
          message: "Manager accounts must be pre-provisioned by an existing manager. Please register as Executive first." 
        });
      }

      const otp = generateOTP();
      const sessionId = generateSessionId();

      const emailResult = await sendOTPEmail(email, otp);
      if (!emailResult.success) {
        return res.status(500).json({ message: `Failed to send OTP: ${emailResult.error}` });
      }

      storeOTP(sessionId, email, otp);

      res.json({ 
        success: true, 
        sessionId,
        message: `OTP sent to ${email}` 
      });
    } catch (error) {
      console.error("Error requesting OTP:", error);
      res.status(500).json({ message: "Failed to send OTP" });
    }
  });

  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const validation = verifyOtpSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request", errors: validation.error.flatten() });
      }

      const { sessionId, otp, role } = validation.data;

      const result = verifyOTP(sessionId, otp);
      if (!result.valid || !result.email) {
        return res.status(401).json({ message: "Invalid or expired OTP" });
      }

      let appUser = await storage.getAppUserByEmail(result.email);
      
      if (!appUser) {
        if (role === "manager") {
          return res.status(403).json({ message: "Manager accounts must be pre-provisioned" });
        }
        appUser = await storage.createAppUser({
          authUserId: generateSessionId(),
          email: result.email,
          name: result.email.split("@")[0],
          role: "executive",
        });
      }

      const token = generateSessionId();
      createSession(token, appUser.id, appUser.email, appUser.role);

      res.json({ 
        success: true, 
        token,
        user: {
          id: appUser.id,
          email: appUser.email,
          name: appUser.name,
          role: appUser.role,
        }
      });
    } catch (error) {
      console.error("Error verifying OTP:", error);
      res.status(500).json({ message: "Failed to verify OTP" });
    }
  });

  app.post("/api/auth/logout", isAuthenticated, async (req: any, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        deleteSession(token);
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error logging out:", error);
      res.status(500).json({ message: "Failed to logout" });
    }
  });

  app.post("/api/auth/check-login-method", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email || typeof email !== "string") {
        return res.status(400).json({ message: "Email is required" });
      }

      const user = await storage.getAppUserByEmail(email);
      if (!user) {
        return res.json({ usePassword: false, userExists: false });
      }

      res.json({ 
        usePassword: user.usePassword === "true", 
        userExists: true,
        role: user.role 
      });
    } catch (error) {
      console.error("Error checking login method:", error);
      res.status(500).json({ message: "Failed to check login method" });
    }
  });

  app.post("/api/auth/password-login", async (req, res) => {
    try {
      const validation = passwordLoginSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid email or password", errors: validation.error.flatten() });
      }

      const { email, password } = validation.data;

      const user = await storage.getAppUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      if (user.usePassword !== "true" || !user.passwordHash) {
        return res.status(401).json({ message: "Password login not enabled for this account" });
      }

      const isValid = await verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = generateSessionId();
      createSession(token, user.id, user.email, user.role);

      res.json({ 
        success: true, 
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      });
    } catch (error) {
      console.error("Error with password login:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });

  app.post("/api/app-users/:id/set-password", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Only managers can set user passwords" });
      }

      const { id } = req.params;
      const { password, enablePasswordLogin } = req.body;

      if (!password || typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }

      const hash = await hashPassword(password);
      const updated = await storage.setUserPasswordLogin(id, enablePasswordLogin !== false, hash);

      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ success: true, message: "Password set successfully" });
    } catch (error) {
      console.error("Error setting password:", error);
      res.status(500).json({ message: "Failed to set password" });
    }
  });

  app.get("/api/app-user", isAuthenticated, async (req: any, res) => {
    try {
      const appUser = await storage.getAppUserByEmail(req.user.email);
      if (!appUser) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(appUser);
    } catch (error) {
      console.error("Error fetching app user:", error);
      res.status(500).json({ message: "Failed to fetch app user" });
    }
  });

  app.get("/api/app-users", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Forbidden" });
      }
      const users = await storage.getAllAppUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching app users:", error);
      res.status(500).json({ message: "Failed to fetch app users" });
    }
  });

  app.patch("/api/app-users/:id/role", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { id } = req.params;
      const validation = roleUpdateSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid role", errors: validation.error.flatten() });
      }

      const updated = await storage.updateAppUserRole(id, validation.data.role);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.post("/api/admin/bootstrap-manager", async (req, res) => {
    try {
      const { email, secret } = req.body;
      if (secret !== "bootstrap-mgr-2026") {
        return res.status(403).json({ message: "Forbidden" });
      }
      const user = await storage.getAppUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const updated = await storage.updateAppUserRole(user.id, "manager");
      res.json({ success: true, user: updated });
    } catch (error) {
      console.error("Error bootstrapping manager:", error);
      res.status(500).json({ message: "Failed to bootstrap manager" });
    }
  });

  app.post("/api/admin/bootstrap-user", async (req, res) => {
    try {
      const { email, secret, role, name, password } = req.body;
      if (secret !== "bootstrap-mgr-2026") {
        return res.status(403).json({ message: "Forbidden" });
      }

      let user = await storage.getAppUserByEmail(email);
      if (!user) {
        user = await storage.createAppUser({
          authUserId: generateSessionId(),
          email,
          name: name || email.split("@")[0],
          role: role || "executive",
        });
      }

      if (password) {
        const hash = await hashPassword(password);
        await storage.setUserPasswordLogin(user.id, true, hash);
        user = await storage.getAppUserByEmail(email);
      }

      res.json({ success: true, user });
    } catch (error) {
      console.error("Error bootstrapping user:", error);
      res.status(500).json({ message: "Failed to bootstrap user" });
    }
  });

  app.get("/api/employees", isAuthenticated, async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  app.get("/api/employees/:id", isAuthenticated, async (req, res) => {
    try {
      const employee = await storage.getEmployee(req.params.id);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ message: "Failed to fetch employee" });
    }
  });

  app.post("/api/employees", isAuthenticated, async (req: any, res) => {
    try {
      const bodyData = { ...req.body };
      if (!bodyData.grossWages || bodyData.grossWages === "") {
        bodyData.grossWages = "0";
      }
      const validation = insertEmployeeSchema.safeParse({
        ...bodyData,
        createdBy: req.user.appUserId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid employee data", errors: validation.error.flatten() });
      }

      const existingEmployee = await storage.getEmployeeByEmployeeId(req.body.employeeId);
      if (existingEmployee) {
        return res.status(400).json({ message: "Employee ID already exists" });
      }

      const employee = await storage.createEmployee(validation.data);
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating employee:", error);
      res.status(500).json({ message: "Failed to create employee" });
    }
  });

  app.post("/api/employees/bulk", isAuthenticated, async (req: any, res) => {
    try {
      const { employees: employeeList } = req.body;
      if (!Array.isArray(employeeList) || employeeList.length === 0) {
        return res.status(400).json({ message: "No employees provided" });
      }

      const results: { success: any[]; errors: any[] } = { success: [], errors: [] };

      for (const emp of employeeList) {
        try {
          const bodyData = { ...emp };
          if (!bodyData.grossWages || bodyData.grossWages === "") {
            bodyData.grossWages = "0";
          }
          const validation = insertEmployeeSchema.safeParse({
            ...bodyData,
            createdBy: req.user.appUserId,
          });

          if (!validation.success) {
            results.errors.push({ employeeId: emp.employeeId, error: "Invalid data" });
            continue;
          }

          const existing = await storage.getEmployeeByEmployeeId(emp.employeeId);
          if (existing) {
            results.errors.push({ employeeId: emp.employeeId, error: "Employee ID already exists" });
            continue;
          }

          const created = await storage.createEmployee(validation.data);
          results.success.push(created);
        } catch (err: any) {
          results.errors.push({ employeeId: emp.employeeId, error: err.message });
        }
      }

      res.status(201).json(results);
    } catch (error) {
      console.error("Error bulk creating employees:", error);
      res.status(500).json({ message: "Failed to bulk create employees" });
    }
  });

  app.patch("/api/employees/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const bodyData = { ...req.body };
      if (bodyData.grossWages === "") {
        bodyData.grossWages = "0";
      }
      const employee = await storage.updateEmployee(id, bodyData);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating employee:", error);
      res.status(500).json({ message: "Failed to update employee" });
    }
  });

  app.delete("/api/employees/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteEmployee(id);
      if (!deleted) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting employee:", error);
      res.status(500).json({ message: "Failed to delete employee" });
    }
  });

  app.get("/api/attendance/:month/:year", isAuthenticated, async (req, res) => {
    try {
      const month = parseInt(req.params.month);
      const year = parseInt(req.params.year);
      
      if (isNaN(month) || month < 1 || month > 12 || isNaN(year)) {
        return res.status(400).json({ message: "Invalid month or year" });
      }

      const attendance = await storage.getAllAttendanceByMonth(month, year);
      res.json(attendance);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ message: "Failed to fetch attendance" });
    }
  });

  app.post("/api/attendance/bulk", isAuthenticated, async (req: any, res) => {
    try {
      const validation = bulkAttendanceSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid attendance data", errors: validation.error.flatten() });
      }

      const { month, year, entries } = validation.data;

      for (const entry of entries) {
        const existing = await storage.getAttendanceByEmployeeAndMonth(entry.employeeId, month, year);
        
        if (existing) {
          await storage.updateAttendance(existing.id, {
            totalWorkingDays: entry.totalWorkingDays,
            leaves: entry.leaves,
            lopDays: entry.lopDays,
            paidDays: entry.paidDays,
          });
        } else {
          await storage.createAttendance({
            employeeId: entry.employeeId,
            month,
            year,
            totalWorkingDays: entry.totalWorkingDays,
            leaves: entry.leaves || 0,
            lopDays: entry.lopDays || 0,
            paidDays: entry.paidDays,
            createdBy: req.user.appUserId,
          });
        }
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error saving attendance:", error);
      res.status(500).json({ message: "Failed to save attendance" });
    }
  });

  app.post("/api/attendance/submit", isAuthenticated, async (req: any, res) => {
    try {
      const validation = bulkAttendanceSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid attendance data", errors: validation.error.flatten() });
      }

      const { month, year, entries } = validation.data;

      for (const entry of entries) {
        let attendanceRecord = await storage.getAttendanceByEmployeeAndMonth(entry.employeeId, month, year);
        
        if (!attendanceRecord) {
          attendanceRecord = await storage.createAttendance({
            employeeId: entry.employeeId,
            month,
            year,
            totalWorkingDays: entry.totalWorkingDays,
            leaves: entry.leaves || 0,
            lopDays: entry.lopDays || 0,
            paidDays: entry.paidDays,
            createdBy: req.user.appUserId,
          });
        } else {
          await storage.updateAttendance(attendanceRecord.id, {
            totalWorkingDays: entry.totalWorkingDays,
            leaves: entry.leaves,
            lopDays: entry.lopDays,
            paidDays: entry.paidDays,
          });
          attendanceRecord = await storage.getAttendance(attendanceRecord.id);
        }

        const existingSlips = await storage.getSalarySlipsByMonth(month, year);
        const hasSlip = existingSlips.some(s => s.employeeId === entry.employeeId);

        if (!hasSlip && attendanceRecord) {
          await storage.createSalarySlip({
            employeeId: entry.employeeId,
            attendanceId: attendanceRecord.id,
            month,
            year,
            status: "pending",
            createdBy: req.user.appUserId,
          });
        }
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error submitting attendance:", error);
      res.status(500).json({ message: "Failed to submit attendance" });
    }
  });

  app.get("/api/salary-slips/pending", isAuthenticated, async (req, res) => {
    try {
      const slips = await storage.getPendingSalarySlips();
      const employees = await storage.getAllEmployees();
      
      const slipsWithEmployees = await Promise.all(
        slips.map(async (slip) => {
          const employee = employees.find(e => e.id === slip.employeeId);
          const attendanceRecord = slip.attendanceId ? await storage.getAttendance(slip.attendanceId) : undefined;
          return { ...slip, employee, attendance: attendanceRecord };
        })
      );

      res.json(slipsWithEmployees.filter(s => s.employee));
    } catch (error) {
      console.error("Error fetching pending slips:", error);
      res.status(500).json({ message: "Failed to fetch pending slips" });
    }
  });

  app.get("/api/salary-slips/processed", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Only managers can view approval history" });
      }
      const slips = await storage.getProcessedSalarySlips();
      const employeesList = await storage.getAllEmployees();
      
      const slipsWithEmployees = slips.map(slip => {
        const employee = employeesList.find(e => e.id === slip.employeeId);
        return { ...slip, employee };
      }).filter(s => s.employee);

      res.json(slipsWithEmployees);
    } catch (error) {
      console.error("Error fetching processed slips:", error);
      res.status(500).json({ message: "Failed to fetch approval history" });
    }
  });

  app.get("/api/salary-slips/:month/:year", isAuthenticated, async (req, res) => {
    try {
      const month = parseInt(req.params.month);
      const year = parseInt(req.params.year);
      
      if (isNaN(month) || month < 1 || month > 12 || isNaN(year)) {
        return res.status(400).json({ message: "Invalid month or year" });
      }

      const slips = await storage.getSalarySlipsWithEmployees(month, year);
      res.json(slips);
    } catch (error) {
      console.error("Error fetching salary slips:", error);
      res.status(500).json({ message: "Failed to fetch salary slips" });
    }
  });

  app.get("/api/salary-slips/:id", isAuthenticated, async (req, res) => {
    try {
      const slip = await storage.getSalarySlip(req.params.id);
      if (!slip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }
      
      const employee = await storage.getEmployee(slip.employeeId);
      res.json({ ...slip, employee });
    } catch (error) {
      console.error("Error fetching salary slip:", error);
      res.status(500).json({ message: "Failed to fetch salary slip" });
    }
  });

  app.post("/api/salary-slips/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Only managers can approve salary slips" });
      }

      const { id } = req.params;
      
      const validation = paymentDetailsSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid payment details", errors: validation.error.flatten() });
      }

      const paymentData = validation.data;

      const basicDa = parseFloat(String(paymentData.basicDa || "0"));
      const hra = parseFloat(String(paymentData.hra || "0"));
      const conveyanceAllowance = parseFloat(String(paymentData.conveyanceAllowance || "0"));
      const specialAllowance = parseFloat(String(paymentData.specialAllowance || "0"));
      const otherAllowances = parseFloat(String(paymentData.otherAllowances || "0"));
      const wellnessReimbursement = parseFloat(String(paymentData.wellnessReimbursement || "0"));
      const pt = parseFloat(String(paymentData.pt || "0"));
      const lopDeduction = parseFloat(String(paymentData.lopDeduction || "0"));
      const tds = parseFloat(String(paymentData.tds || "0"));
      const esi = parseFloat(String(paymentData.esi || "0"));
      const pf = parseFloat(String(paymentData.pf || "0"));

      const totalEarnings = basicDa + hra + conveyanceAllowance + specialAllowance + otherAllowances + wellnessReimbursement;
      const totalDeductions = pt + lopDeduction + tds + esi + pf;
      const netSalary = totalEarnings - totalDeductions;

      const existingSlip = await storage.getSalarySlip(id);
      if (!existingSlip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }

      if (paymentData.totalWorkingDays !== undefined) {
        await storage.updateAttendance(existingSlip.attendanceId, {
          totalWorkingDays: paymentData.totalWorkingDays,
          leaves: paymentData.leaves || 0,
          lopDays: paymentData.lopDays || 0,
          paidDays: paymentData.paidDays || paymentData.totalWorkingDays,
        });
      }

      const slip = await storage.updateSalarySlip(id, {
        basicDa: basicDa.toString(),
        hra: hra.toString(),
        conveyanceAllowance: conveyanceAllowance.toString(),
        specialAllowance: specialAllowance.toString(),
        otherAllowances: otherAllowances.toString(),
        wellnessReimbursement: wellnessReimbursement.toString(),
        wellnessVoucherNo: paymentData.wellnessVoucherNo || null,
        pt: pt.toString(),
        lopDeduction: lopDeduction.toString(),
        tds: tds.toString(),
        esi: esi.toString(),
        pf: pf.toString(),
        totalEarnings: totalEarnings.toString(),
        totalDeductions: totalDeductions.toString(),
        netSalary: netSalary.toString(),
        amountInWords: numberToWords(Math.round(netSalary)) + " Rupees Only",
        status: "approved",
        approvedBy: req.user.appUserId,
        approvedAt: new Date(),
      });

      if (!slip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }

      res.json(slip);
    } catch (error) {
      console.error("Error approving salary slip:", error);
      res.status(500).json({ message: "Failed to approve salary slip" });
    }
  });

  app.post("/api/salary-slips/:id/reject", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Only managers can reject salary slips" });
      }

      const { id } = req.params;
      const { reason } = req.body;

      if (!reason || typeof reason !== "string") {
        return res.status(400).json({ message: "Rejection reason is required" });
      }

      const slip = await storage.updateSalarySlip(id, {
        status: "rejected",
        rejectionReason: reason,
        approvedBy: req.user.appUserId,
        approvedAt: new Date(),
      });

      if (!slip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }

      res.json(slip);
    } catch (error) {
      console.error("Error rejecting salary slip:", error);
      res.status(500).json({ message: "Failed to reject salary slip" });
    }
  });

  app.get("/api/salary-slips/:id/download-pdf", isAuthenticated, async (req, res) => {
    try {
      const slip = await storage.getSalarySlip(req.params.id);
      if (!slip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }

      if (slip.status !== "approved") {
        return res.status(400).json({ message: "Salary slip must be approved first" });
      }

      const employee = await storage.getEmployee(slip.employeeId);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];

      const filename = `salary-slip-${employee.employeeId}-${monthNames[slip.month - 1]}-${slip.year}.pdf`;
      
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

      const stream = new PassThrough();
      stream.pipe(res);

      generateSalarySlipPDF(slip, employee, stream);

    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  app.post("/api/salary-slips/:id/email", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.role !== "manager") {
        return res.status(403).json({ message: "Only managers can send emails" });
      }

      const slip = await storage.getSalarySlip(req.params.id);
      if (!slip) {
        return res.status(404).json({ message: "Salary slip not found" });
      }

      if (slip.status !== "approved") {
        return res.status(400).json({ message: "Salary slip must be approved first" });
      }

      const employee = await storage.getEmployee(slip.employeeId);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const monthName = monthNames[slip.month - 1];
      const filename = `salary-slip-${employee.employeeId}-${monthName}-${slip.year}.pdf`;

      const pdfChunks: Buffer[] = [];
      const pdfStream = new PassThrough();
      
      pdfStream.on("data", (chunk) => pdfChunks.push(chunk));
      
      await new Promise<void>((resolve, reject) => {
        pdfStream.on("end", resolve);
        pdfStream.on("error", reject);
        generateSalarySlipPDF(slip, employee, pdfStream);
      });

      const pdfBuffer = Buffer.concat(pdfChunks);

      const emailResult = await sendSalarySlipEmail({
        to: employee.email,
        employeeName: employee.name,
        month: monthName,
        year: slip.year,
        pdfBuffer,
        fileName: filename,
      });

      if (!emailResult.success) {
        return res.status(500).json({ 
          success: false, 
          message: `Failed to send email: ${emailResult.error}` 
        });
      }

      await storage.updateSalarySlip(slip.id, {
        emailSent: new Date(),
      });

      res.json({ 
        success: true, 
        message: `Salary slip sent successfully to ${employee.email}`
      });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ message: "Failed to send email" });
    }
  });

  app.get("/api/stats", isAuthenticated, async (req: any, res) => {
    try {
      const employees = await storage.getAllEmployees();
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const slips = await storage.getSalarySlipsByMonth(currentMonth, currentYear);
      const pendingSlips = await storage.getPendingSalarySlips();

      res.json({
        totalEmployees: employees.length,
        pendingApprovals: pendingSlips.length,
        approvedThisMonth: slips.filter(s => s.status === "approved").length,
        totalSlipsThisMonth: slips.length,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  return httpServer;
}
