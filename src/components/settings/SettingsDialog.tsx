import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/hooks/useTranslation";
import { supabase } from "@/integrations/supabase/client";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { useTheme } from "next-themes";
import { Moon, Sun, Globe, User, Bell, Shield, Palette, Key, Eye, EyeOff } from "lucide-react";
import { AvatarSelector } from "@/components/ui/avatar-selector";

interface UserSettings {
  full_name: string;
  email: string;
  avatar_url: string;
  language: string;
  notifications_enabled: boolean;
  email_notifications: boolean;
  auto_logout: boolean;
}

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SettingsDialog = ({ open, onOpenChange }: SettingsDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { t, language, setLanguage } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [fetchingSettings, setFetchingSettings] = useState(true);
  
  // Password change states
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

const form = useForm<UserSettings>({
  defaultValues: {
    full_name: "",
    email: "",
    avatar_url: "",
    language: "english",
    notifications_enabled: true,
    email_notifications: true,
    auto_logout: false,
  },
});

  useEffect(() => {
    if (open && user) {
      fetchSettings();
    }
  }, [open, user]);

  const fetchSettings = async () => {
    try {
      setFetchingSettings(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, email, avatar_url')
        .eq('user_id', user?.id)
        .single();
      
      if (error) throw error;
      
      if (data) {
        form.reset({
          full_name: data.full_name || "",
          email: data.email || "",
          avatar_url: data.avatar_url || "",
          language: language,
          notifications_enabled: localStorage.getItem('notifications_enabled') !== 'false',
          email_notifications: localStorage.getItem('email_notifications') !== 'false',
          auto_logout: localStorage.getItem('auto_logout') === 'true',
        });
      }
    } catch (error: any) {
      console.error('Error fetching settings:', error);
      toast({
        title: t("error"),
        description: t("failedToLoadSettings"),
        variant: "destructive",
      });
    } finally {
      setFetchingSettings(false);
    }
  };

  const onSubmit = async (data: UserSettings) => {
    try {
      setLoading(true);
      
      // Update profile in database
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: data.full_name,
          email: data.email,
          avatar_url: data.avatar_url,
        })
        .eq('user_id', user?.id);
      
      if (error) throw error;
      
      // Save preferences and update language
      setLanguage(data.language as 'english' | 'hindi');
      localStorage.setItem('notifications_enabled', data.notifications_enabled.toString());
      localStorage.setItem('email_notifications', data.email_notifications.toString());
      localStorage.setItem('auto_logout', data.auto_logout.toString());
      
      toast({
        title: t("success"),
        description: t("settingsUpdated"),
      });
      
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating settings:', error);
      toast({
        title: t("error"), 
        description: t("failedToUpdateSettings"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {t("settingsTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("settingsDescription")}
          </DialogDescription>
        </DialogHeader>
        
        {fetchingSettings ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">{t("loading")}</span>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Profile Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <User className="h-5 w-5" />
                    {t("profileInformation")}
                  </CardTitle>
                  <CardDescription>
                    {t("profileDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("fullName")}</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("email")}</FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="Enter your email" 
                            disabled
                            className="bg-muted cursor-not-allowed"
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>Email cannot be changed.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="avatar_url"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Profile Picture</FormLabel>
                        <FormControl>
                          <div>
                            <AvatarSelector
                              currentAvatar={field.value}
                              onAvatarChange={(url) => field.onChange(url)}
                              size="md"
                              allowUpload={false}
                            />
                          </div>
                        </FormControl>
                        <FormDescription>Select a military preset avatar.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Appearance Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Palette className="h-5 w-5" />
                    {t("appearance")}
                  </CardTitle>
                  <CardDescription>
                    {t("appearanceDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">{t("theme")}</Label>
                      <div className="text-sm text-muted-foreground">
                        {t("themeDescription")}
                      </div>
                    </div>
                    <Select value={theme} onValueChange={setTheme}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">
                          <div className="flex items-center gap-2">
                            <Sun className="h-4 w-4" />
                            {t("light")}
                          </div>
                        </SelectItem>
                        <SelectItem value="dark">
                          <div className="flex items-center gap-2">
                            <Moon className="h-4 w-4" />
                            {t("dark")}
                          </div>
                        </SelectItem>
                        <SelectItem value="system">{t("system")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Language & Region Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Globe className="h-5 w-5" />
                    {t("languageRegion")}
                  </CardTitle>
                  <CardDescription>
                    {t("languageDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="language"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("language")}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a language" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="english">English</SelectItem>
                            <SelectItem value="hindi">हिंदी (Hindi)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          {t("languageSelectDescription")}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Notifications Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Bell className="h-5 w-5" />
                    {t("notifications")}
                  </CardTitle>
                  <CardDescription>
                    {t("notificationsDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="notifications_enabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            {t("pushNotifications")}
                          </FormLabel>
                          <FormDescription>
                            {t("pushNotificationsDescription")}
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email_notifications"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            {t("emailNotifications")}
                          </FormLabel>
                          <FormDescription>
                            {t("emailNotificationsDescription")}
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Security Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="h-5 w-5" />
                    {t("security")}
                  </CardTitle>
                  <CardDescription>
                    {t("securityDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="auto_logout"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            {t("autoLogout")}
                          </FormLabel>
                          <FormDescription>
                            {t("autoLogoutDescription")}
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Change Password Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Key className="h-5 w-5" />
                    Change Password
                  </CardTitle>
                  <CardDescription>
                    Update your account password
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!showPasswordSection ? (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowPasswordSection(true)}
                      className="w-full"
                    >
                      <Key className="h-4 w-4 mr-2" />
                      Change Password
                    </Button>
                  ) : (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <div className="relative">
                          <Input
                            id="new-password"
                            type={showNewPassword ? "text" : "password"}
                            placeholder="Enter new password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                          >
                            {showNewPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm New Password</Label>
                        <div className="relative">
                          <Input
                            id="confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setShowPasswordSection(false);
                            setNewPassword("");
                            setConfirmPassword("");
                          }}
                          disabled={changingPassword}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          disabled={changingPassword || !newPassword || !confirmPassword}
                          onClick={async () => {
                            if (newPassword.length < 6) {
                              toast({
                                title: "Error",
                                description: "Password must be at least 6 characters",
                                variant: "destructive",
                              });
                              return;
                            }
                            
                            if (newPassword !== confirmPassword) {
                              toast({
                                title: "Error",
                                description: "Passwords do not match",
                                variant: "destructive",
                              });
                              return;
                            }
                            
                            try {
                              setChangingPassword(true);
                              const { error } = await supabase.auth.updateUser({
                                password: newPassword
                              });
                              
                              if (error) throw error;
                              
                              toast({
                                title: "Success",
                                description: "Password updated successfully",
                              });
                              
                              setShowPasswordSection(false);
                              setNewPassword("");
                              setConfirmPassword("");
                            } catch (error: any) {
                              console.error('Error changing password:', error);
                              toast({
                                title: "Error",
                                description: error.message || "Failed to change password",
                                variant: "destructive",
                              });
                            } finally {
                              setChangingPassword(false);
                            }
                          }}
                        >
                          {changingPassword ? "Updating..." : "Update Password"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                >
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? t("saving") : t("saveSettings")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};