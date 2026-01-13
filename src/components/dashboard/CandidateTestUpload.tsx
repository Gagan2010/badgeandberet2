import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload } from "@/components/ui/file-upload";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Upload, Clock, CheckCircle, FileText, AlertCircle } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const CandidateTestUpload = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [testCategories, setTestCategories] = useState<any[]>([]);
  const [userTests, setUserTests] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user } = useAuth();
  const { toast } = useToast();
  const { uploadFile, uploading, uploadProgress } = useFileUpload({
    bucket: 'candidate-responses',
    folder: 'responses'
  });

  useEffect(() => {
    if (user) {
      fetchTestCategories();
      fetchUserTests();
    }
  }, [user]);

  const fetchTestCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('test_categories')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setTestCategories(data || []);
    } catch (error) {
      console.error('Error fetching test categories:', error);
    }
  };

  const fetchUserTests = async () => {
    try {
      const { data, error } = await supabase
        .from('tests')
        .select(`
          *,
          test_categories(name, category),
          test_responses(file_url, submitted_at),
          evaluations(score, feedback, result_file_url, evaluated_at)
        `)
        .eq('candidate_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUserTests(data || []);
    } catch (error) {
      console.error('Error fetching user tests:', error);
    }
  };

  const handleTestSubmit = async () => {
    if (!selectedCategory || !selectedFile) {
      toast({
        title: "Error",
        description: "Please select a test category and upload a file",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Create test entry first
      const { data: testData, error: testError } = await supabase
        .from('tests')
        .insert({
          candidate_id: user?.id,
          category_id: selectedCategory,
          status: 'pending'
        })
        .select()
        .single();

      if (testError) throw testError;

      // Upload file
      const fileName = `test_${testData.id}_${Date.now()}`;
      const fileUrl = await uploadFile(selectedFile, fileName);
      
      if (!fileUrl) {
        throw new Error('Failed to upload file');
      }

      // Create test response
      const { error: responseError } = await supabase
        .from('test_responses')
        .insert({
          test_id: testData.id,
          file_url: fileUrl,
          file_type: selectedFile.type,
        });

      if (responseError) throw responseError;

      toast({
        title: "Test submitted successfully!",
        description: "Your test has been submitted and assigned to a teacher for evaluation.",
      });

      // Reset form
      setSelectedCategory("");
      setSelectedFile(null);
      fetchUserTests();

    } catch (error: any) {
      console.error('Error submitting test:', error);
      toast({
        title: "Submission failed",
        description: error.message || "Failed to submit test",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadEvaluatedTest = async (fileUrl: string) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'evaluated_test.pdf';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      toast({
        title: "Download failed",
        description: "Failed to download the evaluated test",
        variant: "destructive",
      });
    }
  };

  const downloadOriginalTest = async (fileUrl: string, testId: string) => {
    try {
      // Get the signed URL for the file
      const { data, error } = await supabase.storage
        .from('candidate-responses')
        .createSignedUrl(fileUrl, 60); // 60 seconds expiry

      if (error) throw error;

      if (data?.signedUrl) {
        // Fetch the file as blob and download it directly
        const response = await fetch(data.signedUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `test_response_${testId}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading original test:', error);
      toast({
        title: "Download failed",
        description: "Failed to download your test response",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (test: any) => {
    const status = test.status;
    const hasEvaluation = test.evaluations && test.evaluations.length > 0;

    if (hasEvaluation) {
      return <Badge variant="default">Evaluated</Badge>;
    }

    switch (status) {
      case 'submitted':
        return <Badge variant="secondary">Under Review</Badge>;
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Test Upload</h1>
        <p className="text-muted-foreground">Upload your test responses and track evaluation progress</p>
      </div>

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Submit New Test Response
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Test Category</label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select a test category" />
              </SelectTrigger>
              <SelectContent>
                {testCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name} ({category.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Upload Response (PDF)</label>
            <div className="mt-1">
              <FileUpload
                onFileSelect={setSelectedFile}
                onFileRemove={() => setSelectedFile(null)}
                selectedFile={selectedFile}
                uploadProgress={uploadProgress}
                uploading={uploading}
                accept={{ 'application/pdf': ['.pdf'] }}
                label="Upload Test Response PDF"
              />
            </div>
          </div>

          <div className="bg-muted/30 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Submission Guidelines:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Upload your completed test response as a PDF file</li>
              <li>Ensure all pages are clearly visible and properly oriented</li>
              <li>Maximum file size: 20MB</li>
              <li>Your test will be automatically assigned to an available teacher</li>
              <li>You'll receive an email notification once evaluated</li>
            </ul>
          </div>

          <Button 
            className="w-full"
            onClick={handleTestSubmit}
            disabled={!selectedCategory || !selectedFile || uploading || isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : uploading ? 'Uploading...' : 'Submit Test Response'}
          </Button>
        </CardContent>
      </Card>

      {/* Test History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Your Test History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test Category</TableHead>
                <TableHead>Submitted Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Your Response</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {userTests.map((test) => (
                <TableRow key={test.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{test.test_categories?.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {test.test_categories?.category}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {test.test_responses?.[0]?.submitted_at 
                      ? new Date(test.test_responses[0].submitted_at).toLocaleDateString()
                      : 'Not submitted'
                    }
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(test)}
                  </TableCell>
                  <TableCell>
                    {test.evaluations?.[0]?.score ? (
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{test.evaluations[0].score}%</span>
                        <Badge variant="outline" className="text-xs">
                          {test.evaluations[0].score >= 80 ? 'Excellent' :
                           test.evaluations[0].score >= 60 ? 'Good' :
                           test.evaluations[0].score >= 40 ? 'Average' : 'Needs Improvement'}
                        </Badge>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {test.test_responses?.[0]?.file_url ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadOriginalTest(test.test_responses[0].file_url, test.id)}
                        className="w-full"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download Your Response
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-sm">No response uploaded</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2 flex-wrap">
                      {test.evaluations?.[0]?.result_file_url && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => downloadEvaluatedTest(test.evaluations[0].result_file_url)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download Result
                        </Button>
                      )}
                      {test.status === 'pending' && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Waiting
                        </Badge>
                      )}
                      {test.status === 'submitted' && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          Under Review
                        </Badge>
                      )}
                      {test.evaluations?.[0] && (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Completed
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {userTests.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No tests submitted yet</p>
              <p className="text-sm mt-2">Upload your first test response to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CandidateTestUpload;