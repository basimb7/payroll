import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendSalarySlipEmailParams {
  to: string;
  employeeName: string;
  month: string;
  year: number;
  pdfBuffer: Buffer;
  fileName: string;
}

export async function sendSalarySlipEmail({
  to,
  employeeName,
  month,
  year,
  pdfBuffer,
  fileName,
}: SendSalarySlipEmailParams): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await resend.emails.send({
      from: "PaySlip Pro <onboarding@resend.dev>",
      to: [to],
      subject: `Salary Slip for ${month} ${year}`,
      html: `
        <div style="font-family: 'Roboto', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #1976D2; padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">PaySlip Pro</h1>
          </div>
          <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0;">Dear ${employeeName},</h2>
            <p style="color: #666; line-height: 1.6;">
              Your salary slip for <strong>${month} ${year}</strong> is attached to this email.
            </p>
            <p style="color: #666; line-height: 1.6;">
              Please find the PDF attachment containing your complete salary details including earnings, deductions, and net salary.
            </p>
            <p style="color: #666; line-height: 1.6; margin-top: 20px;">
              If you have any questions regarding your salary slip, please contact the HR department.
            </p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              This is an automated email from PaySlip Pro. Please do not reply to this email.
            </p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: fileName,
          content: pdfBuffer,
        },
      ],
    });

    if (error) {
      console.error("Resend error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    console.error("Email sending error:", err);
    return { success: false, error: err.message || "Failed to send email" };
  }
}
