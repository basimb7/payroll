import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Users, Shield, User } from "lucide-react";
import type { AppUser } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

export default function UserManagementPage() {
  const { toast } = useToast();
  const { user: authUser } = useAuth();

  const { data: appUsers, isLoading } = useQuery<AppUser[]>({
    queryKey: ["/api/app-users"],
  });

  const { data: currentAppUser } = useQuery<AppUser>({
    queryKey: ["/api/app-user"],
  });

  const updateRoleMutation = useMutation({
    mutationFn: (data: { id: string; role: "executive" | "manager" }) =>
      apiRequest("PATCH", `/api/app-users/${data.id}/role`, { role: data.role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/app-users"] });
      toast({ title: "Success", description: "User role updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const isCurrentUser = (userId: string) => currentAppUser?.id === userId;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-medium">User Management</h1>
        <p className="text-muted-foreground mt-1">Manage user roles and permissions</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">System Users</CardTitle>
          <CardDescription>
            Assign roles to users. Managers can approve salary slips, executives can add employees and attendance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : appUsers && appUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Current Role</TableHead>
                    <TableHead className="text-right">Change Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appUsers.map((appUser) => (
                    <TableRow key={appUser.id} data-testid={`user-row-${appUser.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback>
                              <User className="h-4 w-4" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{appUser.name}</p>
                            {isCurrentUser(appUser.id) && (
                              <span className="text-xs text-muted-foreground">(You)</span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{appUser.email}</TableCell>
                      <TableCell>
                        <Badge variant={appUser.role === "manager" ? "default" : "secondary"}>
                          {appUser.role === "manager" ? (
                            <>
                              <Shield className="h-3 w-3 mr-1" />
                              Manager
                            </>
                          ) : (
                            <>
                              <User className="h-3 w-3 mr-1" />
                              Executive
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Select
                          value={appUser.role}
                          onValueChange={(value: "executive" | "manager") =>
                            updateRoleMutation.mutate({ id: appUser.id, role: value })
                          }
                          disabled={isCurrentUser(appUser.id) || updateRoleMutation.isPending}
                        >
                          <SelectTrigger className="w-[140px]" data-testid={`select-role-${appUser.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="executive">Executive</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg font-medium">No users found</p>
              <p className="text-sm">Users will appear here after they log in</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Role Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-md bg-muted/50">
              <div className="flex items-center gap-2 mb-3">
                <User className="h-5 w-5 text-primary" />
                <h4 className="font-medium">Executive</h4>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>Add and manage employee details</li>
                <li>Enter monthly attendance</li>
                <li>Submit attendance for approval</li>
                <li>View own dashboard statistics</li>
              </ul>
            </div>
            <div className="p-4 rounded-md bg-muted/50">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-5 w-5 text-primary" />
                <h4 className="font-medium">Manager</h4>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>Approve or reject salary slips</li>
                <li>Enter payment details</li>
                <li>Generate and download PDFs</li>
                <li>Send salary slips via email</li>
                <li>Manage user roles</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
