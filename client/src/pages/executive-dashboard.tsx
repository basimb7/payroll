import { useQuery } from "@tanstack/react-query";
import { StatsCard } from "@/components/stats-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Calendar, FileText, Plus } from "lucide-react";
import { Link } from "wouter";
import type { Employee, Attendance } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthName, CURRENT_YEAR } from "@/lib/constants";

export default function ExecutiveDashboard() {
  const currentMonth = new Date().getMonth() + 1;

  const { data: employees, isLoading: loadingEmployees } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: attendance, isLoading: loadingAttendance } = useQuery<Attendance[]>({
    queryKey: ["/api/attendance", currentMonth, CURRENT_YEAR],
  });

  const totalEmployees = employees?.length || 0;
  const attendanceEntered = attendance?.length || 0;
  const pendingAttendance = totalEmployees - attendanceEntered;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back! Here's your payroll overview for {getMonthName(currentMonth)} {CURRENT_YEAR}.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/employees">
              <Plus className="h-4 w-4 mr-2" />
              Add Employee
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loadingEmployees ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <StatsCard
              title="Total Employees"
              value={totalEmployees}
              icon={Users}
              description="Active employees in the system"
            />
            <StatsCard
              title="Attendance Entered"
              value={attendanceEntered}
              icon={Calendar}
              description={`For ${getMonthName(currentMonth)} ${CURRENT_YEAR}`}
            />
            <StatsCard
              title="Pending Entries"
              value={pendingAttendance}
              icon={FileText}
              description="Employees awaiting attendance"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle className="text-lg">Recent Employees</CardTitle>
              <CardDescription>Latest additions to the team</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/employees">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loadingEmployees ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : employees && employees.length > 0 ? (
              <div className="space-y-3">
                {employees.slice(0, 5).map((emp) => (
                  <div
                    key={emp.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50"
                    data-testid={`employee-row-${emp.id}`}
                  >
                    <div>
                      <p className="font-medium">{emp.name}</p>
                      <p className="text-sm text-muted-foreground">{emp.designation}</p>
                    </div>
                    <span className="text-sm text-muted-foreground">{emp.employeeId}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>No employees added yet</p>
                <Button variant="ghost" asChild className="mt-2">
                  <Link href="/employees">Add your first employee</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Common tasks for payroll processing</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/employees">
                <Users className="h-4 w-4 mr-3" />
                Manage Employees
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/attendance">
                <Calendar className="h-4 w-4 mr-3" />
                Enter Attendance for {getMonthName(currentMonth)}
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link href="/attendance">
                <FileText className="h-4 w-4 mr-3" />
                Submit for Approval
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
