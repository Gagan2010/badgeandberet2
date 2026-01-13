import { useState, useEffect } from "react";
import { ArrowLeft, Award, Eye, EyeOff, Loader2, Mail, Lock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import OTPSignup from "./OTPSignup";
interface AuthPageProps {
  role: "candidate" | "teacher" | "admin";
}
type ResetStep = "email" | "otp" | "newPassword" | "success";
const AuthPage = ({
  role
}: AuthPageProps) => {
  const navigate = useNavigate();
  const {
    toast
  } = useToast();
  const {
    signIn,
    signInWithGoogle,
    user,
    userRole,
    loading
  } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  // Reset password states
  const [resetStep, setResetStep] = useState<ResetStep>("email");
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  useEffect(() => {
    // Don't redirect if user is in the middle of setting their password
    if (isSettingPassword || showForgotPassword && resetStep === "newPassword") return;
    if (!loading && user) {
      if (role === "candidate") {
        navigate("/dashboard/candidate");
      } else if (userRole) {
        navigate(`/dashboard/${userRole}`);
      }
    }
  }, [user, userRole, loading, navigate, role, isSettingPassword, showForgotPassword, resetStep]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const {
        error
      } = await signIn(formData.email, formData.password);
      if (error) {
        alert(error.message || "Login failed");
      }
    } catch (error) {
      console.error("Auth error:", error);
    } finally {
      setIsLoading(false);
    }
  };
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };
  const handleSendResetOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive"
      });
      return;
    }
    setIsLoading(true);
    try {
      const {
        error
      } = await supabase.auth.signInWithOtp({
        email: formData.email.trim(),
        options: {
          shouldCreateUser: false
        }
      });
      if (error) throw error;
      setResetStep("otp");
      toast({
        title: "OTP Sent",
        description: "Check your email for the verification code."
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send OTP. Make sure the email is registered.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleVerifyResetOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetOtp.length !== 6) return;
    setIsLoading(true);
    setIsSettingPassword(true);
    try {
      const {
        error
      } = await supabase.auth.verifyOtp({
        email: formData.email.trim(),
        token: resetOtp,
        type: "email"
      });
      if (error) {
        setIsSettingPassword(false);
        throw error;
      }
      setResetStep("newPassword");
      toast({
        title: "Email Verified",
        description: "Now set your new password."
      });
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid OTP. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters.",
        variant: "destructive"
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "Please make sure both passwords match.",
        variant: "destructive"
      });
      return;
    }
    setIsLoading(true);
    try {
      const {
        error
      } = await supabase.auth.updateUser({
        password: newPassword
      });
      if (error) throw error;
      setResetStep("success");
      toast({
        title: "Password Updated",
        description: "Your password has been successfully changed."
      });

      // Sign out and redirect to login after brief delay
      setTimeout(async () => {
        await supabase.auth.signOut();
        setShowForgotPassword(false);
        setResetStep("email");
        setResetOtp("");
        setNewPassword("");
        setConfirmNewPassword("");
        setIsSettingPassword(false);
      }, 2000);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update password",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleResendResetOTP = async () => {
    setIsLoading(true);
    try {
      const {
        error
      } = await supabase.auth.signInWithOtp({
        email: formData.email.trim(),
        options: {
          shouldCreateUser: false
        }
      });
      if (error) throw error;
      toast({
        title: "OTP Resent",
        description: "A new code has been sent to your email."
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to resend OTP",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const resetForgotPasswordFlow = () => {
    setShowForgotPassword(false);
    setResetStep("email");
    setResetOtp("");
    setNewPassword("");
    setConfirmNewPassword("");
    setIsSettingPassword(false);
  };
  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const {
        error
      } = await signInWithGoogle();
      if (error) {
        alert(error.message || "Google sign-in failed");
      }
    } catch (error) {
      console.error("Google sign-in error:", error);
    } finally {
      setIsLoading(false);
    }
  };
  const getRoleConfig = () => {
    switch (role) {
      case "candidate":
        return {
          title: "Login",
          subtitle: "Access your SSB preparation dashboard",
          color: "bg-ssb-blue"
        };
      case "teacher":
        return {
          title: "Teacher Portal",
          subtitle: "Evaluate and guide SSB aspirants",
          color: "bg-ssb-navy"
        };
      case "admin":
        return {
          title: "Admin Portal",
          subtitle: "Manage platform and monitor performance",
          color: "bg-pending"
        };
    }
  };
  const config = getRoleConfig();

  // For candidates, show minimal OTP signup flow
  if (role === "candidate" && !isLogin) {
    return <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          

          <Card className="shadow-elevated border-0 bg-card/95 backdrop-blur-sm">
            <CardContent className="pt-8 pb-6">
              <OTPSignup onPasswordStep={setIsSettingPassword} />

              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground">Already have an account?</p>
                <Button variant="link" onClick={() => setIsLogin(true)} className="text-primary hover:text-primary/80">
                  Sign In
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>;
  }
  return <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-elevated border-0 bg-card/95 backdrop-blur-sm">
          <CardHeader className="text-center">
            <div className={`mx-auto w-12 h-12 rounded-full ${config.color} flex items-center justify-center mb-4`}>
              <Award className="h-6 w-6 text-white" />
            </div>
            <CardTitle className="text-2xl">{config.title}</CardTitle>
            <p className="text-muted-foreground">{config.subtitle}</p>
          </CardHeader>

          <CardContent>
            {showForgotPassword ? <div className="space-y-4 animate-in fade-in">
                {resetStep === "success" ? <div className="text-center space-y-4 py-4">
                    <div className="mx-auto w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Password Updated!</h3>
                      <p className="text-sm text-muted-foreground mt-1">Redirecting to sign in...</p>
                    </div>
                  </div> : resetStep === "newPassword" ? <form onSubmit={handleSetNewPassword} className="space-y-4">
                    <div className="text-center space-y-2 mb-4">
                      <h3 className="text-lg font-semibold">Set New Password</h3>
                      <p className="text-sm text-muted-foreground">Create a secure password for your account</p>
                    </div>

                    <div className="space-y-4">
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type={showPassword ? "text" : "password"} placeholder="New password (min 6 characters)" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="pl-10 pr-10 h-12" required minLength={6} autoFocus />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type={showPassword ? "text" : "password"} placeholder="Confirm new password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} className="pl-10 h-12" required minLength={6} />
                      </div>
                    </div>

                    <Button type="submit" className="w-full h-12 gradient-primary text-primary-foreground" disabled={isLoading || newPassword.length < 6 || !confirmNewPassword}>
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Password"}
                    </Button>
                  </form> : resetStep === "otp" ? <form onSubmit={handleVerifyResetOTP} className="space-y-5">
                    <div className="text-center space-y-2">
                      <h3 className="text-lg font-semibold">Verify Email</h3>
                      <p className="text-sm text-muted-foreground">
                        Enter the 6-digit code sent to
                        <br />
                        <span className="font-medium text-foreground">{formData.email}</span>
                      </p>
                    </div>

                    <div className="flex justify-center">
                      <InputOTP value={resetOtp} onChange={setResetOtp} maxLength={6}>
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

                    <Button type="submit" className="w-full h-12 gradient-primary text-primary-foreground" disabled={isLoading || resetOtp.length !== 6}>
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Continue"}
                    </Button>

                    <div className="flex items-center justify-between text-sm">
                      <button type="button" onClick={() => setResetStep("email")} className="text-muted-foreground hover:text-foreground transition-colors">
                        Change email
                      </button>
                      <button type="button" onClick={handleResendResetOTP} disabled={isLoading} className="text-primary hover:underline">
                        Resend code
                      </button>
                    </div>
                  </form> : <form onSubmit={handleSendResetOTP} className="space-y-4">
                    <div className="text-center space-y-2 mb-4">
                      <h3 className="text-lg font-semibold">Reset Password</h3>
                      <p className="text-sm text-muted-foreground">Enter your email to receive a verification code</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reset-email">Email</Label>
                      <Input id="reset-email" type="email" value={formData.email} onChange={e => handleInputChange("email", e.target.value)} placeholder="you@example.com" required autoFocus />
                    </div>

                    <Button type="submit" className="w-full gradient-primary text-primary-foreground" disabled={isLoading}>
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send OTP"}
                    </Button>

                    <Button type="button" variant="ghost" onClick={resetForgotPasswordFlow} className="w-full">
                      Back to Sign In
                    </Button>
                  </form>}
              </div> : <>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={formData.email} onChange={e => handleInputChange("email", e.target.value)} required />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button type="button" onClick={() => setShowForgotPassword(true)} className="text-xs text-primary hover:underline">
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input id="password" type={showPassword ? "text" : "password"} value={formData.password} onChange={e => handleInputChange("password", e.target.value)} required />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full gradient-primary text-primary-foreground" disabled={isLoading}>
                    {isLoading ? "Please wait..." : "Sign In"}
                  </Button>
                </form>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                  </div>
                </div>

                <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading}>
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Sign in with Google
                </Button>

                {role === "candidate" && <div className="mt-6 text-center">
                    <p className="text-sm text-muted-foreground">Don't have an account?</p>
                    <Button variant="link" onClick={() => setIsLogin(false)} className="text-primary hover:text-primary/80">
                      Create Account
                    </Button>
                  </div>}

                {(role === "teacher" || role === "admin") && <div className="mt-6 text-center">
                    <p className="text-sm text-muted-foreground">Contact admin for account creation.</p>
                  </div>}
              </>}
          </CardContent>
        </Card>
      </div>
    </div>;
};
export default AuthPage;