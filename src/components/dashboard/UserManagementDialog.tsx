import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Upload, User, Mail, Calendar, Shield, Trash2, Ban, RotateCcw, UserX, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UserManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: any;
  onUserUpdated: () => void;
}

const UserManagementDialog: React.FC<UserManagementDialogProps> = ({
  open,
  onOpenChange,
  user,
  onUserUpdated
}) => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    is_active: true,
    is_premium: false,
    is_available: true
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPermanentDeleteDialog, setShowPermanentDeleteDialog] = useState(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userStats, setUserStats] = useState({
    totalTests: 0,
    completedTests: 0,
    averageScore: 0,
    joinDate: '',
    lastActive: ''
  });

  const { toast } = useToast();

  useEffect(() => {
    if (user && open) {
      setFormData({
        full_name: user.full_name || '',
        email: user.email || '',
        is_active: user.is_active ?? true,
        is_premium: user.is_premium ?? false,
        is_available: user.is_available ?? true
      });
      setAvatarPreview(user.avatar_url || '');
      fetchUserStats();
    }
  }, [user, open]);

  const fetchUserStats = async () => {
    if (!user) return;

    try {
      // Fetch user tests and evaluations
      const { data: testsData } = await supabase
        .from('tests')
        .select(`
          *,
          evaluations(score, evaluated_at)
        `)
        .eq('candidate_id', user.user_id);

      const totalTests = testsData?.length || 0;
      const completedTests = testsData?.filter(test => test.evaluations?.length > 0).length || 0;
      const scores = testsData?.filter(test => test.evaluations?.length > 0)
        .map(test => test.evaluations[0]?.score)
        .filter(score => score !== null) || [];
      const averageScore = scores.length > 0 ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;

      setUserStats({
        totalTests,
        completedTests,
        averageScore,
        joinDate: new Date(user.created_at).toLocaleDateString(),
        lastActive: user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'N/A'
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarFile || !user) return null;

    try {
      const fileExt = avatarFile.name.split('.').pop();
      const fileName = `${user.user_id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, avatarFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      throw error;
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      let avatarUrl = user.avatar_url;

      // Upload new avatar if selected
      if (avatarFile) {
        avatarUrl = await uploadAvatar();
      }

      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          email: formData.email,
          is_active: formData.is_active,
          is_premium: formData.is_premium,
          is_available: formData.is_available,
          ...(avatarUrl && { avatar_url: avatarUrl })
        })
        .eq('user_id', user.user_id);

      if (profileError) throw profileError;

      // Update auth user email if changed
      if (formData.email !== user.email) {
        const { error: authError } = await supabase.auth.admin.updateUserById(
          user.user_id,
          { email: formData.email }
        );
        if (authError) {
          console.warn('Could not update auth email:', authError);
        }
      }

      toast({
        title: "User updated successfully",
        description: `${formData.full_name}'s profile has been updated.`,
      });

      onUserUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating user:', error);
      toast({
        title: "Error",
        description: "Failed to update user profile",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      // Note: This will soft-delete by setting is_active to false
      // Complete deletion requires careful handling of related records
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: false })
        .eq('user_id', user.user_id);

      if (error) throw error;

      toast({
        title: "User deactivated",
        description: `${user.full_name} has been deactivated successfully.`,
      });

      onUserUpdated();
      onOpenChange(false);
      setShowDeleteDialog(false);
    } catch (error) {
      console.error('Error deactivating user:', error);
      toast({
        title: "Error",
        description: "Failed to deactivate user",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      // Call edge function to delete user with service role
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(
        `https://ftiapvtjpzdgchzmswpu.supabase.co/functions/v1/delete-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ userId: user.user_id }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete user');
      }

      toast({
        title: "User permanently deleted",
        description: `${user.full_name} has been permanently deleted.`,
      });

      onUserUpdated();
      onOpenChange(false);
      setShowPermanentDeleteDialog(false);
    } catch (error: any) {
      console.error('Error permanently deleting user:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to permanently delete user",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBlockUser = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_active: false,
          is_available: false 
        })
        .eq('user_id', user.user_id);

      if (error) throw error;

      toast({
        title: "User blocked",
        description: `${user.full_name} has been blocked successfully.`,
      });

      onUserUpdated();
      onOpenChange(false);
      setShowBlockDialog(false);
    } catch (error) {
      console.error('Error blocking user:', error);
      toast({
        title: "Error",
        description: "Failed to block user",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="h-4 w-4" />;
      case 'teacher':
        return <User className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'destructive';
      case 'teacher':
        return 'default';
      default:
        return 'secondary';
    }
  };

  if (!user) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {getRoleIcon(user.role)}
              User Management - {user.full_name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* User Overview Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">User Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={avatarPreview} />
                      <AvatarFallback>
                        {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1 cursor-pointer hover:bg-primary/90">
                      <Upload className="h-3 w-3" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={getRoleBadgeVariant(user.role)}>
                        {user.role}
                      </Badge>
                      <Badge variant={user.is_active ? "default" : "secondary"}>
                        {user.is_active ? "Active" : "Inactive"}
                      </Badge>
                      {user.is_premium && <Badge variant="outline">Premium</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">ID: {user.user_id}</p>
                  </div>
                </div>

                {user.role === 'candidate' && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary">{userStats.totalTests}</p>
                      <p className="text-xs text-muted-foreground">Total Tests</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-success">{userStats.completedTests}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-warning">{userStats.averageScore}%</p>
                      <p className="text-xs text-muted-foreground">Avg Score</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-muted-foreground">{user.free_tests_used || 0}</p>
                      <p className="text-xs text-muted-foreground">Free Tests Used</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Edit Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Edit Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      placeholder="Enter full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="Enter email address"
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-medium">Account Settings</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Active Status</Label>
                        <p className="text-sm text-muted-foreground">
                          Allow user to login and access the platform
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_active}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                      />
                    </div>

                    {user.role === 'candidate' && (
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Premium Status</Label>
                          <p className="text-sm text-muted-foreground">
                            Grant premium features access
                          </p>
                        </div>
                        <Switch
                          checked={formData.is_premium}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_premium: checked })}
                        />
                      </div>
                    )}

                    {user.role === 'teacher' && (
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Available for Assignment</Label>
                          <p className="text-sm text-muted-foreground">
                            Allow automatic test assignment to this teacher
                          </p>
                        </div>
                        <Switch
                          checked={formData.is_available}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Joined:</span>
                  <span>{userStats.joinDate}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <RotateCcw className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Last Active:</span>
                  <span>{userStats.lastActive}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Current Email:</span>
                  <span>{user.email}</span>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col gap-4 pt-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={isLoading}
                >
                  <Ban className="h-4 w-4 mr-2" />
                  Deactivate
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowBlockDialog(true)}
                  disabled={isLoading}
                >
                  <UserX className="h-4 w-4 mr-2" />
                  Block User
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowPermanentDeleteDialog(true)}
                  disabled={isLoading}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Permanent Delete
                </Button>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate User Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate {user.full_name}'s account? 
              This will prevent them from logging in and accessing the platform.
              This action can be reversed by reactivating the account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Block Confirmation Dialog */}
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block User Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to block {user.full_name}'s account? 
              This will immediately prevent them from logging in and disable all access.
              This action can be reversed by unblocking the account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlockUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Block User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Permanent Delete Confirmation Dialog */}
      <AlertDialog open={showPermanentDeleteDialog} onOpenChange={setShowPermanentDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Permanently Delete User
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p className="font-semibold text-red-600">
                ⚠️ DANGER: This action cannot be undone!
              </p>
              <p>
                Are you sure you want to permanently delete {user.full_name}'s account? 
                This will:
              </p>
              <ul className="list-disc ml-4 space-y-1">
                <li>Delete their profile and all personal data</li>
                <li>Remove all their test submissions and results</li>
                <li>Delete payment history</li>
                <li>Remove their authentication account</li>
              </ul>
              <p className="font-semibold">
                This action is irreversible and cannot be undone.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handlePermanentDelete} 
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Permanently Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default UserManagementDialog;