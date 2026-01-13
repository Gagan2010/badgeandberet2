import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { Shield, Target, Flame, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface WelcomeOnboardingDialogProps {
  userId: string;
  userName?: string;
}

const WelcomeOnboardingDialog = ({ userId, userName }: WelcomeOnboardingDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const isMobile = useIsMobile();
  const STORAGE_KEY = `welcome_shown_${userId}`;

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem(STORAGE_KEY);
    if (!hasSeenWelcome) {
      // Small delay to let the dashboard load first
      const timer = setTimeout(() => setIsOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, [userId]);

  const handleComplete = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setIsOpen(false);
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const content = (
    <div className="flex flex-col items-center text-center p-4 md:p-6 space-y-6">
      {/* Progress dots */}
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              "h-2 rounded-full transition-all duration-300",
              i === step ? "w-8 bg-primary" : "w-2 bg-muted-foreground/30"
            )}
          />
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="mx-auto w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <Shield className="w-8 h-8 md:w-10 md:h-10 text-primary-foreground" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            Welcome, Future Officer.
          </h2>
          <p className="text-muted-foreground leading-relaxed max-w-md">
            You've taken the first step that most only dream about. The path to wearing those stars isn't easy—but neither are you.
          </p>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="mx-auto w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <Target className="w-8 h-8 md:w-10 md:h-10 text-white" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            Be Real. Be You.
          </h2>
          <p className="text-muted-foreground leading-relaxed max-w-md">
            SSB isn't about being perfect. The assessors aren't looking for rehearsed answers—they're looking for <strong className="text-foreground">your</strong> clarity, decisiveness, and ability to lead when others hesitate.
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="mx-auto w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
            <Flame className="w-8 h-8 md:w-10 md:h-10 text-white" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            Show Up. Every Day.
          </h2>
          <p className="text-muted-foreground leading-relaxed max-w-md">
            Even 15 minutes of focused practice beats hours of passive reading. Your competition isn't other candidates—it's the version of you that gives up too soon.
          </p>
          <div className="pt-2 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20">
            <p className="text-sm font-medium text-primary">
              "The uniform is waiting. Are you ready to earn it?"
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-2 w-full max-w-xs">
        {step > 0 && (
          <Button
            variant="outline"
            onClick={() => setStep(step - 1)}
            className="flex-1"
          >
            Back
          </Button>
        )}
        <Button
          onClick={handleNext}
          className={cn(
            "flex-1 gap-2 group",
            step === 0 && "w-full"
          )}
        >
          {step === 2 ? "Let's Begin" : "Continue"}
          <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </div>

      {step === 0 && (
        <button
          onClick={handleComplete}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip intro
        </button>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerContent className="pb-8">
          {content}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md border-primary/20">
        {content}
      </DialogContent>
    </Dialog>
  );
};

export default WelcomeOnboardingDialog;
