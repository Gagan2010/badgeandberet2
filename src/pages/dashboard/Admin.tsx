import DashboardLayout from "@/components/layout/DashboardLayout";
import AdminDashboard from "@/components/dashboard/AdminDashboard";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";

const Admin = () => {
  const { user, userFullName } = useAuth();
  
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <DashboardLayout role="admin" userName={userFullName || user?.email || "Admin"}>
        <AdminDashboard />
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default Admin;