import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Clock, Download, CheckCircle, AlertCircle, Play, Target, ChevronRight, Zap, TrendingUp, Coins, Plus, Lightbulb, Brain, PenTool, MessageSquare, Presentation, Users, ClipboardList, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FileUpload } from "@/components/ui/file-upload";
import { PaymentGate } from "@/components/payment/PaymentGate";
import { Textarea } from "@/components/ui/textarea";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/hooks/useWallet";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { getYouTubeVideoId, getYouTubeEmbedUrl, getYouTubeThumbnail } from "@/lib/youtube";
interface TestLibraryItem {
  id: string;
  category_id: string;
  title: string;
  description: string | null;
  difficulty_level: 'easy' | 'medium' | 'hard';
  video_url: string | null;
  text_content: string | null;
  duration_minutes: number;
  instructions: string | null;
  order_index?: number | null;
}
interface TestCategory {
  id: string;
  name: string;
  description: string | null;
  category: string;
  token_price: number;
}
const DEFAULT_COIN_PRICE = 50;
const EnhancedCandidateDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedTest, setSelectedTest] = useState<TestLibraryItem | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showPaymentGate, setShowPaymentGate] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [testLibrary, setTestLibrary] = useState<TestLibraryItem[]>([]);
  const [testCategories, setTestCategories] = useState<TestCategory[]>([]);
  const [userTests, setUserTests] = useState<any[]>([]);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selfAssessmentPositive, setSelfAssessmentPositive] = useState("");
  const [selfAssessmentImprove, setSelfAssessmentImprove] = useState("");
  const {
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const {
    balance,
    refetch: refetchWallet
  } = useWallet();
  const {
    uploadFile,
    uploading,
    uploadProgress
  } = useFileUpload({
    bucket: 'candidate-responses',
    folder: user?.id
  });

  // Get coin cost for a test based on its category (from database)
  const getCoinCost = (categoryId: string) => {
    const category = testCategories.find(c => c.id === categoryId);
    if (!category) return DEFAULT_COIN_PRICE;
    return category.token_price || DEFAULT_COIN_PRICE;
  };
  useEffect(() => {
    if (user) {
      fetchUserProfile();
      fetchTestLibrary();
      fetchTestCategories();
      fetchUserTests();
    }
  }, [user]);

  // Handle URL params to auto-select test from dashboard navigation
  useEffect(() => {
    const testId = searchParams.get('testId');
    const categoryId = searchParams.get('category');
    if (testLibrary.length > 0 && testId) {
      const test = testLibrary.find(t => t.id === testId);
      if (test) {
        setSelectedTest(test);
        setIsVideoPlaying(false);
      }
      // Clear URL params after processing
      setSearchParams({});
    }
    if (testCategories.length > 0 && categoryId && !testId) {
      setActiveCategory(categoryId);
      // Clear URL params after processing
      setSearchParams({});
    }
  }, [testLibrary, testCategories, searchParams]);
  const fetchUserProfile = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('profiles').select('*').eq('user_id', user?.id).single();
      if (error) throw error;
      setUserProfile(data);
    } catch (error: any) {
      console.error('Error fetching profile:', error);
    }
  };
  const fetchTestLibrary = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('test_library').select('*').eq('is_active', true).order('category_id').order('order_index');
      if (error) throw error;
      setTestLibrary((data || []) as TestLibraryItem[]);
    } catch (error: any) {
      console.error('Error fetching test library:', error);
    }
  };
  const fetchTestCategories = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('test_categories').select('id, name, description, category, token_price').eq('is_active', true);
      if (error) throw error;
      setTestCategories(data || []);
      // Set first category as default if none selected
      if (data && data.length > 0 && !activeCategory) {
        setActiveCategory(data[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching test categories:', error);
    }
  };
  const fetchUserTests = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('tests').select(`
          *,
          test_categories(*),
          test_library(*),
          evaluations(*),
          test_responses(*)
        `).eq('candidate_id', user?.id);
      if (error) throw error;
      setUserTests(data || []);
    } catch (error: any) {
      console.error('Error fetching user tests:', error);
    }
  };
  const handleStartTest = (test: TestLibraryItem) => {
    const freeTestsUsed = userProfile?.free_tests_used || 0;
    const isPremium = userProfile?.is_premium || false;
    if (!isPremium && freeTestsUsed >= 100) {
      setShowPaymentGate(true);
      return;
    }
    setSelectedTest(test);
    setIsVideoPlaying(false);
  };
  const handleFileSubmit = async () => {
    if (!selectedFile || !selectedTest) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive"
      });
      return;
    }
    if (hasUploadedForTest(selectedTest.id)) {
      toast({
        title: "Upload disabled",
        description: "You have already uploaded once for this tile.",
        variant: "destructive"
      });
      return;
    }

    // Get coin cost for this category
    const coinCost = getCoinCost(selectedTest.category_id);

    // Check wallet balance
    if (balance < coinCost) {
      toast({
        title: "Not enough coins",
        description: `This upload requires ${coinCost} coins. You have ${balance} coins. Please top-up.`,
        variant: "destructive"
      });
      return;
    }
    const testMeta = testLibrary.find(t => t.id === selectedTest.id);
    const categoryMeta = testCategories.find(c => c.id === selectedTest.category_id);
    const candidateName = userProfile?.full_name;
    const candidateEmail = userProfile?.email || user?.email;
    const tileNumber = testMeta?.order_index;
    if (!user?.id || !candidateName || !candidateEmail || !categoryMeta || tileNumber == null) {
      toast({
        title: "Metadata missing",
        description: "Required test metadata is missing. Please reload and try again.",
        variant: "destructive"
      });
      return;
    }
    try {
      const submittedAt = new Date().toISOString();
      const {
        data: testData,
        error: testError
      } = await supabase.from('tests').insert([{
        candidate_id: user.id,
        category_id: selectedTest.category_id,
        test_library_id: selectedTest.id,
        status: 'submitted',
        submitted_at: submittedAt
      }]).select().single();
      if (testError) throw testError;
      const fileName = `tile_${tileNumber}_${testData.id}_${Date.now()}`;
      const fileUrl = await uploadFile(selectedFile, fileName);
      if (!fileUrl) throw new Error('Failed to upload file');
      const {
        error: responseError
      } = await supabase.from('test_responses').insert([{
        test_id: testData.id,
        file_url: fileUrl,
        file_type: selectedFile.type,
        self_assessment_positive: selfAssessmentPositive || null,
        self_assessment_improve: selfAssessmentImprove || null
      }]);
      if (responseError) throw responseError;

      // Deduct coins atomically server-side (prevents client-side manipulation)
      const {
        data: deductResult,
        error: deductError
      } = await supabase.rpc('deduct_coins_for_test', {
        p_user_id: user.id,
        p_amount: coinCost,
        p_test_library_id: selectedTest.id,
        p_category_id: selectedTest.category_id
      });
      if (deductError) throw deductError;

      // Check if deduction was successful
      const result = deductResult?.[0];
      if (!result?.success) {
        throw new Error(result?.error_message || 'Failed to deduct coins');
      }
      toast({
        title: "Success",
        description: `Test submitted! ${coinCost} coins deducted.`
      });
      setSelectedTest(null);
      setSelectedFile(null);
      setSelfAssessmentPositive("");
      setSelfAssessmentImprove("");
      fetchUserProfile();
      fetchUserTests();
      refetchWallet();
    } catch (error: any) {
      console.error('Error submitting test:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const downloadOriginalTest = async (fileUrl: string) => {
    try {
      const {
        data,
        error
      } = await supabase.storage.from('candidate-responses').createSignedUrl(fileUrl.replace('candidate-responses/', ''), 60);
      if (error) throw error;
      window.open(data.signedUrl, '_blank');
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to download file",
        variant: "destructive"
      });
    }
  };
  const downloadEvaluatedTest = async (fileUrl: string) => {
    try {
      const {
        data,
        error
      } = await supabase.storage.from('evaluation-results').createSignedUrl(fileUrl.replace('evaluation-results/', ''), 60);
      if (error) throw error;
      window.open(data.signedUrl, '_blank');
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to download file",
        variant: "destructive"
      });
    }
  };
  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'easy':
        return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'medium':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'hard':
        return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      default:
        return '';
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'evaluated':
        return 'text-emerald-500 bg-emerald-500/10';
      case 'submitted':
        return 'text-amber-500 bg-amber-500/10';
      case 'pending':
        return 'text-muted-foreground bg-muted';
      default:
        return 'text-muted-foreground bg-muted';
    }
  };
  const stats = {
    testsCompleted: userTests.filter(t => t.status === 'evaluated').length,
    averageScore: userTests.length > 0 ? Math.round(userTests.reduce((acc, test) => acc + (test.evaluations?.[0]?.score || 0), 0) / userTests.length) : 0,
    pendingResults: userTests.filter(t => t.status === 'submitted').length,
    totalTests: userTests.length,
    freeTestsRemaining: 100 - (userProfile?.free_tests_used || 0)
  };
  const hasUploadedForTest = (testLibraryId: string) => {
    return userTests.some(ut => ut.test_library_id === testLibraryId);
  };
  const canUploadForTest = (testLibraryId: string) => {
    const hasUploaded = hasUploadedForTest(testLibraryId);
    if (hasUploaded) return false; // prevent re-uploads

    const isPaid = !!userProfile?.is_premium;
    const testMeta = testLibrary.find(t => t.id === testLibraryId);
    if (!testMeta) return false;
    const categoryTests = testLibrary.filter(t => t.category_id === testMeta.category_id);
    const firstTileId = categoryTests[0]?.id;
    const isFirstTile = firstTileId === testLibraryId;
    return isFirstTile || isPaid;
  };
  const getTileState = (test: TestLibraryItem) => {
    const categoryTests = testLibrary.filter(t => t.category_id === test.category_id);
    const isFirstTile = categoryTests[0]?.id === test.id;
    const hasUploaded = hasUploadedForTest(test.id);
    const isPaid = !!userProfile?.is_premium;
    const canUpload = canUploadForTest(test.id);
    return {
      isFirstTile,
      hasUploaded,
      isPaid,
      canUpload
    };
  };

  // Filter tests by category (using category id)
  const filteredTests = testLibrary.filter(test => {
    if (!activeCategory) return true;
    return test.category_id === activeCategory;
  });

  // Get test completion status
  const getTestStatus = (testId: string) => {
    const userTest = userTests.find(ut => ut.test_library_id === testId);
    if (!userTest) return {
      status: 'not_started',
      score: null
    };
    return {
      status: userTest.status,
      score: userTest.evaluations?.[0]?.score || null
    };
  };
  const getLatestEvaluationForTest = (testLibraryId: string) => {
    const attempts = userTests.filter(ut => ut.test_library_id === testLibraryId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const latest = attempts[0];
    if (!latest || !latest.evaluations || latest.evaluations.length === 0) return null;
    return {
      test: latest,
      evaluation: latest.evaluations[0],
      response: latest.test_responses?.[0] ?? null
    };
  };
  if (showPaymentGate) {
    return <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Upgrade Required</h2>
              <p className="text-muted-foreground text-sm">Choose how to continue with test evaluations</p>
            </div>
            <Button variant="ghost" onClick={() => setShowPaymentGate(false)}>
              Back to Dashboard
            </Button>
          </div>
          <PaymentGate freeTestsUsed={userProfile?.free_tests_used || 0} isPremium={userProfile?.is_premium || false} onUpgrade={() => {
          toast({
            title: "Payment integration coming soon!",
            description: "Premium subscription will be available shortly."
          });
        }} onContinue={() => setShowPaymentGate(false)} disabled={true} />
        </div>
      </div>;
  }
  if (selectedTest) {
    const embedUrl = selectedTest.video_url ? getYouTubeEmbedUrl(selectedTest.video_url) : null;
    const hasUploaded = hasUploadedForTest(selectedTest.id);
    const latestEvaluation = getLatestEvaluationForTest(selectedTest.id);
    const coinCost = getCoinCost(selectedTest.category_id);
    const category = testCategories.find(c => c.id === selectedTest.category_id);
    const isSRTTest = category?.category?.toLowerCase() === 'planning' || category?.name?.toLowerCase() === 'srt';
    return <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="border-b border-border bg-card/50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => {
                setSelectedTest(null);
                setIsVideoPlaying(false);
                setSelfAssessmentPositive("");
                setSelfAssessmentImprove("");
              }} className="text-muted-foreground hover:text-foreground">
                  ← Back
                </Button>
                <div>
                  <h1 className="text-xl font-semibold text-foreground">{selectedTest.title}</h1>
                  <div className="flex items-center gap-3 mt-1">
                    <Badge className={cn("text-xs border", getDifficultyColor(selectedTest.difficulty_level))}>
                      {selectedTest.difficulty_level}
                    </Badge>
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {selectedTest.duration_minutes} min
                    </span>
                    {!hasUploaded && <Badge variant="outline" className="text-[0.7rem] border-yellow-500/40 text-yellow-600 bg-yellow-500/5">
                        <Coins className="h-3 w-3 mr-1" />
                        {coinCost} coins
                      </Badge>}
                    {hasUploaded && <Badge variant="outline" className="text-[0.7rem] border-emerald-500/40 text-emerald-500 bg-emerald-500/5">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Submitted
                      </Badge>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Video Player or SRT Text Content */}
            <div className="space-y-4">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {isSRTTest ? 'Situation' : 'Instructions Video'}
              </h2>
              {isSRTTest ? <div className="rounded-xl bg-card border border-border p-6">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed text-base">
                      {selectedTest.text_content || 'No situation text provided.'}
                    </p>
                  </div>
                </div> : <div className="rounded-xl overflow-hidden bg-card border border-border">
                  {!isVideoPlaying ? <div className="aspect-video relative cursor-pointer group" onClick={() => setIsVideoPlaying(true)}>
                      {/* Video Thumbnail */}
                      {selectedTest.video_url && getYouTubeThumbnail(selectedTest.video_url, 'maxresdefault') ? <img src={getYouTubeThumbnail(selectedTest.video_url, 'maxresdefault')!} alt={selectedTest.title} className="w-full h-full object-cover" onError={e => {
                  // Fallback to hqdefault if maxres fails
                  const target = e.target as HTMLImageElement;
                  const hqUrl = selectedTest.video_url ? getYouTubeThumbnail(selectedTest.video_url, 'hqdefault') : null;
                  if (hqUrl && target.src !== hqUrl) {
                    target.src = hqUrl;
                  }
                }} /> : <div className="w-full h-full bg-secondary/50" />}
                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
                        <div className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="h-7 w-7 text-primary-foreground ml-1" fill="currentColor" />
                        </div>
                      </div>
                      <p className="absolute bottom-3 left-0 right-0 text-center text-sm text-white/90 font-medium">
                        Click to watch instructions
                      </p>
                    </div> : embedUrl ? <iframe src={embedUrl} className="w-full aspect-video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : <div className="aspect-video bg-secondary/50 flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">Invalid video URL</p>
                    </div>}
                </div>}
              {selectedTest.description && <p className="text-sm text-muted-foreground">{selectedTest.description}</p>}
            </div>

            {/* Upload / Evaluation Section */}
            <div className="space-y-4">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {latestEvaluation ? 'Feedback & Checked Sheet' : 'Submit Response'}
              </h2>
              <div className="rounded-xl bg-card border border-border p-6 space-y-6">
                {selectedTest.instructions && <div className="p-4 bg-secondary/50 rounded-lg border border-border">
                    <h4 className="text-sm font-medium text-foreground mb-2">Instructions</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {selectedTest.instructions}
                    </p>
                  </div>}

                {latestEvaluation && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-foreground">Latest Evaluation</p>
                      <Badge variant="outline" className="text-xs">
                        {latestEvaluation.evaluation.score}% score
                      </Badge>
                    </div>
                    {latestEvaluation.evaluation.feedback && <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        {latestEvaluation.evaluation.feedback}
                      </p>}
                    {latestEvaluation.evaluation.result_file_url && <Button variant="outline" size="sm" onClick={() => downloadEvaluatedTest(latestEvaluation.evaluation.result_file_url)}>
                        <Download className="h-4 w-4 mr-1" />
                        View Feedback / Checked Sheet
                      </Button>}
                  </div>}

                {!latestEvaluation && hasUploaded && <div className="rounded-lg border border-muted bg-muted/30 p-3 text-xs text-muted-foreground">
                    You have already submitted for this tile. Your mentor will upload a checked
                    sheet and feedback here once evaluation is completed.
                  </div>}

                {!latestEvaluation && !hasUploaded && <>
                    {/* Coin cost info */}
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Coins className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm font-medium">Upload Cost</span>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold">{getCoinCost(selectedTest.category_id)}</span>
                        <span className="text-sm text-muted-foreground ml-1">coins</span>
                      </div>
                    </div>
                    
                    {balance < getCoinCost(selectedTest.category_id) && <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-600">
                        You have {balance} coins. Need {getCoinCost(selectedTest.category_id) - balance} more coins.
                        <Button variant="link" size="sm" className="text-amber-600 underline p-0 h-auto ml-1" onClick={() => window.location.href = '/topup-coins'}>
                          Top-up now
                        </Button>
                      </div>}

                    <FileUpload onFileSelect={setSelectedFile} onFileRemove={() => setSelectedFile(null)} selectedFile={selectedFile} uploadProgress={uploadProgress} uploading={uploading} accept={{
                  'application/pdf': ['.pdf'],
                  'application/msword': ['.doc', '.docx']
                }} label="Upload your response (PDF or DOC)" />

                    {/* Self-Assessment & Reflection Zone */}
                    <div className="rounded-lg border border-border bg-secondary/30 p-4 space-y-4">
                      <div className="flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-primary" />
                        <h4 className="text-sm font-medium text-foreground">Self-Assessment & Reflection</h4>
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm text-muted-foreground block mb-1.5">
                            What did I do right?
                          </label>
                          <Textarea placeholder="Reflect on your strengths in this test..." value={selfAssessmentPositive} onChange={e => setSelfAssessmentPositive(e.target.value)} className="min-h-[80px] bg-background resize-none" />
                        </div>
                        
                        <div>
                          <label className="text-sm text-muted-foreground block mb-1.5">
                            What must I improve?
                          </label>
                          <Textarea placeholder="Identify areas for improvement..." value={selfAssessmentImprove} onChange={e => setSelfAssessmentImprove(e.target.value)} className="min-h-[80px] bg-background resize-none" />
                        </div>
                      </div>
                    </div>

                    {balance < getCoinCost(selectedTest.category_id) ? <Button className="w-full" onClick={() => window.location.href = '/topup-coins'}>
                        <Coins className="h-4 w-4 mr-2" />
                        Top-up Coins to Submit
                      </Button> : <Button className="w-full" onClick={handleFileSubmit} disabled={!selectedFile || uploading}>
                        {uploading ? 'Uploading...' : `Submit (${getCoinCost(selectedTest.category_id)} coins)`}
                      </Button>}
                  </>}
              </div>
            </div>
          </div>
        </div>
      </div>;
  }
  return <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Animated Background Pattern */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent/5 rounded-full blur-3xl animate-float" style={{
        animationDelay: '1.5s'
      }} />
      </div>

      {/* Header Stats Section */}
      <div className="relative border-b border-border/50 bg-gradient-to-r from-card/90 via-card to-card/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[{
            label: 'Tests Completed',
            value: stats.testsCompleted,
            icon: CheckCircle,
            color: 'text-emerald-500'
          }, {
            label: 'Average Score',
            value: `${stats.averageScore}%`,
            icon: TrendingUp,
            color: 'text-primary'
          }, {
            label: 'Pending Results',
            value: stats.pendingResults,
            icon: Clock,
            color: 'text-amber-500'
          }, {
            label: 'Wallet Balance',
            value: balance,
            icon: Coins,
            color: 'text-yellow-500'
          }].map((stat, i) => <div key={stat.label} className="relative group p-4 rounded-xl bg-card/50 border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 opacity-0 animate-fade-in-up" style={{
            animationDelay: `${i * 100}ms`,
            animationFillMode: 'forwards'
          }}>
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative flex items-center gap-3">
                  <div className={cn("p-2 rounded-lg bg-secondary/50 group-hover:scale-110 transition-transform", stat.color)}>
                    <stat.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </div>)}
          </div>
        </div>
      </div>

      {/* Category Tabs - Enhanced Animation */}
      <div className="relative border-b border-border/50 bg-gradient-to-r from-card/80 via-card to-card/80 sticky top-0 z-10 backdrop-blur-md">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent" />
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide py-4">
            {testCategories.map((cat, index) => {
            const isActive = activeCategory === cat.id;
            const catCoinCost = cat.token_price || DEFAULT_COIN_PRICE;
            const testsInCategory = testLibrary.filter(t => t.category_id === cat.id).length;
            const completedInCategory = userTests.filter(ut => ut.category_id === cat.id && ut.status === 'evaluated').length;
            const progressPercent = testsInCategory > 0 ? completedInCategory / testsInCategory * 100 : 0;
            const getCategoryIcon = (name: string) => {
              switch (name.toLowerCase()) {
                case 'tat':
                  return Brain;
                case 'wat':
                  return PenTool;
                case 'ppdt':
                  return Lightbulb;
                case 'srt':
                  return MessageSquare;
                case 'lecturette':
                  return Presentation;
                case 'group_discussion':
                  return Users;
                case 'planning':
                  return ClipboardList;
                default:
                  return Target;
              }
            };
            const IconComponent = getCategoryIcon(cat.name);
            return <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className={cn("group relative flex items-center gap-3 px-5 py-3.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-500 transform opacity-0 animate-slide-in-left overflow-hidden", isActive ? "bg-gradient-to-r from-primary via-primary/90 to-primary/80 text-primary-foreground shadow-xl shadow-primary/30 scale-105" : "text-muted-foreground hover:text-foreground hover:bg-secondary/80 hover:scale-102 hover:shadow-lg border border-transparent hover:border-border/50")} style={{
              animationDelay: `${index * 80}ms`,
              animationFillMode: 'forwards'
            }}>
                  {/* Animated shimmer effect for active */}
                  {isActive && <>
                      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" style={{
                  backgroundSize: '200% 100%'
                }} />
                      <span className="absolute inset-0 rounded-2xl animate-pulse-glow" />
                    </>}
                  
                  {/* Progress ring around icon */}
                  <span className={cn("relative flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-500", isActive ? "bg-primary-foreground/20" : "bg-gradient-to-br from-secondary to-secondary/50 group-hover:from-primary/10 group-hover:to-primary/5")}>
                    {/* Progress ring */}
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="2" className={cn("opacity-20", isActive ? "text-primary-foreground" : "text-primary")} />
                      <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={`${progressPercent} 100`} strokeLinecap="round" className={cn("transition-all duration-700", isActive ? "text-primary-foreground" : "text-primary")} />
                    </svg>
                    <IconComponent className={cn("h-4 w-4 transition-all duration-500 relative z-10", isActive ? "scale-110 animate-wiggle" : "group-hover:scale-110 group-hover:rotate-12")} style={{
                  animationIterationCount: isActive ? '1' : 'infinite'
                }} />
                  </span>
                  
                  {/* Category name and info */}
                  <div className="relative flex flex-col items-start">
                    <span className="font-bold tracking-wide text-base">{cat.name}</span>
                    <div className="flex items-center gap-2">
                      <span className={cn("text-[10px] transition-colors font-medium", isActive ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        {completedInCategory}/{testsInCategory} done
                      </span>
                      {/* Mini progress bar */}
                      <div className={cn("w-12 h-1 rounded-full overflow-hidden", isActive ? "bg-primary-foreground/20" : "bg-secondary")}>
                        <div className={cn("h-full rounded-full transition-all duration-500", isActive ? "bg-primary-foreground" : "bg-primary")} style={{
                      width: `${progressPercent}%`
                    }} />
                      </div>
                    </div>
                  </div>
                  
                  {/* Coin badge with glow */}
                  
                  
                  {/* Active indicator */}
                  <span className={cn("absolute -bottom-4 left-1/2 -translate-x-1/2 h-1 bg-gradient-to-r from-primary via-accent to-primary rounded-full transition-all duration-500", isActive ? "w-12 opacity-100" : "w-0 opacity-0")} />
                </button>;
          })}
          </div>
        </div>
      </div>

      {/* Content - Enhanced Test Cards */}
      <div className="relative max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-3">
          {filteredTests.length === 0 ? <div className="text-center py-20 opacity-0 animate-fade-in-scale" style={{
          animationDelay: '200ms',
          animationFillMode: 'forwards'
        }}>
              <div className="relative inline-block">
                <div className="absolute inset-0 bg-primary/10 rounded-full blur-2xl animate-pulse" />
                <Target className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4 relative animate-float" />
              </div>
              <p className="text-muted-foreground text-lg">No tests available in this category</p>
            </div> : filteredTests.map((test, index) => {
          const {
            status,
            score
          } = getTestStatus(test.id);
          const category = testCategories.find(c => c.id === test.category_id);
          return <div key={test.id} onClick={() => handleStartTest(test)} className={cn("group relative flex items-center gap-5 p-5 rounded-2xl border bg-card/80 backdrop-blur-sm cursor-pointer transition-all duration-500 hover:shadow-xl opacity-0 animate-fade-in-up overflow-hidden", status === 'evaluated' ? "border-emerald-500/30 bg-gradient-to-r from-emerald-500/5 via-card to-card hover:shadow-emerald-500/10" : status === 'submitted' ? "border-amber-500/30 bg-gradient-to-r from-amber-500/5 via-card to-card hover:shadow-amber-500/10" : "border-border/50 hover:border-primary/30 hover:shadow-primary/10")} style={{
            animationDelay: `${index * 60}ms`,
            animationFillMode: 'forwards'
          }}>
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Video Thumbnail or SRT icon with enhanced styling */}
                  <div className="flex-shrink-0 relative">
                    {(() => {
                const isSRTCard = category?.category?.toLowerCase() === 'planning' || category?.name?.toLowerCase() === 'srt';
                if (isSRTCard) {
                  return <div className="w-28 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/30 flex items-center justify-center ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all duration-300">
                            <FileText className="h-7 w-7 text-primary" />
                            {/* Status badge overlay */}
                            <div className="absolute top-1.5 left-1.5">
                              {status === 'evaluated' ? <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/50 animate-pulse-glow">
                                  <CheckCircle className="h-3.5 w-3.5 text-white" />
                                </div> : status === 'submitted' ? <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/50">
                                  <Clock className="h-3.5 w-3.5 text-white animate-pulse" />
                                </div> : null}
                            </div>
                          </div>;
                }
                return test.video_url && getYouTubeThumbnail(test.video_url) ? <div className="w-28 h-16 rounded-xl overflow-hidden bg-secondary relative group/thumb ring-2 ring-border/50 group-hover:ring-primary/30 transition-all duration-300">
                          <img src={getYouTubeThumbnail(test.video_url)!} alt={test.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                          {/* Play overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-300 shadow-lg">
                              <Play className="h-5 w-5 text-primary ml-0.5" fill="currentColor" />
                            </div>
                          </div>
                          {/* Status badge overlay */}
                          <div className="absolute top-1.5 left-1.5">
                            {status === 'evaluated' ? <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/50 animate-pulse-glow">
                                <CheckCircle className="h-3.5 w-3.5 text-white" />
                              </div> : status === 'submitted' ? <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/50">
                                <Clock className="h-3.5 w-3.5 text-white animate-pulse" />
                              </div> : null}
                          </div>
                        </div> : <div className="w-28 h-16 rounded-xl bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center ring-2 ring-border/50">
                          <Play className="h-6 w-6 text-muted-foreground" />
                        </div>;
              })()}
                  </div>

                  {/* Test Info with enhanced typography */}
                  <div className="flex-1 min-w-0 relative z-10">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-foreground text-lg group-hover:text-primary transition-colors duration-300 truncate">
                        {test.title}
                      </h3>
                      {score !== null && <Badge className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white border-0 shadow-md shadow-emerald-500/30">
                          {score}%
                        </Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-1">
                      {test.description || category?.name}
                    </p>
                    {/* Progress indicator for submitted */}
                    {status === 'submitted' && <div className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                        <div className="flex gap-1">
                          {[0, 1, 2].map(i => <span key={i} className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" style={{
                    animationDelay: `${i * 200}ms`
                  }} />)}
                        </div>
                        <span>Awaiting evaluation</span>
                      </div>}
                  </div>

                  {/* Meta with enhanced styling */}
                  <div className="flex items-center gap-4 flex-shrink-0 relative z-10">
                    {status === 'not_started' && <span className="flex items-center gap-1.5 text-xs font-medium text-yellow-600 bg-gradient-to-r from-yellow-500/15 to-amber-500/15 px-3 py-1.5 rounded-full border border-yellow-500/20 shadow-sm">
                        <Coins className="h-3.5 w-3.5" />
                        {getCoinCost(test.category_id)} coins
                      </span>}
                    
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2.5 py-1.5 rounded-full">
                      <Clock className="h-3.5 w-3.5" />
                      {test.duration_minutes}m
                    </span>
                    
                    <div className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center group-hover:bg-primary/10 transition-colors duration-300">
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-300" />
                    </div>
                  </div>
                </div>;
        })}
        </div>
      </div>
    </div>;
};
export default EnhancedCandidateDashboard;