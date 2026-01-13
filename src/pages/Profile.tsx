import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const ProfilePage = () => {
  const { user, userFullName, userRole } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const resolvedRole: "candidate" | "teacher" | "admin" =
    userRole === "admin" || userRole === "teacher"
      ? (userRole as "admin" | "teacher")
      : "candidate";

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
        setProfile(data);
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

  const roleLabel = profile?.role ?? userRole ?? "candidate";

  const capitalizedRole =
    typeof roleLabel === "string"
      ? roleLabel.charAt(0).toUpperCase() + roleLabel.slice(1)
      : "Candidate";

  return (
    <ProtectedRoute allowedRoles={["candidate", "teacher", "admin"]}>
      <DashboardLayout
        role={resolvedRole}
        userName={userFullName || user?.email || "User"}
      >
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Profile</h1>
            <p className="text-muted-foreground">
              View your account details and subscription status.
            </p>
          </div>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Profile summary</CardTitle>
              {profile?.is_premium && (
                <Badge variant="outline" className="border-ssb-gold text-ssb-gold">
                  Premium
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="font-medium">Name:</span>{" "}
                {profile?.full_name || userFullName || "—"}
              </p>
              <p>
                <span className="font-medium">Email:</span>{" "}
                {profile?.email || user?.email || "—"}
              </p>
              <p>
                <span className="font-medium">Role:</span>{" "}
                {capitalizedRole}
              </p>
              <p>
                <span className="font-medium">Free tests used:</span>{" "}
                {profile?.free_tests_used ?? 0}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Profile info is synced with your SSB Prep Hub account. You can update your name,
                avatar, and preferences from the Settings panel.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default ProfilePage;
