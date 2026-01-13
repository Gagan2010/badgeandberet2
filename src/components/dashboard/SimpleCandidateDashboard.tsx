import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { User, Target, Calendar as CalendarIcon, MapPin, BookOpen, TrendingUp, Shield, AlertTriangle, CheckCircle, Clock, Flame, Brain, BarChart3, PenLine, Plus, Zap, Star, Trophy, ChevronRight, Sparkles, Trash2, Anchor, Plane, FileText, ArrowUpRight, Activity, Rocket, Award } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { format, differenceInDays, differenceInHours, isAfter, startOfWeek, endOfWeek } from "date-fns";
import { cn } from "@/lib/utils";
import WelcomeOnboardingDialog from "./WelcomeOnboardingDialog";

interface Journal {
  id: string;
  title: string | null;
  content: string;
  mood: string | null;
  created_at: string;
}

interface SSBEntry {
  id: string;
  date: string;
  location: string;
  force: "army" | "navy" | "airforce" | "coastguard";
}

const forceConfig = {
  army: {
    label: "Army",
    color: "bg-emerald-500",
    textColor: "text-emerald-600",
    icon: Shield
  },
  navy: {
    label: "Navy",
    color: "bg-blue-500",
    textColor: "text-blue-600",
    icon: Anchor
  },
  airforce: {
    label: "Air Force",
    color: "bg-sky-500",
    textColor: "text-sky-600",
    icon: Plane
  },
  coastguard: {
    label: "Coast Guard",
    color: "bg-orange-500",
    textColor: "text-orange-600",
    icon: Anchor
  }
};

const motivationalQuotes = [
  { quote: "An officer is not made, he is born. Train to unleash the officer within you.", author: "SSB Wisdom" },
  { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { quote: "Your attitude, not your aptitude, will determine your altitude.", author: "Zig Ziglar" },
  { quote: "The harder the battle, the sweeter the victory.", author: "Les Brown" },
  { quote: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
  { quote: "A leader is one who knows the way, goes the way, and shows the way.", author: "John C. Maxwell" }
];

// Floating particles component - reduced on mobile for performance
const FloatingParticles = ({ isMobile }: { isMobile: boolean }) => {
  const particles = useMemo(() => {
    const count = isMobile ? 8 : 20; // Fewer particles on mobile
    return [...Array(count)].map((_, i) => ({
      id: i,
      width: Math.random() * 8 + 4,
      left: Math.random() * 100,
      top: Math.random() * 100,
      hue: Math.random() * 60 + 200,
      delay: Math.random() * 5,
      duration: Math.random() * 10 + 10,
    }));
  }, [isMobile]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full opacity-20 animate-float"
          style={{
            width: p.width + 'px',
            height: p.width + 'px',
            left: p.left + '%',
            top: p.top + '%',
            background: `hsl(${p.hue}, 70%, 60%)`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
};

// Animated stat card - optimized for mobile
const AnimatedStatCard = ({ 
  icon: Icon, 
  value, 
  label, 
  gradient, 
  delay = 0,
  onClick,
  children,
  isMobile = false
}: { 
  icon: any; 
  value: string | number; 
  label: string; 
  gradient: string;
  delay?: number;
  onClick?: () => void;
  children?: React.ReactNode;
  isMobile?: boolean;
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), isMobile ? 0 : delay);
    return () => clearTimeout(timer);
  }, [delay, isMobile]);

  useEffect(() => {
    if (isVisible && typeof value === 'number') {
      if (isMobile) {
        // Skip animation on mobile for performance
        setCount(value);
        return;
      }
      const duration = 1000;
      const steps = 30;
      const increment = value / steps;
      let current = 0;
      const timer = setInterval(() => {
        current += increment;
        if (current >= value) {
          setCount(value);
          clearInterval(timer);
        } else {
          setCount(Math.floor(current));
        }
      }, duration / steps);
      return () => clearInterval(timer);
    }
  }, [isVisible, value, isMobile]);

  return (
    <div 
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-xl md:rounded-2xl p-3 md:p-5 transition-all duration-300 cursor-pointer active:scale-[0.98]",
        "md:hover:scale-[1.02] md:hover:shadow-2xl md:hover:shadow-primary/10",
        "border border-border/50 bg-card/80 backdrop-blur-sm",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      )}
    >
      <div className={cn("absolute inset-0 opacity-10 transition-opacity md:group-hover:opacity-20", gradient)} />
      <div className="hidden md:block absolute -right-4 -top-4 h-24 w-24 rounded-full bg-gradient-to-br from-primary/20 to-transparent blur-2xl transition-all group-hover:scale-150" />
      
      <div className="relative">
        <div className="flex items-center justify-between mb-2 md:mb-3">
          <div className={cn("h-10 w-10 md:h-12 md:w-12 rounded-lg md:rounded-xl flex items-center justify-center transition-all duration-300 md:group-hover:scale-110 md:group-hover:rotate-3", gradient)}>
            <Icon className="h-5 w-5 md:h-6 md:w-6 text-white" />
          </div>
          <div className="md:hidden">{children}</div>
        </div>
        <p className="text-2xl md:text-3xl font-bold text-foreground tabular-nums tracking-tight">
          {typeof value === 'number' ? count : value}
        </p>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5 md:mt-1 line-clamp-1">{label}</p>
        <div className="hidden md:block">{children}</div>
      </div>
    </div>
  );
};

// Interactive progress ring
const ProgressRing = ({ progress, size = 80, strokeWidth = 8 }: { progress: number; size?: number; strokeWidth?: number }) => {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (animatedProgress / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedProgress(progress), 300);
    return () => clearTimeout(timer);
  }, [progress]);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          className="text-muted/30"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className="text-primary transition-all duration-1000 ease-out"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold text-foreground">{Math.round(animatedProgress)}%</span>
      </div>
    </div>
  );
};

// Greeting based on time
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return { text: "Good Morning", emoji: "☀️" };
  if (hour < 17) return { text: "Good Afternoon", emoji: "🌤️" };
  return { text: "Good Evening", emoji: "🌙" };
};

const SimpleCandidateDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userTests, setUserTests] = useState<any[]>([]);
  const [journals, setJournals] = useState<Journal[]>([]);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [isSSBDialogOpen, setIsSSBDialogOpen] = useState(false);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [newJournal, setNewJournal] = useState({ title: "", content: "", mood: "" });
  const [submitting, setSubmitting] = useState(false);
  const [ssbEntries, setSSBEntries] = useState<SSBEntry[]>([]);
  const [newSSBDate, setNewSSBDate] = useState<Date | undefined>(undefined);
  const [newSSBLocation, setNewSSBLocation] = useState("");
  const [newSSBForce, setNewSSBForce] = useState<SSBEntry["force"]>("army");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [weeklyGoal, setWeeklyGoal] = useState(5);
  const [dailyQuote] = useState(() => motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
  const [piqCompletion, setPiqCompletion] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const greeting = getGreeting();
  const isMobile = useIsMobile();

  useEffect(() => {
    if (user) {
      loadPIQCompletion();
    }
  }, [user]);

  const loadPIQCompletion = () => {
    const saved = localStorage.getItem(`piq_data_${user?.id}`);
    if (saved) {
      const data = JSON.parse(saved);
      const fields = Object.values(data);
      const filledFields = fields.filter((f: any) => f && String(f).trim() !== "").length;
      setPiqCompletion(Math.round(filledFields / fields.length * 100));
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserProfile();
      fetchUserTests();
      fetchJournals();
      loadLocalData();
    }
  }, [user]);

  const loadLocalData = () => {
    const savedSSBs = localStorage.getItem(`ssb_entries_${user?.id}`);
    const savedGoal = localStorage.getItem(`weekly_goal_${user?.id}`);
    if (savedSSBs) setSSBEntries(JSON.parse(savedSSBs));
    if (savedGoal) setWeeklyGoal(parseInt(savedGoal));
  };

  const addSSBEntry = () => {
    if (!newSSBDate || !newSSBLocation) {
      toast({ title: "Error", description: "Please fill all fields", variant: "destructive" });
      return;
    }
    const newEntry: SSBEntry = {
      id: Date.now().toString(),
      date: format(newSSBDate, "yyyy-MM-dd"),
      location: newSSBLocation,
      force: newSSBForce
    };
    const updated = [...ssbEntries, newEntry].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setSSBEntries(updated);
    localStorage.setItem(`ssb_entries_${user?.id}`, JSON.stringify(updated));
    setNewSSBDate(undefined);
    setNewSSBLocation("");
    setNewSSBForce("army");
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2000);
    toast({ title: "🎯 SSB Added!", description: `${forceConfig[newSSBForce].label} SSB scheduled` });
  };

  const removeSSBEntry = (id: string) => {
    const updated = ssbEntries.filter(e => e.id !== id);
    setSSBEntries(updated);
    localStorage.setItem(`ssb_entries_${user?.id}`, JSON.stringify(updated));
    toast({ title: "SSB Removed" });
  };

  const saveGoal = () => {
    localStorage.setItem(`weekly_goal_${user?.id}`, weeklyGoal.toString());
    toast({ title: "🎯 Goal Updated!", description: `Target: ${weeklyGoal} tests per week` });
    setIsGoalDialogOpen(false);
  };

  const fetchUserProfile = async () => {
    try {
      const { data } = await supabase.from("profiles").select("*").eq("user_id", user?.id).single();
      setUserProfile(data);
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const fetchUserTests = async () => {
    try {
      const { data } = await supabase.from("tests").select(`*, test_categories(*), evaluations(*)`).eq("candidate_id", user?.id);
      setUserTests(data || []);
    } catch (error) {
      console.error("Error fetching tests:", error);
    }
  };

  const fetchJournals = async () => {
    try {
      const { data, error } = await supabase.from("journals").select("*").eq("user_id", user?.id).order("created_at", { ascending: false });
      if (error) throw error;
      setJournals(data || []);
    } catch (error) {
      console.error("Error fetching journals:", error);
    }
  };

  const handleAddJournal = async () => {
    if (!newJournal.content.trim()) {
      toast({ title: "Error", description: "Please write something", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("journals").insert({
        user_id: user?.id,
        title: newJournal.title || null,
        content: newJournal.content,
        mood: newJournal.mood || null
      });
      if (error) throw error;
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2000);
      toast({ title: "✨ Journal Saved!", description: "Keep up the great work!" });
      setNewJournal({ title: "", content: "", mood: "" });
      setIsJournalOpen(false);
      fetchJournals();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate stats
  const stats = {
    totalAttempts: userTests.length,
    evaluated: userTests.filter(t => t.status === "evaluated").length,
    pending: userTests.filter(t => t.status === "submitted").length,
    avgScore: userTests.length > 0 ? Math.round(userTests.filter(t => t.evaluations?.[0]?.score).reduce((acc, t) => acc + (t.evaluations?.[0]?.score || 0), 0) / Math.max(userTests.filter(t => t.evaluations?.[0]?.score).length, 1)) : 0
  };

  // Calculate weekly progress
  const weekStart = startOfWeek(new Date());
  const weekEnd = endOfWeek(new Date());
  const thisWeekTests = userTests.filter(t => {
    const testDate = new Date(t.created_at);
    return testDate >= weekStart && testDate <= weekEnd;
  });
  const weeklyProgress = Math.min(thisWeekTests.length / weeklyGoal * 100, 100);

  // Get nearest upcoming SSB
  const upcomingSSBs = ssbEntries.filter(e => isAfter(new Date(e.date), new Date())).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const nearestSSB = upcomingSSBs[0];
  const nearestSSBDate = nearestSSB ? new Date(nearestSSB.date) : null;
  const daysLeft = nearestSSBDate ? differenceInDays(nearestSSBDate, new Date()) : null;

  // Calculate streak
  const calculateStreak = () => {
    if (journals.length === 0) return 0;
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() - i);
      const hasEntry = journals.some(j => {
        const journalDate = new Date(j.created_at);
        journalDate.setHours(0, 0, 0, 0);
        return journalDate.getTime() === checkDate.getTime();
      });
      if (hasEntry) streak++;
      else if (i > 0) break;
    }
    return streak;
  };
  const streak = calculateStreak();
  const moodOptions = ["😊 Great", "😐 Okay", "😔 Low", "💪 Motivated", "😰 Anxious"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 p-3 md:p-6 space-y-4 md:space-y-6 relative overflow-hidden">
      {/* Welcome Onboarding Dialog for first-time users */}
      {user && <WelcomeOnboardingDialog userId={user.id} userName={userProfile?.full_name} />}
      
      {/* Animated Background */}
      <FloatingParticles isMobile={isMobile} />
      
      {/* Confetti effect - reduced on mobile */}
      {showConfetti && !isMobile && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute animate-confetti"
              style={{
                left: Math.random() * 100 + '%',
                top: '-20px',
                width: '10px',
                height: '10px',
                background: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'][Math.floor(Math.random() * 6)],
                borderRadius: Math.random() > 0.5 ? '50%' : '2px',
                animationDelay: `${Math.random() * 0.5}s`,
                transform: `rotate(${Math.random() * 360}deg)`,
              }}
            />
          ))}
        </div>
      )}

      {/* Hero Welcome Section - Compact on mobile */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-accent/10 border border-primary/20 p-4 md:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        {!isMobile && (
          <>
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse-slow" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 animate-pulse-slow" style={{ animationDelay: '1s' }} />
          </>
        )}
        
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="relative">
              <div className="h-14 w-14 md:h-20 md:w-20 rounded-xl md:rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-xl shadow-primary/30">
                <User className="h-7 w-7 md:h-10 md:w-10 text-primary-foreground" />
              </div>
              {userProfile?.is_premium && (
                <div className="absolute -top-1 -right-1 h-6 w-6 md:h-8 md:w-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg">
                  <Star className="h-3 w-3 md:h-4 md:w-4 text-white fill-white" />
                </div>
              )}
              <div className="absolute -bottom-0.5 -right-0.5 h-5 w-5 md:h-6 md:w-6 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-background">
                <CheckCircle className="h-2.5 w-2.5 md:h-3 md:w-3 text-white" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm text-muted-foreground flex items-center gap-1.5 mb-0.5">
                <span>{greeting.emoji}</span> {greeting.text}
              </p>
              <h1 className="text-xl md:text-3xl font-bold text-foreground tracking-tight truncate">
                {userProfile?.full_name?.split(' ')[0] || "Candidate"}!
              </h1>
              <p className="text-muted-foreground text-xs md:text-sm mt-0.5 md:mt-1 flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 md:h-4 md:w-4 shrink-0" />
                <span className="truncate">{format(new Date(), isMobile ? "EEE, MMM d" : "EEEE, MMMM d")}</span>
              </p>
              <div className="flex items-center gap-1.5 md:gap-2 mt-2 md:mt-3 flex-wrap">
                {streak > 0 && (
                  <Badge className="bg-gradient-to-r from-orange-500 to-amber-500 text-white border-0 gap-1 text-[10px] md:text-xs px-2 py-0.5">
                    <Flame className="h-2.5 w-2.5 md:h-3 md:w-3" />
                    {streak}🔥
                  </Badge>
                )}
                {stats.totalAttempts >= 10 && (
                  <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 gap-1 text-[10px] md:text-xs px-2 py-0.5">
                    <Trophy className="h-2.5 w-2.5 md:h-3 md:w-3" />
                    Active
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Quote - Hidden on small mobile, visible on larger screens */}
          <div className="hidden sm:block max-w-sm md:text-right bg-white/5 backdrop-blur-sm rounded-xl p-3 md:p-4 border border-white/10">
            <p className="text-foreground/90 italic text-xs md:text-sm leading-relaxed flex items-start gap-2">
              <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4 text-amber-500 shrink-0 mt-0.5" />
              "{dailyQuote.quote}"
            </p>
            <p className="text-muted-foreground text-[10px] md:text-xs mt-1.5">— {dailyQuote.author}</p>
          </div>
        </div>
      </div>

      {/* Quick Actions - Touch optimized */}
      <div className="grid grid-cols-5 gap-2 md:gap-3">
        {[
          { icon: BookOpen, label: "Classroom", gradient: "from-blue-500 to-cyan-500", action: () => navigate('/dashboard/candidate/classroom') },
          { icon: FileText, label: "PIQ", gradient: "from-purple-500 to-pink-500", action: () => navigate('/dashboard/piq-form') },
          { icon: Brain, label: "WAT", gradient: "from-amber-500 to-orange-500", action: () => navigate('/dashboard/candidate/wat') },
          { icon: PenLine, label: "Journal", gradient: "from-emerald-500 to-teal-500", action: () => setIsJournalOpen(true) },
          { icon: CalendarIcon, label: "SSB", gradient: "from-orange-500 to-red-500", action: () => setIsSSBDialogOpen(true) },
        ].map((item, i) => (
          <Button
            key={i}
            variant="outline"
            className="h-auto py-3 md:py-4 flex flex-col items-center gap-1.5 md:gap-2 bg-card/50 backdrop-blur-sm border-primary/20 active:scale-95 md:hover:border-primary/50 md:hover:bg-primary/5 transition-all duration-300"
            onClick={item.action}
          >
            <div className={cn("h-8 w-8 md:h-10 md:w-10 rounded-lg md:rounded-xl bg-gradient-to-br flex items-center justify-center", item.gradient)}>
              <item.icon className="h-4 w-4 md:h-5 md:w-5 text-white" />
            </div>
            <span className="text-[11px] md:text-sm font-medium">{item.label}</span>
          </Button>
        ))}
      </div>

      {/* Stats Grid - Mobile optimized */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
        <AnimatedStatCard
          icon={nearestSSB ? forceConfig[nearestSSB.force].icon : CalendarIcon}
          value={daysLeft ?? "—"}
          label={nearestSSB ? (isMobile ? `${forceConfig[nearestSSB.force].label}` : `Days to ${forceConfig[nearestSSB.force].label} SSB`) : "Add SSB"}
          gradient={nearestSSB ? `bg-gradient-to-br ${forceConfig[nearestSSB.force].color}` : "bg-gradient-to-br from-gray-500 to-gray-600"}
          delay={0}
          onClick={() => setIsSSBDialogOpen(true)}
          isMobile={isMobile}
        >
          {nearestSSB && !isMobile && (
            <Badge variant="secondary" className="text-[10px]">
              <MapPin className="h-3 w-3 mr-1" />
              {nearestSSB.location}
            </Badge>
          )}
        </AnimatedStatCard>

        <AnimatedStatCard
          icon={BarChart3}
          value={stats.totalAttempts}
          label="Tests Taken"
          gradient="bg-gradient-to-br from-blue-500 to-cyan-500"
          delay={100}
          isMobile={isMobile}
        >
          <TrendingUp className="h-3.5 w-3.5 md:h-4 md:w-4 text-emerald-500" />
        </AnimatedStatCard>

        <AnimatedStatCard
          icon={CheckCircle}
          value={stats.evaluated}
          label="Evaluated"
          gradient="bg-gradient-to-br from-emerald-500 to-teal-500"
          delay={200}
          isMobile={isMobile}
        >
          {stats.pending > 0 && (
            <Badge className="bg-amber-500/20 text-amber-600 text-[9px] md:text-[10px] border-amber-500/30 px-1.5">
              {stats.pending}
            </Badge>
          )}
        </AnimatedStatCard>

        <AnimatedStatCard
          icon={Flame}
          value={streak}
          label="Streak"
          gradient="bg-gradient-to-br from-orange-500 to-red-500"
          delay={300}
          isMobile={isMobile}
        >
          {streak >= 7 && <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4 text-amber-400" />}
        </AnimatedStatCard>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left Column - Weekly Goal & Recent Tests */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          {/* Weekly Progress - Mobile optimized */}
          <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
            <div className="rounded-xl md:rounded-2xl bg-card/80 backdrop-blur-sm border border-border/50 p-4 md:p-6 transition-all md:hover:shadow-xl md:hover:border-primary/30">
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <div className="flex items-center gap-3 md:gap-4">
                  <ProgressRing progress={weeklyProgress} size={isMobile ? 60 : 80} strokeWidth={isMobile ? 6 : 8} />
                  <div>
                    <h3 className="font-bold text-base md:text-lg text-foreground">Weekly Mission</h3>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {thisWeekTests.length}/{weeklyGoal} tests
                    </p>
                  </div>
                </div>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1 h-8 md:h-9 text-xs md:text-sm px-2 md:px-3">
                    <Target className="h-3.5 w-3.5 md:h-4 md:w-4" />
                    <span className="hidden sm:inline">Edit</span>
                  </Button>
                </DialogTrigger>
              </div>
              
              {/* Weekly progress bars - Compact on mobile */}
              <div className="flex gap-0.5 md:gap-1">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-0.5 md:gap-1">
                    <div className={cn(
                      "w-full h-6 md:h-8 rounded-md md:rounded-lg transition-all duration-300",
                      i <= new Date().getDay() 
                        ? "bg-gradient-to-t from-primary to-primary/70" 
                        : "bg-muted/30"
                    )} />
                    <span className="text-[9px] md:text-[10px] text-muted-foreground">{day}</span>
                  </div>
                ))}
              </div>
            </div>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Set Weekly Goal
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Tests per week</label>
                  <Input 
                    type="number" 
                    min={1} 
                    max={20} 
                    value={weeklyGoal} 
                    onChange={e => setWeeklyGoal(parseInt(e.target.value) || 5)} 
                    className="text-center text-2xl font-bold h-14"
                  />
                </div>
                <Button onClick={saveGoal} className="w-full gap-2">
                  <Rocket className="h-4 w-4" />
                  Update Goal
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Recent Tests - Mobile optimized */}
          <div className="rounded-xl md:rounded-2xl bg-card/80 backdrop-blur-sm border border-border/50 p-4 md:p-6">
            <div className="flex items-center justify-between mb-3 md:mb-4">
              <div className="flex items-center gap-2.5 md:gap-3">
                <div className="h-10 w-10 md:h-12 md:w-12 rounded-lg md:rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                  <Activity className="h-5 w-5 md:h-6 md:w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base md:text-lg text-foreground">Recent Activity</h3>
                  <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">Your latest submissions</p>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-1 text-xs md:text-sm h-8" 
                onClick={() => navigate('/dashboard/candidate/classroom')}
              >
                <span className="hidden sm:inline">View all</span>
                <ArrowUpRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </Button>
            </div>
            
            {userTests.length > 0 ? (
              <div className="space-y-2 md:space-y-3">
                {userTests.slice(0, isMobile ? 3 : 4).map((test, i) => (
                  <div 
                    key={test.id} 
                    className="flex items-center justify-between p-3 md:p-4 rounded-lg md:rounded-xl bg-muted/30 active:bg-muted/50 md:hover:bg-muted/50 border border-transparent md:hover:border-primary/20 transition-all duration-200 cursor-pointer" 
                    onClick={() => navigate(`/dashboard/candidate/classroom?testId=${test.test_library_id || ''}&category=${test.category_id || ''}`)}
                  >
                    <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                      <div className="h-10 w-10 md:h-12 md:w-12 rounded-lg md:rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-base md:text-lg font-bold text-primary shrink-0">
                        {test.test_categories?.name?.charAt(0) || "T"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm md:text-base text-foreground truncate">
                          {test.test_categories?.name || `Test ${i + 1}`}
                        </p>
                        <p className="text-xs md:text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          {format(new Date(test.created_at), isMobile ? "MMM d" : "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 md:gap-3 shrink-0">
                      {test.evaluations?.[0]?.score && (
                        <span className="text-lg md:text-xl font-bold text-primary">
                          {test.evaluations[0].score}%
                        </span>
                      )}
                      <Badge 
                        className={cn(
                          "text-[10px] md:text-xs px-1.5 md:px-2",
                          test.status === "evaluated" 
                            ? "bg-emerald-500/20 text-emerald-600 border-emerald-500/30" 
                            : "bg-amber-500/20 text-amber-600 border-amber-500/30"
                        )}
                      >
                        {test.status === "evaluated" ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 md:py-12 px-4">
                <div className="h-16 w-16 md:h-20 md:w-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mx-auto mb-3 md:mb-4">
                  <Rocket className="h-8 w-8 md:h-10 md:w-10 text-primary/50" />
                </div>
                <p className="text-base md:text-lg font-medium text-foreground mb-1">Start Your Journey!</p>
                <p className="text-xs md:text-sm text-muted-foreground mb-3 md:mb-4">Take your first test</p>
                <Button onClick={() => navigate('/dashboard/candidate/classroom')} size={isMobile ? "sm" : "default"} className="gap-2">
                  <Zap className="h-4 w-4" />
                  Go to Classroom
                </Button>
              </div>
            )}
          </div>

          {/* PIQ Card - Mobile optimized */}
          <div 
            onClick={() => navigate("/dashboard/piq-form")} 
            className="group relative overflow-hidden rounded-xl md:rounded-2xl bg-gradient-to-br from-purple-500/10 via-card to-pink-500/10 border border-purple-500/20 p-4 md:p-6 cursor-pointer transition-all duration-300 active:scale-[0.98] md:hover:shadow-2xl md:hover:shadow-purple-500/10 md:hover:border-purple-500/40 md:hover:-translate-y-1"
          >
            {!isMobile && <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />}
            <div className="absolute top-0 right-0 w-24 md:w-32 h-24 md:h-32 bg-purple-500/20 rounded-full blur-3xl" />
            
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="h-11 w-11 md:h-14 md:w-14 rounded-xl md:rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <FileText className="h-5 w-5 md:h-7 md:w-7 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm md:text-lg text-foreground flex items-center gap-1.5 md:gap-2">
                    PIQ Form
                    <Sparkles className="h-4 w-4 md:h-5 md:w-5 text-amber-500" />
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground">Complete your questionnaire</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-4">
                <ProgressRing progress={piqCompletion} size={isMobile ? 44 : 60} strokeWidth={isMobile ? 4 : 6} />
                <ChevronRight className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Journal & Quick Stats */}
        <div className="space-y-6">
          {/* Progress Overview - Enhanced */}
          <div className="rounded-2xl bg-card/80 backdrop-blur-sm border border-border/50 p-6 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <h3 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              Your Progress
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Clock, value: stats.pending, label: "Pending", color: "from-amber-500 to-orange-500" },
                { icon: Flame, value: streak, label: "Streak", color: "from-orange-500 to-red-500" },
                { icon: Brain, value: `${piqCompletion}%`, label: "PIQ Done", color: "from-purple-500 to-pink-500" },
                { icon: PenLine, value: journals.length, label: "Journals", color: "from-blue-500 to-cyan-500" },
              ].map((item, i) => (
                <div 
                  key={i}
                  className="group p-4 rounded-xl bg-muted/30 hover:bg-muted/50 text-center transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className={cn(
                    "h-10 w-10 rounded-lg bg-gradient-to-br mx-auto mb-2 flex items-center justify-center group-hover:scale-110 transition-transform",
                    item.color
                  )}>
                    <item.icon className="h-5 w-5 text-white" />
                  </div>
                  <p className="text-xl font-bold text-foreground">{item.value}</p>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Journal - Enhanced */}
          <div className="rounded-2xl bg-card/80 backdrop-blur-sm border border-border/50 p-6 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                <PenLine className="h-5 w-5 text-emerald-500" />
                Daily Journal
              </h3>
              <Dialog open={isJournalOpen} onOpenChange={setIsJournalOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600">
                    <Plus className="h-4 w-4" />
                    Write
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <PenLine className="h-5 w-5 text-primary" />
                      New Journal Entry
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <Input 
                      placeholder="Title (optional)" 
                      value={newJournal.title} 
                      onChange={e => setNewJournal({ ...newJournal, title: e.target.value })} 
                      className="border-primary/20 focus:border-primary"
                    />
                    <Textarea 
                      placeholder="Write about your SSB preparation today... What did you learn? How do you feel?" 
                      rows={6} 
                      value={newJournal.content} 
                      onChange={e => setNewJournal({ ...newJournal, content: e.target.value })}
                      className="border-primary/20 focus:border-primary resize-none"
                    />
                    <div>
                      <p className="text-sm text-muted-foreground mb-3">How are you feeling?</p>
                      <div className="flex flex-wrap gap-2">
                        {moodOptions.map(mood => (
                          <Badge 
                            key={mood} 
                            variant={newJournal.mood === mood ? "default" : "outline"} 
                            className={cn(
                              "cursor-pointer transition-all hover:scale-105 py-2 px-3",
                              newJournal.mood === mood && "bg-gradient-to-r from-primary to-primary/80"
                            )}
                            onClick={() => setNewJournal({ ...newJournal, mood })}
                          >
                            {mood}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Button 
                      onClick={handleAddJournal} 
                      disabled={submitting} 
                      className="w-full gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                    >
                      <Sparkles className="h-4 w-4" />
                      {submitting ? "Saving..." : "Save Entry"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {journals.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto scrollbar-hide">
                {journals.slice(0, 4).map((journal, i) => (
                  <div 
                    key={journal.id} 
                    className="group p-4 rounded-xl bg-muted/30 border border-transparent hover:border-primary/20 hover:bg-muted/50 transition-all duration-300 cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {journal.title || "Journal Entry"}
                      </p>
                      <span className="text-xs text-muted-foreground shrink-0 ml-2 bg-muted px-2 py-0.5 rounded-full">
                        {format(new Date(journal.created_at), "MMM d")}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{journal.content}</p>
                    {journal.mood && (
                      <Badge variant="secondary" className="mt-2 text-xs">{journal.mood}</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/10 flex items-center justify-center mx-auto mb-3 animate-bounce-subtle">
                  <PenLine className="h-8 w-8 text-emerald-500/50" />
                </div>
                <p className="font-medium text-foreground mb-1">Start Journaling!</p>
                <p className="text-sm text-muted-foreground">Track your daily progress & thoughts</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pending Alert - Enhanced */}
      {stats.pending > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 p-5 flex items-center gap-4 animate-fade-in hover:shadow-lg transition-all">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shrink-0 animate-pulse-subtle">
            <AlertTriangle className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-foreground">Evaluations in Progress</p>
            <p className="text-sm text-muted-foreground">
              {stats.pending} test{stats.pending > 1 ? 's are' : ' is'} being reviewed by our experts
            </p>
          </div>
          <Button variant="outline" className="border-amber-500/30 text-amber-600 hover:bg-amber-500/10">
            View Details
          </Button>
        </div>
      )}

      {/* SSB Sheet */}
      <Sheet open={isSSBDialogOpen} onOpenChange={setIsSSBDialogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl p-0 overflow-hidden">
          <div className="h-full flex flex-col bg-background">
            <div className="border-b border-border bg-gradient-to-r from-primary/10 to-accent/10 p-6">
              <SheetHeader>
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg">
                    <CalendarIcon className="h-7 w-7 text-white" />
                  </div>
                  <div>
                    <SheetTitle className="text-xl">My SSB Schedule</SheetTitle>
                    <p className="text-sm text-muted-foreground">
                      {upcomingSSBs.length} upcoming interview{upcomingSSBs.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </SheetHeader>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Add New SSB Form */}
                <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent p-6">
                  <h4 className="font-bold text-foreground mb-4 flex items-center gap-2">
                    <Plus className="h-5 w-5 text-primary" />
                    Schedule New SSB
                  </h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Force</label>
                      <Select value={newSSBForce} onValueChange={v => setNewSSBForce(v as SSBEntry["force"])}>
                        <SelectTrigger className="h-12">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="army">🪖 Indian Army</SelectItem>
                          <SelectItem value="navy">⚓ Indian Navy</SelectItem>
                          <SelectItem value="airforce">✈️ Indian Air Force</SelectItem>
                          <SelectItem value="coastguard">🚢 Coast Guard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Date</label>
                      <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            className={cn(
                              "w-full justify-start text-left font-normal h-12", 
                              !newSSBDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {newSSBDate ? format(newSSBDate, "PPP") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar 
                            mode="single" 
                            selected={newSSBDate} 
                            onSelect={date => { setNewSSBDate(date); setIsCalendarOpen(false); }} 
                            disabled={date => date < new Date()} 
                            initialFocus 
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Location</label>
                      <Input 
                        placeholder="e.g., Allahabad, Bhopal, Bangalore..." 
                        value={newSSBLocation} 
                        onChange={e => setNewSSBLocation(e.target.value)}
                        className="h-12"
                      />
                    </div>
                    <Button onClick={addSSBEntry} className="w-full h-12 gap-2 bg-gradient-to-r from-primary to-primary/80">
                      <Rocket className="h-5 w-5" />
                      Add SSB
                    </Button>
                  </div>
                </div>

                {/* SSB List */}
                {upcomingSSBs.length > 0 ? (
                  <div className="space-y-4">
                    <h4 className="font-bold text-foreground flex items-center gap-2">
                      <Target className="h-5 w-5 text-primary" />
                      Upcoming SSBs
                    </h4>
                    {upcomingSSBs.map(ssb => {
                      const ssbDate = new Date(ssb.date);
                      const days = differenceInDays(ssbDate, new Date());
                      const config = forceConfig[ssb.force];
                      return (
                        <div 
                          key={ssb.id} 
                          className="group flex items-center justify-between p-5 rounded-2xl border border-border bg-card hover:shadow-xl hover:border-primary/30 transition-all duration-300"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`h-14 w-14 rounded-xl ${config.color} flex items-center justify-center shadow-lg`}>
                              <config.icon className="h-7 w-7 text-white" />
                            </div>
                            <div>
                              <p className="font-bold text-foreground text-lg">{ssb.location}</p>
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <CalendarIcon className="h-4 w-4" />
                                {format(ssbDate, "EEEE, MMM d, yyyy")}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-2xl font-bold text-primary">{days}</p>
                              <p className="text-xs text-muted-foreground">days left</p>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
                              onClick={() => removeSSBEntry(ssb.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="h-20 w-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                      <CalendarIcon className="h-10 w-10 text-muted-foreground/50" />
                    </div>
                    <p className="font-medium text-foreground mb-1">No SSBs scheduled</p>
                    <p className="text-sm text-muted-foreground">Add your upcoming SSB dates above</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default SimpleCandidateDashboard;
