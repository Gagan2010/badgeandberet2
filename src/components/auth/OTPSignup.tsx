import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { Mail, ArrowRight, Loader2, CheckCircle, Lock, Eye, EyeOff } from "lucide-react";

type Step = "email" | "verify" | "password" | "success";

interface OTPSignupProps {
  onPasswordStep?: (inProgress: boolean) => void;
}

const OTPSignup = ({ onPasswordStep }: OTPSignupProps) => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Notify parent when entering/exiting password step to prevent redirect
  useEffect(() => {
    onPasswordStep?.(step === "password");
  }, [step, onPasswordStep]);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      // Check if email already exists using secure RPC function
      const { data: emailExists, error: checkError } = await supabase
        .rpc("check_email_exists", { check_email: email.trim() });

      if (checkError) {
        console.error("Email check error:", checkError);
      }

      if (emailExists) {
        toast({
          title: "Email Already Registered",
          description: "This email is already associated with an account. Please sign in instead.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      toast({
        title: "OTP Sent",
        description: "Check your email for the verification code.",
      });
      setStep("verify");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send OTP",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6 || !fullName.trim()) return;

    setIsLoading(true);
    
    // IMPORTANT: Signal password step BEFORE verification to prevent redirect
    // This must happen before verifyOtp because Supabase will log in the user immediately
    onPasswordStep?.(true);
    
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp,
        type: "email",
      });

      if (error) {
        // Reset the flag if verification fails
        onPasswordStep?.(false);
        throw error;
      }

      // Update profile with full name
      if (data.user) {
        await supabase
          .from("profiles")
          .update({ full_name: fullName.trim() })
          .eq("user_id", data.user.id);
      }

      toast({
        title: "Email Verified",
        description: "Now set a password for your account.",
      });
      setStep("password");
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "Please make sure both passwords match.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      setStep("success");
      toast({
        title: "Welcome!",
        description: "Your account has been created successfully.",
      });

      // Redirect after brief delay
      setTimeout(() => {
        window.location.href = "/dashboard/candidate";
      }, 1500);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to set password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      toast({
        title: "OTP Resent",
        description: "A new code has been sent to your email.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to resend OTP",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "success") {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 py-8 animate-in fade-in">
        <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-green-500" />
        </div>
        <h2 className="text-xl font-semibold">Account Created!</h2>
        <p className="text-muted-foreground text-sm">Redirecting to dashboard...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto space-y-6">
      {step === "email" && (
        <form onSubmit={handleSendOTP} className="space-y-4 animate-in fade-in">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold">Get Started</h2>
            <p className="text-muted-foreground text-sm">
              Enter your email to receive a verification code
            </p>
          </div>

          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 h-12"
              required
              autoFocus
            />
          </div>

          <Button
            type="submit"
            className="w-full h-12"
            disabled={isLoading || !email.trim()}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </form>
      )}

      {step === "verify" && (
        <form onSubmit={handleVerifyOTP} className="space-y-5 animate-in fade-in slide-in-from-right-4">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold">Verify Email</h2>
            <p className="text-muted-foreground text-sm">
              Enter the 6-digit code sent to<br />
              <span className="font-medium text-foreground">{email}</span>
            </p>
          </div>

          <div className="flex justify-center">
            <InputOTP
              value={otp}
              onChange={setOtp}
              maxLength={6}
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

          <Input
            type="text"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-12"
            required
          />

          <Button
            type="submit"
            className="w-full h-12"
            disabled={isLoading || otp.length !== 6 || !fullName.trim()}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => setStep("email")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Change email
            </button>
            <button
              type="button"
              onClick={handleResendOTP}
              disabled={isLoading}
              className="text-primary hover:underline"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handleSetPassword} className="space-y-5 animate-in fade-in slide-in-from-right-4">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold">Set Password</h2>
            <p className="text-muted-foreground text-sm">
              Create a secure password for your account
            </p>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 h-12"
                required
                minLength={6}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10 h-12"
                required
                minLength={6}
              />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-12"
            disabled={isLoading || password.length < 6 || !confirmPassword}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Create Account"
            )}
          </Button>
        </form>
      )}
    </div>
  );
};

export default OTPSignup;
