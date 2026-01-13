import {
  Shield,
  FileText,
  BarChart3,
  Upload,
  CheckCircle,
  ArrowRight,
  Target,
  TrendingUp,
  Award,
  Star,
  PlayCircle,
  Users,
  BookOpen,
  MessageSquare,
  Brain,
  Medal,
  Zap,
  Clock,
  Trophy,
  GraduationCap,
  Sparkles,
  Flag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import logo from "@/assets/logo.png";
import militaryAcademy from "@/assets/military-academy2.jpeg";
import paradeBackground from "@/assets/parade-background.jpg";
import performanceBackground from "@/assets/performance-background.webp";
import trainBackground from "@/assets/train-background.webp";
import GoogleSignInPopup from "@/components/auth/GoogleSignInPopup";
import { useAuth } from "@/hooks/useAuth";
import NotificationDropdown from "@/components/layout/NotificationDropdown";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";
const Landing = () => {
  const navigate = useNavigate();
  const { user, userFullName } = useAuth();
  const { settings } = useSiteSettings();
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  useEffect(() => {
    const fetchUserAvatar = async () => {
      if (user) {
        const { data, error } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).single();
        if (data && !error) {
          setUserAvatar(data.avatar_url);
        }
      }
    };
    fetchUserAvatar();
  }, [user]);

  // Intersection Observer for smooth scroll animations
  useEffect(() => {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: "0px 0px -50px 0px",
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
        }
      });
    }, observerOptions);
    const elements = document.querySelectorAll(
      ".reveal, .reveal-rotate, .reveal-left, .reveal-right, .reveal-zoom, .reveal-blur",
    );
    elements.forEach((el) => observer.observe(el));
    return () => {
      elements.forEach((el) => observer.unobserve(el));
    };
  }, []);

  // Parallax scroll effect
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.pageYOffset;
      const parallaxElements = document.querySelectorAll(".parallax-slow, .parallax-medium, .parallax-fast");
      parallaxElements.forEach((el) => {
        const speed = el.classList.contains("parallax-slow")
          ? 0.3
          : el.classList.contains("parallax-medium")
            ? 0.5
            : 0.7;
        const yPos = -(scrolled * speed);
        (el as HTMLElement).style.transform = `translateY(${yPos}px)`;
      });
    };
    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Magnetic hover effect
  useEffect(() => {
    const magneticElements = document.querySelectorAll(".magnetic");
    const handleMouseMove = (e: MouseEvent, el: Element) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const moveX = x * 0.15;
      const moveY = y * 0.15;
      (el as HTMLElement).style.transform = `translate(${moveX}px, ${moveY}px)`;
    };
    const handleMouseLeave = (el: Element) => {
      (el as HTMLElement).style.transform = "translate(0, 0)";
    };
    magneticElements.forEach((el) => {
      const mouseMoveHandler = (e: Event) => handleMouseMove(e as MouseEvent, el);
      const mouseLeaveHandler = () => handleMouseLeave(el);
      el.addEventListener("mousemove", mouseMoveHandler);
      el.addEventListener("mouseleave", mouseLeaveHandler);
    });
    return () => {
      magneticElements.forEach((el) => {
        const mouseMoveHandler = (e: Event) => handleMouseMove(e as MouseEvent, el);
        const mouseLeaveHandler = () => handleMouseLeave(el);
        el.removeEventListener("mousemove", mouseMoveHandler);
        el.removeEventListener("mouseleave", mouseLeaveHandler);
      });
    };
  }, []);

  // Number counting animation
  useEffect(() => {
    const animateNumbers = () => {
      const numberElements = document.querySelectorAll("[data-count]");
      numberElements.forEach((el) => {
        const target = parseInt(el.getAttribute("data-count") || "0");
        const duration = 2000;
        const increment = target / (duration / 16);
        let current = 0;
        const updateNumber = () => {
          current += increment;
          if (current < target) {
            const suffix = el.textContent?.includes("%") ? "%" : el.textContent?.includes("+") ? "+" : "";
            el.textContent = Math.floor(current) + suffix;
            requestAnimationFrame(updateNumber);
          } else {
            const suffix = el.textContent?.includes("%") ? "%" : el.textContent?.includes("+") ? "+" : "";
            el.textContent = target + suffix;
          }
        };
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && !el.classList.contains("counted")) {
                el.classList.add("counted");
                updateNumber();
              }
            });
          },
          {
            threshold: 0.5,
          },
        );
        observer.observe(el);
      });
    };
    animateNumbers();
  }, []);
  const stats = [
    {
      number: "78",
      label: "Active Learners",
      icon: Users,
      color: "from-primary to-primary-light",
      bgColor: "bg-primary/10",
      iconColor: "text-primary",
    },
    {
      number: "7+",
      label: "Officers Commissioned",
      icon: Trophy,
      color: "from-green-700 to-emerald-700",
      bgColor: "bg-green-50",
      iconColor: "text-green-700",
    },
    {
      number: "99%",
      label: "Timely Feedback",
      icon: Award,
      color: "from-primary to-accent",
      bgColor: "bg-accent/10",
      iconColor: "text-accent",
    },
    {
      number: "5+",
      label: "Expert Instructors",
      icon: GraduationCap,
      color: "from-slate-700 to-gray-800",
      bgColor: "bg-slate-50",
      iconColor: "text-slate-700",
    },
  ];
  const whyPoints = [
    {
      icon: Brain,
      title: "Practice TAT, WAT & SRT exercises",
      description: "Comprehensive practice modules for all psychological tests",
      gradient: "from-primary to-primary-light",
      bgColor: "bg-green-50",
      iconBg: "bg-primary/20",
    },
    {
      icon: Upload,
      title: "Upload attempts and receive personalised feedback",
      description: "Get expert evaluation on your submissions",
      gradient: "from-green-700 to-emerald-700",
      bgColor: "bg-green-50",
      iconBg: "bg-green-100",
    },
    {
      icon: FileText,
      title: "PIQ upload + detailed assessment",
      description: "Submit your PIQ and receive comprehensive analysis",
      gradient: "from-accent to-primary-light",
      bgColor: "bg-green-50",
      iconBg: "bg-accent/20",
    },
    {
      icon: BarChart3,
      title: "Track progress on personalised dashboard",
      description: "Monitor your improvement with detailed analytics",
      gradient: "from-slate-700 to-gray-800",
      bgColor: "bg-slate-50",
      iconBg: "bg-slate-100",
    },
    {
      icon: Target,
      title: "Guidance for holistic SSB preparation",
      description: "Complete preparation roadmap for SSB success",
      gradient: "from-primary to-green-700",
      bgColor: "bg-green-50",
      iconBg: "bg-primary/20",
    },
  ];
  const coreFeatures = [
    {
      icon: Brain,
      title: "TAT/WAT/SRT Practice Zone",
      description: "Dedicated practice modules for psychological tests with timed assessments and pattern analysis",
      gradient: "from-primary via-primary-light to-accent",
      iconColor: "text-primary",
    },
    {
      icon: Upload,
      title: "PDF Upload & Feedback Portal",
      description: "Upload your test attempts and receive detailed expert feedback within 24-48 hours",
      gradient: "from-green-700 via-emerald-700 to-teal-700",
      iconColor: "text-green-700",
    },
    {
      icon: BarChart3,
      title: "Personalised Performance Dashboard",
      description: "Track your progress with visual analytics, score trends, and performance insights",
      gradient: "from-slate-700 via-gray-800 to-slate-900",
      iconColor: "text-slate-700",
    },
    {
      icon: FileText,
      title: "PIQ Review and Improvements",
      description: "Get your PIQ evaluated by ex-defense officers with actionable improvement suggestions",
      gradient: "from-accent via-primary-light to-primary",
      iconColor: "text-accent",
    },
    {
      icon: TrendingUp,
      title: "Progress Tracking & Goal Completion",
      description: "Set goals, track milestones, and celebrate achievements on your journey",
      gradient: "from-green-700 via-emerald-700 to-green-800",
      iconColor: "text-green-700",
    },
  ];
  const howItWorks = [
    {
      step: "01",
      title: "Upload/Attempt Tasks",
      description: "Practice TAT, WAT, SRT exercises or upload your PDF attempts and PIQ submissions",
      icon: Upload,
      gradient: "from-primary to-primary-light",
      bgColor: "bg-primary/10",
    },
    {
      step: "02",
      title: "Get Expert Feedback",
      description: "Receive detailed, personalised feedback from retired defense officers and SSB experts",
      icon: MessageSquare,
      gradient: "from-green-700 to-emerald-700",
      bgColor: "bg-green-50",
    },
    {
      step: "03",
      title: "Improve and Track Performance",
      description: "Monitor your progress on the dashboard, identify weak areas, and continuously improve",
      icon: TrendingUp,
      gradient: "from-accent to-primary-light",
      bgColor: "bg-accent/10",
    },
  ];
  const testimonials = [
    {
      name: "Lt. Col. Rajesh Verma",
      rank: "Indian Army (Retd.)",
      text: "As an ex-SSB interviewer, I can confidently say this platform provides the most realistic preparation experience.",
      rating: 4,
      achievement: "SSB Board Member (2015-2020)",
      gradient: "from-primary to-primary-light",
      service: "Army",
    },
    {
      name: "Flt Lt Parul",
      rank: "IAF",
      text: "The practice modules and expert feedback helped me understand my strengths and weaknesses. Cleared AFSB in my 2nd attempt ",
      rating: 5,
      achievement: "AIR 31 in Women's Entry Scheme",
      gradient: "from-blue-600 to-cyan-600",
      service: "Air Force",
    },
    {
      name: "Commander Mohit",
      rank: "IN",
      text: "Outstanding platform! The personalised dashboard and progress tracking kept me motivated. The PIQ feedback was incredibly detailed and helpful.",
      rating: 4,
      achievement: "Submarine Specialist Officer",
      gradient: "from-blue-700 to-indigo-700",
      service: "Navy",
    },
    {
      name: "Capt Komal",
      rank: "IN",
      text: "Outstanding platform! The personalised dashboard and progress tracking kept me motivated. The PIQ feedback was incredibly detailed and helpful.",
      rating: 4,
      gradient: "from-blue-700 to-indigo-700",
      service: "Navy",
    },
  ];
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-primary/5">
      {/* Google Sign-In Popup */}
      <GoogleSignInPopup />

      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md border-b-2 border-primary/20 sticky top-0 z-40 shadow-md transition-premium">
        <div className="container mx-auto px-4 py-[11px] my-0">
          <div className="flex items-center justify-between text-black">
            {/* Logo - Home Button */}
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-3 hover:opacity-80 transition-premium group"
            >
              <img
                src={logo}
                alt="Badge & Beret"
                className="h-10 w-10 rounded-full border-2 border-primary shadow-lg overflow-hidden transition-premium group-hover:scale-110"
              />
              <span className="text-lg font-bold bg-clip-text transition-premium text-black">BadgeAndBeret</span>
            </button>

            {/* Right Side Navigation */}
            {user ? (
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/about")}
                  className="text-gray-700 hover:text-primary hover:bg-primary/10 transition-premium"
                >
                  About Us
                </Button>
                {settings.show_community && (
                  <Button
                    variant="ghost"
                    onClick={() => navigate("/community")}
                    className="text-gray-700 hover:text-primary hover:bg-primary/10 transition-premium"
                  >
                    Community
                  </Button>
                )}
                {settings.show_mentorship && (
                  <Button
                    variant="ghost"
                    onClick={() => navigate("/mentorship")}
                    className="text-gray-700 hover:text-primary hover:bg-primary/10 transition-premium"
                  >
                    Mentorship
                  </Button>
                )}
                <NotificationDropdown />
                <button
                  className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                  onClick={() => navigate("/dashboard/candidate")}
                >
                  <Avatar className="h-9 w-9 border-2 border-primary">
                    <AvatarImage src={userAvatar || undefined} alt={userFullName || "User"} />
                    <AvatarFallback className="bg-gradient-to-br from-primary to-green-600 text-white">
                      {userFullName
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-sm font-medium text-gray-900">{userFullName}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/about")}
                  className="text-gray-700 hover:text-primary hover:bg-primary/10"
                >
                  About Us
                </Button>
                <Button
                  onClick={() => navigate("/auth/candidate")}
                  className="bg-gradient-to-r from-primary to-primary-light hover:from-primary/90 hover:to-primary-light/90 text-white font-semibold shadow-lg border-0 transition-premium hover:shadow-xl hover:scale-105 btn-premium"
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-slate-800 py-0 my-0 mb-[86px]">
        <div className="absolute inset-0 parallax parallax-slow">
          <img
            src={militaryAcademy}
            alt="Indian Military Academy"
            className="w-full h-full object-cover will-change-transform"
          />
        </div>
        <div className="absolute inset-0 bg-slate-900/80 transition-premium px-0 mx-0 my-0"></div>

        {/* Floating decorative elements */}
        <div className="absolute top-20 left-10 w-20 h-20 bg-primary/20 rounded-full blur-xl animate-float"></div>
        <div className="absolute bottom-20 right-10 w-32 h-32 bg-green-500/20 rounded-full blur-xl animate-float-slow"></div>

        <div className="relative container mx-auto px-4 max-w-6xl z-10">
          <div className="text-center space-y-8">
            <Badge
              className="glass text-white border-2 border-white/40 px-4 py-1.5 text-sm font-semibold shadow-lg animate-fade-in"
              style={{
                animationDelay: "0.1s",
              }}
            >
              <Flag className="h-3 w-3 mr-1 inline" />
              SSB Preparation Platform
            </Badge>

            <h1
              className="text-5xl md:text-7xl font-bold text-white leading-tight drop-shadow-2xl animate-fade-in-up"
              style={{
                animationDelay: "0.3s",
              }}
            >
              WEAR YOUR PRIDE
              <br />
              <span className="text-white"></span>
            </h1>

            <p
              className="text-xl md:text-2xl text-white/95 font-medium drop-shadow-lg animate-fade-in-up"
              style={{
                animationDelay: "0.5s",
              }}
            >
              Practice • Improve • Progress
            </p>

            <div
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 animate-fade-in-up"
              style={{
                animationDelay: "0.7s",
              }}
            >
              <Button
                size="lg"
                onClick={() => navigate("/auth/candidate")}
                className="bg-primary hover:bg-primary/90 text-white font-semibold px-8 py-6 text-lg shadow-2xl transform hover:scale-105 transition-premium border-0 btn-premium group"
              >
                Start Preparing Now
                <ArrowRight className="ml-2 h-5 w-5 transition-premium group-hover:translate-x-1" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("/dashboard/candidate")}
                className="border-2 border-white/60 glass text-white hover:bg-white/20 font-semibold px-8 py-6 text-lg shadow-lg transition-premium hover:scale-105 group"
              >
                <PlayCircle className="mr-2 h-5 w-5 transition-premium group-hover:scale-110" />
                View Dashboard Demo
              </Button>
            </div>

            {/* IMA Reference */}
            <div
              className="mt-8 pt-6 border-t border-white/20 animate-fade-in"
              style={{
                animationDelay: "0.9s",
              }}
            >
              <p className="text-sm text-white/80 font-medium">Preparing for IMA • NDA • OTA • AFA • NDA</p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 bg-white -mt-20 relative z-20 my-[78px]">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => {
              const IconComponent = stat.icon;
              const number = stat.number.replace("+", "").replace("%", "");
              return (
                <Card
                  key={index}
                  className={`${stat.bgColor} border-2 border-primary/20 shadow-lg card-hover overflow-hidden relative reveal-zoom glow tilt-3d magnetic stagger-item`}
                  style={{
                    transitionDelay: `${index * 0.1}s`,
                  }}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-10 animate-gradient-shift`}
                  ></div>
                  <CardContent className="p-6 relative z-10">
                    <div className="flex items-center justify-between mb-3">
                      <IconComponent
                        className={`h-8 w-8 ${stat.iconColor} animate-float icon-pulse`}
                        style={{
                          animationDelay: `${index * 0.2}s`,
                        }}
                      />
                      <div
                        className={`w-12 h-12 rounded-full bg-gradient-to-br ${stat.color} opacity-20 absolute top-2 right-2 animate-rotate-slow`}
                      ></div>
                    </div>
                    <p
                      className={`text-3xl md:text-4xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-1 counter animate-number-count`}
                      data-count={number}
                    >
                      {stat.number}
                    </p>
                    <p
                      className="text-sm font-medium text-gray-700 reveal-blur"
                      style={{
                        transitionDelay: `${index * 0.15}s`,
                      }}
                    >
                      {stat.label}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Badge & Beret Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={paradeBackground} alt="Background" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-slate-900/75"></div>
        </div>
        <div className="container mx-auto px-4 max-w-6xl relative z-10">
          <div className="text-center mb-16 reveal">
            <Badge className="bg-white/20 text-white border-2 border-white/40 px-4 py-1 mb-4 transition-premium">
              Why Choose Us
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Why Badge & Beret</h2>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Your comprehensive SSB preparation platform designed to help you excel
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyPoints.map((point, index) => {
              const IconComponent = point.icon;
              return (
                <Card
                  key={index}
                  className={`${point.bgColor} border-2 border-primary/20 shadow-lg card-hover group overflow-hidden relative reveal-rotate glow magnetic tilt-3d stagger-item`}
                  style={{
                    transitionDelay: `${index * 0.1}s`,
                  }}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${point.gradient} opacity-0 group-hover:opacity-10 transition-opacity animate-gradient-shift`}
                  ></div>
                  <CardContent className="p-6 relative z-10">
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-14 h-14 rounded-xl bg-gradient-to-br ${point.gradient} flex items-center justify-center group-hover:scale-110 transition-premium shadow-md animate-breathe magnetic`}
                        style={{
                          animationDelay: `${index * 0.1}s`,
                        }}
                      >
                        <IconComponent className="h-7 w-7 text-white transition-premium group-hover:animate-wave" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">{point.title}</h3>
                        <p className="text-sm text-gray-700 leading-relaxed">{point.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Features Section */}
      <section className="py-20 bg-gradient-to-b from-green-50/30 via-white to-primary/5">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16 reveal">
            <Badge className="bg-green-100 text-green-700 border-2 border-green-300 px-4 py-1 mb-4 transition-premium">
              Features
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-green-700 via-primary to-green-700 bg-clip-text text-transparent mb-4">
              Core Features
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Everything you need for comprehensive SSB preparation in one platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coreFeatures.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <Card
                  key={index}
                  className="border-2 border-primary/20 bg-white shadow-lg card-hover group overflow-hidden relative reveal-left glow magnetic tilt-3d stagger-item"
                  style={{
                    transitionDelay: `${index * 0.1}s`,
                  }}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity animate-gradient-shift`}
                  ></div>
                  <CardHeader className="relative z-10">
                    <div
                      className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-premium animate-float magnetic`}
                      style={{
                        animationDelay: `${index * 0.15}s`,
                      }}
                    >
                      <IconComponent className="h-8 w-8 text-white transition-premium group-hover:animate-scale-bounce" />
                    </div>
                    <CardTitle className="text-xl text-gray-900">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="relative z-10">
                    <CardDescription className="text-base leading-relaxed text-gray-700">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dashboard Preview Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={performanceBackground} alt="Background" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-slate-900/80"></div>
        </div>
        <div className="container mx-auto px-4 max-w-6xl relative z-10">
          <div className="text-center mb-16 reveal">
            <Badge className="bg-white/20 text-white border-2 border-white/40 px-4 py-1 mb-4 transition-premium">
              Dashboard
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Your Performance Dashboard</h2>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Track your progress, view feedback, and monitor your improvement journey
            </p>
          </div>

          <Card className="border-2 border-primary/20 shadow-2xl overflow-hidden bg-gradient-to-br from-primary/10 to-green-50 reveal-zoom card-hover glow magnetic">
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-gradient-to-br from-primary to-primary-light rounded-xl p-6 text-white shadow-lg border-2 border-primary/40 reveal-left magnetic animate-pulse-glow hover:animate-scale-bounce">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-white/80">TAT Attempts</span>
                    <FileText className="h-6 w-6 animate-float" />
                  </div>
                  <p className="text-4xl font-bold counter animate-number-count" data-count="24">
                    24
                  </p>
                  <p className="text-xs text-white/70 mt-1 reveal-blur">Last attempt: 2 days ago</p>
                </div>
                <div className="bg-gradient-to-br from-green-700 to-emerald-700 rounded-xl p-6 text-white shadow-lg border-2 border-green-500 reveal-zoom magnetic animate-pulse-glow hover:animate-scale-bounce">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-green-100">WAT Attempts</span>
                    <Brain className="h-6 w-6 animate-float-slow" />
                  </div>
                  <p className="text-4xl font-bold counter animate-number-count" data-count="18">
                    18
                  </p>
                  <p className="text-xs text-green-100 mt-1 reveal-blur">Last attempt: 5 days ago</p>
                </div>
                <div className="bg-gradient-to-br from-slate-700 to-gray-800 rounded-xl p-6 text-white shadow-lg border-2 border-slate-500 reveal-right magnetic animate-pulse-glow hover:animate-scale-bounce">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-100">Overall Progress</span>
                    <TrendingUp className="h-6 w-6 animate-float" />
                  </div>
                  <p className="text-4xl font-bold counter animate-number-count" data-count="72">
                    72%
                  </p>
                  <Progress value={72} className="mt-2 h-2 bg-white/20" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-2 border-primary/20 bg-white/90 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg text-gray-900">Recent Feedback</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg border-2 border-primary/20">
                      <CheckCircle className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">TAT Assessment #24</p>
                        <p className="text-xs text-gray-600">Reviewed by Ex-Defense Officer</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-2 border-green-200">
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">WAT Assessment #18</p>
                        <p className="text-xs text-gray-600">Reviewed by Ex-Defense Officer</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-2 border-primary/20 bg-white/90 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg text-gray-900">Submitted Tasks</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-accent/10 to-accent/5 rounded-lg border-2 border-accent/20">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-accent" />
                        <span className="text-sm font-medium text-gray-900">PIQ Submission</span>
                      </div>
                      <Badge className="bg-accent/10 text-accent border-2 border-accent/30">Pending</Badge>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-2 border-green-200">
                      <div className="flex items-center gap-2">
                        <Upload className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium text-gray-900">SRT PDF Upload</span>
                      </div>
                      <Badge className="bg-green-100 text-green-700 border-2 border-green-300">Reviewed</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-20 bg-gradient-to-b from-primary/5 via-white to-green-50/30">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16 reveal">
            <Badge className="bg-accent/10 text-accent border-2 border-accent/30 px-4 py-1 mb-4 transition-premium">
              Process
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-4">
              How It Works
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Simple, effective process to help you prepare and improve
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {howItWorks.map((step, index) => {
              const IconComponent = step.icon;
              return (
                <div key={index} className="relative">
                  <Card
                    className={`${step.bgColor} border-2 border-primary/20 shadow-xl card-hover h-full overflow-hidden relative reveal-rotate glow magnetic tilt-3d stagger-item`}
                    style={{
                      transitionDelay: `${index * 0.15}s`,
                    }}
                  >
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${step.gradient} opacity-10 animate-gradient-shift`}
                    ></div>
                    <CardHeader className="text-center relative z-10">
                      <div
                        className={`mx-auto mb-4 w-20 h-20 rounded-full bg-gradient-to-br ${step.gradient} flex items-center justify-center shadow-lg border-2 border-white/20 animate-breathe magnetic group`}
                        style={{
                          animationDelay: `${index * 0.2}s`,
                        }}
                      >
                        <IconComponent className="h-10 w-10 text-white animate-float group-hover:animate-scale-bounce" />
                      </div>
                      <Badge className={`bg-gradient-to-r ${step.gradient} text-white border-0 mb-2 shadow-md`}>
                        Step {step.step}
                      </Badge>
                      <CardTitle className="text-2xl mt-4 text-gray-900">{step.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="relative z-10">
                      <CardDescription className="text-center text-base leading-relaxed text-gray-700">
                        {step.description}
                      </CardDescription>
                    </CardContent>
                  </Card>
                  {index < howItWorks.length - 1 && (
                    <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10"></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-b from-white to-slate-50/30">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16 reveal">
            <Badge className="bg-slate-100 text-slate-700 border-2 border-slate-300 px-4 py-1 mb-4 transition-premium">
              Success Stories
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-slate-800 via-primary to-slate-800 bg-clip-text text-transparent mb-4">
              Success Stories
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Hear from those who have achieved their dreams with Badge & Beret
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <Card
                key={index}
                className="border-2 border-primary/20 bg-white shadow-lg card-hover overflow-hidden relative reveal-right glow magnetic tilt-3d stagger-item"
                style={{
                  transitionDelay: `${index * 0.1}s`,
                }}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${testimonial.gradient} opacity-5 animate-gradient-shift`}
                ></div>
                <CardHeader className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar
                      className="h-14 w-14 border-2 border-primary shadow-md magnetic animate-breathe"
                      style={{
                        animationDelay: `${index * 0.1}s`,
                      }}
                    >
                      <AvatarFallback className={`bg-gradient-to-br ${testimonial.gradient} text-white font-semibold`}>
                        {testimonial.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg text-gray-900">{testimonial.name}</CardTitle>
                      <CardDescription className="text-xs text-gray-700">{testimonial.rank}</CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-1 mb-2">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-amber-400 text-amber-400 animate-float"
                        style={{
                          animationDelay: `${i * 0.1}s`,
                        }}
                      />
                    ))}
                  </div>
                  <Badge
                    className={`bg-gradient-to-r ${testimonial.gradient} text-white border-0 text-xs w-fit shadow-md`}
                  >
                    {testimonial.achievement}
                  </Badge>
                </CardHeader>
                <CardContent className="relative z-10">
                  <p className="text-sm text-gray-700 leading-relaxed italic">"{testimonial.text}"</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={trainBackground} alt="Train Background" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-slate-900/70"></div>
        </div>
        <div className="relative container mx-auto px-4 max-w-4xl text-center z-10">
          <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center shadow-2xl border-4 border-white/20 reveal-zoom animate-scale-bounce magnetic glow">
            <Medal className="h-10 w-10 text-white transition-premium animate-rotate-slow" />
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 drop-shadow-2xl reveal-blur animate-text-shimmer">
            Train Consistently.
            <br />
            Transform Yourself.
          </h2>
          <p className="text-xl text-white/95 mb-8 max-w-2xl mx-auto drop-shadow-lg reveal-blur reveal-delay-100">
            Join thousands of SSB aspirants preparing for IMA, NDA, OTA, AFA and serving the nation
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 reveal reveal-delay-200">
            <Button
              size="lg"
              onClick={() => navigate("/auth/candidate")}
              className="bg-gradient-to-r from-primary to-primary-light hover:from-primary/90 hover:to-primary-light/90 text-white font-semibold px-10 py-6 text-lg shadow-2xl transform hover:scale-105 transition-premium border-0 btn-premium group magnetic glow ripple animate-pulse-glow"
            >
              Join Now
              <ArrowRight className="ml-2 h-5 w-5 transition-premium group-hover:translate-x-1 icon-spin" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/auth/candidate")}
              className="border-2 border-white/60 glass text-white hover:bg-white/20 font-semibold px-10 py-6 text-lg shadow-lg transition-premium hover:scale-105 magnetic"
            >
              Start Free
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-primary/20 bg-gradient-to-b from-slate-50 to-white py-12">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <img
                  src={logo}
                  alt="Badge & Beret"
                  className="h-10 w-10 rounded-full border-2 border-primary shadow-md"
                />
                <span className="text-xl font-bold bg-gradient-to-r from-primary via-green-600 to-primary bg-clip-text text-black">
                  BadgeAndBeret
                </span>
              </div>
              <p className="text-sm text-gray-700 max-w-md">
                Your comprehensive SSB preparation platform. Practice, improve, and progress towards your dream of
                serving the nation through IMA, NDA, OTA, AFA.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Button
                    variant="ghost"
                    className="p-0 h-auto text-gray-700 hover:text-primary"
                    onClick={() => navigate("/about")}
                  >
                    About
                  </Button>
                </li>
                <li>
                  <Button
                    variant="ghost"
                    className="p-0 h-auto text-gray-700 hover:text-primary"
                    onClick={() => navigate("/help-support")}
                  >
                    FAQs
                  </Button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">Legal</h3>
              <ul className="space-y-2">
                <li>
                  <Button
                    variant="ghost"
                    className="p-0 h-auto text-gray-700 hover:text-primary"
                    onClick={() => navigate("/privacy-policy")}
                  >
                    Privacy Policy
                  </Button>
                </li>
                <li>
                  <Button
                    variant="ghost"
                    className="p-0 h-auto text-gray-700 hover:text-primary"
                    onClick={() => navigate("/terms-conditions")}
                  >
                    Terms and Conditions
                  </Button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t-2 border-primary/20 pt-8 flex flex-col md:flex-row items-center justify-between">
            <p className="text-sm text-gray-700">© 2025 Badge & Beret. Built for excellence in defense preparation.</p>
            <div className="flex items-center gap-2 mt-4 md:mt-0">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-xs text-gray-700">Tri-Service Excellence</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
export default Landing;
