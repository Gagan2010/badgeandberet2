import { LogOut, User, Settings, HelpCircle, MessageSquare, Users, BookOpen, FileText, GraduationCap } from "lucide-react";
import logoImage from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { SettingsDialog } from "@/components/settings/SettingsDialog";
import { useTranslation } from "@/hooks/useTranslation";
import NotificationDropdown from "./NotificationDropdown";
import { WalletBalanceDisplay } from "@/components/wallet/WalletBalanceDisplay";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";
interface DashboardLayoutProps {
  children: React.ReactNode;
  role: "candidate" | "teacher" | "admin";
  userName?: string;
}
const DashboardLayout = ({
  children,
  role,
  userName = "User"
}: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isClassroomActive = location.pathname === '/dashboard/candidate/classroom';
  const {
    signOut,
    user
  } = useAuth();
  const {
    t
  } = useTranslation();
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState<string>("");
  const {
    settings: siteSettings
  } = useSiteSettings();

  // Fetch user avatar
  useEffect(() => {
    const fetchUserAvatar = async () => {
      if (user?.id) {
        try {
          const {
            data
          } = await supabase.from('profiles').select('avatar_url').eq('user_id', user.id).single();
          if (data?.avatar_url) {
            setUserAvatar(data.avatar_url);
          }
        } catch (error) {
          console.error('Error fetching user avatar:', error);
        }
      }
    };
    fetchUserAvatar();
  }, [user?.id]);
  const getRoleConfig = () => {
    switch (role) {
      case "candidate":
        return {
          title: "DASHBOARD",
          color: "bg-ssb-blue",
          badge: t("candidate")
        };
      case "teacher":
        return {
          title: "DASHBOARD",
          color: "bg-ssb-navy",
          badge: t("teacher")
        };
      case "admin":
        return {
          title: "DASHBOARD",
          color: "bg-pending",
          badge: t("administrator")
        };
    }
  };
  const config = getRoleConfig();
  const getDashboardHomePath = () => {
    switch (role) {
      case "candidate":
        return "/dashboard/candidate";
      case "teacher":
        return "/dashboard/teacher";
      case "admin":
        return "/dashboard/admin";
      default:
        return "/";
    }
  };
  const handleLogout = async () => {
    await signOut();
  };
  return <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Title acts as dashboard home button */}
            <button type="button" onClick={() => navigate(getDashboardHomePath())} className="flex items-center space-x-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background hover:opacity-80 transition-opacity" aria-label="Go to dashboard home">
              <img src={logoImage} alt="Logo" className="h-10 w-auto object-contain" />
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold leading-tight font-sans bg-transparent">{config.title}</h1>
                
              </div>
            </button>

            {/* Right side */}
            <div className="flex items-center space-x-4">
              {/* PIQ Form Tab - Only for Candidates */}
              {role === 'candidate' && <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard/piq-form')} className="relative flex items-center space-x-1.5 text-primary hover:text-primary hover:bg-primary/10 transition-all duration-300 group">
                  <span className="absolute inset-0 rounded-md bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="absolute inset-0 rounded-md shadow-[0_0_8px_2px_hsl(var(--primary)/0.3)] animate-pulse" />
                  <FileText className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
                  <span className="text-sm font-medium">PIQ</span>
                </Button>}

              {/* Classroom Link - Only for Candidates */}
              {siteSettings.show_classroom && role === 'candidate' && <Button 
                variant={isClassroomActive ? "default" : "ghost"} 
                size="sm" 
                onClick={() => navigate('/dashboard/candidate/classroom')} 
                className={`relative flex items-center space-x-2 transition-all duration-300 group overflow-hidden ${
                  isClassroomActive 
                    ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-md hover:shadow-lg hover:scale-105' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                  {isClassroomActive && <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out" />}
                  <BookOpen className={`h-4 w-4 ${isClassroomActive ? 'group-hover:rotate-12' : ''} transition-transform duration-300`} />
                  <span className="hidden md:block font-medium">Classroom</span>
                  {isClassroomActive && <span className="absolute -top-1 -right-1 h-3 w-3 bg-success rounded-full animate-pulse" />}
                </Button>}

              {/* Community Link */}
              {siteSettings.show_community && <Button variant="ghost" size="sm" onClick={() => navigate('/community')} className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-200">
                  <Users className="h-4 w-4" />
                  <span className="hidden md:block text-sm">Community</span>
                </Button>}
 
              {/* Mentorship Link */}
              {siteSettings.show_mentorship && role === 'candidate' && <Button variant="ghost" size="sm" onClick={() => navigate('/mentorship')} className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-200">
                  <GraduationCap className="h-4 w-4" />
                  <span className="hidden md:block text-sm">Mentorship</span>
                </Button>}

              {/* Wallet Balance - Only for Candidates */}
              {role === 'candidate' && <WalletBalanceDisplay />}

              {/* Notifications */}
              <NotificationDropdown />

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={userAvatar} alt={userName} />
                      <AvatarFallback>
                        {userName.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden md:block">{userName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="mr-2 h-4 w-4" />
                    {t("profile")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSettingsDialogOpen(true)}>
                    <Settings className="mr-2 h-4 w-4" />
                    {t("settings")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/help-support')}>
                    <HelpCircle className="mr-2 h-4 w-4" />
                    Help & Support
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    {t("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
      
      {/* Settings Dialog */}
      <SettingsDialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen} />
    </div>;
};
export default DashboardLayout;