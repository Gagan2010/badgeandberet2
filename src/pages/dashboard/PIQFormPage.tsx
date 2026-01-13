import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, GraduationCap, Heart, Trophy, Briefcase,
  Target, Save, CheckCircle, FileText, Sparkles, 
  BookOpen, Dumbbell, ArrowLeft, BarChart3, Shield,
  Users, Brain, Zap, MessageSquare, Flag, Flame,
  ClipboardCheck, Lightbulb, HelpCircle, Calendar
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface PIQData {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  hometown: string;
  marks10: string;
  marks12: string;
  collegeName: string;
  collegeDegree: string;
  collegeMarks: string;
  collegeYear: string;
  additionalQualification: string;
  indoorHobbies: string;
  outdoorHobbies: string;
  sportsPlayed: string;
  sportsAchievements: string;
  readingInterests: string;
  nccNss: string;
  clubsMemberships: string;
  leadershipRoles: string;
  volunteerWork: string;
  otherActivities: string;
  academicAchievements: string;
  sportsAchievementsDetail: string;
  otherAchievements: string;
  awardsMedals: string;
  hasWorkExperience: string;
  workExperienceDetails: string;
  internships: string;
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

const olqCategories = [
  { id: "planning", name: "Planning & Organizing", icon: Target, color: "text-blue-600", bgColor: "bg-blue-500/10", relatedFields: ["fiveYearGoal", "workExperienceDetails", "leadershipRoles", "academicAchievements"], description: "Ability to plan ahead and organize resources effectively" },
  { id: "decision", name: "Decision Making", icon: Zap, color: "text-amber-600", bgColor: "bg-amber-500/10", relatedFields: ["whyArmedForces", "whyThisService", "strengthsWeaknesses"], description: "Quick and sound judgment in various situations" },
  { id: "social", name: "Social Adaptability", icon: Users, color: "text-emerald-600", bgColor: "bg-emerald-500/10", relatedFields: ["clubsMemberships", "volunteerWork", "nccNss", "otherActivities"], description: "Ability to adjust in social situations and work with others" },
  { id: "initiative", name: "Initiative", icon: Flag, color: "text-purple-600", bgColor: "bg-purple-500/10", relatedFields: ["leadershipRoles", "volunteerWork", "internships", "otherAchievements"], description: "Taking the first step and being proactive" },
  { id: "courage", name: "Courage", icon: Shield, color: "text-red-600", bgColor: "bg-red-500/10", relatedFields: ["sportsPlayed", "outdoorHobbies", "nccNss", "sportsAchievements"], description: "Physical and moral courage in challenging situations" },
  { id: "determination", name: "Determination", icon: Brain, color: "text-indigo-600", bgColor: "bg-indigo-500/10", relatedFields: ["academicAchievements", "sportsAchievementsDetail", "awardsMedals", "additionalQualification"], description: "Persistence and commitment to goals" },
  { id: "communication", name: "Communication", icon: MessageSquare, color: "text-teal-600", bgColor: "bg-teal-500/10", relatedFields: ["readingInterests", "clubsMemberships", "indoorHobbies"], description: "Effective expression of ideas and thoughts" },
];

const interviewQuestions = [
  { category: "Personal", questions: ["Tell me about yourself.", "Describe your hometown.", "What are your hobbies and why?", "How do your friends describe you?"] },
  { category: "Education", questions: ["Why did you choose this course?", "What was your favorite subject?", "Tell me about your college life.", "Any academic achievements you're proud of?"] },
  { category: "Family", questions: ["Tell me about your family.", "What does your father do?", "Who is your role model in family?", "How does your family support your SSB preparation?"] },
  { category: "Motivation", questions: ["Why do you want to join the Armed Forces?", "Why this particular service?", "What if you don't get selected?", "Where do you see yourself in 10 years?"] },
  { category: "Current Affairs", questions: ["What are the recent developments in defense?", "Name some ongoing military operations.", "Who is the current COAS/CNS/CAS?", "What is Agnipath scheme?"] },
  { category: "Situational", questions: ["How do you handle pressure?", "Describe a leadership experience.", "Tell me about a failure and what you learned.", "How do you resolve conflicts?"] },
];

const ssbDaySchedule = [
  { day: "Day 1", title: "Screening", tasks: ["OIR Test", "PPDT (Picture Perception)", "Narration & Group Discussion"] },
  { day: "Day 2", title: "Psychology Tests", tasks: ["TAT (12 pictures)", "WAT (60 words)", "SRT (60 situations)", "SD (Self Description)"] },
  { day: "Day 3", title: "GTO Day 1", tasks: ["GD", "GPE", "PGT", "HGT", "Lecturette"] },
  { day: "Day 4", title: "GTO Day 2", tasks: ["IOT", "Command Task", "Snake Race", "FGT"] },
  { day: "Day 5", title: "Personal Interview", tasks: ["IO Interview (45-60 min)", "Document Verification", "Conference Preparation"] },
];

const selfImprovementTips = [
  { area: "Physical Fitness", tip: "Run 2.4km daily, do push-ups, pull-ups, and squats. Aim for 10+ pull-ups.", icon: Dumbbell },
  { area: "Communication", tip: "Read newspapers aloud, practice extempore, join speaking clubs.", icon: MessageSquare },
  { area: "Current Affairs", tip: "Read The Hindu/Indian Express daily. Focus on defense, geopolitics, sports.", icon: BookOpen },
  { area: "Mental Agility", tip: "Solve puzzles, play chess, practice OIR questions daily.", icon: Brain },
  { area: "Self-Awareness", tip: "Maintain a journal, reflect on daily actions, identify strengths/weaknesses.", icon: Lightbulb },
];

const PIQFormPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [piqData, setPiqData] = useState<PIQData>(initialPIQData);
  const [activeTab, setActiveTab] = useState("piq");
  const [activePIQSection, setActivePIQSection] = useState("personal");
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [streak, setStreak] = useState(7);
  const [testsCompleted, setTestsCompleted] = useState(12);
  const [daysToSSB, setDaysToSSB] = useState(45);

  useEffect(() => {
    if (user) {
      loadPIQData();
    }
  }, [user]);

  const loadPIQData = async () => {
    try {
      // First try to load from database
      const { data, error } = await supabase
        .from('piq_data')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (data) {
        // Map database fields to local state
        setPiqData({
          fullName: data.full_name || "",
          dateOfBirth: data.date_of_birth || "",
          gender: data.gender || "",
          hometown: data.nationality || "",
          marks10: data.tenth_percentage || "",
          marks12: data.twelfth_percentage || "",
          collegeName: "",
          collegeDegree: data.graduation_degree || "",
          collegeMarks: data.graduation_percentage || "",
          collegeYear: "",
          additionalQualification: "",
          indoorHobbies: data.hobbies || "",
          outdoorHobbies: "",
          sportsPlayed: data.sports_games || "",
          sportsAchievements: data.sports_achievements || "",
          readingInterests: data.favorite_books || "",
          nccNss: data.ncc_nss || "",
          clubsMemberships: data.clubs_societies || "",
          leadershipRoles: data.leadership_positions || "",
          volunteerWork: "",
          otherActivities: "",
          academicAchievements: data.academic_achievements || "",
          sportsAchievementsDetail: data.sports_achievements || "",
          otherAchievements: data.other_achievements || "",
          awardsMedals: "",
          hasWorkExperience: data.work_experience ? "yes" : "no",
          workExperienceDetails: data.work_experience || "",
          internships: data.internships || "",
          whyArmedForces: data.why_armed_forces || "",
          whyThisService: "",
          roleModelWhy: data.role_model || "",
          serviceKnowledge: "",
          currentAffairs: "",
          strengthsWeaknesses: `${data.strengths || ""}\n${data.weaknesses || ""}`.trim(),
          fiveYearGoal: data.five_year_goals || "",
        });
        setLastSaved(new Date(data.updated_at));
      } else {
        // Fallback to localStorage for migration
        const saved = localStorage.getItem(`piq_data_${user?.id}`);
        if (saved) {
          setPiqData(JSON.parse(saved));
          setLastSaved(new Date(localStorage.getItem(`piq_last_saved_${user?.id}`) || ""));
        }
      }
    } catch (error) {
      console.error('Error loading PIQ data:', error);
      // Fallback to localStorage
      const saved = localStorage.getItem(`piq_data_${user?.id}`);
      if (saved) {
        setPiqData(JSON.parse(saved));
      }
    }
  };

  const savePIQData = async () => {
    setSaving(true);
    try {
      // Map local state to database fields
      const dbData = {
        user_id: user?.id,
        full_name: piqData.fullName,
        date_of_birth: piqData.dateOfBirth,
        gender: piqData.gender,
        nationality: piqData.hometown,
        tenth_percentage: piqData.marks10,
        twelfth_percentage: piqData.marks12,
        graduation_degree: piqData.collegeDegree,
        graduation_percentage: piqData.collegeMarks,
        hobbies: piqData.indoorHobbies,
        favorite_books: piqData.readingInterests,
        sports_games: piqData.sportsPlayed,
        ncc_nss: piqData.nccNss,
        leadership_positions: piqData.leadershipRoles,
        clubs_societies: piqData.clubsMemberships,
        academic_achievements: piqData.academicAchievements,
        sports_achievements: piqData.sportsAchievementsDetail || piqData.sportsAchievements,
        other_achievements: piqData.otherAchievements,
        work_experience: piqData.workExperienceDetails,
        internships: piqData.internships,
        why_armed_forces: piqData.whyArmedForces,
        role_model: piqData.roleModelWhy,
        strengths: piqData.strengthsWeaknesses?.split('\n')[0] || "",
        weaknesses: piqData.strengthsWeaknesses?.split('\n')[1] || "",
        five_year_goals: piqData.fiveYearGoal,
      };

      const { error } = await supabase
        .from('piq_data')
        .upsert(dbData, { onConflict: 'user_id' });

      if (error) throw error;

      // Also save to localStorage as backup
      localStorage.setItem(`piq_data_${user?.id}`, JSON.stringify(piqData));
      localStorage.setItem(`piq_last_saved_${user?.id}`, new Date().toISOString());
      
      setLastSaved(new Date());
      toast({ title: "PIQ Saved!", description: "Your PIQ data has been saved to your profile." });
    } catch (error: any) {
      console.error('Error saving PIQ:', error);
      toast({ title: "Error", description: error.message || "Failed to save PIQ data.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof PIQData, value: string) => {
    setPiqData(prev => ({ ...prev, [field]: value }));
  };

  const calculateCompletion = () => {
    const fields = Object.values(piqData);
    const filledFields = fields.filter(f => f && f.trim() !== "").length;
    return Math.round((filledFields / fields.length) * 100);
  };

  const calculateOLQScore = (olq: typeof olqCategories[0]) => {
    const filledCount = olq.relatedFields.filter(
      field => piqData[field as keyof PIQData]?.trim() !== ""
    ).length;
    return Math.round((filledCount / olq.relatedFields.length) * 100);
  };

  const completion = calculateCompletion();

  const piqSections = [
    { id: "personal", title: "Personal", icon: User, fields: [
      { key: "fullName", label: "Full Name", type: "input", placeholder: "Enter your full name" },
      { key: "dateOfBirth", label: "Date of Birth", type: "date" },
      { key: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"] },
      { key: "hometown", label: "Hometown", type: "input", placeholder: "e.g., Lucknow, UP" },
    ]},
    { id: "education", title: "Education", icon: GraduationCap, fields: [
      { key: "marks10", label: "10th %", type: "input", placeholder: "e.g., 85%" },
      { key: "marks12", label: "12th %", type: "input", placeholder: "e.g., 80%" },
      { key: "collegeName", label: "College", type: "input", placeholder: "College name" },
      { key: "collegeDegree", label: "Degree", type: "input", placeholder: "B.Tech / B.A etc." },
      { key: "collegeMarks", label: "College %", type: "input", placeholder: "e.g., 75%" },
      { key: "collegeYear", label: "Year", type: "input", placeholder: "e.g., 2024" },
      { key: "additionalQualification", label: "Additional Qualifications", type: "textarea", placeholder: "Certifications, courses..." },
    ]},
    { id: "hobbies", title: "Hobbies", icon: Heart, fields: [
      { key: "indoorHobbies", label: "Indoor", type: "input", placeholder: "Reading, Chess, Music..." },
      { key: "outdoorHobbies", label: "Outdoor", type: "input", placeholder: "Trekking, Cycling..." },
      { key: "sportsPlayed", label: "Sports", type: "input", placeholder: "Cricket (District level)" },
      { key: "sportsAchievements", label: "Achievements", type: "textarea", placeholder: "Medals, tournaments..." },
      { key: "readingInterests", label: "Reading", type: "input", placeholder: "Favorite books, genres" },
    ]},
    { id: "activities", title: "Activities", icon: Dumbbell, fields: [
      { key: "nccNss", label: "NCC/NSS", type: "input", placeholder: "NCC C Certificate..." },
      { key: "clubsMemberships", label: "Clubs", type: "input", placeholder: "Debate club, Tech club..." },
      { key: "leadershipRoles", label: "Leadership", type: "textarea", placeholder: "Class monitor, Captain..." },
      { key: "volunteerWork", label: "Volunteer Work", type: "textarea", placeholder: "NGO, community service..." },
      { key: "otherActivities", label: "Other", type: "input", placeholder: "Debates, quizzes..." },
    ]},
    { id: "achievements", title: "Achievements", icon: Trophy, fields: [
      { key: "academicAchievements", label: "Academic", type: "textarea", placeholder: "Scholarships, ranks..." },
      { key: "sportsAchievementsDetail", label: "Sports", type: "textarea", placeholder: "Medals, records..." },
      { key: "otherAchievements", label: "Other", type: "textarea", placeholder: "Notable achievements..." },
      { key: "awardsMedals", label: "Awards", type: "textarea", placeholder: "All awards with year..." },
    ]},
    { id: "work", title: "Work", icon: Briefcase, fields: [
      { key: "hasWorkExperience", label: "Work Experience?", type: "select", options: ["Yes", "No"] },
      { key: "workExperienceDetails", label: "Details", type: "textarea", placeholder: "Company, role, learnings..." },
      { key: "internships", label: "Internships", type: "textarea", placeholder: "Internships, projects..." },
    ]},
    { id: "motivation", title: "Motivation", icon: Target, fields: [
      { key: "whyArmedForces", label: "Why Armed Forces?", type: "textarea", placeholder: "Your genuine motivation..." },
      { key: "whyThisService", label: "Why This Service?", type: "textarea", placeholder: "Army/Navy/Air Force reason..." },
      { key: "roleModelWhy", label: "Role Model", type: "textarea", placeholder: "Who inspires you..." },
      { key: "serviceKnowledge", label: "Service Knowledge", type: "textarea", placeholder: "Ranks, regiments, operations..." },
      { key: "currentAffairs", label: "Current Affairs", type: "textarea", placeholder: "Defense news, events..." },
      { key: "strengthsWeaknesses", label: "Strengths & Weaknesses", type: "textarea", placeholder: "Be honest..." },
      { key: "fiveYearGoal", label: "5-Year Goal", type: "textarea", placeholder: "Your vision..." },
    ]},
  ];

  const getSectionCompletion = (sectionId: string) => {
    const section = piqSections.find(s => s.id === sectionId);
    if (!section || section.fields.length === 0) return 0;
    const filledCount = section.fields.filter(
      f => piqData[f.key as keyof PIQData]?.trim() !== ""
    ).length;
    return Math.round((filledCount / section.fields.length) * 100);
  };

  const renderField = (field: any) => {
    const value = piqData[field.key as keyof PIQData];

    if (field.type === "textarea") {
      return (
        <div key={field.key}>
          <Label className="text-xs font-medium">{field.label}</Label>
          <Textarea
            value={value}
            onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
            placeholder={field.placeholder}
            className="min-h-[70px] resize-none text-sm mt-1"
          />
        </div>
      );
    }

    if (field.type === "select") {
      return (
        <div key={field.key}>
          <Label className="text-xs font-medium">{field.label}</Label>
          <Select value={value} onValueChange={(v) => updateField(field.key as keyof PIQData, v)}>
            <SelectTrigger className="mt-1 h-9 text-sm">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent className="bg-background border">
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
        <div key={field.key}>
          <Label className="text-xs font-medium">{field.label}</Label>
          <Input
            type="date"
            value={value}
            onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
            className="mt-1 h-9 text-sm"
          />
        </div>
      );
    }

    return (
      <div key={field.key}>
        <Label className="text-xs font-medium">{field.label}</Label>
        <Input
          value={value}
          onChange={(e) => updateField(field.key as keyof PIQData, e.target.value)}
          placeholder={field.placeholder}
          className="mt-1 h-9 text-sm"
        />
      </div>
    );
  };

  const renderPIQForm = () => (
    <div className="flex gap-4">
      {/* Left: Section Tabs */}
      <div className="w-36 shrink-0 space-y-1">
        {piqSections.map((section) => {
          const Icon = section.icon;
          const sectionCompletion = getSectionCompletion(section.id);
          const isActive = activePIQSection === section.id;
          
          return (
            <button
              key={section.id}
              onClick={() => setActivePIQSection(section.id)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-all",
                isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{section.title}</span>
              {sectionCompletion === 100 && <CheckCircle className="h-3 w-3 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {/* Right: Fields */}
      <div className="flex-1">
        {piqSections.map((section) => (
          activePIQSection === section.id && (
            <Card key={section.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <section.icon className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base">{section.title}</CardTitle>
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {getSectionCompletion(section.id)}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {section.fields.map(field => (
                  <div key={field.key} className={field.type === "textarea" ? "md:col-span-2" : ""}>
                    {renderField(field)}
                  </div>
                ))}
              </CardContent>
            </Card>
          )
        ))}
      </div>
    </div>
  );

  const renderOLQAnalysis = () => {
    const overallScore = Math.round(
      olqCategories.reduce((sum, olq) => sum + calculateOLQScore(olq), 0) / olqCategories.length
    );

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-primary/20 bg-primary/5 col-span-2">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overall OLQ Score</p>
                <p className="text-2xl font-bold text-primary">{overallScore}%</p>
              </div>
              <BarChart3 className="h-10 w-10 text-primary/50" />
            </CardContent>
          </Card>
          {olqCategories.slice(0, 2).map((olq) => {
            const score = calculateOLQScore(olq);
            return (
              <Card key={olq.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <olq.icon className={cn("h-4 w-4", olq.color)} />
                    <span className="text-xs font-medium truncate">{olq.name}</span>
                  </div>
                  <p className={cn("text-xl font-bold", score >= 75 ? "text-emerald-600" : score >= 50 ? "text-amber-600" : "text-red-500")}>
                    {score}%
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {olqCategories.map((olq) => {
            const score = calculateOLQScore(olq);
            const Icon = olq.icon;
            const filledFields = olq.relatedFields.filter(
              field => piqData[field as keyof PIQData]?.trim() !== ""
            );

            return (
              <Card key={olq.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={cn("h-8 w-8 rounded-full flex items-center justify-center", olq.bgColor)}>
                      <Icon className={cn("h-4 w-4", olq.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{olq.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{olq.description}</p>
                    </div>
                    <span className={cn("text-lg font-bold", score >= 75 ? "text-emerald-600" : score >= 50 ? "text-amber-600" : "text-red-500")}>
                      {score}%
                    </span>
                  </div>
                  <Progress value={score} className={cn("h-1.5", score >= 75 ? "[&>div]:bg-emerald-500" : score >= 50 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500")} />
                  {filledFields.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {filledFields.length}/{olq.relatedFields.length} evidence points filled
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  const renderInterviewPrep = () => (
    <div className="space-y-4">
      <Card className="border-amber-500/20 bg-amber-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-600" />
            <p className="text-sm font-medium">Prepare answers for these common IO interview questions based on your PIQ</p>
          </div>
        </CardContent>
      </Card>

      <Accordion type="single" collapsible className="space-y-2">
        {interviewQuestions.map((cat, idx) => (
          <AccordionItem key={idx} value={cat.category} className="border rounded-lg px-4">
            <AccordionTrigger className="text-sm font-medium hover:no-underline py-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" />
                {cat.category} Questions
                <Badge variant="secondary" className="ml-2">{cat.questions.length}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <ul className="space-y-2">
                {cat.questions.map((q, i) => (
                  <li key={i} className="text-sm flex items-start gap-2 p-2 bg-muted/50 rounded">
                    <span className="text-primary font-medium shrink-0">Q{i + 1}.</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );

  const renderSSBSchedule = () => (
    <div className="space-y-4">
      <Card className="border-blue-500/20 bg-blue-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            <p className="text-sm font-medium">5-Day SSB Schedule - Know what to expect each day</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {ssbDaySchedule.map((day, idx) => (
          <Card key={idx}>
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="text-center shrink-0">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-lg font-bold text-primary">{idx + 1}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{day.day}</p>
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm mb-2">{day.title}</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {day.tasks.map((task, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{task}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderSelfImprovement = () => (
    <div className="space-y-4">
      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <p className="text-sm font-medium">Daily habits and tips to build Officer Like Qualities</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-3">
        {selfImprovementTips.map((item, idx) => (
          <Card key={idx}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-medium text-sm">{item.area}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{item.tip}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const mainTabs = [
    { id: "piq", title: "PIQ Form", icon: FileText },
    { id: "olq", title: "OLQ Analysis", icon: BarChart3 },
    { id: "interview", title: "Interview Prep", icon: HelpCircle },
    { id: "schedule", title: "SSB Schedule", icon: Calendar },
    { id: "improvement", title: "Self Improvement", icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Compact Header */}
      <div className="border-b border-border bg-gradient-to-r from-primary/5 to-accent/5 p-3">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/candidate")} className="h-8 w-8">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h1 className="text-sm font-semibold">PIQ & SSB Preparation</h1>
                <div className="flex items-center gap-1">
                  <Progress value={completion} className="h-1.5 w-20" />
                  <span className="text-xs text-muted-foreground">{completion}%</span>
                </div>
              </div>
            </div>

            {/* Stats Icons */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-amber-600" title="Current Streak">
                <Flame className="h-4 w-4" />
                <span className="text-sm font-medium">{streak}</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-600" title="Tests Completed">
                <ClipboardCheck className="h-4 w-4" />
                <span className="text-sm font-medium">{testsCompleted}</span>
              </div>
              <div className="flex items-center gap-1.5 text-blue-600" title="Days to SSB">
                <Calendar className="h-4 w-4" />
                <span className="text-sm font-medium">{daysToSSB}d</span>
              </div>
              <Button onClick={savePIQData} disabled={saving} size="sm" className="gap-1.5 h-8">
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="max-w-6xl mx-auto">
          {/* Note */}
          <Card className="border-blue-500/30 bg-blue-500/5 mb-4">
            <CardContent className="py-2 px-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-600 shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-400">
                  <span className="font-medium">Note:</span> Only relevant details are collected for analysis. In the actual SSB, complete details including parents' names, family background and income are mandatory.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Main Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full justify-start gap-1 bg-muted/50 p-1 mb-4">
              {mainTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm data-[state=active]:bg-background data-[state=active]:shadow-sm"
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.title}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <TabsContent value="piq" className="mt-0">{renderPIQForm()}</TabsContent>
            <TabsContent value="olq" className="mt-0">{renderOLQAnalysis()}</TabsContent>
            <TabsContent value="interview" className="mt-0">{renderInterviewPrep()}</TabsContent>
            <TabsContent value="schedule" className="mt-0">{renderSSBSchedule()}</TabsContent>
            <TabsContent value="improvement" className="mt-0">{renderSelfImprovement()}</TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default PIQFormPage;
