import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FileText, Shield, Mail, Users, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

export default function Landing() {
  const [showLogin, setShowLogin] = useState(false);
  const [step, setStep] = useState<"email" | "otp" | "password">("email");
  const [role, setRole] = useState<"executive" | "manager">("executive");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();

  const handleContinue = async () => {
    if (!email) {
      toast({ title: "Error", description: "Please enter your email", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const checkRes = await fetch("/api/auth/check-login-method", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const checkData = await checkRes.json();

      if (checkData.userExists && checkData.role && checkData.role !== role) {
        toast({ 
          title: "Role Mismatch", 
          description: `This email is registered as ${checkData.role}. Please select the correct role.`,
          variant: "destructive" 
        });
        setIsLoading(false);
        return;
      }

      if (checkData.usePassword) {
        setStep("password");
        setIsLoading(false);
        return;
      }

      await handleRequestOTP();
    } catch (error) {
      toast({ title: "Error", description: "Failed to check login method", variant: "destructive" });
      setIsLoading(false);
    }
  };

  const handleRequestOTP = async () => {
    if (!email) {
      toast({ title: "Error", description: "Please enter your email", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        toast({ title: "Error", description: data.message, variant: "destructive" });
        return;
      }

      setSessionId(data.sessionId);
      setStep("otp");
      toast({ title: "OTP Sent", description: `Check your email at ${email}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to send OTP", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    if (!password) {
      toast({ title: "Error", description: "Please enter your password", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/password-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        toast({ title: "Error", description: data.message, variant: "destructive" });
        return;
      }

      login(data.token, data.user);
      toast({ title: "Welcome!", description: `Logged in as ${data.user.name}` });
      window.location.reload();
    } catch (error) {
      toast({ title: "Error", description: "Failed to login", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      toast({ title: "Error", description: "Please enter the 6-digit OTP", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, otp, role }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        toast({ title: "Error", description: data.message, variant: "destructive" });
        return;
      }

      login(data.token, data.user);
      toast({ title: "Welcome!", description: `Logged in as ${data.user.name}` });
      window.location.reload();
    } catch (error) {
      toast({ title: "Error", description: "Failed to verify OTP", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const resetLogin = () => {
    setStep("email");
    setEmail("");
    setOtp("");
    setPassword("");
    setSessionId("");
  };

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
          <Button onClick={() => setShowLogin(true)} data-testid="button-login">
            Login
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
            <Button size="lg" onClick={() => setShowLogin(true)} data-testid="button-get-started">
              Get Started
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
            <Button size="lg" onClick={() => setShowLogin(true)}>
              Start Now
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          <p>PaySlip Pro - Salary Slip Management System</p>
        </div>
      </footer>

      <Dialog open={showLogin} onOpenChange={(open) => { setShowLogin(open); if (!open) resetLogin(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {step === "email" ? "Login to PaySlip Pro" : step === "password" ? "Enter Password" : "Enter OTP"}
            </DialogTitle>
            <DialogDescription>
              {step === "email" 
                ? "Select your role and enter your email to continue."
                : step === "password"
                ? `Enter your password for ${email}`
                : `We've sent a 6-digit code to ${email}`
              }
            </DialogDescription>
          </DialogHeader>

          {step === "email" ? (
            <div className="space-y-6">
              <div className="space-y-3">
                <Label>Select your role</Label>
                <RadioGroup value={role} onValueChange={(v) => setRole(v as "executive" | "manager")} className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="executive" id="executive" data-testid="radio-executive" />
                    <Label htmlFor="executive" className="font-normal cursor-pointer">Executive</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="manager" id="manager" data-testid="radio-manager" />
                    <Label htmlFor="manager" className="font-normal cursor-pointer">Manager</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-email"
                />
              </div>

              <Button 
                className="w-full" 
                onClick={handleContinue} 
                disabled={isLoading}
                data-testid="button-continue"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Continue
              </Button>
            </div>
          ) : step === "password" ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handlePasswordLogin()}
                  data-testid="input-password"
                />
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={resetLogin}>
                  Back
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={handlePasswordLogin} 
                  disabled={isLoading || !password}
                  data-testid="button-login-password"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Login
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={otp}
                  onChange={(value) => setOtp(value)}
                  data-testid="input-otp"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={resetLogin}>
                  Back
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={handleVerifyOTP} 
                  disabled={isLoading || otp.length !== 6}
                  data-testid="button-verify-otp"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Verify
                </Button>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                Didn't receive the code?{" "}
                <button 
                  className="text-primary hover:underline" 
                  onClick={handleRequestOTP}
                  disabled={isLoading}
                >
                  Resend
                </button>
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
