import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PaymentGate } from "@/components/payment/PaymentGate";
import { WalletBalanceDisplay } from "@/components/wallet/WalletBalanceDisplay";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PlayCircle, Brain, FileText, Zap, UserCircle2, Coins } from "lucide-react";
import { ScreeningTestUploadSection } from "./ScreeningTestUploadSection";

const StartScreeningSummary = ({
  onStart,
  loading,
}: {
  onStart: () => void;
  loading: boolean;
}) => (
  <section className="space-y-4">
    <p className="text-sm text-muted-foreground">
      Begin with a one-time screening test to understand where you stand across key SSB
      dimensions. Our mentors will manually review your responses and share personalised
      recommendations.
    </p>

    <div className="grid gap-3 text-xs text-muted-foreground sm:grid-cols-2">
      <div>
        <div className="text-[0.8rem] font-semibold text-foreground">
          What this test looks at
        </div>
        <ul className="mt-1 space-y-1">
          <li>Sentence writing, clarity and grammar</li>
          <li>Cognitive thinking and quick reasoning</li>
          <li>Analytical skills and pattern understanding</li>
          <li>Story writing, imagination and creativity</li>
        </ul>
      </div>
      <div>
        <div className="text-[0.8rem] font-semibold text-foreground">
          Why it matters before SSB
        </div>
        <ul className="mt-1 space-y-1">
          <li>Shows where you currently stand on key OLQs</li>
          <li>Helps you choose the right preparation track</li>
          <li>Gives a clear starting point instead of random practice</li>
        </ul>
      </div>
    </div>

    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="text-2xl font-bold">₹149</div>
        <div className="text-xs text-muted-foreground">One-time screening & feedback</div>
      </div>
      <Button
        size="lg"
        className="gradient-primary"
        onClick={onStart}
        disabled={loading}
      >
        Start Screening Test
      </Button>
    </div>
  </section>
);

const TestComponentsOverview = () => {
  const sections = [
    {
      title: "WAT (Word Association Test)",
      icon: Brain,
      items: [
        { label: "60 words", detail: "12 minutes" },
        { label: "Checks clarity", detail: "thoughts & expression" },
      ],
    },
    {
      title: "TAT (Thematic Apperception Test)",
      icon: FileText,
      items: [
        { label: "3 pictures", detail: "9 minutes total" },
        { label: "Story writing", detail: "imagination & OLQs" },
      ],
    },
    {
      title: "SRT (Situation Reaction Test)",
      icon: Zap,
      items: [
        { label: "10 SRTs", detail: "10 minutes" },
        { label: "Quick decisions", detail: "responses under time" },
      ],
    },
    {
      title: "Self & Interview Profile",
      icon: UserCircle2,
      items: [
        { label: "Self Description", detail: "12–15 minutes" },
        { label: "10–15 PI questions", detail: "about you & background" },
      ],
    },
  ];

  return (
    <section className="rounded-xl border bg-card/60 p-3 shadow-sm sm:p-4">
      <h3 className="text-[0.7rem] font-semibold tracking-[0.18em] text-muted-foreground">
        TEST COMPONENTS &amp; TIME REQUIRED
      </h3>
      <div className="mt-3 space-y-3">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <section.icon className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />
              <span>{section.title}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {section.items.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col justify-between rounded-lg border bg-muted/60 px-2.5 py-1.5 text-[0.7rem]"
                >
                  <span className="font-medium leading-tight text-foreground">{item.label}</span>
                  <span className="text-[0.65rem] text-muted-foreground">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const MinimalCandidateDashboard = () => {
  const { user, userFullName } = useAuth();
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentGate, setShowPaymentGate] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    const loadProfile = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (error) throw error;
        setUserProfile(data);
      } catch (error) {
        console.error("Error loading profile:", error);
        toast({
          title: "Error",
          description: "Unable to load your profile right now.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user?.id, toast]);

  const handleStartScreening = () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please log in to start your screening test.",
        variant: "destructive",
      });
      return;
    }

    setShowPaymentGate(true);
  };

  const handleAccessClassroom = () => {
    setShowPaymentGate(false);
    navigate("/dashboard/candidate/classroom");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {userFullName || user?.email || "Candidate"}
          </h1>
          <p className="text-muted-foreground">
            Start with your screening test. Your detailed progress and modules live inside the
            Classroom.
          </p>
        </div>
        <WalletBalanceDisplay />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-primary" />
            Start Screening Test
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <StartScreeningSummary onStart={handleStartScreening} loading={loading} />
            <TestComponentsOverview />
          </div>

          {showPaymentGate && userProfile && (
            <div className="mt-4 border-t pt-4">
              <PaymentGate
                freeTestsUsed={userProfile.free_tests_used || 0}
                isPremium={!!userProfile.is_premium}
                onUpgrade={handleAccessClassroom}
                onContinue={handleAccessClassroom}
                price={149}
                planLabel="Screening Test"
                billingPeriodLabel="one-time"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reuse the same upload → assign → evaluate system, but scoped to Screening Test */}
      <ScreeningTestUploadSection />
    </div>
  );
};

export default MinimalCandidateDashboard;
