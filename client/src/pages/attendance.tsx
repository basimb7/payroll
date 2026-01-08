import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Save, Send, CheckCircle } from "lucide-react";
import type { Employee, Attendance } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTHS, YEARS, getMonthName, CURRENT_YEAR } from "@/lib/constants";

interface AttendanceEntry {
  employeeId: string;
  totalWorkingDays: number;
  leaves: number;
  lopDays: number;
  paidDays: number;
  existing?: Attendance;
}

export default function AttendancePage() {
  const currentMonth = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
  const [attendanceData, setAttendanceData] = useState<Map<string, AttendanceEntry>>(new Map());
  const { toast } = useToast();

  const { data: employees, isLoading: loadingEmployees } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: existingAttendance, isLoading: loadingAttendance } = useQuery<Attendance[]>({
    queryKey: ["/api/attendance", selectedMonth, selectedYear],
  });

  const getDefaultWorkingDays = () => {
    const date = new Date(selectedYear, selectedMonth, 0);
    return date.getDate();
  };

  const getAttendanceEntry = (employeeId: string): AttendanceEntry => {
    if (attendanceData.has(employeeId)) {
      return attendanceData.get(employeeId)!;
    }
    const existing = existingAttendance?.find((a) => a.employeeId === employeeId);
    if (existing) {
      return {
        employeeId,
        totalWorkingDays: existing.totalWorkingDays,
        leaves: existing.leaves || 0,
        lopDays: existing.lopDays || 0,
        paidDays: existing.paidDays || existing.totalWorkingDays - (existing.lopDays || 0),
        existing,
      };
    }
    const workingDays = getDefaultWorkingDays();
    return {
      employeeId,
      totalWorkingDays: workingDays,
      leaves: 0,
      lopDays: 0,
      paidDays: workingDays,
    };
  };

  const updateAttendanceEntry = (employeeId: string, field: keyof AttendanceEntry, value: number) => {
    const entry = { ...getAttendanceEntry(employeeId), [field]: value };
    if (field === "lopDays" || field === "totalWorkingDays") {
      entry.paidDays = entry.totalWorkingDays - entry.lopDays;
    }
    setAttendanceData(new Map(attendanceData.set(employeeId, entry)));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const entries: AttendanceEntry[] = [];
      employees?.forEach((emp) => {
        entries.push(getAttendanceEntry(emp.id));
      });
      return apiRequest("POST", "/api/attendance/bulk", {
        month: selectedMonth,
        year: selectedYear,
        entries,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance", selectedMonth, selectedYear] });
      setAttendanceData(new Map());
      toast({ title: "Success", description: "Attendance saved successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const entries: AttendanceEntry[] = [];
      employees?.forEach((emp) => {
        entries.push(getAttendanceEntry(emp.id));
      });
      return apiRequest("POST", "/api/attendance/submit", {
        month: selectedMonth,
        year: selectedYear,
        entries,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance", selectedMonth, selectedYear] });
      queryClient.invalidateQueries({ queryKey: ["/api/salary-slips"] });
      setAttendanceData(new Map());
      toast({ title: "Success", description: "Attendance submitted for approval" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const isLoading = loadingEmployees || loadingAttendance;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Attendance</h1>
          <p className="text-muted-foreground mt-1">Enter monthly attendance for employees</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="outline"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            data-testid="button-save-attendance"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          <Button
            onClick={() => submitMutation.mutate()}
            disabled={submitMutation.isPending}
            data-testid="button-submit-attendance"
          >
            <Send className="h-4 w-4 mr-2" />
            Submit for Approval
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-lg">
                Attendance for {getMonthName(selectedMonth)} {selectedYear}
              </CardTitle>
              <CardDescription>
                Enter working days, leaves, and LOP days for each employee
              </CardDescription>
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
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : employees && employees.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Employee ID</TableHead>
                    <TableHead className="text-center">Total Working Days</TableHead>
                    <TableHead className="text-center">Leaves</TableHead>
                    <TableHead className="text-center">LOP Days</TableHead>
                    <TableHead className="text-center">Paid Days</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((employee) => {
                    const entry = getAttendanceEntry(employee.id);
                    const hasExisting = !!entry.existing;
                    return (
                      <TableRow key={employee.id} data-testid={`attendance-row-${employee.id}`}>
                        <TableCell className="font-medium">{employee.name}</TableCell>
                        <TableCell>{employee.employeeId}</TableCell>
                        <TableCell className="text-center">
                          <Input
                            type="number"
                            min="0"
                            max="31"
                            value={entry.totalWorkingDays}
                            onChange={(e) =>
                              updateAttendanceEntry(employee.id, "totalWorkingDays", parseInt(e.target.value) || 0)
                            }
                            className="w-20 mx-auto text-center"
                            data-testid={`input-working-days-${employee.id}`}
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Input
                            type="number"
                            min="0"
                            max="31"
                            value={entry.leaves}
                            onChange={(e) =>
                              updateAttendanceEntry(employee.id, "leaves", parseInt(e.target.value) || 0)
                            }
                            className="w-20 mx-auto text-center"
                            data-testid={`input-leaves-${employee.id}`}
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Input
                            type="number"
                            min="0"
                            max="31"
                            value={entry.lopDays}
                            onChange={(e) =>
                              updateAttendanceEntry(employee.id, "lopDays", parseInt(e.target.value) || 0)
                            }
                            className="w-20 mx-auto text-center"
                            data-testid={`input-lop-${employee.id}`}
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="font-medium">{entry.paidDays}</span>
                        </TableCell>
                        <TableCell className="text-center">
                          {hasExisting ? (
                            <Badge variant="secondary">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Saved
                            </Badge>
                          ) : (
                            <Badge variant="outline">New</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg font-medium">No employees found</p>
              <p className="text-sm">Add employees first to enter their attendance</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
