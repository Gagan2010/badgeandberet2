import { useState, useEffect } from "react";
import {
  User, GraduationCap, Heart, Trophy, Briefcase,
  Target, ChevronRight, ChevronDown, Save, CheckCircle,
  FileText, Sparkles, BookOpen, Dumbbell
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface PIQData {
  // Personal Details
  fullName: string;
  dateOfBirth: string;
  gender: string;
  hometown: string;

  // Education Details
  marks10: string;
  marks12: string;
  collegeName: string;
  collegeDegree: string;
  collegeMarks: string;
  collegeYear: string;
  additionalQualification: string;

  // Hobbies & Interests
  indoorHobbies: string;
  outdoorHobbies: string;
  sportsPlayed: string;
  sportsAchievements: string;
  readingInterests: string;

  // Extracurricular Activities
  nccNss: string;
  clubsMemberships: string;
  leadershipRoles: string;
  volunteerWork: string;
  otherActivities: string;

  // Achievements
  academicAchievements: string;
  sportsAchievementsDetail: string;
  otherAchievements: string;
  awardsMedals: string;

  // Work Experience
  hasWorkExperience: string;
  workExperienceDetails: string;
  internships: string;

  // Motivation & Service Knowledge
  whyArmedForces: string;
  whyThisService: string;
  roleModelWhy: string;
  serviceKnowledge: string;
  currentAffairs: string;
  strengthsWeaknesses: string;
  fiveYearGoal: string;
}

const initialPIQData: PIQData = {
  fullName: "",
  dateOfBirth: "",
  gender: "",
  hometown: "",
  marks10: "",
  marks12: "",
  collegeName: "",
  collegeDegree: "",
  collegeMarks: "",
  collegeYear: "",
  additionalQualification: "",
  indoorHobbies: "",
  outdoorHobbies: "",
  sportsPlayed: "",
  sportsAchievements: "",
  readingInterests: "",
  nccNss: "",
  clubsMemberships: "",
  leadershipRoles: "",
  volunteerWork: "",
  otherActivities: "",
  academicAchievements: "",
  sportsAchievementsDetail: "",
  otherAchievements: "",
  awardsMedals: "",
  hasWorkExperience: "no",
  workExperienceDetails: "",
  internships: "",
  whyArmedForces: "",
  whyThisService: "",
  roleModelWhy: "",
  serviceKnowledge: "",
  currentAffairs: "",
  strengthsWeaknesses: "",
  fiveYearGoal: "",
};

interface PIQFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PIQForm = ({ open, onOpenChange }: PIQFormProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [piqData, setPiqData] = useState<PIQData>(initialPIQData);
  const [expandedSections, setExpandedSections] = useState<string[]>(["personal"]);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    if (user) {
      loadPIQData();
    }
  }, [user]);

  const loadPIQData = () => {
    const saved = localStorage.getItem(`piq_data_${user?.id}`);
    if (saved) {
      setPiqData(JSON.parse(saved));
      setLastSaved(new Date(localStorage.getItem(`piq_last_saved_${user?.id}`) || ""));
    }
  };

  const savePIQData = () => {
    setSaving(true);
    try {
      localStorage.setItem(`piq_data_${user?.id}`, JSON.stringify(piqData));
      localStorage.setItem(`piq_last_saved_${user?.id}`, new Date().toISOString());
      setLastSaved(new Date());
      toast({ title: "PIQ Saved!", description: "Your PIQ data has been saved successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to save PIQ data.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof PIQData, value: string) => {
    setPiqData(prev => ({ ...prev, [field]: value }));
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  // Calculate completion percentage
  const calculateCompletion = () => {
    const fields = Object.values(piqData);
    const filledFields = fields.filter(f => f && f.trim() !== "").length;
    return Math.round((filledFields / fields.length) * 100);
  };

  const completion = calculateCompletion();

  const sections = [
    {
      id: "personal",
      title: "Personal Details",
      icon: User,
      description: "Basic personal information",
      fields: [
        { key: "fullName", label: "Full Name (as per documents)", type: "input", placeholder: "Enter your full name" },
        { key: "dateOfBirth", label: "Date of Birth", type: "date" },
        { key: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"] },
        { key: "hometown", label: "Hometown / Native Place", type: "input", placeholder: "e.g., Lucknow, UP" },
      ]
    },
    {
      id: "education",
      title: "Educational Qualification",
      icon: GraduationCap,
      description: "Academic performance and qualifications",
      fields: [
        { key: "marks10", label: "10th Percentage/CGPA", type: "input", placeholder: "e.g., 85% or 9.0 CGPA" },
        { key: "marks12", label: "12th Percentage/CGPA", type: "input", placeholder: "e.g., 80% or 8.5 CGPA" },
        { key: "collegeName", label: "College/University Name", type: "input", placeholder: "College or university name" },
        { key: "collegeDegree", label: "Degree/Course", type: "input", placeholder: "B.Tech / B.A / B.Sc etc." },
        { key: "collegeMarks", label: "College Marks/CGPA", type: "input", placeholder: "e.g., 7.5 CGPA or 75%" },
        { key: "collegeYear", label: "Year of Passing/Expected", type: "input", placeholder: "e.g., 2024" },
        { key: "additionalQualification", label: "Additional Qualifications", type: "textarea", placeholder: "Any other degrees, certifications, courses..." },
      ]
    },
    {
      id: "hobbies",
      title: "Hobbies & Interests",
      icon: Heart,
      description: "Indoor, outdoor, sports, reading",
      fields: [
        { key: "indoorHobbies", label: "Indoor Hobbies", type: "textarea", placeholder: "e.g., Reading, Chess, Music, Painting, Cooking..." },
        { key: "outdoorHobbies", label: "Outdoor Hobbies", type: "textarea", placeholder: "e.g., Trekking, Cycling, Photography, Gardening..." },
        { key: "sportsPlayed", label: "Sports Played", type: "textarea", placeholder: "List sports you play regularly with level (School/District/State/National)" },
        { key: "sportsAchievements", label: "Sports Achievements", type: "textarea", placeholder: "Any medals, certificates, participation in tournaments" },
        { key: "readingInterests", label: "Reading Interests", type: "textarea", placeholder: "Favorite books, authors, genres, recent reads..." },
      ]
    },
    {
      id: "extracurricular",
      title: "Extracurricular Activities",
      icon: Dumbbell,
      description: "NCC, NSS, clubs, leadership roles",
      fields: [
        { key: "nccNss", label: "NCC/NSS/Scouts", type: "textarea", placeholder: "Details about NCC (certificate level), NSS participation, Scout/Guide..." },
        { key: "clubsMemberships", label: "Clubs & Memberships", type: "textarea", placeholder: "Any clubs, societies, organizations you are part of..." },
        { key: "leadershipRoles", label: "Leadership Positions", type: "textarea", placeholder: "Class monitor, Captain, Secretary, Head boy/girl, Event organizer..." },
        { key: "volunteerWork", label: "Volunteer/Social Work", type: "textarea", placeholder: "NGO work, blood donation, community service, teaching..." },
        { key: "otherActivities", label: "Other Activities", type: "textarea", placeholder: "Debates, quizzes, dramatics, cultural events..." },
      ]
    },
    {
      id: "achievements",
      title: "Achievements & Awards",
      icon: Trophy,
      description: "Academic, sports, and other achievements",
      fields: [
        { key: "academicAchievements", label: "Academic Achievements", type: "textarea", placeholder: "Scholarships, merit certificates, rank holders, competitions won..." },
        { key: "sportsAchievementsDetail", label: "Sports Achievements (Detailed)", type: "textarea", placeholder: "Medals at different levels, records, special recognition..." },
        { key: "otherAchievements", label: "Other Achievements", type: "textarea", placeholder: "Any other notable achievements in any field..." },
        { key: "awardsMedals", label: "Awards & Medals", type: "textarea", placeholder: "List all awards and medals with year and awarding body..." },
      ]
    },
    {
      id: "work",
      title: "Work Experience",
      icon: Briefcase,
      description: "Jobs, internships, and projects",
      fields: [
        { key: "hasWorkExperience", label: "Do you have work experience?", type: "select", options: ["Yes", "No"] },
        { key: "workExperienceDetails", label: "Work Experience Details", type: "textarea", placeholder: "Company, role, duration, responsibilities, learnings..." },
        { key: "internships", label: "Internships/Projects", type: "textarea", placeholder: "Any internships, industrial training, major projects..." },
      ]
    },
    {
      id: "motivation",
      title: "Why Armed Forces?",
      icon: Target,
      description: "Motivation and service knowledge",
      fields: [
        { key: "whyArmedForces", label: "Why do you want to join Armed Forces?", type: "textarea", placeholder: "Be genuine and specific about your motivation..." },
        { key: "whyThisService", label: "Why this particular service (Army/Navy/Air Force)?", type: "textarea", placeholder: "Specific reasons for choosing this service..." },
        { key: "roleModelWhy", label: "Your Role Model & Why", type: "textarea", placeholder: "Who inspires you and why..." },
        { key: "serviceKnowledge", label: "Knowledge about the Service", type: "textarea", placeholder: "What do you know about the service, ranks, regiments, operations..." },
        { key: "currentAffairs", label: "Current Affairs Awareness", type: "textarea", placeholder: "Major recent events, defense news, national/international affairs..." },
        { key: "strengthsWeaknesses", label: "Your Strengths & Weaknesses", type: "textarea", placeholder: "Be honest and show self-awareness..." },
        { key: "fiveYearGoal", label: "Where do you see yourself in 5 years?", type: "textarea", placeholder: "Your vision and goals..." },
      ]
    },
  ];

  const renderField = (field: any) => {
    const value = piqData[field.key as keyof PIQData];

    if (field.type === "textarea") {
      return (
        <div key={field.key} className="space-y-2">
          <Label className="text-sm font-medium">{field.label}</Label>
          <Textarea
            value={value}
            onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
            placeholder={field.placeholder}
            className="min-h-[80px] resize-none transition-all focus:ring-2 focus:ring-primary/20"
          />
        </div>
      );
    }

    if (field.type === "select") {
      return (
        <div key={field.key} className="space-y-2">
          <Label className="text-sm font-medium">{field.label}</Label>
          <Select value={value} onValueChange={(v) => updateField(field.key as keyof PIQData, v)}>
            <SelectTrigger className="transition-all hover:border-primary/50 focus:ring-2 focus:ring-primary/20">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((opt: string) => (
                <SelectItem key={opt} value={opt.toLowerCase()}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }

    if (field.type === "date") {
      return (
        <div key={field.key} className="space-y-2">
          <Label className="text-sm font-medium">{field.label}</Label>
          <Input
            type="date"
            value={value}
            onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
            className="transition-all hover:border-primary/50 focus:ring-2 focus:ring-primary/20"
          />
        </div>
      );
    }

    return (
      <div key={field.key} className="space-y-2">
        <Label className="text-sm font-medium">{field.label}</Label>
        <Input
          value={value}
          onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
          placeholder={field.placeholder}
          className="transition-all hover:border-primary/50 focus:ring-2 focus:ring-primary/20"
        />
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-full p-0 overflow-hidden">
        <div className="h-full flex flex-col bg-background">
          {/* Header */}
          <div className="border-b border-border bg-gradient-to-r from-primary/5 to-accent/5 p-6">
            <SheetHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <SheetTitle className="text-xl flex items-center gap-2">
                      PIQ Form Preparation
                      <Sparkles className="h-4 w-4 text-amber-500" />
                    </SheetTitle>
                    <p className="text-sm text-muted-foreground">
                      Personal Information Questionnaire for SSB Interview
                    </p>
                  </div>
                </div>
                <Button onClick={savePIQData} disabled={saving} className="gap-2">
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save PIQ"}
                </Button>
              </div>
            </SheetHeader>

            {/* Progress Bar */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Completion Progress</span>
                <span className="font-medium text-primary">{completion}%</span>
              </div>
              <Progress value={completion} className="h-2" />
              {lastSaved && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-emerald-500" />
                  Last saved: {lastSaved.toLocaleString()}
                </p>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-3xl mx-auto space-y-4">
              {/* Note Card */}
              <Card className="border-blue-500/30 bg-blue-500/5">
                <CardContent className="py-3 px-4">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-blue-800 dark:text-blue-400">Note</p>
                      <p className="text-blue-700 dark:text-blue-500 mt-1">
                        Only relevant details are collected for analysis, as some personal information does not add value to personality assessment. In the actual SSB, complete details, including parents' names, family background and income, are mandatory.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tip Card */}
              <Card className="border-amber-500/30 bg-amber-500/5">
                <CardContent className="py-3 px-4">
                  <div className="flex items-start gap-3">
                    <BookOpen className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-amber-800 dark:text-amber-400">PIQ Tips</p>
                      <p className="text-amber-700 dark:text-amber-500 mt-1">
                        Fill all sections honestly. The IO will ask questions based on your PIQ. 
                        Be prepared to elaborate on everything you write here.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Sections */}
              {sections.map((section, index) => {
                const Icon = section.icon;
                const isExpanded = expandedSections.includes(section.id);
                const sectionFields = section.fields;
                const filledCount = sectionFields.filter(
                  f => piqData[f.key as keyof PIQData]?.trim() !== ""
                ).length;
                const sectionCompletion = Math.round((filledCount / sectionFields.length) * 100);

                return (
                  <Collapsible
                    key={section.id}
                    open={isExpanded}
                    onOpenChange={() => toggleSection(section.id)}
                  >
                    <Card className={cn(
                      "border transition-all",
                      isExpanded ? "border-primary/30 shadow-card" : "border-border hover:border-primary/20"
                    )}>
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "h-10 w-10 rounded-full flex items-center justify-center transition-colors",
                                sectionCompletion === 100 ? "bg-emerald-500/10" : "bg-primary/10"
                              )}>
                                {sectionCompletion === 100 ? (
                                  <CheckCircle className="h-5 w-5 text-emerald-600" />
                                ) : (
                                  <Icon className="h-5 w-5 text-primary" />
                                )}
                              </div>
                              <div>
                                <CardTitle className="text-base flex items-center gap-2">
                                  <span className="text-muted-foreground text-sm">{index + 1}.</span>
                                  {section.title}
                                  {sectionCompletion === 100 && (
                                    <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600">
                                      Complete
                                    </Badge>
                                  )}
                                </CardTitle>
                                <p className="text-sm text-muted-foreground">{section.description}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right hidden sm:block">
                                <p className="text-sm font-medium">{filledCount}/{sectionFields.length}</p>
                                <Progress value={sectionCompletion} className="h-1 w-16" />
                              </div>
                              {isExpanded ? (
                                <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform" />
                              )}
                            </div>
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="pt-0 pb-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
                            {sectionFields.map(field => renderField(field))}
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                );
              })}

              {/* Bottom Save Button */}
              <div className="sticky bottom-0 bg-background/80 backdrop-blur-sm border-t border-border py-4 -mx-6 px-6">
                <Button onClick={savePIQData} disabled={saving} className="w-full gap-2" size="lg">
                  <Save className="h-5 w-5" />
                  {saving ? "Saving PIQ..." : "Save All Changes"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default PIQForm;
