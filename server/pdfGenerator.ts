import PDFDocument from "pdfkit";
import type { PassThrough } from "stream";
import type { Employee, SalarySlip } from "@shared/schema";

export function generateSalarySlipPDF(
  slip: SalarySlip,
  employee: Employee,
  stream: PassThrough
): void {
  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
  });

  doc.pipe(stream);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const monthYear = `${monthNames[slip.month - 1]} ${slip.year}`;

  doc.fontSize(16).font("Helvetica-Bold").text("SALARY SLIP", { align: "center" });
  doc.fontSize(10).font("Helvetica").text(`For the month of ${monthYear}`, { align: "center" });
  doc.moveDown(1.5);

  doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
  doc.moveDown(0.5);

  const leftCol = 40;
  const rightCol = 300;
  const valueOffset = 120;
  let y = doc.y;

  doc.font("Helvetica-Bold").fontSize(11).text("EMPLOYEE DETAILS", leftCol, y);
  y += 20;

  const details = [
    ["Employee ID", employee.employeeId],
    ["Name", employee.name],
    ["Designation", employee.designation || "-"],
    ["Department", employee.department || "-"],
    ["Date of Joining", employee.dateOfJoining || "-"],
    ["Email", employee.email],
    ["Account No", employee.accountNo || "-"],
    ["UAN", employee.uan || "-"],
    ["PF No", employee.pfNo || "-"],
    ["ESI No", employee.esiNo || "-"],
    ["Gross Wages", `Rs. ${formatCurrency(employee.grossWages)}`],
  ];

  doc.font("Helvetica").fontSize(9);
  for (let i = 0; i < details.length; i += 2) {
    const [label1, value1] = details[i];
    doc.text(label1 + ":", leftCol, y);
    doc.text(value1, leftCol + valueOffset, y);

    if (i + 1 < details.length) {
      const [label2, value2] = details[i + 1];
      doc.text(label2 + ":", rightCol, y);
      doc.text(value2, rightCol + valueOffset, y);
    }
    y += 16;
  }

  y += 10;
  doc.moveTo(40, y).lineTo(555, y).stroke();
  y += 15;

  const earningsX = 40;
  const earningsValueX = 180;
  const deductionsX = 300;
  const deductionsValueX = 440;

  doc.font("Helvetica-Bold").fontSize(11);
  doc.text("EARNINGS", earningsX, y);
  doc.text("DEDUCTIONS", deductionsX, y);
  y += 20;

  const earnings = [
    ["Basic + DA", slip.basicDa],
    ["HRA", slip.hra],
    ["Conveyance Allowance", slip.conveyanceAllowance],
    ["Special Allowance", slip.specialAllowance],
    ["Other Allowances", slip.otherAllowances],
    ["Wellness Reimbursement", slip.wellnessReimbursement],
  ];

  const deductions = [
    ["Professional Tax", slip.pt],
    ["LOP Deduction", slip.lopDeduction],
    ["TDS", slip.tds],
    ["ESI", slip.esi],
    ["EPF", slip.pf],
  ];

  doc.font("Helvetica").fontSize(9);
  const maxRows = Math.max(earnings.length, deductions.length);

  for (let i = 0; i < maxRows; i++) {
    if (i < earnings.length) {
      const [label, value] = earnings[i];
      doc.text(label, earningsX, y);
      doc.text(formatCurrency(value), earningsValueX, y, { width: 80, align: "right" });
    }
    if (i < deductions.length) {
      const [label, value] = deductions[i];
      doc.text(label, deductionsX, y);
      doc.text(formatCurrency(value), deductionsValueX, y, { width: 80, align: "right" });
    }
    y += 16;
  }

  y += 10;
  doc.moveTo(40, y).lineTo(555, y).stroke();
  y += 10;

  doc.font("Helvetica-Bold").fontSize(10);
  doc.text("Total Earnings:", earningsX, y);
  doc.text(formatCurrency(slip.totalEarnings), earningsValueX, y, { width: 80, align: "right" });
  doc.text("Total Deductions:", deductionsX, y);
  doc.text(formatCurrency(slip.totalDeductions), deductionsValueX, y, { width: 80, align: "right" });

  y += 25;
  doc.moveTo(40, y).lineTo(555, y).stroke();
  y += 15;

  doc.font("Helvetica-Bold").fontSize(12);
  doc.text("NET SALARY:", earningsX, y);
  doc.text(`Rs. ${formatCurrency(slip.netSalary)}`, 200, y);

  y += 25;
  doc.font("Helvetica").fontSize(9);
  doc.text(`Amount in words: ${slip.amountInWords || "-"}`, earningsX, y);

  y += 40;
  doc.fontSize(8).text("This is a system generated salary slip.", earningsX, y);
  doc.text(`Generated on: ${new Date().toLocaleDateString()}`, earningsX, y + 12);

  doc.end();
}

function formatCurrency(value: string | null | undefined): string {
  if (!value) return "0.00";
  const num = parseFloat(value);
  if (isNaN(num)) return "0.00";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}
