import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import ExecutiveDashboard from "@/pages/executive-dashboard";
import ManagerDashboard from "@/pages/manager-dashboard";
import EmployeesPage from "@/pages/employees";
import AttendancePage from "@/pages/attendance";
import ApprovalsPage from "@/pages/approvals";
import ApprovalHistoryPage from "@/pages/approval-history";
import SalarySlipsPage from "@/pages/salary-slips";
import UserManagementPage from "@/pages/users";
import type { AppUser } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

function Dashboard() {
  const { data: appUser, isLoading } = useQuery<AppUser>({
    queryKey: ["/api/app-user"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (appUser?.role === "manager") {
    return <ManagerDashboard />;
  }

  return <ExecutiveDashboard />;
}

function AuthenticatedRouter() {
  const { data: appUser } = useQuery<AppUser>({
    queryKey: ["/api/app-user"],
  });

  const isManager = appUser?.role === "manager";

  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/employees" component={EmployeesPage} />
      {!isManager && <Route path="/attendance" component={AttendancePage} />}
      {isManager && (
        <>
          <Route path="/approvals" component={ApprovalsPage} />
          <Route path="/approval-history" component={ApprovalHistoryPage} />
          <Route path="/salary-slips" component={SalarySlipsPage} />
          <Route path="/users" component={UserManagementPage} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 p-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto bg-muted/30">
            <AuthenticatedRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-md bg-primary mx-auto mb-4 flex items-center justify-center">
            <span className="text-primary-foreground font-semibold text-xl">PS</span>
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Landing />;
  }

  return <AuthenticatedLayout />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
