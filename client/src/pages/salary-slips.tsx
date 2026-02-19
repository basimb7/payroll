import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { FileText, Download, Mail, Eye, CheckCircle, XCircle, Clock } from "lucide-react";
import type { SalarySlip, Employee } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTHS, YEARS, getMonthName, formatCurrency, CURRENT_YEAR, numberToWords } from "@/lib/constants";
import { Separator } from "@/components/ui/separator";

type SalarySlipWithEmployee = SalarySlip & { employee: Employee };

export default function SalarySlipsPage() {
  const currentMonth = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
  const [viewingSlip, setViewingSlip] = useState<SalarySlipWithEmployee | null>(null);
  const { toast } = useToast();

  const { data: salarySlips, isLoading } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips", selectedMonth, selectedYear],
  });

  const downloadMutation = useMutation({
    mutationFn: (id: string) => apiRequest("GET", `/api/salary-slips/${id}/pdf`),
    onSuccess: (data: any) => {
      if (data.pdfUrl) {
        window.open(data.pdfUrl, "_blank");
      }
      toast({ title: "Success", description: "PDF generated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const emailMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/salary-slips/${id}/email`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips", selectedMonth, selectedYear] });
      toast({ title: "Success", description: "Salary slip sent via email" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <FileText className="h-3 w-3 mr-1" />
            Draft
          </Badge>
        );
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Salary Slips</h1>
          <p className="text-muted-foreground mt-1">View and manage generated salary slips</p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={selectedMonth.toString()}
            onValueChange={(v) => setSelectedMonth(parseInt(v))}
          >
            <SelectTrigger className="w-[140px]" data-testid="select-month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((month) => (
                <SelectItem key={month.value} value={month.value.toString()}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={selectedYear.toString()}
            onValueChange={(v) => setSelectedYear(parseInt(v))}
          >
            <SelectTrigger className="w-[100px]" data-testid="select-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">
            Salary Slips for {getMonthName(selectedMonth)} {selectedYear}
          </CardTitle>
          <CardDescription>
            {salarySlips?.length || 0} salary slip(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : salarySlips && salarySlips.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Net Salary</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Email Sent</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salarySlips.map((slip) => (
                    <TableRow key={slip.id} data-testid={`slip-row-${slip.id}`}>
                      <TableCell className="font-medium">{slip.employee.name}</TableCell>
                      <TableCell>{slip.employee.employeeId}</TableCell>
                      <TableCell>{formatCurrency(slip.netSalary)}</TableCell>
                      <TableCell>{getStatusBadge(slip.status)}</TableCell>
                      <TableCell>
                        {slip.emailSent ? (
                          <Badge variant="outline" className="text-green-600">
                            <Mail className="h-3 w-3 mr-1" />
                            Sent
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">Not sent</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setViewingSlip(slip)}
                            data-testid={`button-view-${slip.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {slip.status === "approved" && (
                            <>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => downloadMutation.mutate(slip.id)}
                                disabled={downloadMutation.isPending}
                                data-testid={`button-download-${slip.id}`}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => emailMutation.mutate(slip.id)}
                                disabled={emailMutation.isPending || !!slip.emailSent}
                                data-testid={`button-email-${slip.id}`}
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg font-medium">No salary slips found</p>
              <p className="text-sm">No salary slips have been generated for this period</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!viewingSlip} onOpenChange={() => setViewingSlip(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Salary Slip Details</DialogTitle>
          </DialogHeader>
          {viewingSlip && (
            <div className="space-y-6">
              <div className="border rounded-md p-6">
                <div className="text-center mb-6">
                  <h2 className="text-xl font-bold">SALARY SLIP</h2>
                  <p className="text-muted-foreground">
                    {getMonthName(viewingSlip.month)} {viewingSlip.year}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                  <div>
                    <p className="text-muted-foreground">Employee Name</p>
                    <p className="font-medium">{viewingSlip.employee.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Employee ID</p>
                    <p className="font-medium">{viewingSlip.employee.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Designation</p>
                    <p className="font-medium">{viewingSlip.employee.designation}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Department</p>
                    <p className="font-medium">{viewingSlip.employee.department}</p>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-medium mb-3">Earnings</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Basic + DA</span>
                        <span>{formatCurrency(viewingSlip.basicDa)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>HRA</span>
                        <span>{formatCurrency(viewingSlip.hra)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Conveyance Allowance</span>
                        <span>{formatCurrency(viewingSlip.conveyanceAllowance)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Special Allowance</span>
                        <span>{formatCurrency(viewingSlip.specialAllowance)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Other Allowances</span>
                        <span>{formatCurrency(viewingSlip.otherAllowances)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Wellness Reimbursement</span>
                        <span>{formatCurrency(viewingSlip.wellnessReimbursement)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-medium">
                        <span>Total Earnings</span>
                        <span>{formatCurrency(viewingSlip.totalEarnings)}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Deductions</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Professional Tax</span>
                        <span>{formatCurrency(viewingSlip.pt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>LOP Deduction</span>
                        <span>{formatCurrency(viewingSlip.lopDeduction)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>TDS</span>
                        <span>{formatCurrency(viewingSlip.tds)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ESI</span>
                        <span>{formatCurrency(viewingSlip.esi)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>EPF</span>
                        <span>{formatCurrency(viewingSlip.pf)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-medium">
                        <span>Total Deductions</span>
                        <span>{formatCurrency(viewingSlip.totalDeductions)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="text-center">
                  <div className="flex justify-between text-lg font-bold mb-2">
                    <span>Net Salary</span>
                    <span>{formatCurrency(viewingSlip.netSalary)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    ({viewingSlip.amountInWords || numberToWords(Math.round(parseFloat(viewingSlip.netSalary || "0")))} Rupees Only)
                  </p>
                </div>
              </div>

              {viewingSlip.status === "approved" && (
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => downloadMutation.mutate(viewingSlip.id)}
                    disabled={downloadMutation.isPending}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download PDF
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => emailMutation.mutate(viewingSlip.id)}
                    disabled={emailMutation.isPending || !!viewingSlip.emailSent}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    {viewingSlip.emailSent ? "Email Sent" : "Send Email"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
