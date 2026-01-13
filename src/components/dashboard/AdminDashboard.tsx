import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { FileUpload } from '@/components/ui/file-upload';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Users, GraduationCap, FileText, TrendingUp, Plus, Download, AlertTriangle, Edit, Eye, Shield, Activity, UserPlus, TestTube, Upload, Clock, CheckCircle, Settings, Trash2, Ban, Star, Search, Globe, BarChart3, ArrowUpRight, ArrowDownRight, Zap, Bell } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useAuth } from '@/hooks/useAuth';
import UserManagementDialog from './UserManagementDialog';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { SupportTicketManagement } from "@/components/support/SupportTicketManagement";
import { TestLibraryManagement } from "./TestLibraryManagement";
import { WalletManagement } from "./WalletManagement";
import { Switch } from "@/components/ui/switch";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import CandidatePIQViewer from "./CandidatePIQViewer";
import CreateTestsManagement from "./CreateTestsManagement";
import WATAdminManagement from "./WATAdminManagement";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTeachers: 0,
    totalTests: 0,
    totalRevenue: 0,
    pendingEvaluations: 0,
    completedToday: 0,
    averageScore: 0,
    overdueEvaluations: 0
  });
  const [teachers, setTeachers] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [testCategories, setTestCategories] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [mentorshipRequests, setMentorshipRequests] = useState<any[]>([]);
  const [overdueTests, setOverdueTests] = useState<any[]>([]);
  const [screeningVideoUrl, setScreeningVideoUrl] = useState("");
  const [screeningDescription, setScreeningDescription] = useState("");
  const [screeningInstructions, setScreeningInstructions] = useState("");
  
  // Search and pagination states
  const [candidateSearch, setCandidateSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [candidatePage, setCandidatePage] = useState(1);
  const [teacherPage, setTeacherPage] = useState(1);
  const [assignmentPage, setAssignmentPage] = useState(1);
  const [newRegistrationsPage, setNewRegistrationsPage] = useState(1);
  const [newRegistrationsSearch, setNewRegistrationsSearch] = useState('');
  const itemsPerPage = 10;
  
  // Dialog states
  const [showCreateTeacherDialog, setShowCreateTeacherDialog] = useState(false);
  const [showCreateCategoryDialog, setShowCreateCategoryDialog] = useState(false);
  const [showEditCategoryDialog, setShowEditCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [showUserManagementDialog, setShowUserManagementDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedEvaluation, setSelectedEvaluation] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [evaluationForm, setEvaluationForm] = useState({
    score: '',
    feedback: '',
    leadership: '',
    decisionMaking: '',
    communication: '',
    analyticalSkills: ''
  });
  
  // Form states
  const [newTeacher, setNewTeacher] = useState({
    email: '',
    fullName: '',
    phone: '',
    password: ''
  });
  const [newCategory, setNewCategory] = useState({
    name: '',
    category: '',
    description: '',
    duration: 60,
    token_price: 50
  });
  
  const { toast } = useToast();
  const { user } = useAuth();
  const { uploadFile, uploading, uploadProgress } = useFileUpload({
    bucket: 'evaluation-results',
    folder: 'evaluations'
  });
  const { settings: siteSettings, updateSetting: updateSiteSetting } = useSiteSettings();

  useEffect(() => {
    fetchAdminData();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel('admin-uploads')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'test_responses' },
        () => {
          fetchAdminData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'evaluations' },
        () => {
          fetchAdminData();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      fetchAdminData();
    }, 10000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  const fetchAdminData = async () => {
    try {
      // Fetch teachers
      const { data: teachersData } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'teacher');
      setTeachers(teachersData || []);

      // Fetch candidates
      const { data: candidatesData } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'candidate');
      setCandidates(candidatesData || []);

      // Fetch mentorship requests (admin can view all via RLS)
      const { data: mentorshipData, error: mentorshipError } = await supabase
        .from('mentorship_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (mentorshipError) console.error('Error fetching mentorship requests:', mentorshipError);
      setMentorshipRequests(mentorshipData || []);

      // Fetch test categories
      const { data: testCategoriesData } = await supabase
        .from('test_categories')
        .select('*')
        .order('created_at', { ascending: false });
      setTestCategories(testCategoriesData || []);

      // Initialise screening config from "Screening Test" category if present
      const screeningCategory = (testCategoriesData || []).find((cat: any) => cat.name === 'Screening Test');
      if (screeningCategory) {
        setScreeningVideoUrl(screeningCategory.video_url || "");
        setScreeningDescription(screeningCategory.description || "");
        setScreeningInstructions(screeningCategory.instructions || "");
      }

      // Fetch payments
      const { data: paymentsData } = await supabase
        .from('payments')
        .select('*')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(10);
      setPayments(paymentsData || []);

      // Fetch tests with assignments and evaluations
      const { data: testsData } = await supabase
        .from('tests')
        .select(`
          *,
          test_categories(name, category),
          test_responses(*),
          evaluations(*),
          test_library(order_index, title)
        `)
        .order('created_at', { ascending: false });
      
      // Fetch candidate profiles separately and match them
      const candidateIds = testsData?.map(test => test.candidate_id).filter(Boolean) || [];
      const { data: candidateProfiles } = candidateIds.length > 0 ? await supabase
        .from('profiles')
        .select('user_id, full_name, email, is_premium')
        .in('user_id', candidateIds) : { data: [] } as { data: any[] };

      // Fetch teacher profiles separately and match them  
      const teacherIds = testsData?.map(test => test.assigned_teacher_id).filter(Boolean) || [];
      const { data: teacherProfiles } = teacherIds.length > 0 ? await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', teacherIds) : { data: [] } as { data: any[] };

      // Enrich tests with profile data
      const enrichedTests = testsData?.map(test => ({
        ...test,
        candidate_profile: candidateProfiles?.find(p => p.user_id === test.candidate_id),
        teacher_profile: teacherProfiles?.find(p => p.user_id === test.assigned_teacher_id)
      })) || [];

      setTests(enrichedTests);

      // Fetch notifications
      const { data: notificationsData } = await supabase
        .from('notifications')
        .select('*')
        .eq('type', 'warning')
        .order('created_at', { ascending: false })
        .limit(5);
      setNotifications(notificationsData || []);

      // Calculate stats
      const totalUsers = (teachersData?.length || 0) + (candidatesData?.length || 0);
      const totalRevenue = paymentsData?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) || 0;
      const pendingEvaluations = enrichedTests?.filter(test => test.status === 'submitted').length || 0;
      const completedToday = enrichedTests?.filter(test => {
        const today = new Date().toDateString();
        return test.evaluations?.some((evaluation: any) => new Date(evaluation.evaluated_at).toDateString() === today);
      }).length || 0;
      const evaluatedTests = enrichedTests?.filter(test => test.evaluations?.length > 0) || [];
      const averageScore = evaluatedTests.length > 0 
        ? evaluatedTests.reduce((sum, test) => sum + (test.evaluations[0]?.score || 0), 0) / evaluatedTests.length 
        : 0;
      
      // Calculate overdue evaluations (assigned more than 24 hours ago without evaluation)
      const now = new Date();
      const overdueEvaluations = enrichedTests?.filter(test => {
        if (test.status !== 'submitted' || test.evaluations?.length > 0 || !test.assigned_at) return false;
        const assignedAt = new Date(test.assigned_at);
        const hoursSinceAssigned = (now.getTime() - assignedAt.getTime()) / (1000 * 60 * 60);
        return hoursSinceAssigned > 24;
      }) || [];
      
      // Set overdue tests for display in alerts
      setOverdueTests(overdueEvaluations);
      
      setStats({
        totalUsers,
        totalTeachers: teachersData?.length || 0,
        totalTests: enrichedTests?.length || 0,
        totalRevenue,
        pendingEvaluations,
        completedToday,
        averageScore: Math.round(averageScore),
        overdueEvaluations: overdueEvaluations.length
      });

    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch admin data",
        variant: "destructive"
      });
    }
  };

  const createTeacher = async () => {
    if (!newTeacher.email || !newTeacher.fullName || !newTeacher.password) {
      toast({
        title: "Missing fields",
        description: "Email, full name, and password are required.",
        variant: "destructive"
      });
      return;
    }

    if (newTeacher.password.length < 6) {
      toast({
        title: "Weak password",
        description: "Password must be at least 6 characters.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Get current session for authorization
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Call edge function to create teacher with proper role assignment
      const { data, error } = await supabase.functions.invoke('create-teacher', {
        body: {
          email: newTeacher.email,
          password: newTeacher.password,
          fullName: newTeacher.fullName
        }
      });

      if (error) {
        throw error;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: "Teacher created successfully",
        description: `Teacher account created for ${newTeacher.email}.`,
      });

      setShowCreateTeacherDialog(false);
      setNewTeacher({ email: '', fullName: '', phone: '', password: '' });
      fetchAdminData();
    } catch (error: any) {
      console.error('Error creating teacher:', error);
      const errorMessage = error?.message?.includes('already') 
        ? "This email is already registered. Please use a different email."
        : error?.message || "Failed to create teacher account";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const createTestCategory = async () => {
    try {
      const { error } = await supabase
        .from('test_categories')
        .insert({
          name: newCategory.name,
          category: newCategory.category as any,
          description: newCategory.description,
          duration_minutes: newCategory.duration,
          token_price: newCategory.token_price
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Test category created",
        description: `${newCategory.name} has been added successfully`,
      });

      setShowCreateCategoryDialog(false);
      setNewCategory({
        name: '',
        category: '',
        description: '',
        duration: 60,
        token_price: 50
      });
      fetchAdminData();
    } catch (error) {
      console.error('Error creating test:', error);
      toast({
        title: "Error",
        description: "Failed to create test category",
        variant: "destructive"
      });
    }
  };

  const updateTestCategory = async () => {
    try {
      const { error } = await supabase
        .from('test_categories')
        .update({
          name: editingCategory.name,
          category: editingCategory.category as any,
          description: editingCategory.description,
          duration_minutes: editingCategory.duration_minutes,
          token_price: editingCategory.token_price
        })
        .eq('id', editingCategory.id);

      if (error) {
        throw error;
      }

      toast({
        title: "Test category updated",
        description: `${editingCategory.name} has been updated successfully`,
      });

      setShowEditCategoryDialog(false);
      setEditingCategory(null);
      fetchAdminData();
    } catch (error) {
      console.error('Error updating category:', error);
      toast({
        title: "Error",
        description: "Failed to update test category",
        variant: "destructive"
      });
    }
  };

  const saveScreeningConfig = async () => {
    try {
      const existing = testCategories.find((cat: any) => cat.name === 'Screening Test');

      if (existing) {
        const { error } = await supabase
          .from('test_categories')
          .update({
            video_url: screeningVideoUrl || null,
            description: screeningDescription || null,
            instructions: screeningInstructions || null,
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('test_categories')
          .insert({
            name: 'Screening Test',
            category: 'psychology',
            description: screeningDescription || null,
            video_url: screeningVideoUrl || null,
            instructions: screeningInstructions || null,
            is_active: true,
          });

        if (error) throw error;
      }

      toast({
        title: 'Screening configuration saved',
        description: 'Screening Test content and video have been updated.',
      });

      fetchAdminData();
    } catch (error) {
      console.error('Error saving screening config:', error);
      toast({
        title: 'Error',
        description: 'Failed to save Screening Test configuration',
        variant: 'destructive',
      });
    }
  };

  const deleteTestCategory = async (categoryId: string, categoryName: string) => {
    try {
      const { error } = await supabase
        .from('test_categories')
        .delete()
        .eq('id', categoryId);

      if (error) {
        throw error;
      }

      toast({
        title: "Test category deleted",
        description: `${categoryName} has been deleted successfully`,
      });

      fetchAdminData();
    } catch (error) {
      console.error('Error deleting category:', error);
      toast({
        title: "Error",
        description: "Failed to delete test category",
        variant: "destructive"
      });
    }
  };

  const handleEditCategory = (category: any) => {
    setEditingCategory(category);
    setShowEditCategoryDialog(true);
  };

  const downloadReports = async () => {
    try {
      const { data: reportData } = await supabase
        .from('tests')
        .select(`
          *,
          test_categories(name),
          evaluations(score, feedback)
        `);

      // Get all candidate profiles for the tests
      const candidateIds = reportData?.map(test => test.candidate_id).filter(Boolean) || [];
      const { data: candidateProfiles } = candidateIds.length > 0 ? await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', candidateIds) : { data: [] };

      // Convert to CSV
      const csvHeaders = 'Test Name,Candidate Name,Candidate Email,Status,Score,Evaluation Date,Assigned Teacher\n';
      const csvData = reportData?.map((test: any) => {
        const candidate = candidateProfiles?.find(p => p.user_id === test.candidate_id);
        return `"${test.test_categories?.name || 'N/A'}","${candidate?.full_name || 'N/A'}","${candidate?.email || 'N/A'}","${test.status}","${test.evaluations?.[0]?.score || 'N/A'}","${test.submitted_at || 'N/A'}","${test.assigned_teacher_id || 'Not Assigned'}"`;
      }).join('\n') || '';

      const blob = new Blob([csvHeaders + csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `test-reports-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Report downloaded",
        description: "Test reports have been downloaded successfully",
      });
    } catch (error) {
      console.error('Error downloading reports:', error);
      toast({
        title: "Error",
        description: "Failed to download reports",
        variant: "destructive"
      });
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: !currentStatus })
        .eq('user_id', userId);

      if (error) throw error;

      toast({
        title: "Status updated",
        description: `User has been ${!currentStatus ? 'activated' : 'deactivated'}`,
      });

      fetchAdminData();
    } catch (error) {
      console.error('Error updating user status:', error);
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive"
      });
    }
  };

  const openUserManagement = (user: any) => {
    setSelectedUser(user);
    setShowUserManagementDialog(true);
  };

  // Filter and pagination logic
  const filteredCandidates = candidates.filter(candidate => 
    candidate.full_name?.toLowerCase().includes(candidateSearch.toLowerCase()) ||
    candidate.email?.toLowerCase().includes(candidateSearch.toLowerCase())
  );
  
  const filteredTeachers = teachers.filter(teacher => 
    teacher.full_name?.toLowerCase().includes(teacherSearch.toLowerCase()) ||
    teacher.email?.toLowerCase().includes(teacherSearch.toLowerCase())
  );
  
  const filteredAssignments = tests.filter(test => 
    test.candidate_profile?.full_name?.toLowerCase().includes(assignmentSearch.toLowerCase()) ||
    test.candidate_profile?.email?.toLowerCase().includes(assignmentSearch.toLowerCase()) ||
    test.test_categories?.name?.toLowerCase().includes(assignmentSearch.toLowerCase()) ||
    test.teacher_profile?.full_name?.toLowerCase().includes(assignmentSearch.toLowerCase())
  );

  // Paginated data
  const paginatedCandidates = filteredCandidates.slice(
    (candidatePage - 1) * itemsPerPage,
    candidatePage * itemsPerPage
  );
  
  const paginatedTeachers = filteredTeachers.slice(
    (teacherPage - 1) * itemsPerPage,
    teacherPage * itemsPerPage
  );
  
  const paginatedAssignments = filteredAssignments.slice(
    (assignmentPage - 1) * itemsPerPage,
    assignmentPage * itemsPerPage
  );

  const pendingAssignments = paginatedAssignments.filter(
    (test: any) => !test.evaluations || test.evaluations.length === 0
  );
  const completedAssignments = paginatedAssignments.filter(
    (test: any) => test.evaluations && test.evaluations.length > 0
  );

  // Pagination info
  const candidateTotalPages = Math.ceil(filteredCandidates.length / itemsPerPage);
  const teacherTotalPages = Math.ceil(filteredTeachers.length / itemsPerPage);
  const assignmentTotalPages = Math.ceil(filteredAssignments.length / itemsPerPage);

  // New registrations logic (candidates registered in last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const newRegistrations = candidates.filter(candidate => {
    const createdAt = new Date(candidate.created_at);
    return createdAt >= sevenDaysAgo;
  }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const filteredNewRegistrations = newRegistrations.filter(candidate => 
    candidate.full_name?.toLowerCase().includes(newRegistrationsSearch.toLowerCase()) ||
    candidate.email?.toLowerCase().includes(newRegistrationsSearch.toLowerCase())
  );

  const paginatedNewRegistrations = filteredNewRegistrations.slice(
    (newRegistrationsPage - 1) * itemsPerPage,
    newRegistrationsPage * itemsPerPage
  );

  const newRegistrationsTotalPages = Math.ceil(filteredNewRegistrations.length / itemsPerPage);

  const renderPagination = (currentPage: number, totalPages: number, setPage: (page: number) => void) => {
    if (totalPages <= 1) return null;
    
    return (
      <Pagination className="mt-4">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                if (currentPage > 1) setPage(currentPage - 1);
              }}
              className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
            />
          </PaginationItem>
          
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <PaginationItem key={page}>
              <PaginationLink 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  setPage(page);
                }}
                isActive={currentPage === page}
              >
                {page}
              </PaginationLink>
            </PaginationItem>
          ))}
          
          <PaginationItem>
            <PaginationNext 
              href="#" 
              onClick={(e) => {
                e.preventDefault();
                if (currentPage < totalPages) setPage(currentPage + 1);
              }}
              className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  };

  const handleEvaluationSubmit = async () => {
    if (!selectedEvaluation) return;

    try {
      let resultFileUrl = null;
      
      if (selectedFile) {
        const fileName = `evaluation_${selectedEvaluation}_${Date.now()}`;
        resultFileUrl = await uploadFile(selectedFile, fileName);
        if (!resultFileUrl) return;
      }

      // Map rubric selections to numeric scores and create evaluation record
      const ratingToScore: Record<string, number> = {
        excellent: 100,
        good: 80,
        average: 60,
        'needs-improvement': 40,
      };
      const toScore = (v?: string) => (v ? ratingToScore[v] ?? null : null);

      const { error: evaluationError } = await supabase
        .from('evaluations')
        .insert({
          test_id: selectedEvaluation,
          evaluator_id: user?.id,
          score: parseInt(evaluationForm.score),
          feedback: evaluationForm.feedback,
          result_file_url: resultFileUrl,
          evaluated_at: new Date().toISOString(),
          leadership: toScore(evaluationForm.leadership),
          decision_making: toScore(evaluationForm.decisionMaking),
          communication: toScore(evaluationForm.communication),
          analytical_skills: toScore(evaluationForm.analyticalSkills),
        });

      if (evaluationError) throw evaluationError;

      // Update test status
      const { error: testError } = await supabase
        .from('tests')
        .update({ status: 'evaluated' })
        .eq('id', selectedEvaluation);

      if (testError) throw testError;

      // Send email notification to candidate
      const evaluation = tests.find(e => e.id === selectedEvaluation);
      if (evaluation?.candidate_profile?.email) {
        try {
          await supabase.functions.invoke('send-notification-email', {
            body: {
              candidateEmail: evaluation.candidate_profile.email,
              candidateName: evaluation.candidate_profile.full_name || 'Student',
              testCategory: evaluation.test_categories?.name || 'Test',
              evaluationId: selectedEvaluation,
            }
          });
        } catch (emailError) {
          console.error('Error sending notification email:', emailError);
          // Don't fail the evaluation if email fails
        }
      }

      toast({
        title: "Evaluation submitted successfully!",
        description: "The candidate has been notified via email.",
      });

      setSelectedEvaluation(null);
      setSelectedFile(null);
      setEvaluationForm({
        score: '',
        feedback: '',
        leadership: '',
        decisionMaking: '',
        communication: '',
        analyticalSkills: ''
      });
      
      fetchAdminData();
    } catch (error: any) {
      toast({
        title: "Evaluation failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const downloadCandidateResponse = async (filePath: string) => {
    try {
      // Generate signed URL for the candidate response file
      const { data, error } = await supabase.storage
        .from('candidate-responses')
        .createSignedUrl(filePath, 60); // 1 minute expiry

      if (error || !data) {
        throw new Error('Failed to generate download URL');
      }

      // Fetch the file content as blob
      const response = await fetch(data.signedUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary anchor element to trigger download
      const a = document.createElement('a');
      a.href = url;
      a.download = filePath.split('/').pop() || 'response.pdf';
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Download started",
        description: "The candidate response is being downloaded.",
      });
    } catch (error: any) {
      console.error('Download error:', error);
      toast({
        title: "Download failed",
        description: error.message || "Failed to download the file",
        variant: "destructive",
      });
    }
  };

  const assignTestToTeacher = async (testId: string) => {
    try {
      const existing = tests.find((t) => t.id === testId);
      if (existing?.assigned_teacher_id) {
        toast({
          title: "Already assigned",
          description: "This test is already assigned to a teacher.",
        });
        return;
      }

      const { data: teacherId, error } = await supabase.rpc('get_next_teacher');
      if (error) throw error;

      if (!teacherId) {
        toast({
          title: "No available teacher",
          description: "No active and available teacher was found.",
          variant: "destructive",
        });
        return;
      }

      const { error: updateError } = await supabase
        .from('tests')
        .update({
          assigned_teacher_id: teacherId,
          assigned_at: new Date().toISOString(),
          status: 'submitted',
        })
        .eq('id', testId);

      if (updateError) throw updateError;

      toast({
        title: "Assigned to teacher",
        description: "Test has been assigned to the next available teacher.",
      });

      fetchAdminData();
    } catch (error: any) {
      console.error('Assignment error:', error);
      toast({
        title: "Assignment failed",
        description: error.message || "Failed to assign teacher",
        variant: "destructive",
      });
    }
  };

  const getPaymentStatus = (test: any) => {
    return test.candidate_profile?.is_premium ? 'Paid' : 'Free';
  };

  if (selectedEvaluation) {
    const evaluation = tests.find(e => e.id === selectedEvaluation);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Evaluate Response</h2>
            <p className="text-muted-foreground">
              {evaluation?.candidate_profile?.full_name} - {evaluation?.test_categories?.name}
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setSelectedEvaluation(null)}
          >
            Back to Dashboard
          </Button>
        </div>

        {/* Candidate PIQ Section */}
        {evaluation?.candidate_id && (
          <div className="mb-6">
            <CandidatePIQViewer candidateId={evaluation.candidate_id} />
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Candidate Response */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Candidate Response
              </CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>Submitted: {new Date(evaluation?.submitted_at).toLocaleDateString()}</span>
                <Badge variant="outline">{evaluation?.test_categories?.name}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4 min-h-[300px] bg-muted/30">
                <p className="text-sm text-muted-foreground mb-2">Response Document:</p>
                <div className="bg-card p-4 rounded border">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm">
                      {evaluation?.test_responses?.[0]?.file_url?.split('/').pop() || 'response.pdf'}
                    </span>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => evaluation?.test_responses?.[0]?.file_url && 
                        downloadCandidateResponse(evaluation.test_responses[0].file_url)}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Click download to view the complete response submitted by the candidate.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Evaluation Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Submit Evaluation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Overall Score</label>
                <div className="flex items-center gap-2 mt-1">
                  <Input 
                    type="number" 
                    min="0" 
                    max="100" 
                    className="w-20"
                    placeholder="85"
                    value={evaluationForm.score}
                    onChange={(e) => setEvaluationForm(prev => ({ ...prev, score: e.target.value }))}
                  />
                  <span className="text-sm text-muted-foreground">out of 100</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Feedback Summary</label>
                <Textarea 
                  className="min-h-[100px] mt-1"
                  placeholder="Provide detailed feedback on the candidate's performance..."
                  value={evaluationForm.feedback}
                  onChange={(e) => setEvaluationForm(prev => ({ ...prev, feedback: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Evaluated Result (PDF)</label>
                <div className="mt-1">
                  <FileUpload
                    onFileSelect={setSelectedFile}
                    onFileRemove={() => setSelectedFile(null)}
                    selectedFile={selectedFile}
                    uploadProgress={uploadProgress}
                    uploading={uploading}
                    accept={{ 'application/pdf': ['.pdf'] }}
                    label="Upload Evaluation PDF"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium">Evaluation Criteria</h4>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { key: 'leadership', label: 'Leadership' },
                    { key: 'decisionMaking', label: 'Decision Making' },
                    { key: 'communication', label: 'Communication' },
                    { key: 'analyticalSkills', label: 'Analytical Skills' }
                  ].map((criteria) => (
                    <div key={criteria.key} className="flex items-center justify-between">
                      <span className="text-sm">{criteria.label}</span>
                      <Select 
                        value={evaluationForm[criteria.key as keyof typeof evaluationForm]}
                        onValueChange={(value) => setEvaluationForm(prev => ({ ...prev, [criteria.key]: value }))}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="excellent">Excellent</SelectItem>
                          <SelectItem value="good">Good</SelectItem>
                          <SelectItem value="average">Average</SelectItem>
                          <SelectItem value="needs-improvement">Needs Improvement</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>

              <Button 
                className="w-full gradient-primary"
                onClick={handleEvaluationSubmit}
                disabled={!evaluationForm.score || !evaluationForm.feedback || uploading}
              >
                {uploading ? 'Uploading...' : 'Submit Evaluation'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Analytics data
  const recentUploads = useMemo(() => {
    return tests
      .filter(test => test.test_responses?.length > 0)
      .sort((a, b) => {
        const dateA = new Date(a.test_responses?.[0]?.submitted_at || a.submitted_at || 0);
        const dateB = new Date(b.test_responses?.[0]?.submitted_at || b.submitted_at || 0);
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 5);
  }, [tests]);

  const weeklyTestData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    });
    
    return last7Days.map(day => {
      const count = tests.filter(test => {
        const testDate = new Date(test.created_at);
        return testDate.toLocaleDateString('en-US', { weekday: 'short' }) === day;
      }).length;
      return { day, tests: count };
    });
  }, [tests]);

  const testStatusDistribution = useMemo(() => {
    const pending = tests.filter(t => t.status === 'pending').length;
    const submitted = tests.filter(t => t.status === 'submitted').length;
    const evaluated = tests.filter(t => t.status === 'evaluated' || t.status === 'completed').length;
    return [
      { name: 'Pending', value: pending, color: 'hsl(var(--warning))' },
      { name: 'Submitted', value: submitted, color: 'hsl(var(--primary))' },
      { name: 'Evaluated', value: evaluated, color: 'hsl(var(--success))' },
    ];
  }, [tests]);

  const chartConfig = {
    tests: { label: "Tests", color: "hsl(var(--primary))" },
  };

  return (
    <div className="space-y-6">
      {/* Compact Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.totalUsers}</p>
              <p className="text-[10px] text-muted-foreground">Users</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-blue-500/20 flex items-center justify-center">
              <Shield className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.totalTeachers}</p>
              <p className="text-[10px] text-muted-foreground">Teachers</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center">
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.pendingEvaluations}</p>
              <p className="text-[10px] text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>

        <Card className={`hover:shadow-md transition-all ${stats.overdueEvaluations > 0 ? 'bg-gradient-to-br from-destructive/10 to-destructive/5 border-destructive/30' : 'bg-gradient-to-br from-muted to-muted/50'}`}>
          <CardContent className="p-3 flex items-center gap-2">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${stats.overdueEvaluations > 0 ? 'bg-destructive/20' : 'bg-muted-foreground/10'}`}>
              <AlertTriangle className={`h-4 w-4 ${stats.overdueEvaluations > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.overdueEvaluations}</p>
              <p className="text-[10px] text-muted-foreground">Overdue</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.completedToday}</p>
              <p className="text-[10px] text-muted-foreground">Today</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-purple-500/20 flex items-center justify-center">
              <Activity className="h-4 w-4 text-purple-600" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">{stats.averageScore}%</p>
              <p className="text-[10px] text-muted-foreground">Avg Score</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border-yellow-500/20 hover:shadow-md transition-all">
          <CardContent className="p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-yellow-600" />
            </div>
            <div>
              <p className="text-lg font-bold leading-none">₹{(stats.totalRevenue / 1000).toFixed(1)}k</p>
              <p className="text-[10px] text-muted-foreground">Revenue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Recent Uploads */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Upload className="h-4 w-4 text-primary" />
              Recent Uploads
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentUploads.length > 0 ? (
              recentUploads.map((test: any) => {
                const uploadTime = new Date(test.test_responses?.[0]?.submitted_at || test.submitted_at);
                const now = new Date();
                const diffMs = now.getTime() - uploadTime.getTime();
                const diffMins = Math.floor(diffMs / 60000);
                const diffHours = Math.floor(diffMins / 60);
                const timeAgo = diffHours > 0 ? `${diffHours}h ago` : diffMins > 0 ? `${diffMins}m ago` : 'Just now';
                
                return (
                  <div 
                    key={test.id} 
                    className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                    onClick={() => setSelectedEvaluation(test.id)}
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={test.candidate_profile?.avatar_url} />
                      <AvatarFallback className="text-xs">
                        {test.candidate_profile?.full_name?.split(' ').map((n: string) => n[0]).join('') || 'C'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{test.candidate_profile?.full_name || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground truncate">{test.test_categories?.name}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="text-[10px]">{timeAgo}</Badge>
                      <Badge 
                        variant={test.status === 'evaluated' ? 'default' : 'secondary'} 
                        className="text-[10px] ml-1"
                      >
                        {test.status}
                      </Badge>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Upload className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No recent uploads</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Weekly Test Activity Chart */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Weekly Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[180px] w-full">
              <BarChart data={weeklyTestData}>
                <XAxis dataKey="day" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="tests" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Test Status Distribution */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[180px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={testStatusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {testStatusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {testStatusDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-[10px] text-muted-foreground">{item.name}: {item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Management Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <div className="flex justify-between items-center">
        <TabsList className="h-8 p-0.5 gap-0.5 flex-wrap">
          <TabsTrigger value="overview" className="text-xs px-2 py-1 h-7">Overview</TabsTrigger>
          <TabsTrigger value="new-registrations" className="text-xs px-2 py-1 h-7">New Registrations</TabsTrigger>
          <TabsTrigger value="candidates" className="text-xs px-2 py-1 h-7">Candidates</TabsTrigger>
          <TabsTrigger value="teachers" className="text-xs px-2 py-1 h-7">Teachers</TabsTrigger>
          <TabsTrigger value="wallet" className="text-xs px-2 py-1 h-7">Wallet</TabsTrigger>
          <TabsTrigger value="tests" className="text-xs px-2 py-1 h-7">Categories</TabsTrigger>
          <TabsTrigger value="create-tests" className="text-xs px-2 py-1 h-7">Create Tests</TabsTrigger>
          <TabsTrigger value="wat-management" className="text-xs px-2 py-1 h-7">WAT Tests</TabsTrigger>
          <TabsTrigger value="test-library" className="text-xs px-2 py-1 h-7">Library</TabsTrigger>
          <TabsTrigger value="assignments" className="text-xs px-2 py-1 h-7">Assignments</TabsTrigger>
          <TabsTrigger value="mentorship" className="text-xs px-2 py-1 h-7">Mentorship</TabsTrigger>
          <TabsTrigger value="support" className="text-xs px-2 py-1 h-7">Support</TabsTrigger>
          <TabsTrigger value="alerts" className="text-xs px-2 py-1 h-7">Alerts</TabsTrigger>
          <TabsTrigger value="site-settings" className="text-xs px-2 py-1 h-7">Site Settings</TabsTrigger>
        </TabsList>
          
          <Button onClick={downloadReports} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Download Reports
          </Button>
        </div>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowCreateTeacherDialog(true)} className="justify-start">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Teacher
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowCreateCategoryDialog(true)} className="justify-start">
                  <TestTube className="h-4 w-4 mr-2" />
                  New Category
                </Button>
                <Button variant="outline" size="sm" onClick={downloadReports} className="justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Export Data
                </Button>
                <Button variant="outline" size="sm" onClick={() => fetchAdminData()} className="justify-start">
                  <Activity className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </CardContent>
            </Card>

            {/* Alerts Summary */}
            <Card className={overdueTests.length > 0 ? 'border-destructive/50' : ''}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  Active Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                {overdueTests.length > 0 ? (
                  <div className="space-y-2">
                    {overdueTests.slice(0, 3).map((test: any) => (
                      <div key={test.id} className="flex items-center gap-2 p-2 bg-destructive/10 rounded-lg">
                        <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0" />
                        <span className="text-xs truncate flex-1">
                          {test.candidate_profile?.full_name}'s {test.test_categories?.name} is overdue
                        </span>
                        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setSelectedEvaluation(test.id)}>
                          View
                        </Button>
                      </div>
                    ))}
                    {overdueTests.length > 3 && (
                      <p className="text-xs text-muted-foreground text-center">+{overdueTests.length - 3} more alerts</p>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 mx-auto mb-2 text-success opacity-50" />
                    <p className="text-sm">All caught up! No overdue evaluations.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="new-registrations" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-primary" />
                    New Registrations
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Students who registered in the last 7 days ({newRegistrations.length} total)
                  </p>
                </div>
                <Badge variant="secondary" className="text-lg px-4 py-1">
                  {newRegistrations.length} new
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search new registrations by name or email..."
                    value={newRegistrationsSearch}
                    onChange={(e) => {
                      setNewRegistrationsSearch(e.target.value);
                      setNewRegistrationsPage(1);
                    }}
                    className="pl-8"
                  />
                </div>
              </div>
              {paginatedNewRegistrations.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Avatar</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Registered</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Premium</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedNewRegistrations.map((candidate: any) => {
                      const registeredDate = new Date(candidate.created_at);
                      const now = new Date();
                      const diffTime = Math.abs(now.getTime() - registeredDate.getTime());
                      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                      const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
                      
                      let timeAgo = '';
                      if (diffDays > 0) {
                        timeAgo = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                      } else if (diffHours > 0) {
                        timeAgo = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                      } else {
                        timeAgo = 'Just now';
                      }

                      return (
                        <TableRow key={candidate.id}>
                          <TableCell>
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={candidate.avatar_url} alt={candidate.full_name} />
                              <AvatarFallback>
                                {candidate.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'C'}
                              </AvatarFallback>
                            </Avatar>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{candidate.full_name || 'No name'}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm">{candidate.email}</p>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{registeredDate.toLocaleDateString()}</p>
                              <p className="text-xs text-muted-foreground">{timeAgo}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={candidate.is_active ? "default" : "secondary"}>
                              {candidate.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={candidate.is_premium ? "default" : "outline"}>
                              {candidate.is_premium ? "Premium" : "Free"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => openUserManagement(candidate)}
                                title="View Details"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => openUserManagement(candidate)}
                                title="Manage User"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <UserPlus className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  {newRegistrationsSearch ? (
                    <p>No new registrations found matching "{newRegistrationsSearch}"</p>
                  ) : (
                    <p>No new student registrations in the last 7 days</p>
                  )}
                </div>
              )}
              {renderPagination(newRegistrationsPage, newRegistrationsTotalPages, setNewRegistrationsPage)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="candidates" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Candidate Management</CardTitle>
                  <p className="text-sm text-muted-foreground">Manage candidate accounts and activity</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search candidates by name or email..."
                    value={candidateSearch}
                    onChange={(e) => {
                      setCandidateSearch(e.target.value);
                      setCandidatePage(1); // Reset to first page when searching
                    }}
                    className="pl-8"
                  />
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Avatar</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Join Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Premium</TableHead>
                    <TableHead>Free Tests</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedCandidates.map((candidate: any) => (
                    <TableRow key={candidate.id}>
                      <TableCell>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={candidate.avatar_url} alt={candidate.full_name} />
                          <AvatarFallback>
                            {candidate.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'C'}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{candidate.full_name}</p>
                          <p className="text-sm text-muted-foreground">{candidate.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{candidate.email}</p>
                          <p className="text-sm text-muted-foreground">{candidate.phone || 'N/A'}</p>
                        </div>
                      </TableCell>
                      <TableCell>{new Date(candidate.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={candidate.is_active ? "default" : "secondary"}>
                          {candidate.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={candidate.is_premium ? "default" : "outline"}>
                          {candidate.is_premium ? "Premium" : "Free"}
                        </Badge>
                      </TableCell>
                      <TableCell>{candidate.free_tests_used || 0}/100</TableCell>
                       <TableCell>
                         <div className="flex gap-2">
                           <Button 
                             variant="ghost" 
                             size="icon"
                              onClick={() => openUserManagement(candidate)}
                             title="View Details"
                           >
                             <Eye className="h-4 w-4" />
                           </Button>
                           <Button 
                             variant="ghost" 
                             size="icon"
                             onClick={() => openUserManagement(candidate)}
                             title="Manage User"
                           >
                             <Edit className="h-4 w-4" />
                           </Button>
                         </div>
                       </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredCandidates.length === 0 && candidateSearch && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No candidates found matching "{candidateSearch}"</p>
                </div>
              )}
              {renderPagination(candidatePage, candidateTotalPages, setCandidatePage)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teachers" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Teacher Management</CardTitle>
                  <p className="text-sm text-muted-foreground">Manage teacher accounts and assignments</p>
                </div>
                <Button onClick={() => setShowCreateTeacherDialog(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Teacher
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search teachers by name or email..."
                    value={teacherSearch}
                    onChange={(e) => {
                      setTeacherSearch(e.target.value);
                      setTeacherPage(1); // Reset to first page when searching
                    }}
                    className="pl-8"
                  />
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Avatar</TableHead>
                    <TableHead>Teacher</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Join Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Last Assigned</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedTeachers.map((teacher: any) => (
                    <TableRow key={teacher.id}>
                      <TableCell>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={teacher.avatar_url} alt={teacher.full_name} />
                          <AvatarFallback>
                            {teacher.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'T'}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell>{teacher.full_name}</TableCell>
                      <TableCell>{teacher.email}</TableCell>
                      <TableCell>
                        <Badge variant={teacher.is_active ? "default" : "destructive"}>
                          {teacher.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={teacher.is_available ? "default" : "secondary"}>
                          {teacher.is_available ? "Available" : "Unavailable"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {teacher.last_assigned_at 
                          ? new Date(teacher.last_assigned_at).toLocaleDateString()
                          : "Never"
                        }
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => openUserManagement(teacher)}
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => openUserManagement(teacher)}
                            title="Manage Teacher"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredTeachers.length === 0 && teacherSearch && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No teachers found matching "{teacherSearch}"</p>
                </div>
              )}
              {renderPagination(teacherPage, teacherTotalPages, setTeacherPage)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="wallet" className="space-y-4">
          <WalletManagement />
        </TabsContent>

        <TabsContent value="tests" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Test Category Management</CardTitle>
                  <p className="text-sm text-muted-foreground">Manage test categories and their configurations</p>
                </div>
                <Button onClick={() => setShowCreateCategoryDialog(true)}>
                  <TestTube className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {testCategories.map((category: any) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {category.category}
                        </Badge>
                      </TableCell>
                      <TableCell>{category.description}</TableCell>
                      <TableCell>{category.duration_minutes} mins</TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? "default" : "secondary"}>
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEditCategory(category)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Test Category</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{category.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => deleteTestCategory(category.id, category.name)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Screening Test Uploads</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Configure content and instructions video for the Screening Test page.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">YouTube Video URL</label>
                <Input
                  className="mt-1"
                  value={screeningVideoUrl}
                  onChange={(e) => setScreeningVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <div>
                <label className="text-sm font-medium">Short Description</label>
                <Textarea
                  className="mt-1"
                  rows={2}
                  value={screeningDescription}
                  onChange={(e) => setScreeningDescription(e.target.value)}
                  placeholder="Brief copy shown next to the Screening Test video"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Detailed Instructions</label>
                <Textarea
                  className="mt-1"
                  rows={4}
                  value={screeningInstructions}
                  onChange={(e) => setScreeningInstructions(e.target.value)}
                  placeholder="Any specific instructions you want candidates to see before uploading."
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  These instructions appear on the Screening Test page under the video player.
                </p>
              </div>

              <div className="flex justify-end">
                <Button onClick={saveScreeningConfig}>
                  Save Screening Content
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create-tests" className="space-y-4">
          <CreateTestsManagement />
        </TabsContent>

        <TabsContent value="wat-management" className="space-y-4">
          <WATAdminManagement />
        </TabsContent>

        <TabsContent value="test-library" className="space-y-4">
          <TestLibraryManagement />
        </TabsContent>

        <TabsContent value="assignments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Test Assignments</CardTitle>
              <p className="text-sm text-muted-foreground">
                View and manage test assignments and evaluations
              </p>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search assignments by candidate, teacher, or test category..."
                    value={assignmentSearch}
                    onChange={(e) => {
                      setAssignmentSearch(e.target.value);
                      setAssignmentPage(1); // Reset to first page when searching
                    }}
                    className="pl-8"
                  />
                </div>
              </div>

              <Tabs defaultValue="pending" className="space-y-4">
                <TabsList className="w-full sm:w-auto">
                  <TabsTrigger value="pending">Pending Evaluations</TabsTrigger>
                  <TabsTrigger value="completed">Completed Evaluations</TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="space-y-2">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Test Type</TableHead>
                        <TableHead>Tile No.</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Assigned Teacher</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingAssignments.map((test: any) => {
                        const submittedAt = test.test_responses?.[0]?.submitted_at || test.submitted_at;
                        const paymentStatus = getPaymentStatus(test);

                        return (
                          <TableRow key={test.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{test.candidate_profile?.full_name || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">{test.candidate_profile?.email || 'No email'}</p>
                              </div>
                            </TableCell>
                            <TableCell>{test.test_categories?.name || 'Unknown Category'}</TableCell>
                            <TableCell>
                              {test.test_library?.order_index != null
                                ? `Tile ${test.test_library.order_index}`
                                : '—'}
                            </TableCell>
                            <TableCell>
                              {submittedAt
                                ? new Date(submittedAt).toLocaleString()
                                : 'Not submitted'}
                            </TableCell>
                            <TableCell>
                              <Badge variant={paymentStatus === 'Paid' ? 'default' : 'outline'}>
                                {paymentStatus}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {test.assigned_teacher_id ? (
                                <div>
                                  <p className="font-medium">{test.teacher_profile?.full_name || 'Unknown Teacher'}</p>
                                  <Badge variant="outline" className="mt-1">Assigned</Badge>
                                </div>
                              ) : (
                                <Badge variant="secondary">Unassigned</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={
                                test.status === 'evaluated' ? 'default' :
                                test.status === 'submitted' ? 'secondary' : 'outline'
                              }>
                                {test.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-2">
                                {test.test_responses?.[0]?.file_url && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => downloadCandidateResponse(test.test_responses[0].file_url)}
                                  >
                                    <Download className="h-4 w-4 mr-1" />
                                    Download
                                  </Button>
                                )}
                                {!test.assigned_teacher_id && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => assignTestToTeacher(test.id)}
                                  >
                                    Assign to Teacher
                                  </Button>
                                )}
                                {test.status === 'submitted' && (
                                  <Button 
                                    size="sm" 
                                    onClick={() => setSelectedEvaluation(test.id)}
                                    className="gradient-primary"
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    Evaluate
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {pendingAssignments.length === 0 && !assignmentSearch && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Pending evaluations will appear here when candidates upload tests.</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="completed" className="space-y-2">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Test Type</TableHead>
                        <TableHead>Tile No.</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Assigned Teacher</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {completedAssignments.map((test: any) => {
                        const submittedAt = test.test_responses?.[0]?.submitted_at || test.submitted_at;
                        const paymentStatus = getPaymentStatus(test);

                        return (
                          <TableRow key={test.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{test.candidate_profile?.full_name || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">{test.candidate_profile?.email || 'No email'}</p>
                              </div>
                            </TableCell>
                            <TableCell>{test.test_categories?.name || 'Unknown Category'}</TableCell>
                            <TableCell>
                              {test.test_library?.order_index != null
                                ? `Tile ${test.test_library.order_index}`
                                : '—'}
                            </TableCell>
                            <TableCell>
                              {submittedAt
                                ? new Date(submittedAt).toLocaleString()
                                : 'Not submitted'}
                            </TableCell>
                            <TableCell>
                              <Badge variant={paymentStatus === 'Paid' ? 'default' : 'outline'}>
                                {paymentStatus}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {test.assigned_teacher_id ? (
                                <div>
                                  <p className="font-medium">{test.teacher_profile?.full_name || 'Unknown Teacher'}</p>
                                  <Badge variant="outline" className="mt-1">Assigned</Badge>
                                </div>
                              ) : (
                                <Badge variant="secondary">Unassigned</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={
                                test.status === 'evaluated' ? 'default' :
                                test.status === 'submitted' ? 'secondary' : 'outline'
                              }>
                                {test.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-2">
                                {test.test_responses?.[0]?.file_url && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => downloadCandidateResponse(test.test_responses[0].file_url)}
                                  >
                                    <Download className="h-4 w-4 mr-1" />
                                    Download
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {completedAssignments.length === 0 && !assignmentSearch && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No completed evaluations yet.</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {filteredAssignments.length === 0 && assignmentSearch && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No assignments found matching "{assignmentSearch}"</p>
                </div>
              )}

              {renderPagination(assignmentPage, assignmentTotalPages, setAssignmentPage)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mentorship" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Mentorship Requests</CardTitle>
              <CardDescription>
                Manage one-to-one mentorship requests from candidates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mentorshipRequests.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No mentorship requests yet.
                  </p>
                ) : (
                  <div className="grid gap-4">
                    {mentorshipRequests.map((request) => (
                      <Card key={request.id} className="border-l-4 border-l-primary">
                        <CardContent className="pt-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h4 className="font-semibold">{request.full_name}</h4>
                              <p className="text-sm text-muted-foreground">{request.email}</p>
                              {request.phone && (
                                <p className="text-sm text-muted-foreground">{request.phone}</p>
                              )}
                            </div>
                            <div>
                              <p className="text-sm"><strong>Target:</strong> {request.exam_target}</p>
                              <p className="text-sm"><strong>Stage:</strong> {request.current_preparation_stage}</p>
                              {request.budget_range && (
                                <p className="text-sm"><strong>Budget:</strong> {request.budget_range}</p>
                              )}
                            </div>
                            <div className="flex flex-col items-end">
                              <Badge variant={request.status === 'pending' ? 'secondary' : 'default'}>
                                {request.status}
                              </Badge>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(request.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          {request.goals && (
                            <div className="mt-4">
                              <p className="text-sm"><strong>Goals:</strong> {request.goals}</p>
                            </div>
                          )}
                          {request.message && (
                            <div className="mt-2">
                              <p className="text-sm"><strong>Message:</strong> {request.message}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support" className="space-y-4">
          <SupportTicketManagement />
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                System Alerts
              </CardTitle>
              <p className="text-sm text-muted-foreground">Important notifications and warnings</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {notifications.map((notification: any) => (
                  <div key={notification.id} className="flex items-start gap-3 p-4 border rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-medium">{notification.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No alerts at this time</p>
                    <p className="text-sm mt-2">System is running smoothly</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Site Settings Tab */}
        <TabsContent value="site-settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Site Settings
              </CardTitle>
              <CardDescription>
                Control visibility of navigation options across the website
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label htmlFor="show-community" className="text-base font-medium">
                      Show Community
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Display Community link in navigation for all users
                    </p>
                  </div>
                  <Switch
                    id="show-community"
                    checked={siteSettings.show_community}
                    onCheckedChange={async (checked) => {
                      const result = await updateSiteSetting('show_community', checked);
                      if (result.success) {
                        toast({
                          title: "Setting updated",
                          description: `Community link is now ${checked ? 'visible' : 'hidden'}`,
                        });
                      } else {
                        toast({
                          title: "Error",
                          description: "Failed to update setting",
                          variant: "destructive",
                        });
                      }
                    }}
                  />
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label htmlFor="show-mentorship" className="text-base font-medium">
                      Show Mentorship
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Display Mentorship link in navigation for candidates
                    </p>
                  </div>
                  <Switch
                    id="show-mentorship"
                    checked={siteSettings.show_mentorship}
                    onCheckedChange={async (checked) => {
                      const result = await updateSiteSetting('show_mentorship', checked);
                      if (result.success) {
                        toast({
                          title: "Setting updated",
                          description: `Mentorship link is now ${checked ? 'visible' : 'hidden'}`,
                        });
                      } else {
                        toast({
                          title: "Error",
                          description: "Failed to update setting",
                          variant: "destructive",
                        });
                      }
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Teacher Dialog */}
      <Dialog open={showCreateTeacherDialog} onOpenChange={setShowCreateTeacherDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Teacher</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                value={newTeacher.email}
                onChange={(e) => setNewTeacher({...newTeacher, email: e.target.value})}
                placeholder="teacher@example.com"
              />
            </div>
            <div>
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={newTeacher.fullName}
                onChange={(e) => setNewTeacher({...newTeacher, fullName: e.target.value})}
                placeholder="John Doe"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={newTeacher.password}
                onChange={(e) => setNewTeacher({...newTeacher, password: e.target.value})}
                placeholder="Enter password (min 6 characters)"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone (Optional)</Label>
              <Input
                id="phone"
                value={newTeacher.phone}
                onChange={(e) => setNewTeacher({...newTeacher, phone: e.target.value})}
                placeholder="+1234567890"
              />
            </div>
            <Button onClick={createTeacher} className="w-full">
              Create Teacher Account
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Category Dialog */}
      <Dialog open={showCreateCategoryDialog} onOpenChange={setShowCreateCategoryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Test Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Category Name</Label>
              <Input
                id="name"
                value={newCategory.name}
                onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                placeholder="Psychology Test"
              />
            </div>
            <div>
              <Label htmlFor="category">Category Type</Label>
              <Select 
                value={newCategory.category} 
                onValueChange={(value) => setNewCategory({...newCategory, category: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="psychology">Psychology</SelectItem>
                  <SelectItem value="gto">GTO</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="lecturette">Lecturette</SelectItem>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="group_discussion">Group Discussion</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="duration">Duration (minutes)</Label>
              <Input
                id="duration"
                type="number"
                value={newCategory.duration}
                onChange={(e) => setNewCategory({...newCategory, duration: Number(e.target.value)})}
                placeholder="60"
              />
            </div>
            <div>
              <Label htmlFor="token_price">Token Price</Label>
              <Input
                id="token_price"
                type="number"
                value={newCategory.token_price}
                onChange={(e) => setNewCategory({...newCategory, token_price: Number(e.target.value)})}
                placeholder="50"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newCategory.description}
                onChange={(e) => setNewCategory({...newCategory, description: e.target.value})}
                placeholder="Describe this test category..."
              />
            </div>
            <Button onClick={createTestCategory} className="w-full">
              Create Category
            </Button>
          </div>
        </DialogContent>
        </Dialog>

        {/* Edit Category Dialog */}
        <Dialog open={showEditCategoryDialog} onOpenChange={setShowEditCategoryDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Test Category</DialogTitle>
            </DialogHeader>
            {editingCategory && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-name">Category Name</Label>
                  <Input
                    id="edit-name"
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory({...editingCategory, name: e.target.value})}
                    placeholder="Psychology Test"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-category">Category Type</Label>
                  <Select 
                    value={editingCategory.category} 
                    onValueChange={(value) => setEditingCategory({...editingCategory, category: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="psychology">Psychology</SelectItem>
                      <SelectItem value="gto">GTO</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                      <SelectItem value="lecturette">Lecturette</SelectItem>
                      <SelectItem value="planning">Planning</SelectItem>
                      <SelectItem value="group_discussion">Group Discussion</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="edit-duration">Duration (minutes)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    value={editingCategory.duration_minutes}
                    onChange={(e) => setEditingCategory({...editingCategory, duration_minutes: Number(e.target.value)})}
                    placeholder="60"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-token_price">Token Price</Label>
                  <Input
                    id="edit-token_price"
                    type="number"
                    value={editingCategory.token_price || 50}
                    onChange={(e) => setEditingCategory({...editingCategory, token_price: Number(e.target.value)})}
                    placeholder="50"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    value={editingCategory.description}
                    onChange={(e) => setEditingCategory({...editingCategory, description: e.target.value})}
                    placeholder="Describe this test category..."
                  />
                </div>
                <Button onClick={updateTestCategory} className="w-full">
                  Update Category
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* User Management Dialog */}
        <UserManagementDialog
          open={showUserManagementDialog}
          onOpenChange={setShowUserManagementDialog}
          user={selectedUser}
          onUserUpdated={fetchAdminData}
        />
      </div>
    );
  };
  
  export default AdminDashboard;