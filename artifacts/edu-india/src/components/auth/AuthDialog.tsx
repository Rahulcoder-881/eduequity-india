import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth, type UserRole } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  Building,
  GraduationCap,
  Microscope,
  BookOpen,
  Sparkles,
} from "lucide-react";

export function AuthDialog() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalTab,
    login,
    register,
    loginAsDemo,
    isLoading,
  } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"login" | "register">(authModalTab);

  // Sync tab state when modal opens
  React.useEffect(() => {
    setActiveTab(authModalTab);
  }, [authModalTab]);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register form state
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerRole, setRegisterRole] = useState<UserRole>("advocate");
  const [registerOrg, setRegisterOrg] = useState("");
  const [registerError, setRegisterError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const result = await login(loginEmail, loginPassword);
    if (result.success) {
      toast({
        title: "Welcome back!",
        description: "You have signed in to EduEquity India successfully.",
      });
      setLoginEmail("");
      setLoginPassword("");
    } else {
      setLoginError(result.error || "Login failed.");
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);

    const result = await register({
      name: registerName,
      email: registerEmail,
      password: registerPassword,
      role: registerRole,
      organization: registerOrg || undefined,
    });

    if (result.success) {
      toast({
        title: "Account created!",
        description: "Welcome to EduEquity India. Your account is active.",
      });
      setRegisterName("");
      setRegisterEmail("");
      setRegisterPassword("");
      setRegisterOrg("");
    } else {
      setRegisterError(result.error || "Registration failed.");
    }
  };

  const handleDemoClick = async (type: "researcher" | "educator" | "student") => {
    setLoginError(null);
    const result = await loginAsDemo(type);
    if (result.success) {
      toast({
        title: "Signed in with Demo Account",
        description: `Welcome! You are exploring as a ${type}.`,
      });
    } else {
      setLoginError(result.error || "Demo sign-in is unavailable.");
    }
  };

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-border/80 shadow-2xl">
        {/* Header Banner */}
        <div className="bg-primary text-primary-foreground px-6 py-5 border-b border-primary-border/20">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-serif font-bold text-lg text-primary-foreground tracking-tight">
              EduEquity<span className="text-secondary">India</span>
            </span>
            <Badge variant="outline" className="text-xs border-primary-foreground/30 text-primary-foreground font-mono">
              Portal
            </Badge>
          </div>
          <DialogTitle className="text-base font-semibold text-primary-foreground/90">
            Sign In or Create an Account
          </DialogTitle>
          <DialogDescription className="text-xs text-primary-foreground/75 mt-0.5">
            Access demographic equity bookmarks, intervention downloads, and state data exports.
          </DialogDescription>
        </div>

        {/* Tab Controls */}
        <div className="p-6 pt-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "login" | "register")} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 bg-muted/70">
              <TabsTrigger value="login" className="flex items-center gap-1.5 text-xs font-medium">
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </TabsTrigger>
              <TabsTrigger value="register" className="flex items-center gap-1.5 text-xs font-medium">
                <UserPlus className="w-3.5 h-3.5" /> Register
              </TabsTrigger>
            </TabsList>

            {/* TAB: SIGN IN */}
            <TabsContent value="login" className="space-y-4 focus-visible:outline-none">
              {loginError && (
                <div className="p-3 text-xs bg-destructive/10 border border-destructive/30 text-destructive rounded-lg font-medium">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-xs font-medium text-foreground">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="e.g. researcher@eduequity.org"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      className="pl-9 text-sm h-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password" className="text-xs font-medium text-foreground">
                      Password
                    </Label>
                    <span className="text-[11px] text-muted-foreground">min 6 chars</span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      className="pl-9 text-sm h-9"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold h-9 text-sm mt-1"
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              {/* Instant Demo Accounts */}
              <div className="pt-3 border-t border-border/60">
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-secondary" />
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Instant Demo Profiles
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDemoClick("researcher")}
                    className="p-2 text-left rounded-lg border border-border/80 bg-muted/40 hover:bg-muted hover:border-primary/40 transition-all text-xs group"
                  >
                    <div className="flex items-center gap-1 text-primary font-semibold group-hover:text-primary">
                      <Microscope className="w-3.5 h-3.5 shrink-0" />
                      <span>Policy</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">Dr. A. Roy</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick("educator")}
                    className="p-2 text-left rounded-lg border border-border/80 bg-muted/40 hover:bg-muted hover:border-primary/40 transition-all text-xs group"
                  >
                    <div className="flex items-center gap-1 text-primary font-semibold group-hover:text-primary">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Educator</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">Prof. Kumar</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoClick("student")}
                    className="p-2 text-left rounded-lg border border-border/80 bg-muted/40 hover:bg-muted hover:border-primary/40 transition-all text-xs group"
                  >
                    <div className="flex items-center gap-1 text-primary font-semibold group-hover:text-primary">
                      <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                      <span>Student</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">Priya S.</p>
                  </button>
                </div>
              </div>
            </TabsContent>

            {/* TAB: REGISTER */}
            <TabsContent value="register" className="space-y-3.5 focus-visible:outline-none">
              {registerError && (
                <div className="p-3 text-xs bg-destructive/10 border border-destructive/30 text-destructive rounded-lg font-medium">
                  {registerError}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                <div className="space-y-1">
                  <Label htmlFor="reg-name" className="text-xs font-medium text-foreground">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                    <Input
                      id="reg-name"
                      autoComplete="name"
                      placeholder="e.g. Rahul Sharma"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      required
                      className="pl-9 text-sm h-9"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="reg-email" className="text-xs font-medium text-foreground">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@domain.org"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      required
                      className="pl-9 text-sm h-9"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="reg-role" className="text-xs font-medium text-foreground">
                      Primary Role
                    </Label>
                    <select
                      id="reg-role"
                      value={registerRole}
                      onChange={(e) => setRegisterRole(e.target.value as UserRole)}
                      className="w-full h-9 px-2 text-xs rounded-md border border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="student">Student / Aspirant</option>
                      <option value="educator">School / College Educator</option>
                      <option value="researcher">Policy Analyst / Researcher</option>
                      <option value="donor">Donation Partner</option>
                      <option value="advocate">Civic Advocate / Citizen</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="reg-password" className="text-xs font-medium text-foreground">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                      <Input
                        id="reg-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        placeholder="8+ chars (letter + #)"
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        required
                        className="pl-9 text-sm h-9"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="reg-org" className="text-xs font-medium text-foreground">
                    Institution / Organization <span className="text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5 pointer-events-none" />
                    <Input
                      id="reg-org"
                      autoComplete="organization"
                      placeholder="e.g. Delhi University / NGO Name"
                      value={registerOrg}
                      onChange={(e) => setRegisterOrg(e.target.value)}
                      className="pl-9 text-sm h-9"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 font-semibold h-9 text-sm mt-2"
                >
                  {isLoading ? "Creating Account..." : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
