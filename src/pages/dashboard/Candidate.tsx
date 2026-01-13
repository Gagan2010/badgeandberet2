import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import CandidateDashboard from "@/components/dashboard/CandidateDashboard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import PasswordSetupDialog from "@/components/auth/PasswordSetupDialog";

const Candidate = () => {
  const { user, userFullName } = useAuth();
  const [showPasswordSetup, setShowPasswordSetup] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Check if user signed up via OAuth (Google) and hasn't set password
    // Check multiple locations where provider info might be stored
    const appMetaProvider = user.app_metadata?.provider;
    const appMetaProviders = user.app_metadata?.providers;
    const hasGoogleIdentity = user.identities?.some(id => id.provider === "google");
    
    const isOAuthUser = appMetaProvider === "google" || 
                        (Array.isArray(appMetaProviders) && appMetaProviders.includes("google")) ||
                        hasGoogleIdentity;
    
    console.log("Password setup check:", {
      userId: user.id,
      appMetaProvider,
      appMetaProviders,
      hasGoogleIdentity,
      isOAuthUser,
      identities: user.identities
    });

    // Check if we've already shown this dialog or user skipped it
    const hasSkipped = localStorage.getItem("password_setup_skipped") === "true";
    const hasSetPassword = localStorage.getItem(`password_set_${user.id}`) === "true";

    console.log("Password setup localStorage:", { hasSkipped, hasSetPassword });

    // Show dialog for OAuth users who haven't set password yet
    if (isOAuthUser && !hasSkipped && !hasSetPassword) {
      // Small delay to let the dashboard load first
      const timer = setTimeout(() => {
        console.log("Showing password setup dialog");
        setShowPasswordSetup(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const handlePasswordSetupSuccess = () => {
    if (user) {
      localStorage.setItem(`password_set_${user.id}`, "true");
    }
    setShowPasswordSetup(false);
  };

  const handlePasswordSetupClose = () => {
    setShowPasswordSetup(false);
  };

  return (
    <ProtectedRoute allowedRoles={['candidate']}>
      <DashboardLayout role="candidate" userName={userFullName || user?.email || "Candidate"}>
        <CandidateDashboard />
      </DashboardLayout>

      <PasswordSetupDialog
        open={showPasswordSetup}
        onClose={handlePasswordSetupClose}
        onSuccess={handlePasswordSetupSuccess}
      />
    </ProtectedRoute>
  );
};

export default Candidate;