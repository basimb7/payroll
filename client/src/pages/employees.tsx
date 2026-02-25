import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit, Trash2, Users, Upload, Download } from "lucide-react";
import type { Employee, InsertEmployee, AppUser } from "@shared/schema";
import { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/constants";
import * as XLSX from "xlsx";

const DEPARTMENTS = [
  "Software Engineering",
  "People & Finance",
  "Operations",
] as const;

const employeeFormSchemaBase = z.object({
  employeeId: z.string().min(1, "Employee ID is required"),
  name: z.string().min(1, "Name is required"),
  designation: z.string().min(1, "Designation is required"),
  department: z.string().min(1, "Department is required"),
  dateOfJoining: z.string().min(1, "Date of joining is required"),
  email: z.string().email("Valid email is required"),
  accountNo: z.string().optional(),
  pan: z.string().optional(),
  pfNo: z.string().optional(),
  esiNo: z.string().optional(),
  grossWages: z.string().optional(),
});

type EmployeeFormData = z.infer<typeof employeeFormSchemaBase>;

export default function EmployeesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: appUser } = useQuery<AppUser>({
    queryKey: ["/api/app-user"],
  });
  const isManager = appUser?.role === "manager";

  const employeeFormSchema = isManager
    ? employeeFormSchemaBase.extend({ grossWages: z.string().min(1, "Gross wages is required") })
    : employeeFormSchemaBase;

  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      employeeId: "",
      name: "",
      designation: "",
      department: "",
      dateOfJoining: "",
      email: "",
      accountNo: "",
      pan: "",
      pfNo: "",
      esiNo: "",
      grossWages: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: EmployeeFormData) =>
      apiRequest("POST", "/api/employees", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Success", description: "Employee added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: EmployeeFormData & { id: string }) =>
      apiRequest("PATCH", `/api/employees/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setDialogOpen(false);
      setEditingEmployee(null);
      form.reset();
      toast({ title: "Success", description: "Employee updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/employees/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "Success", description: "Employee deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const bulkUploadMutation = useMutation({
    mutationFn: (data: any[]) =>
      apiRequest("POST", "/api/employees/bulk", { employees: data }),
    onSuccess: async (response) => {
      const result = await response.json();
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setUploadDialogOpen(false);
      setUploadPreview([]);
      const successCount = result.success?.length || 0;
      const errorCount = result.errors?.length || 0;
      toast({
        title: "Upload Complete",
        description: `${successCount} employee(s) added successfully${errorCount > 0 ? `, ${errorCount} failed` : ""}`,
        variant: errorCount > 0 ? "destructive" : "default",
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    form.reset({
      employeeId: employee.employeeId,
      name: employee.name,
      designation: employee.designation,
      department: employee.department,
      dateOfJoining: employee.dateOfJoining,
      email: employee.email,
      accountNo: employee.accountNo || "",
      pan: employee.pan || "",
      pfNo: employee.pfNo || "",
      esiNo: employee.esiNo || "",
      grossWages: employee.grossWages || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (data: EmployeeFormData) => {
    if (editingEmployee) {
      updateMutation.mutate({ ...data, id: editingEmployee.id });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingEmployee(null);
      form.reset();
    }
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Employee ID": "W3T-001",
        "Full Name": "John Doe",
        "Email": "john@company.com",
        "Designation": "Software Engineer",
        "Department": "Software Engineering",
        "Date of Joining": "2024-01-15",
        "Bank Account No": "1234567890",
        "PAN": "ABCDE1234F",
        "PF Number": "PF00121",
        "ESI Number": "1234567890",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const colWidths = [
      { wch: 14 }, { wch: 20 }, { wch: 25 }, { wch: 22 },
      { wch: 22 }, { wch: 16 }, { wch: 18 }, { wch: 14 },
      { wch: 14 }, { wch: 14 },
    ];
    ws["!cols"] = colWidths;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Employees");
    XLSX.writeFile(wb, "employee_template.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet) as any[];

        const mapped = jsonData.map((row) => ({
          employeeId: String(row["Employee ID"] || "").trim(),
          name: String(row["Full Name"] || "").trim(),
          email: String(row["Email"] || "").trim(),
          designation: String(row["Designation"] || "").trim(),
          department: String(row["Department"] || "").trim(),
          dateOfJoining: String(row["Date of Joining"] || "").trim(),
          accountNo: String(row["Bank Account No"] || "").trim(),
          pan: String(row["PAN"] || "").trim(),
          pfNo: String(row["PF Number"] || "").trim(),
          esiNo: String(row["ESI Number"] || "").trim(),
        }));

        const valid = mapped.filter((m) => m.employeeId && m.name && m.email);
        setUploadPreview(valid);
        setUploadDialogOpen(true);
      } catch {
        toast({ title: "Error", description: "Failed to parse Excel file", variant: "destructive" });
      }
    };
    reader.readAsArrayBuffer(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleBulkSubmit = () => {
    if (uploadPreview.length === 0) return;
    bulkUploadMutation.mutate(uploadPreview);
  };

  const filteredEmployees = employees?.filter(
    (emp) =>
      emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Employees</h1>
          <p className="text-muted-foreground mt-1">Manage employee information and details</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={handleDownloadTemplate} data-testid="button-download-template">
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-upload-excel">
            <Upload className="h-4 w-4 mr-2" />
            Upload Excel
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileUpload}
            data-testid="input-file-upload"
          />
          <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-employee">
                <Plus className="h-4 w-4 mr-2" />
                Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingEmployee ? "Edit Employee" : "Add New Employee"}</DialogTitle>
                <DialogDescription>
                  {editingEmployee
                    ? "Update the employee information below"
                    : "Fill in the employee details to add them to the system"}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="employeeId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Employee ID *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., W3T-001" {...field} data-testid="input-employee-id" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Employee name" {...field} data-testid="input-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="email@company.com" {...field} data-testid="input-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="designation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Designation *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Software Engineer" {...field} data-testid="input-designation" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="department"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Department *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-department">
                                <SelectValue placeholder="Select department" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DEPARTMENTS.map((dept) => (
                                <SelectItem key={dept} value={dept}>
                                  {dept}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dateOfJoining"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Joining *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-doj" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {isManager && (
                      <FormField
                        control={form.control}
                        name="grossWages"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Gross Wages (Monthly) *</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="50000" {...field} data-testid="input-gross-wages" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <FormField
                      control={form.control}
                      name="accountNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bank Account No.</FormLabel>
                          <FormControl>
                            <Input placeholder="Account number" {...field} data-testid="input-account" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pan"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>PAN</FormLabel>
                          <FormControl>
                            <Input placeholder="PAN number" {...field} data-testid="input-pan" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pfNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>PF Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Provident Fund number" {...field} data-testid="input-pf" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="esiNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ESI Number</FormLabel>
                          <FormControl>
                            <Input placeholder="ESI number" {...field} data-testid="input-esi" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending || updateMutation.isPending}
                      data-testid="button-save-employee"
                    >
                      {createMutation.isPending || updateMutation.isPending
                        ? "Saving..."
                        : editingEmployee
                        ? "Update Employee"
                        : "Add Employee"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Preview</DialogTitle>
            <DialogDescription>
              {uploadPreview.length} employee(s) found in the file. Review and confirm to upload.
            </DialogDescription>
          </DialogHeader>
          {uploadPreview.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Date of Joining</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uploadPreview.map((emp, idx) => (
                    <TableRow key={idx} data-testid={`row-preview-${idx}`}>
                      <TableCell className="font-medium">{emp.employeeId}</TableCell>
                      <TableCell>{emp.name}</TableCell>
                      <TableCell>{emp.email}</TableCell>
                      <TableCell>{emp.designation}</TableCell>
                      <TableCell>{emp.department}</TableCell>
                      <TableCell>{emp.dateOfJoining}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadDialogOpen(false); setUploadPreview([]); }}>
              Cancel
            </Button>
            <Button
              onClick={handleBulkSubmit}
              disabled={bulkUploadMutation.isPending}
              data-testid="button-confirm-upload"
            >
              {bulkUploadMutation.isPending ? "Uploading..." : `Upload ${uploadPreview.length} Employee(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search employees..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-employees"
                />
              </div>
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
          ) : filteredEmployees && filteredEmployees.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Email</TableHead>
                    {isManager && <TableHead>Gross Wages</TableHead>}
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((employee) => (
                    <TableRow key={employee.id} data-testid={`row-employee-${employee.id}`}>
                      <TableCell className="font-medium">{employee.employeeId}</TableCell>
                      <TableCell>{employee.name}</TableCell>
                      <TableCell>{employee.designation}</TableCell>
                      <TableCell>{employee.department}</TableCell>
                      <TableCell>{employee.email}</TableCell>
                      {isManager && <TableCell>{formatCurrency(employee.grossWages)}</TableCell>}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(employee)}
                            data-testid={`button-edit-${employee.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(employee.id)}
                            data-testid={`button-delete-${employee.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg font-medium">No employees found</p>
              <p className="text-sm">
                {searchQuery ? "Try adjusting your search" : "Add your first employee to get started"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
