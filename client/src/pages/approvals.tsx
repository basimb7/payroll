import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Check, X, Clock, User } from "lucide-react";
import type { SalarySlip, Employee, Attendance } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthName, formatCurrency, numberToWords } from "@/lib/constants";
import { ScrollArea } from "@/components/ui/scroll-area";

type SalarySlipWithEmployee = SalarySlip & { employee: Employee; attendance?: Attendance };

interface PaymentFormData {
  totalWorkingDays: string;
  leaves: string;
  lopDays: string;
  paidDays: string;
  basicDa: string;
  hra: string;
  conveyanceAllowance: string;
  specialAllowance: string;
  otherAllowances: string;
  wellnessReimbursement: string;
  wellnessVoucherNo: string;
  pt: string;
  lopDeduction: string;
  tds: string;
  esi: string;
  pf: string;
}

export default function ApprovalsPage() {
  const [selectedSlip, setSelectedSlip] = useState<SalarySlipWithEmployee | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentFormData>({
    totalWorkingDays: "31",
    leaves: "0",
    lopDays: "0",
    paidDays: "31",
    basicDa: "",
    hra: "",
    conveyanceAllowance: "",
    specialAllowance: "",
    otherAllowances: "",
    wellnessReimbursement: "",
    wellnessVoucherNo: "",
    pt: "",
    lopDeduction: "0",
    tds: "0",
    esi: "0",
    pf: "0",
  });
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const { toast } = useToast();

  const { data: pendingSlips, isLoading } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips/pending"],
  });

  const approveMutation = useMutation({
    mutationFn: (data: { id: string; paymentData: any }) =>
      apiRequest("POST", `/api/salary-slips/${data.id}/approve`, data.paymentData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips/pending"] });
      setSelectedSlip(null);
      resetPaymentData();
      toast({ title: "Success", description: "Salary slip approved successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (data: { id: string; reason: string }) =>
      apiRequest("POST", `/api/salary-slips/${data.id}/reject`, { reason: data.reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips"] });
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips/pending"] });
      setSelectedSlip(null);
      setRejectDialogOpen(false);
      setRejectionReason("");
      toast({ title: "Rejected", description: "Salary slip has been rejected" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetPaymentData = () => {
    setPaymentData({
      totalWorkingDays: "31",
      leaves: "0",
      lopDays: "0",
      paidDays: "31",
      basicDa: "",
      hra: "",
      conveyanceAllowance: "",
      specialAllowance: "",
      otherAllowances: "",
      wellnessReimbursement: "",
      wellnessVoucherNo: "",
      pt: "",
      lopDeduction: "0",
      tds: "0",
      esi: "0",
      pf: "0",
    });
  };

  const handleSelectSlip = (slip: SalarySlipWithEmployee) => {
    setSelectedSlip(slip);
    const grossWages = parseFloat(slip.employee.grossWages || "0");
    const basicDa = Math.round(grossWages * 0.5);
    const hra = Math.round(grossWages * 0.2);
    const conveyance = Math.round(grossWages * 0.1);
    const special = Math.round(grossWages * 0.09);
    const other = grossWages - basicDa - hra - conveyance - special;
    const pt = 208.34;

    const att = slip.attendance;
    const totalWorkingDays = att?.totalWorkingDays ?? 31;
    const leaves = att?.leaves ?? 0;
    const lopDays = att?.lopDays ?? 0;
    const paidDays = att?.paidDays ?? (totalWorkingDays - lopDays);

    setPaymentData({
      totalWorkingDays: totalWorkingDays.toString(),
      leaves: leaves.toString(),
      lopDays: lopDays.toString(),
      paidDays: paidDays.toString(),
      basicDa: basicDa.toString(),
      hra: hra.toString(),
      conveyanceAllowance: conveyance.toString(),
      specialAllowance: Math.max(0, special).toString(),
      otherAllowances: Math.max(0, other).toString(),
      wellnessReimbursement: "0",
      wellnessVoucherNo: "",
      pt: pt.toString(),
      lopDeduction: "0",
      tds: "0",
      esi: "0",
      pf: "0",
    });
  };

  const updateField = (field: keyof PaymentFormData, value: string) => {
    const updated = { ...paymentData, [field]: value };

    if (field === "totalWorkingDays" || field === "leaves" || field === "lopDays") {
      const totalDays = parseInt(updated.totalWorkingDays || "0");
      const leaves = parseInt(updated.leaves || "0");
      const lopDays = parseInt(updated.lopDays || "0");
      updated.paidDays = Math.max(0, totalDays - lopDays).toString();
    }

    setPaymentData(updated);
  };

  const calculateTotals = () => {
    const earnings =
      parseFloat(paymentData.basicDa || "0") +
      parseFloat(paymentData.hra || "0") +
      parseFloat(paymentData.conveyanceAllowance || "0") +
      parseFloat(paymentData.specialAllowance || "0") +
      parseFloat(paymentData.otherAllowances || "0") +
      parseFloat(paymentData.wellnessReimbursement || "0");

    const deductions =
      parseFloat(paymentData.pt || "0") +
      parseFloat(paymentData.lopDeduction || "0") +
      parseFloat(paymentData.tds || "0") +
      parseFloat(paymentData.esi || "0") +
      parseFloat(paymentData.pf || "0");

    return {
      totalEarnings: earnings,
      totalDeductions: deductions,
      netSalary: earnings - deductions,
    };
  };

  const handleApprove = () => {
    if (!selectedSlip) return;
    approveMutation.mutate({
      id: selectedSlip.id,
      paymentData: {
        ...paymentData,
        totalWorkingDays: parseInt(paymentData.totalWorkingDays || "0"),
        leaves: parseInt(paymentData.leaves || "0"),
        lopDays: parseInt(paymentData.lopDays || "0"),
        paidDays: parseInt(paymentData.paidDays || "0"),
      },
    });
  };

  const totals = calculateTotals();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Pending Approvals</h1>
        <p className="text-muted-foreground mt-1">Review and approve employee salary slips</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Pending Salary Slips</CardTitle>
            <CardDescription>Select a slip to review and enter payment details</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20" />
                ))}
              </div>
            ) : pendingSlips && pendingSlips.length > 0 ? (
              <div className="space-y-3">
                {pendingSlips.map((slip) => (
                  <div
                    key={slip.id}
                    className={`p-4 rounded-md border cursor-pointer transition-colors ${
                      selectedSlip?.id === slip.id
                        ? "border-primary bg-primary/5"
                        : "hover-elevate"
                    }`}
                    onClick={() => handleSelectSlip(slip)}
                    data-testid={`slip-item-${slip.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                          <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">{slip.employee.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {slip.employee.employeeId} - {slip.employee.designation}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary">
                          <Clock className="h-3 w-3 mr-1" />
                          Pending
                        </Badge>
                        <p className="text-sm text-muted-foreground mt-1">
                          {getMonthName(slip.month)} {slip.year}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t flex items-center justify-between gap-4 text-sm">
                      <span className="text-muted-foreground">Gross Wages</span>
                      <span className="font-medium">{formatCurrency(slip.employee.grossWages)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Check className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg font-medium">All caught up!</p>
                <p className="text-sm">No pending salary slips to review</p>
              </div>
            )}
          </CardContent>
        </Card>

        {selectedSlip && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">Salary Details</CardTitle>
                  <CardDescription>
                    {selectedSlip.employee.name} - {getMonthName(selectedSlip.month)} {selectedSlip.year}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Gross Wages</p>
                  <p className="font-bold text-lg">{formatCurrency(selectedSlip.employee.grossWages)}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-300px)]">
                <div className="space-y-6 pr-4">
                  <div>
                    <h4 className="font-medium mb-3">Attendance</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm">Total Working Days</Label>
                        <Input
                          type="number"
                          value={paymentData.totalWorkingDays}
                          onChange={(e) => updateField("totalWorkingDays", e.target.value)}
                          data-testid="input-working-days"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Leaves</Label>
                        <Input
                          type="number"
                          value={paymentData.leaves}
                          onChange={(e) => updateField("leaves", e.target.value)}
                          data-testid="input-leaves"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">LOP Days</Label>
                        <Input
                          type="number"
                          value={paymentData.lopDays}
                          onChange={(e) => updateField("lopDays", e.target.value)}
                          data-testid="input-lop-days"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Paid Days</Label>
                        <Input
                          type="number"
                          value={paymentData.paidDays}
                          readOnly
                          className="bg-muted"
                          data-testid="input-paid-days"
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium mb-3">Earnings</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm">Basic + DA</Label>
                        <Input
                          type="number"
                          value={paymentData.basicDa}
                          onChange={(e) => updateField("basicDa", e.target.value)}
                          data-testid="input-basic-da"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">HRA</Label>
                        <Input
                          type="number"
                          value={paymentData.hra}
                          onChange={(e) => updateField("hra", e.target.value)}
                          data-testid="input-hra"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Conveyance Allowance</Label>
                        <Input
                          type="number"
                          value={paymentData.conveyanceAllowance}
                          onChange={(e) => updateField("conveyanceAllowance", e.target.value)}
                          data-testid="input-conveyance"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Special Allowance</Label>
                        <Input
                          type="number"
                          value={paymentData.specialAllowance}
                          onChange={(e) => updateField("specialAllowance", e.target.value)}
                          data-testid="input-special"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Other Allowances</Label>
                        <Input
                          type="number"
                          value={paymentData.otherAllowances}
                          onChange={(e) => updateField("otherAllowances", e.target.value)}
                          data-testid="input-other"
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-sm">Wellness Reimbursement</Label>
                        <div className="flex gap-3">
                          <Input
                            type="number"
                            placeholder="Amount"
                            value={paymentData.wellnessReimbursement}
                            onChange={(e) => updateField("wellnessReimbursement", e.target.value)}
                            className="flex-1"
                            data-testid="input-wellness"
                          />
                          <Input
                            type="text"
                            placeholder="Voucher No."
                            value={paymentData.wellnessVoucherNo}
                            onChange={(e) => updateField("wellnessVoucherNo", e.target.value)}
                            className="flex-1"
                            data-testid="input-wellness-voucher"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium mb-3">Deductions</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm">Professional Tax</Label>
                        <Input
                          type="number"
                          value={paymentData.pt}
                          onChange={(e) => updateField("pt", e.target.value)}
                          data-testid="input-pt"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">LOP Deduction</Label>
                        <Input
                          type="number"
                          value={paymentData.lopDeduction}
                          onChange={(e) => updateField("lopDeduction", e.target.value)}
                          data-testid="input-lop-deduction"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">TDS</Label>
                        <Input
                          type="number"
                          value={paymentData.tds}
                          onChange={(e) => updateField("tds", e.target.value)}
                          data-testid="input-tds"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">ESI</Label>
                        <Input
                          type="number"
                          value={paymentData.esi}
                          onChange={(e) => updateField("esi", e.target.value)}
                          data-testid="input-esi"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">EPF</Label>
                        <Input
                          type="number"
                          value={paymentData.pf}
                          onChange={(e) => updateField("pf", e.target.value)}
                          data-testid="input-pf"
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Earnings</span>
                      <span className="font-medium">{formatCurrency(totals.totalEarnings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Deductions</span>
                      <span className="font-medium text-destructive">-{formatCurrency(totals.totalDeductions)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg">
                      <span className="font-medium">Net Salary</span>
                      <span className="font-bold">{formatCurrency(totals.netSalary)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {numberToWords(Math.round(totals.netSalary))} Rupees Only
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setRejectDialogOpen(true)}
                      data-testid="button-reject"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={handleApprove}
                      disabled={approveMutation.isPending}
                      data-testid="button-approve"
                    >
                      <Check className="h-4 w-4 mr-2" />
                      {approveMutation.isPending ? "Approving..." : "Approve"}
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Salary Slip</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this salary slip.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label>Rejection Reason</Label>
            <Textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter the reason for rejection..."
              className="mt-2"
              data-testid="input-rejection-reason"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedSlip && rejectMutation.mutate({ id: selectedSlip.id, reason: rejectionReason })}
              disabled={rejectMutation.isPending || !rejectionReason.trim()}
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
