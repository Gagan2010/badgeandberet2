import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/ui/file-upload";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useFileUpload } from "@/hooks/useFileUpload";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Clock, CheckCircle, AlertCircle, FileText, Video, Play } from "lucide-react";

const SCREENING_CATEGORY_NAME = "Screening Test";

export const ScreeningTestUploadSection = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { uploadFile, uploading, uploadProgress } = useFileUpload({
    bucket: "candidate-responses",
    folder: "screening",
  });

  const [screeningCategoryId, setScreeningCategoryId] = useState<string | null>(null);
  const [screeningCategory, setScreeningCategory] = useState<any | null>(null);
  const [screeningTests, setScreeningTests] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeComponent, setActiveComponent] = useState<string | null>(null);

  const uploadSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const loadScreeningData = async () => {
      try {
        // Find the dedicated Screening Test category configured by admin
        const { data: category, error: categoryError } = await supabase
          .from("test_categories")
          .select("id, name, description, video_url, instructions")
          .eq("is_active", true)
          .eq("name", SCREENING_CATEGORY_NAME)
          .maybeSingle();

        if (categoryError) {
          console.error("Error loading screening category:", categoryError);
        }

        if (!category) {
          toast({
            title: "Screening setup required",
            description:
              "Screening Test category is not configured yet. Please contact your administrator.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        setScreeningCategoryId(category.id);
        setScreeningCategory(category);

        const { data: tests, error: testsError } = await supabase
          .from("tests")
          .select(
            `*,
             evaluations(score, feedback, result_file_url, evaluated_at),
             test_responses(file_url, submitted_at)
            `,
          )
          .eq("candidate_id", user.id)
          .eq("category_id", category.id)
          .order("created_at", { ascending: false });

        if (testsError) {
          throw testsError;
        }

        setScreeningTests(tests || []);
      } catch (error) {
        console.error("Error loading screening tests:", error);
        toast({
          title: "Unable to load screening data",
          description: "Please try again in a moment.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadScreeningData();
  }, [user, toast]);

  const refreshScreeningTests = async (categoryId: string) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("tests")
        .select(
          `*,
           evaluations(score, feedback, result_file_url, evaluated_at),
           test_responses(file_url, submitted_at)
          `,
        )
        .eq("candidate_id", user.id)
        .eq("category_id", categoryId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setScreeningTests(data || []);
    } catch (error) {
      console.error("Error refreshing screening tests:", error);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please log in to submit your screening test.",
        variant: "destructive",
      });
      return;
    }

    if (!screeningCategoryId) {
      toast({
        title: "Screening not available",
        description:
          "Screening Test category is not available yet. Please contact support.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedFile) {
      toast({
        title: "File required",
        description: "Upload your combined screening PDF before submitting.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      // Create test record
      const { data: test, error: testError } = await supabase
        .from("tests")
        .insert({
          candidate_id: user.id,
          category_id: screeningCategoryId,
          status: "pending",
        })
        .select()
        .single();

      if (testError) throw testError;

      // Upload response PDF
      const fileName = `screening_${test.id}_${Date.now()}`;
      const filePath = await uploadFile(selectedFile, fileName);

      if (!filePath) {
        throw new Error("Failed to upload screening file");
      }

      // Create test response
      const { error: responseError } = await supabase.from("test_responses").insert({
        test_id: test.id,
        file_url: filePath,
        file_type: selectedFile.type,
      });

      if (responseError) throw responseError;

      toast({
        title: "Screening submitted",
        description:
          "Your screening test has been submitted and will be assigned to a teacher.",
      });

      setSelectedFile(null);
      await refreshScreeningTests(screeningCategoryId);
    } catch (error: any) {
      console.error("Error submitting screening test:", error);
      toast({
        title: "Submission failed",
        description: error.message || "Unable to submit your screening right now.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const downloadOriginal = async (filePath: string, testId: string) => {
    try {
      const { data, error } = await supabase.storage
        .from("candidate-responses")
        .createSignedUrl(filePath, 60);

      if (error || !data?.signedUrl) throw error;

      const response = await fetch(data.signedUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `screening_response_${testId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading screening response:", error);
      toast({
        title: "Download failed",
        description: "Unable to download your screening response.",
        variant: "destructive",
      });
    }
  };

  const downloadEvaluated = async (filePath: string) => {
    try {
      const cleanedPath = filePath.replace("evaluation-results/", "");
      const { data, error } = await supabase.storage
        .from("evaluation-results")
        .createSignedUrl(cleanedPath, 60);

      if (error || !data?.signedUrl) throw error;
      window.open(data.signedUrl, "_blank");
    } catch (error) {
      console.error("Error downloading evaluated screening:", error);
      toast({
        title: "Download failed",
        description: "Unable to download the evaluated result.",
        variant: "destructive",
      });
    }
  };

  const screeningComponents = [
    {
      key: "wat",
      label: "WAT",
      subtitle: "Word Association Test",
      detail: "60 words in 12 minutes",
    },
    {
      key: "tat",
      label: "TAT",
      subtitle: "Thematic Apperception Test",
      detail: "3 pictures, 9 minutes total",
    },
    {
      key: "srt",
      label: "SRT",
      subtitle: "Situation Reaction Test",
      detail: "10 situations in 10 minutes",
    },
    {
      key: "self-description",
      label: "Self Description",
      subtitle: "Personal Profile",
      detail: "12-15 minutes writing",
    },
    {
      key: "personal-interview",
      label: "Personal Interview",
      subtitle: "PI Questions",
      detail: "10-15 questions, 10 minutes",
    },
  ] as const;

  const getYouTubeEmbedUrl = (url: string | null) => {
    if (!url) return null;
    const match = url.match(
      /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/,
    );
    const videoId = match?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  };

  const handleComponentUploadClick = (label: string) => {
    setActiveComponent(label);
    if (uploadSectionRef.current) {
      uploadSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getStatusBadge = (test: any) => {
    const hasEvaluation = test.evaluations && test.evaluations.length > 0;

    if (hasEvaluation) {
      return (
        <Badge variant="default" className="flex items-center gap-1 text-[0.7rem]">
          <CheckCircle className="h-3 w-3" /> Evaluated
        </Badge>
      );
    }

    switch (test.status) {
      case "submitted":
        return (
          <Badge variant="secondary" className="flex items-center gap-1 text-[0.7rem]">
            <Clock className="h-3 w-3" /> Under Review
          </Badge>
        );
      case "pending":
      default:
        return (
          <Badge variant="outline" className="flex items-center gap-1 text-[0.7rem]">
            <AlertCircle className="h-3 w-3" /> Pending
          </Badge>
        );
    }
  };

  const screeningVideoEmbedUrl = getYouTubeEmbedUrl(screeningCategory?.video_url ?? null);

  if (!user) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 text-primary" />
          Screening Test Upload &amp; Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Upload a single combined PDF containing your WAT, TAT, SRT and Self Profile
              responses. Your file will be assigned to a mentor for detailed evaluation.
            </p>

            <div>
              <h3 className="text-[0.7rem] font-semibold tracking-[0.18em] text-muted-foreground">
                SCREENING MODULES
              </h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {screeningComponents.map((component) => (
                  <div
                    key={component.key}
                    className="flex flex-col justify-between rounded-lg border bg-muted/60 px-3 py-2"
                  >
                    <div>
                      <div className="text-[0.8rem] font-semibold text-foreground">
                        {component.label}
                      </div>
                      <div className="text-[0.7rem] text-muted-foreground">
                        {component.subtitle}
                      </div>
                      <div className="mt-0.5 text-[0.65rem] text-muted-foreground">
                        {component.detail}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2 w-fit text-[0.7rem]"
                      onClick={() => handleComponentUploadClick(component.label)}
                    >
                      Upload answers
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card/60 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[0.7rem] font-semibold tracking-[0.18em] text-muted-foreground">
                SCREENING INSTRUCTIONS
              </h3>
            </div>
            <div className="mt-3 space-y-3">
              <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
                {screeningVideoEmbedUrl ? (
                  <iframe
                    src={screeningVideoEmbedUrl}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title="Screening instructions video"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-4 text-center text-[0.75rem] text-muted-foreground">
                    Admin has not added a screening instructions video yet.
                  </div>
                )}
              </div>

              {screeningCategory?.description && (
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                  {screeningCategory.description}
                </p>
              )}

              {screeningCategory?.instructions && (
                <p className="text-[0.7rem] text-muted-foreground whitespace-pre-wrap">
                  {screeningCategory.instructions}
                </p>
              )}
            </div>
          </div>
        </div>

        <div ref={uploadSectionRef} className="space-y-3 border-t pt-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <label className="text-xs font-medium">
                Screening PDF (WAT + TAT + SRT + Self)
              </label>
              {activeComponent && (
                <p className="text-[0.7rem] text-muted-foreground">
                  Currently tagging: <span className="font-medium">{activeComponent}</span>
                </p>
              )}
            </div>
            <p className="text-[0.7rem] text-muted-foreground">
              Accepted formats: PDF or scanned images up to 20MB.
            </p>
          </div>

          <FileUpload
            onFileSelect={setSelectedFile}
            onFileRemove={() => setSelectedFile(null)}
            selectedFile={selectedFile}
            uploadProgress={uploadProgress}
            uploading={uploading}
            accept={{
              "application/pdf": [".pdf"],
              "image/*": [".png", ".jpg", ".jpeg"],
            }}
            label="Upload combined screening file"
          />

          <div className="flex justify-end">
            <Button
              size="sm"
              className="gradient-primary px-4"
              onClick={handleSubmit}
              disabled={
                submitting ||
                uploading ||
                !selectedFile ||
                loading ||
                !screeningCategoryId
              }
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Submit for Evaluation
            </Button>
          </div>
        </div>

        <div className="space-y-2 border-t pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground">
              SCREENING ATTEMPTS
            </h3>
          </div>

          {loading ? (
            <p className="text-xs text-muted-foreground">Loading your screening history...</p>
          ) : screeningTests.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No screening submissions yet. Once you upload, your status will appear here.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Attempt</TableHead>
                  <TableHead className="text-xs">Submitted</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Score</TableHead>
                  <TableHead className="text-xs text-right">Files</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {screeningTests.map((test, index) => {
                  const response = test.test_responses?.[0];
                  const evaluation = test.evaluations?.[0];

                  return (
                    <TableRow key={test.id}>
                      <TableCell className="text-xs">#{index + 1}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {response?.submitted_at
                          ? new Date(response.submitted_at).toLocaleDateString()
                          : "—"}
                      </TableCell>
                      <TableCell className="text-xs">{getStatusBadge(test)}</TableCell>
                      <TableCell className="text-xs">
                        {evaluation?.score != null ? `${evaluation.score}/100` : "—"}
                      </TableCell>
                      <TableCell className="space-x-2 text-right text-xs">
                        {response?.file_url && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => downloadOriginal(response.file_url, test.id)}
                            title="Download your submission"
                          >
                            <DownloadIcon />
                          </Button>
                        )}
                        {evaluation?.result_file_url && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => downloadEvaluated(evaluation.result_file_url)}
                            title="Download evaluated report"
                          >
                            <CheckCircle className="h-3.5 w-3.5 text-primary" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const DownloadIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-3.5 w-3.5"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="3" y2="15" />
  </svg>
);
