import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Shield, Mail, Users } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-semibold text-lg">PS</span>
            </div>
            <h1 className="font-semibold text-xl">PaySlip Pro</h1>
          </div>
          <Button asChild data-testid="button-login">
            <a href="/api/login">Login with Replit</a>
          </Button>
        </div>
      </header>

      <main>
        <section className="py-20 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold tracking-tight mb-4">
              Streamlined Payroll Management
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Generate, approve, and distribute salary slips with ease. A complete solution for your people team.
            </p>
            <Button size="lg" asChild data-testid="button-get-started">
              <a href="/api/login">Get Started</a>
            </Button>
          </div>
        </section>

        <section className="py-16 px-6 bg-muted/30">
          <div className="max-w-6xl mx-auto">
            <h3 className="text-2xl font-semibold text-center mb-12">Key Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-2">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Employee Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Add and manage employee details including bank accounts, PF, and ESI information.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-2">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Salary Slip Generation</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Auto-generate detailed PDF salary slips with all earnings and deductions.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-2">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Approval Workflow</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Two-level approval system with executive entry and manager approval.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-2">
                    <Mail className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">Email Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Send salary slips directly to employees via email after approval.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="text-2xl font-semibold mb-4">Ready to streamline your payroll?</h3>
            <p className="text-muted-foreground mb-6">
              Join companies that trust PaySlip Pro for their salary management needs.
            </p>
            <Button size="lg" asChild>
              <a href="/api/login">Start Now</a>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          <p>PaySlip Pro - Salary Slip Management System</p>
        </div>
      </footer>
    </div>
  );
}
