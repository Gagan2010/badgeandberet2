import { useState, useEffect } from "react";
import { User, GraduationCap, Heart, Trophy, Briefcase, Target, ChevronDown, ChevronUp, Brain, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import PIQOLQAnalysis from "./PIQOLQAnalysis";

interface PIQViewerProps {
  candidateId: string;
  candidateName?: string;
  showOLQAnalysis?: boolean;
}

interface PIQData {
  full_name: string | null;
  date_of_birth: string | null;
  gender: string | null;
  nationality: string | null;
  tenth_percentage: string | null;
  twelfth_percentage: string | null;
  graduation_degree: string | null;
  graduation_percentage: string | null;
  hobbies: string | null;
  favorite_books: string | null;
  sports_games: string | null;
  ncc_nss: string | null;
  leadership_positions: string | null;
  clubs_societies: string | null;
  academic_achievements: string | null;
  sports_achievements: string | null;
  other_achievements: string | null;
  work_experience: string | null;
  internships: string | null;
  why_armed_forces: string | null;
  role_model: string | null;
  strengths: string | null;
  weaknesses: string | null;
  five_year_goals: string | null;
}

const CandidatePIQViewer = ({ candidateId, candidateName, showOLQAnalysis = true }: PIQViewerProps) => {
  const [piqData, setPiqData] = useState<PIQData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"piq" | "olq">("piq");

  useEffect(() => {
    fetchPIQData();
  }, [candidateId]);

  const fetchPIQData = async () => {
    try {
      const { data, error } = await supabase
        .from('piq_data')
        .select('*')
        .eq('user_id', candidateId)
        .maybeSingle();

      if (error) throw error;
      setPiqData(data);
    } catch (error) {
      console.error('Error fetching PIQ data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">Loading PIQ data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!piqData) {
    return (
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">No PIQ data available for this candidate.</p>
        </CardContent>
      </Card>
    );
  }

  const sections = [
    {
      title: "Personal Information",
      icon: User,
      fields: [
        { label: "Full Name", value: piqData.full_name },
        { label: "Date of Birth", value: piqData.date_of_birth },
        { label: "Gender", value: piqData.gender },
        { label: "Nationality", value: piqData.nationality },
      ]
    },
    {
      title: "Education",
      icon: GraduationCap,
      fields: [
        { label: "10th Percentage", value: piqData.tenth_percentage },
        { label: "12th Percentage", value: piqData.twelfth_percentage },
        { label: "Graduation Degree", value: piqData.graduation_degree },
        { label: "Graduation Percentage", value: piqData.graduation_percentage },
      ]
    },
    {
      title: "Hobbies & Interests",
      icon: Heart,
      fields: [
        { label: "Hobbies", value: piqData.hobbies },
        { label: "Favorite Books", value: piqData.favorite_books },
        { label: "Sports & Games", value: piqData.sports_games },
      ]
    },
    {
      title: "Activities",
      icon: Trophy,
      fields: [
        { label: "NCC/NSS", value: piqData.ncc_nss },
        { label: "Leadership Positions", value: piqData.leadership_positions },
        { label: "Clubs & Societies", value: piqData.clubs_societies },
      ]
    },
    {
      title: "Achievements",
      icon: Trophy,
      fields: [
        { label: "Academic Achievements", value: piqData.academic_achievements },
        { label: "Sports Achievements", value: piqData.sports_achievements },
        { label: "Other Achievements", value: piqData.other_achievements },
      ]
    },
    {
      title: "Work Experience",
      icon: Briefcase,
      fields: [
        { label: "Work Experience", value: piqData.work_experience },
        { label: "Internships", value: piqData.internships },
      ]
    },
    {
      title: "Motivation",
      icon: Target,
      fields: [
        { label: "Why Armed Forces?", value: piqData.why_armed_forces },
        { label: "Role Model", value: piqData.role_model },
        { label: "Strengths", value: piqData.strengths },
        { label: "Weaknesses", value: piqData.weaknesses },
        { label: "5-Year Goals", value: piqData.five_year_goals },
      ]
    },
  ];

  const filledFieldsCount = Object.values(piqData).filter(v => v && String(v).trim() !== '').length;
  const totalFields = Object.keys(piqData).filter(k => !['id', 'user_id', 'created_at', 'updated_at'].includes(k)).length;
  const completionPercentage = Math.round((filledFieldsCount / totalFields) * 100);

  const PIQDetailsView = () => (
    <div className="space-y-4">
      {sections.map((section, index) => {
        const hasData = section.fields.some(f => f.value && String(f.value).trim() !== '');
        if (!hasData) return null;

        return (
          <div key={index} className="border rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <section.icon className="h-4 w-4 text-primary" />
              <h4 className="font-medium text-sm">{section.title}</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {section.fields.map((field, fieldIndex) => {
                if (!field.value || String(field.value).trim() === '') return null;
                return (
                  <div key={fieldIndex} className="text-sm">
                    <span className="text-muted-foreground">{field.label}: </span>
                    <span className="font-medium">{field.value}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" />
              Candidate PIQ {candidateName && `• ${candidateName}`}
              <Badge variant="secondary" className="ml-2">{completionPercentage}% complete</Badge>
            </CardTitle>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm">
                {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                {isOpen ? "Collapse" : "Expand"}
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-0">
            {showOLQAnalysis ? (
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="piq" className="gap-2">
                    <User className="h-4 w-4" />
                    PIQ Details
                  </TabsTrigger>
                  <TabsTrigger value="olq" className="gap-2">
                    <Brain className="h-4 w-4" />
                    OLQ Analysis
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="piq">
                  <PIQDetailsView />
                </TabsContent>
                <TabsContent value="olq">
                  <PIQOLQAnalysis piqData={piqData} candidateName={candidateName || piqData.full_name || undefined} />
                </TabsContent>
              </Tabs>
            ) : (
              <PIQDetailsView />
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
};

export default CandidatePIQViewer;
