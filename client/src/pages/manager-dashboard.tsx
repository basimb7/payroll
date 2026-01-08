import { useQuery } from "@tanstack/react-query";
import { StatsCard } from "@/components/stats-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileCheck, CheckCircle, Mail, Clock } from "lucide-react";
import { Link } from "wouter";
import type { SalarySlip, Employee } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthName, formatCurrency, CURRENT_YEAR } from "@/lib/constants";

type SalarySlipWithEmployee = SalarySlip & { employee: Employee };

export default function ManagerDashboard() {
  const currentMonth = new Date().getMonth() + 1;

  const { data: pendingSlips, isLoading: loadingPending } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips/pending"],
  });

  const { data: monthlySlips, isLoading: loadingMonthly } = useQuery<SalarySlipWithEmployee[]>({
    queryKey: ["/api/salary-slips", currentMonth, CURRENT_YEAR],
  });

  const pendingCount = pendingSlips?.length || 0;
  const approvedCount = monthlySlips?.filter((s) => s.status === "approved").length || 0;
  const emailsSent = monthlySlips?.filter((s) => s.emailSent).length || 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Manager Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Payroll approval overview for {getMonthName(currentMonth)} {CURRENT_YEAR}
          </p>
        </div>
        <Button asChild>
          <Link href="/approvals">
            <FileCheck className="h-4 w-4 mr-2" />
            View Pending Approvals
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loadingPending || loadingMonthly ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <StatsCard
              title="Pending Approvals"
              value={pendingCount}
              icon={Clock}
              description="Salary slips awaiting review"
            />
            <StatsCard
              title="Approved This Month"
              value={approvedCount}
              icon={CheckCircle}
              description={`For ${getMonthName(currentMonth)} ${CURRENT_YEAR}`}
            />
            <StatsCard
              title="Emails Sent"
              value={emailsSent}
              icon={Mail}
              description="Salary slips distributed"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle className="text-lg">Pending Approvals</CardTitle>
              <CardDescription>Salary slips requiring your review</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/approvals">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loadingPending ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : pendingSlips && pendingSlips.length > 0 ? (
              <div className="space-y-3">
                {pendingSlips.slice(0, 5).map((slip) => (
                  <div
                    key={slip.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50"
                    data-testid={`pending-slip-${slip.id}`}
                  >
                    <div>
                      <p className="font-medium">{slip.employee.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {getMonthName(slip.month)} {slip.year}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatCurrency(slip.netSalary)}</p>
                      <Badge variant="secondary">Pending</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>No pending approvals</p>
                <p className="text-sm">All salary slips have been reviewed</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Common manager tasks</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/approvals">
                <FileCheck className="h-4 w-4 mr-3" />
                Review Pending Slips ({pendingCount})
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/salary-slips">
                <Mail className="h-4 w-4 mr-3" />
                View All Salary Slips
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/users">
                <CheckCircle className="h-4 w-4 mr-3" />
                Manage User Roles
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
