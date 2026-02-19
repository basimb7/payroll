import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { getMonthName, formatCurrency } from "@/lib/constants";
import type { SalarySlip, Employee } from "@shared/schema";

type SalarySlipWithEmployee = SalarySlip & { employee: Employee };

export default function ApprovalHistoryPage() {
  const { data: slips, isLoading } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips/processed"],
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge variant="default" data-testid={`badge-status-approved`}>
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive" data-testid={`badge-status-rejected`}>
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-medium" data-testid="text-page-title">Approval History</h1>
        <p className="text-muted-foreground mt-1">View past approved and rejected salary slips</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Processed Salary Slips</CardTitle>
          <CardDescription>
            {slips?.length ?? 0} salary slips processed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : slips && slips.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Month/Year</TableHead>
                    <TableHead>Net Salary</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Processed On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slips.map((slip) => (
                    <TableRow key={slip.id} data-testid={`row-history-${slip.id}`}>
                      <TableCell className="font-medium">{slip.employee.name}</TableCell>
                      <TableCell>{slip.employee.employeeId}</TableCell>
                      <TableCell>
                        {getMonthName(slip.month)} {slip.year}
                      </TableCell>
                      <TableCell>
                        {slip.netSalary ? formatCurrency(slip.netSalary) : "-"}
                      </TableCell>
                      <TableCell>{getStatusBadge(slip.status)}</TableCell>
                      <TableCell>
                        {slip.approvedAt
                          ? new Date(slip.approvedAt).toLocaleDateString()
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg font-medium">No history yet</p>
              <p className="text-sm">Approved and rejected salary slips will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
