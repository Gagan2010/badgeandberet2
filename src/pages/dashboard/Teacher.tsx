import DashboardLayout from "@/components/layout/DashboardLayout";
import TeacherDashboard from "@/components/dashboard/TeacherDashboard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";

const Teacher = () => {
  const { user, userFullName } = useAuth();
  
  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <DashboardLayout role="teacher" userName={userFullName || user?.email || "Teacher"}>
        <TeacherDashboard />
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default Teacher;