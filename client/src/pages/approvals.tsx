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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Check, X, FileText, Mail, Download, Clock, User } from "lucide-react";
import type { SalarySlip, Employee } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthName, formatCurrency, numberToWords } from "@/lib/constants";

type SalarySlipWithEmployee = SalarySlip & { employee: Employee };

interface PaymentFormData {
  basicDa: string;
  hra: string;
  conveyanceAllowance: string;
  specialAllowance: string;
  otherAllowances: string;
  wellnessReimbursement: string;
  esi: string;
  pf: string;
  pt: string;
  lopDeduction: string;
}

export default function ApprovalsPage() {
  const [selectedSlip, setSelectedSlip] = useState<SalarySlipWithEmployee | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentFormData>({
    basicDa: "",
    hra: "",
    conveyanceAllowance: "",
    specialAllowance: "",
    otherAllowances: "",
    wellnessReimbursement: "",
    esi: "",
    pf: "",
    pt: "",
    lopDeduction: "",
  });
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const { toast } = useToast();

  const { data: pendingSlips, isLoading } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips/pending"],
  });

  const approveMutation = useMutation({
    mutationFn: (data: { id: string; paymentData: PaymentFormData }) =>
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
      basicDa: "",
      hra: "",
      conveyanceAllowance: "",
      specialAllowance: "",
      otherAllowances: "",
      wellnessReimbursement: "",
      esi: "",
      pf: "",
      pt: "",
      lopDeduction: "",
    });
  };

  const handleSelectSlip = (slip: SalarySlipWithEmployee) => {
    setSelectedSlip(slip);
    const grossWages = parseFloat(slip.employee.grossWages);
    const basicDa = Math.round(grossWages * 0.5);
    const hra = Math.round(grossWages * 0.2);
    const conveyance = 1600;
    const special = grossWages - basicDa - hra - conveyance;
    const pf = Math.round(basicDa * 0.12);
    const pt = 200;

    setPaymentData({
      basicDa: basicDa.toString(),
      hra: hra.toString(),
      conveyanceAllowance: conveyance.toString(),
      specialAllowance: Math.max(0, special).toString(),
      otherAllowances: "0",
      wellnessReimbursement: "0",
      esi: "0",
      pf: pf.toString(),
      pt: pt.toString(),
      lopDeduction: "0",
    });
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
      parseFloat(paymentData.esi || "0") +
      parseFloat(paymentData.pf || "0") +
      parseFloat(paymentData.pt || "0") +
      parseFloat(paymentData.lopDeduction || "0");

    return {
      totalEarnings: earnings,
      totalDeductions: deductions,
      netSalary: earnings - deductions,
    };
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
                  <CardTitle className="text-lg">Payment Details</CardTitle>
                  <CardDescription>
                    {selectedSlip.employee.name} - {getMonthName(selectedSlip.month)} {selectedSlip.year}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-medium mb-3">Earnings</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm">Basic + DA</Label>
                    <Input
                      type="number"
                      value={paymentData.basicDa}
                      onChange={(e) => setPaymentData({ ...paymentData, basicDa: e.target.value })}
                      data-testid="input-basic-da"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">HRA</Label>
                    <Input
                      type="number"
                      value={paymentData.hra}
                      onChange={(e) => setPaymentData({ ...paymentData, hra: e.target.value })}
                      data-testid="input-hra"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Conveyance Allowance</Label>
                    <Input
                      type="number"
                      value={paymentData.conveyanceAllowance}
                      onChange={(e) => setPaymentData({ ...paymentData, conveyanceAllowance: e.target.value })}
                      data-testid="input-conveyance"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Special Allowance</Label>
                    <Input
                      type="number"
                      value={paymentData.specialAllowance}
                      onChange={(e) => setPaymentData({ ...paymentData, specialAllowance: e.target.value })}
                      data-testid="input-special"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Other Allowances</Label>
                    <Input
                      type="number"
                      value={paymentData.otherAllowances}
                      onChange={(e) => setPaymentData({ ...paymentData, otherAllowances: e.target.value })}
                      data-testid="input-other"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Wellness Reimbursement</Label>
                    <Input
                      type="number"
                      value={paymentData.wellnessReimbursement}
                      onChange={(e) => setPaymentData({ ...paymentData, wellnessReimbursement: e.target.value })}
                      data-testid="input-wellness"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-3">Deductions</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm">ESI</Label>
                    <Input
                      type="number"
                      value={paymentData.esi}
                      onChange={(e) => setPaymentData({ ...paymentData, esi: e.target.value })}
                      data-testid="input-esi"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">PF</Label>
                    <Input
                      type="number"
                      value={paymentData.pf}
                      onChange={(e) => setPaymentData({ ...paymentData, pf: e.target.value })}
                      data-testid="input-pf"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Professional Tax</Label>
                    <Input
                      type="number"
                      value={paymentData.pt}
                      onChange={(e) => setPaymentData({ ...paymentData, pt: e.target.value })}
                      data-testid="input-pt"
                    />
                  </div>
                  <div>
                    <Label className="text-sm">LOP Deduction</Label>
                    <Input
                      type="number"
                      value={paymentData.lopDeduction}
                      onChange={(e) => setPaymentData({ ...paymentData, lopDeduction: e.target.value })}
                      data-testid="input-lop-deduction"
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
                  onClick={() => approveMutation.mutate({ id: selectedSlip.id, paymentData })}
                  disabled={approveMutation.isPending}
                  data-testid="button-approve"
                >
                  <Check className="h-4 w-4 mr-2" />
                  {approveMutation.isPending ? "Approving..." : "Approve"}
                </Button>
              </div>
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
