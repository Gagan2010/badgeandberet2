import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "./hooks/useAuth";
import { TranslationProvider } from "@/hooks/useTranslation";
import TopLoader from "@/components/ui/top-loader";
import Landing from "./pages/Landing";
import CandidateAuth from "./pages/auth/CandidateAuth";
import TeacherAuth from "./pages/auth/TeacherAuth";
import AdminAuth from "./pages/auth/AdminAuth";
import Candidate from "./pages/dashboard/Candidate";
import PIQFormPage from "./pages/dashboard/PIQFormPage";
import CandidateClassroom from "./pages/dashboard/CandidateClassroom";
import Teacher from "./pages/dashboard/Teacher";
import Admin from "./pages/dashboard/Admin";
import HelpSupport from "./pages/HelpSupport";
import Community from "./pages/Community";
import Mentorship from "./pages/Mentorship";
import AboutUs from "./pages/AboutUs";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsConditions from "./pages/TermsConditions";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import WATTest from "./pages/dashboard/WATTest";
import TopUpCoins from "./pages/TopUpCoins";
const queryClient = new QueryClient();
const App = () => <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <TranslationProvider>
          <AuthProvider>
            <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <TopLoader />
            <Routes>
              <Route path="/" element={<Landing />} />
              
              {/* Authentication Routes */}
              <Route path="/auth/candidate" element={<CandidateAuth />} />
              <Route path="/auth/teacher" element={<TeacherAuth />} />
              <Route path="/auth/admin" element={<AdminAuth />} />
              
              {/* Dashboard Routes */}
              <Route path="/dashboard/candidate" element={<Candidate />} />
              <Route path="/dashboard/candidate/classroom" element={<CandidateClassroom />} />
              <Route path="/dashboard/candidate/piq" element={<PIQFormPage />} />
              <Route path="/dashboard/candidate/wat" element={<WATTest />} />
              <Route path="/dashboard/piq-form" element={<PIQFormPage />} />
              <Route path="/dashboard/teacher" element={<Teacher />} />
              <Route path="/dashboard/admin" element={<Admin />} />
              
              {/* Help & Support */}
              <Route path="/help-support" element={<HelpSupport />} />
              
              {/* Community */}
              <Route path="/community" element={<Community />} />
              
              {/* Mentorship */}
              <Route path="/mentorship" element={<Mentorship />} />
              
              {/* About Us */}
              <Route path="/about" element={<AboutUs />} />
              
              {/* Privacy Policy */}
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              
              {/* Terms & Conditions */}
              <Route path="/terms-conditions" element={<TermsConditions />} />
              
              {/* Top-up Coins */}
              <Route path="/topup-coins" element={<TopUpCoins />} />
              
              {/* Catch-all route */}
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </TranslationProvider>
    </ThemeProvider>
  </QueryClientProvider>;
export default App;