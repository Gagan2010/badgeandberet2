import DashboardLayout from "@/components/layout/DashboardLayout";
import EnhancedCandidateDashboard from "@/components/dashboard/EnhancedCandidateDashboard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";

const CandidateClassroom = () => {
  const { user, userFullName } = useAuth();

  return (
    <ProtectedRoute allowedRoles={["candidate"]}>
      <DashboardLayout
        role="candidate"
        userName={userFullName || user?.email || "Candidate"}
      >
        <EnhancedCandidateDashboard />
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default CandidateClassroom;
