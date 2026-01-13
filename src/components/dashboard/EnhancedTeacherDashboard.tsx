import { useState, useEffect } from "react";
import { Users, Clock, CheckCircle, AlertTriangle, Download, Upload, Eye, FileText, Star, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload } from "@/components/ui/file-upload";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import CandidatePIQViewer from "./CandidatePIQViewer";

const EnhancedTeacherDashboard = () => {
  const [selectedEvaluation, setSelectedEvaluation] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pendingEvaluations, setPendingEvaluations] = useState<any[]>([]);
  const [completedEvaluations, setCompletedEvaluations] = useState<any[]>([]);
  const [evaluationForm, setEvaluationForm] = useState({
    score: '',
    feedback: '',
    leadership: '',
    decisionMaking: '',
    communication: '',
    analyticalSkills: ''
  });

  const { user } = useAuth();
  const { toast } = useToast();
  const { uploadFile, uploading, uploadProgress } = useFileUpload({
    bucket: 'evaluation-results',
    folder: 'evaluations'
  });

  useEffect(() => {
    if (user) {
      fetchPendingEvaluations();
      fetchCompletedEvaluations();
    }
  }, [user]);

  const fetchPendingEvaluations = async () => {
    try {
      // First get tests assigned to this teacher that are submitted but not evaluated
      const { data, error } = await supabase
        .from('tests')
        .select(`
          *,
          test_categories(*),
          test_responses(*)
        `)
        .eq('assigned_teacher_id', user?.id)
        .eq('status', 'submitted');
      
      if (error) throw error;
      
      // Filter out tests that already have evaluations
      const { data: evaluations, error: evalError } = await supabase
        .from('evaluations')
        .select('test_id');
      
      if (evalError) throw evalError;
      
      const evaluatedTestIds = new Set(evaluations?.map(e => e.test_id) || []);
      const pendingTests = (data || []).filter(test => !evaluatedTestIds.has(test.id));
      
      // Get candidate profiles for pending tests
      if (pendingTests.length > 0) {
        const candidateIds = pendingTests.map(test => test.candidate_id);
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .in('user_id', candidateIds);
        
        if (profileError) throw profileError;
        
        const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
        pendingTests.forEach((test: any) => {
          test.candidate_profile = profileMap.get(test.candidate_id);
        });
      }
      
      setPendingEvaluations(pendingTests || []);
    } catch (error: any) {
      console.error('Error fetching pending evaluations:', error);
    }
  };

  const fetchCompletedEvaluations = async () => {
    try {
      const { data, error } = await supabase
        .from('evaluations')
        .select(`
          *,
          tests(
            *,
            test_categories(*)
          )
        `)
        .eq('evaluator_id', user?.id);
      
      if (error) throw error;
      
      // Get candidate profiles for completed evaluations
      if (data && data.length > 0) {
        const candidateIds = data.map(evaluation => evaluation.tests?.candidate_id).filter(Boolean);
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .in('user_id', candidateIds);
        
        if (profileError) throw profileError;
        
        const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
        data.forEach((evaluation: any) => {
          if (evaluation.tests) {
            evaluation.tests.candidate_profile = profileMap.get(evaluation.tests.candidate_id);
          }
        });
      }
      
      setCompletedEvaluations(data || []);
    } catch (error: any) {
      console.error('Error fetching completed evaluations:', error);
    }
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
      const evaluation = pendingEvaluations.find(e => e.id === selectedEvaluation);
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
      
      fetchPendingEvaluations();
      fetchCompletedEvaluations();
    } catch (error: any) {
      toast({
        title: "Evaluation failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDownloadResponse = async (filePath: string) => {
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

  const stats = {
    pendingEvaluations: pendingEvaluations.length,
    completedToday: completedEvaluations.filter(e => 
      new Date(e.evaluated_at).toDateString() === new Date().toDateString()
    ).length,
    totalAssigned: pendingEvaluations.length + completedEvaluations.length,
    averageScore: completedEvaluations.length > 0 ? 
      Math.round(completedEvaluations.reduce((acc, evaluation) => acc + evaluation.score, 0) / completedEvaluations.length) : 0
  };

  if (selectedEvaluation) {
    const evaluation = pendingEvaluations.find(e => e.id === selectedEvaluation);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Evaluate Response</h2>
            <p className="text-muted-foreground">
              {evaluation?.profiles?.full_name} - {evaluation?.test_categories?.name}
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
          <div className="lg:col-span-2">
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
                        handleDownloadResponse(evaluation.test_responses[0].file_url)}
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Teacher Dashboard</h1>
        <p className="text-muted-foreground">Evaluate candidate responses and provide feedback</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-8 w-8 text-warning" />
              <div>
                <p className="text-2xl font-bold">{stats.pendingEvaluations}</p>
                <p className="text-sm text-muted-foreground">Pending Evaluations</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-8 w-8 text-success" />
              <div>
                <p className="text-2xl font-bold">{stats.completedToday}</p>
                <p className="text-sm text-muted-foreground">Completed Today</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="h-8 w-8 text-ssb-blue" />
              <div>
                <p className="text-2xl font-bold">{stats.totalAssigned}</p>
                <p className="text-sm text-muted-foreground">Total Assigned</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Star className="h-8 w-8 text-ssb-navy" />
              <div>
                <p className="text-2xl font-bold">{stats.averageScore}%</p>
                <p className="text-sm text-muted-foreground">Average Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">Pending Evaluations</TabsTrigger>
          <TabsTrigger value="completed">Completed Evaluations</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Evaluations</CardTitle>
              <p className="text-sm text-muted-foreground">
                Reviews waiting for your evaluation
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Test Type</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingEvaluations.map((evaluation) => (
                    <TableRow key={evaluation.id}>
                      <TableCell>
                        <div>
                           <p className="font-medium">{evaluation.candidate_profile?.full_name}</p>
                           <p className="text-sm text-muted-foreground">{evaluation.candidate_profile?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{evaluation.test_categories?.name}</TableCell>
                      <TableCell>
                        {new Date(evaluation.submitted_at || evaluation.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">Normal</Badge>
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm"
                          onClick={() => setSelectedEvaluation(evaluation.id)}
                        >
                          Evaluate
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {pendingEvaluations.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No pending evaluations
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Completed Evaluations</CardTitle>
              <p className="text-sm text-muted-foreground">
                Recently completed evaluations
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Test Type</TableHead>
                    <TableHead>Evaluated Date</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Feedback</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {completedEvaluations.map((evaluation) => (
                    <TableRow key={evaluation.id}>
                      <TableCell>
                        <div>
                           <p className="font-medium">{evaluation.tests?.candidate_profile?.full_name}</p>
                           <p className="text-sm text-muted-foreground">{evaluation.tests?.candidate_profile?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{evaluation.tests?.test_categories?.name}</TableCell>
                      <TableCell>{new Date(evaluation.evaluated_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{evaluation.score}%</Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {evaluation.feedback}
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {completedEvaluations.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No completed evaluations
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Evaluation Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">This Week</span>
                    <span className="font-semibold">{stats.completedToday} evaluations</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Average Score Given</span>
                    <span className="font-semibold">{stats.averageScore}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Total Evaluations</span>
                    <span className="font-semibold">{completedEvaluations.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Score Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>90-100%</span>
                    <span>{Math.round((completedEvaluations.filter(e => e.score >= 90).length / Math.max(completedEvaluations.length, 1)) * 100)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>80-89%</span>
                    <span>{Math.round((completedEvaluations.filter(e => e.score >= 80 && e.score < 90).length / Math.max(completedEvaluations.length, 1)) * 100)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>70-79%</span>
                    <span>{Math.round((completedEvaluations.filter(e => e.score >= 70 && e.score < 80).length / Math.max(completedEvaluations.length, 1)) * 100)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>60-69%</span>
                    <span>{Math.round((completedEvaluations.filter(e => e.score >= 60 && e.score < 70).length / Math.max(completedEvaluations.length, 1)) * 100)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Below 60%</span>
                    <span>{Math.round((completedEvaluations.filter(e => e.score < 60).length / Math.max(completedEvaluations.length, 1)) * 100)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EnhancedTeacherDashboard;