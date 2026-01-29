import { Request, Response, NextFunction } from "express";
import { Resend } from "resend";
import { storage } from "./storage";
import crypto from "crypto";
import bcrypt from "bcrypt";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

const otpStore = new Map<string, { otp: string; expiresAt: Date; email: string }>();

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTPEmail(email: string, otp: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await resend.emails.send({
      from: "PaySlip Pro <onboarding@resend.dev>",
      to: [email],
      subject: "Your Login OTP - PaySlip Pro",
      html: `
        <div style="font-family: 'Roboto', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #1976D2; padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">PaySlip Pro</h1>
          </div>
          <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0;">Your Login Code</h2>
            <p style="color: #666; line-height: 1.6;">
              Use the following OTP to complete your login:
            </p>
            <div style="background: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1976D2;">${otp}</span>
            </div>
            <p style="color: #666; line-height: 1.6;">
              This code expires in 10 minutes. Do not share it with anyone.
            </p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              If you didn't request this code, please ignore this email.
            </p>
          </div>
        </div>
      `,
    });

    if (error) {
      console.error("Resend OTP error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    console.error("OTP email error:", err);
    return { success: false, error: err.message || "Failed to send OTP" };
  }
}

export function storeOTP(sessionId: string, email: string, otp: string): void {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  otpStore.set(sessionId, { otp, expiresAt, email });
}

export function verifyOTP(sessionId: string, otp: string): { valid: boolean; email?: string } {
  const stored = otpStore.get(sessionId);
  if (!stored) {
    return { valid: false };
  }

  if (new Date() > stored.expiresAt) {
    otpStore.delete(sessionId);
    return { valid: false };
  }

  if (stored.otp !== otp) {
    return { valid: false };
  }

  otpStore.delete(sessionId);
  return { valid: true, email: stored.email };
}

export function generateSessionId(): string {
  return crypto.randomBytes(32).toString("hex");
}

interface Session {
  appUserId: string;
  email: string;
  role: string;
  expiresAt: Date;
}

const sessionStore = new Map<string, Session>();
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

export function createSession(token: string, appUserId: string, email: string, role: string): void {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  sessionStore.set(token, { appUserId, email, role, expiresAt });
}

export function getSession(token: string): { appUserId: string; email: string; role: string } | undefined {
  const session = sessionStore.get(token);
  if (!session) {
    return undefined;
  }
  
  if (new Date() > session.expiresAt) {
    sessionStore.delete(token);
    return undefined;
  }
  
  return { appUserId: session.appUserId, email: session.email, role: session.role };
}

export function deleteSession(token: string): void {
  sessionStore.delete(token);
}

export function isAuthenticated(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const token = authHeader.substring(7);
  const session = getSession(token);

  if (!session) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  (req as any).user = session;
  next();
}
