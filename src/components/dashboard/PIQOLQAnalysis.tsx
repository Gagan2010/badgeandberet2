import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, Target, Users, MessageSquare, Shield, Zap, Clock, 
  TrendingUp, Sparkles, Heart, Mountain, Activity, CheckCircle2,
  Lightbulb, HandHelping, Eye, AlertCircle, HelpCircle, BookOpen,
  Award, Briefcase, Dumbbell, Music, Flag
} from "lucide-react";

type EvidenceLevel = "observed" | "partial" | "not_evident";

interface OLQAnalysis {
  id: string;
  name: string;
  category: "planning" | "social" | "dynamic";
  icon: React.ElementType;
  evidenceLevel: EvidenceLevel;
  contextSources: string[];
  behavioralCues: string[];
  assessorRemarks: string;
  strengthIndicators: string[];
  developmentAreas: string[];
}

interface PIQData {
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  tenth_percentage?: string;
  twelfth_percentage?: string;
  graduation_degree?: string;
  graduation_percentage?: string;
  hobbies?: string;
  favorite_books?: string;
  sports_games?: string;
  ncc_nss?: string;
  leadership_positions?: string;
  clubs_societies?: string;
  academic_achievements?: string;
  sports_achievements?: string;
  other_achievements?: string;
  work_experience?: string;
  internships?: string;
  why_armed_forces?: string;
  role_model?: string;
  strengths?: string;
  weaknesses?: string;
  five_year_goals?: string;
}

interface PIQOLQAnalysisProps {
  piqData: PIQData | null;
  candidateName?: string;
}

const PIQOLQAnalysis = ({ piqData, candidateName }: PIQOLQAnalysisProps) => {
  const [activeTab, setActiveTab] = useState<"all" | "strengths" | "development">("all");

  const analyzeOLQs = useMemo((): OLQAnalysis[] => {
    if (!piqData) return [];

    const hasLeadership = !!(piqData.leadership_positions && piqData.leadership_positions.length > 10);
    const hasNCC = !!(piqData.ncc_nss && piqData.ncc_nss.toLowerCase().includes("ncc"));
    const hasNSS = !!(piqData.ncc_nss && piqData.ncc_nss.toLowerCase().includes("nss"));
    const hasSports = !!(piqData.sports_games && piqData.sports_games.length > 5);
    const hasTeamSports = hasSports && /cricket|football|hockey|basketball|volleyball|kabaddi/i.test(piqData.sports_games || "");
    const hasIndividualSports = hasSports && /athletics|swimming|boxing|wrestling|martial|tennis|badminton/i.test(piqData.sports_games || "");
    const hasClubs = !!(piqData.clubs_societies && piqData.clubs_societies.length > 10);
    const hasWorkExp = !!(piqData.work_experience && piqData.work_experience.length > 10);
    const hasInternships = !!(piqData.internships && piqData.internships.length > 10);
    const hasAcademicAchievements = !!(piqData.academic_achievements && piqData.academic_achievements.length > 10);
    const hasSportsAchievements = !!(piqData.sports_achievements && piqData.sports_achievements.length > 10);
    const hasOtherAchievements = !!(piqData.other_achievements && piqData.other_achievements.length > 10);
    const hasHobbies = !!(piqData.hobbies && piqData.hobbies.length > 5);
    const hasCreativeHobbies = hasHobbies && /music|art|paint|dance|drama|theatre|writing|photography/i.test(piqData.hobbies || "");
    const hasAdventureHobbies = hasHobbies && /trek|climb|camp|travel|adventure|motorcycle|cycling/i.test(piqData.hobbies || "");
    const hasBooks = !!(piqData.favorite_books && piqData.favorite_books.length > 5);
    const hasGoals = !!(piqData.five_year_goals && piqData.five_year_goals.length > 20);
    const hasWhyArmedForces = !!(piqData.why_armed_forces && piqData.why_armed_forces.length > 20);
    const hasRoleModel = !!(piqData.role_model && piqData.role_model.length > 5);
    const hasStrengths = !!(piqData.strengths && piqData.strengths.length > 10);
    const hasWeaknesses = !!(piqData.weaknesses && piqData.weaknesses.length > 10);
    const goodAcademics = parseFloat(piqData.graduation_percentage || "0") > 60 || 
                          parseFloat(piqData.twelfth_percentage || "0") > 70;

    const getEvidenceLevel = (strongIndicators: number, partialIndicators: number): EvidenceLevel => {
      if (strongIndicators >= 2) return "observed";
      if (strongIndicators >= 1 || partialIndicators >= 2) return "partial";
      return "not_evident";
    };

    return [
      // PLANNING & ORGANIZING QUALITIES
      {
        id: "effective_intelligence",
        name: "Effective Intelligence",
        category: "planning",
        icon: Brain,
        evidenceLevel: getEvidenceLevel(
          (goodAcademics ? 1 : 0) + (hasBooks ? 1 : 0) + (hasAcademicAchievements ? 1 : 0),
          (hasHobbies ? 1 : 0) + (hasGoals ? 1 : 0)
        ),
        contextSources: [
          goodAcademics && "Academic performance indicates analytical aptitude",
          hasBooks && "Reading habits suggest intellectual curiosity",
          hasAcademicAchievements && "Academic achievements demonstrate applied intelligence",
          hasHobbies && "Diverse hobbies indicate broad awareness"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Demonstrates practical application of knowledge",
          "Shows awareness of current affairs and general knowledge",
          "Exhibits logical approach to problem-solving"
        ],
        assessorRemarks: goodAcademics && hasBooks 
          ? "Candidate displays sound intellectual capacity with evidence of practical knowledge application and continuous learning orientation."
          : "Limited evidence of intellectual engagement beyond academics. May benefit from broader exposure to diverse subjects.",
        strengthIndicators: [
          goodAcademics && "Consistent academic performance",
          hasBooks && "Active reading habit",
          hasAcademicAchievements && "Recognition for academic excellence"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasBooks && "Develop regular reading habits across genres",
          !hasAcademicAchievements && "Seek opportunities for academic distinction"
        ].filter(Boolean) as string[]
      },
      {
        id: "reasoning_ability",
        name: "Reasoning Ability",
        category: "planning",
        icon: Lightbulb,
        evidenceLevel: getEvidenceLevel(
          (goodAcademics ? 1 : 0) + (hasWorkExp || hasInternships ? 1 : 0),
          (hasGoals ? 1 : 0) + (hasStrengths && hasWeaknesses ? 1 : 0)
        ),
        contextSources: [
          goodAcademics && "Academic record suggests analytical thinking",
          (hasWorkExp || hasInternships) && "Professional exposure indicates structured thinking",
          hasGoals && "Goal articulation shows logical planning",
          hasStrengths && hasWeaknesses && "Self-awareness indicates reflective reasoning"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Ability to analyze situations logically",
          "Demonstrates cause-effect understanding",
          "Shows structured approach to problem statements"
        ],
        assessorRemarks: (hasWorkExp || hasInternships) && hasGoals
          ? "Shows evidence of logical reasoning through practical experience and clear goal articulation. Approach appears methodical."
          : "Reasoning ability needs to be assessed through practical scenarios. Current evidence is limited to academic indicators.",
        strengthIndicators: [
          hasGoals && "Clear articulation of future objectives",
          (hasWorkExp || hasInternships) && "Real-world problem-solving experience"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasGoals && "Develop clearer long-term planning skills",
          !(hasWorkExp || hasInternships) && "Gain practical experience in professional settings"
        ].filter(Boolean) as string[]
      },
      {
        id: "organizing_ability",
        name: "Organizing Ability",
        category: "planning",
        icon: Target,
        evidenceLevel: getEvidenceLevel(
          (hasLeadership ? 1 : 0) + (hasClubs ? 1 : 0) + (hasNCC ? 1 : 0),
          (hasWorkExp ? 1 : 0) + (hasSportsAchievements ? 1 : 0)
        ),
        contextSources: [
          hasLeadership && "Leadership roles indicate resource management experience",
          hasClubs && "Club participation shows coordination abilities",
          hasNCC && "NCC involvement demonstrates structured discipline exposure",
          hasWorkExp && "Work experience suggests operational understanding"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Capability to marshal resources effectively",
          "Shows systematic approach to task execution",
          "Demonstrates prioritization skills"
        ],
        assessorRemarks: hasLeadership && hasClubs
          ? "Strong organizational indicators through active leadership and event coordination roles. Likely comfortable managing teams and resources."
          : "Limited evidence of organizing experience. Would benefit from taking up coordination responsibilities in group activities.",
        strengthIndicators: [
          hasLeadership && "Held positions requiring team coordination",
          hasClubs && "Active participation in organized activities",
          hasNCC && "Exposure to disciplined organizational structures"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasLeadership && "Seek leadership opportunities in group settings",
          !hasClubs && "Join and actively participate in organized groups"
        ].filter(Boolean) as string[]
      },
      {
        id: "power_of_expression",
        name: "Power of Expression",
        category: "planning",
        icon: MessageSquare,
        evidenceLevel: getEvidenceLevel(
          (hasCreativeHobbies ? 1 : 0) + (hasLeadership ? 1 : 0),
          (hasWhyArmedForces && piqData.why_armed_forces!.length > 50 ? 1 : 0) + (hasBooks ? 1 : 0)
        ),
        contextSources: [
          hasCreativeHobbies && "Creative hobbies suggest expressive abilities",
          hasLeadership && "Leadership positions indicate communication exposure",
          hasWhyArmedForces && piqData.why_armed_forces!.length > 50 && "Detailed motivation statement shows articulation",
          hasBooks && "Reading habits contribute to vocabulary and expression"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Clarity in written responses",
          "Ability to articulate thoughts coherently",
          "Vocabulary range and appropriateness"
        ],
        assessorRemarks: hasCreativeHobbies || (hasWhyArmedForces && piqData.why_armed_forces!.length > 100)
          ? "Evidence of expressive capabilities through creative pursuits and/or detailed written articulation in PIQ responses."
          : "Expression ability to be assessed during personal interaction. Written responses are brief, limiting current assessment.",
        strengthIndicators: [
          hasCreativeHobbies && "Engaged in expressive/creative activities",
          hasBooks && "Reading habit supports language development"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasCreativeHobbies && "Explore creative expression through arts/writing",
          !hasBooks && "Develop reading habits to improve vocabulary"
        ].filter(Boolean) as string[]
      },

      // SOCIAL ADJUSTMENT QUALITIES
      {
        id: "social_adaptability",
        name: "Social Adaptability",
        category: "social",
        icon: Users,
        evidenceLevel: getEvidenceLevel(
          (hasTeamSports ? 1 : 0) + (hasClubs ? 1 : 0) + (hasNCC || hasNSS ? 1 : 0),
          (hasWorkExp ? 1 : 0) + (hasHobbies ? 1 : 0)
        ),
        contextSources: [
          hasTeamSports && "Team sports participation indicates group comfort",
          hasClubs && "Club involvement shows social engagement",
          (hasNCC || hasNSS) && "NCC/NSS exposure to diverse groups",
          hasWorkExp && "Work experience implies professional social skills"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Comfort in varied social settings",
          "Ability to adjust to different personalities",
          "Flexibility in group dynamics"
        ],
        assessorRemarks: hasTeamSports && (hasClubs || hasNCC)
          ? "Good indicators of social adaptability through team activities and organized group participation. Likely adjusts well to varied environments."
          : "Social adaptability indicators are limited. More group-based activities would provide better evidence of adjustment capability.",
        strengthIndicators: [
          hasTeamSports && "Regular team sports participation",
          hasClubs && "Active member in social/cultural groups",
          (hasNCC || hasNSS) && "Exposure to disciplined social settings"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasTeamSports && "Engage in team-based sports or activities",
          !hasClubs && "Join community or college groups"
        ].filter(Boolean) as string[]
      },
      {
        id: "cooperation",
        name: "Cooperation",
        category: "social",
        icon: HandHelping,
        evidenceLevel: getEvidenceLevel(
          (hasTeamSports ? 1 : 0) + (hasNSS ? 1 : 0),
          (hasClubs ? 1 : 0) + (hasWorkExp ? 1 : 0) + (hasLeadership ? 1 : 0)
        ),
        contextSources: [
          hasTeamSports && "Team sports require cooperative behavior",
          hasNSS && "NSS activities indicate service orientation",
          hasClubs && "Group activities suggest collaborative nature",
          hasLeadership && "Leadership requires building cooperation"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Willingness to work with others",
          "Contribution to group goals over individual recognition",
          "Supportive behavior towards team members"
        ],
        assessorRemarks: hasNSS || hasTeamSports
          ? "Service-oriented activities and team participation suggest cooperative disposition. Shows willingness to contribute to group objectives."
          : "Cooperation to be assessed through group tasks. Current activities focus more on individual achievements.",
        strengthIndicators: [
          hasNSS && "Community service involvement",
          hasTeamSports && "Team sport commitment"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasNSS && "Participate in community service activities",
          !hasTeamSports && "Join team-based activities requiring coordination"
        ].filter(Boolean) as string[]
      },
      {
        id: "sense_of_responsibility",
        name: "Sense of Responsibility",
        category: "social",
        icon: Shield,
        evidenceLevel: getEvidenceLevel(
          (hasLeadership ? 1 : 0) + (hasNCC ? 1 : 0) + (hasWorkExp ? 1 : 0),
          (hasGoals ? 1 : 0) + (hasWhyArmedForces ? 1 : 0)
        ),
        contextSources: [
          hasLeadership && "Leadership positions entail accountability",
          hasNCC && "NCC training emphasizes responsibility",
          hasWorkExp && "Work experience indicates professional accountability",
          hasWhyArmedForces && "Armed forces motivation suggests duty orientation"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Takes ownership of assigned tasks",
          "Accountable for actions and decisions",
          "Reliable in commitments"
        ],
        assessorRemarks: hasLeadership && (hasNCC || hasWorkExp)
          ? "Strong responsibility indicators through formal accountability roles. NCC/work experience reinforces commitment to duty."
          : "Responsibility to be observed through task assignments. Limited formal positions of accountability in profile.",
        strengthIndicators: [
          hasLeadership && "Held accountable positions",
          hasNCC && "NCC discipline and duty orientation",
          hasWorkExp && "Professional responsibility experience"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasLeadership && "Take up positions with clear accountability",
          !hasNCC && "Seek structured responsibility experiences"
        ].filter(Boolean) as string[]
      },

      // DYNAMIC QUALITIES  
      {
        id: "initiative",
        name: "Initiative",
        category: "dynamic",
        icon: Zap,
        evidenceLevel: getEvidenceLevel(
          (hasLeadership ? 1 : 0) + (hasOtherAchievements ? 1 : 0) + (hasAdventureHobbies ? 1 : 0),
          (hasClubs ? 1 : 0) + (hasInternships ? 1 : 0)
        ),
        contextSources: [
          hasLeadership && "Leadership roles indicate proactive behavior",
          hasOtherAchievements && "Diverse achievements show self-started efforts",
          hasAdventureHobbies && "Adventure activities suggest enterprising nature",
          hasInternships && "Self-sought internships indicate initiative"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Takes action without being prompted",
          "Seeks opportunities proactively",
          "Starts new projects or activities"
        ],
        assessorRemarks: hasLeadership && hasOtherAchievements
          ? "Multiple indicators of self-started activities. Profile suggests a proactive individual who creates opportunities rather than waiting."
          : "Initiative to be observed through spontaneous actions. Current evidence is limited to assigned responsibilities.",
        strengthIndicators: [
          hasLeadership && "Proactively sought leadership roles",
          hasOtherAchievements && "Self-initiated achievement pursuits",
          hasAdventureHobbies && "Enterprising in personal activities"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasOtherAchievements && "Pursue self-initiated projects",
          !hasAdventureHobbies && "Explore activities requiring self-motivation"
        ].filter(Boolean) as string[]
      },
      {
        id: "self_confidence",
        name: "Self-Confidence",
        category: "dynamic",
        icon: Award,
        evidenceLevel: getEvidenceLevel(
          (hasLeadership ? 1 : 0) + (hasSportsAchievements ? 1 : 0) + (hasIndividualSports ? 1 : 0),
          (hasStrengths ? 1 : 0) + (hasGoals ? 1 : 0)
        ),
        contextSources: [
          hasLeadership && "Leadership acceptance indicates self-belief",
          hasSportsAchievements && "Competitive achievements build confidence",
          hasIndividualSports && "Individual sports require self-reliance",
          hasStrengths && "Clear strength awareness shows self-assurance"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Assurance in abilities without arrogance",
          "Comfortable facing challenges",
          "Maintains composure under scrutiny"
        ],
        assessorRemarks: hasSportsAchievements && hasLeadership
          ? "Profile indicates healthy self-confidence through competitive achievements and leadership roles. Likely comfortable in challenging situations."
          : "Self-confidence assessment requires personal observation. Profile shows modest exposure to confidence-building experiences.",
        strengthIndicators: [
          hasSportsAchievements && "Proven in competitive settings",
          hasLeadership && "Comfortable in authority positions",
          hasStrengths && "Clear self-awareness"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasSportsAchievements && "Participate in competitive activities",
          !hasLeadership && "Practice speaking and leading in groups"
        ].filter(Boolean) as string[]
      },
      {
        id: "speed_of_decision",
        name: "Speed of Decision",
        category: "dynamic",
        icon: Clock,
        evidenceLevel: getEvidenceLevel(
          (hasSports ? 1 : 0) + (hasLeadership ? 1 : 0),
          (hasWorkExp ? 1 : 0) + (hasAdventureHobbies ? 1 : 0)
        ),
        contextSources: [
          hasSports && "Sports require quick decision-making",
          hasLeadership && "Leadership positions demand timely decisions",
          hasWorkExp && "Professional settings test decision speed",
          hasAdventureHobbies && "Adventure activities require quick responses"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Makes timely decisions under pressure",
          "Balances speed with consideration",
          "Doesn't unnecessarily delay actions"
        ],
        assessorRemarks: hasSports && hasLeadership
          ? "Sports and leadership exposure provide contexts for developing quick decision-making. Likely comfortable with time-pressured choices."
          : "Decision speed to be assessed through timed tasks. Limited exposure to high-pressure decision contexts evident in profile.",
        strengthIndicators: [
          hasSports && "Regular sports participation",
          hasAdventureHobbies && "Experience in dynamic situations"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasSports && "Engage in sports requiring quick reactions",
          !hasLeadership && "Practice decision-making in group settings"
        ].filter(Boolean) as string[]
      },
      {
        id: "ability_to_influence",
        name: "Ability to Influence Group",
        category: "dynamic",
        icon: Flag,
        evidenceLevel: getEvidenceLevel(
          (hasLeadership ? 1 : 0) + (hasNCC ? 1 : 0),
          (hasClubs ? 1 : 0) + (hasTeamSports ? 1 : 0)
        ),
        contextSources: [
          hasLeadership && "Leadership positions require influencing others",
          hasNCC && "NCC roles involve group direction",
          hasClubs && "Club activities involve persuasion",
          hasTeamSports && "Team sports need on-field influence"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Ability to sway group opinion constructively",
          "Commands attention when speaking",
          "Others naturally follow their lead"
        ],
        assessorRemarks: hasLeadership && hasNCC
          ? "Formal leadership and NCC experience indicate exposure to group influence dynamics. Likely has practiced directing collective action."
          : "Group influence ability needs observation in GD/GTO settings. Profile shows limited formal influencing experience.",
        strengthIndicators: [
          hasLeadership && "Experience leading others",
          hasNCC && "Training in command structures"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasLeadership && "Actively participate in group discussions",
          !hasNCC && "Seek opportunities to guide group activities"
        ].filter(Boolean) as string[]
      },
      {
        id: "liveliness",
        name: "Liveliness",
        category: "dynamic",
        icon: Sparkles,
        evidenceLevel: getEvidenceLevel(
          (hasCreativeHobbies ? 1 : 0) + (hasSports ? 1 : 0),
          (hasClubs ? 1 : 0) + (hasHobbies ? 1 : 0)
        ),
        contextSources: [
          hasCreativeHobbies && "Creative activities suggest expressive energy",
          hasSports && "Sports participation indicates physical vitality",
          hasClubs && "Active club involvement shows social energy",
          hasHobbies && "Diverse interests indicate zest for life"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Energetic and enthusiastic demeanor",
          "Brings positive energy to groups",
          "Active participation in activities"
        ],
        assessorRemarks: hasCreativeHobbies && hasSports
          ? "Diverse active interests in both creative and physical domains suggest a lively personality. Likely brings energy to group settings."
          : "Liveliness to be observed during interactions. Profile shows limited variety in activity engagement.",
        strengthIndicators: [
          hasCreativeHobbies && "Engaged in expressive activities",
          hasSports && "Physically active lifestyle"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasCreativeHobbies && "Explore creative or performative activities",
          !hasSports && "Increase physical activity participation"
        ].filter(Boolean) as string[]
      },
      {
        id: "determination",
        name: "Determination",
        category: "dynamic",
        icon: Mountain,
        evidenceLevel: getEvidenceLevel(
          (hasGoals ? 1 : 0) + (hasSportsAchievements ? 1 : 0) + (hasWhyArmedForces && piqData.why_armed_forces!.length > 50 ? 1 : 0),
          (hasAcademicAchievements ? 1 : 0) + (hasIndividualSports ? 1 : 0)
        ),
        contextSources: [
          hasGoals && "Clear goals indicate purposeful direction",
          hasSportsAchievements && "Sports achievements require persistent effort",
          hasWhyArmedForces && "Strong armed forces motivation shows commitment",
          hasAcademicAchievements && "Academic success through sustained effort"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Pursues goals despite obstacles",
          "Shows persistence in difficult situations",
          "Doesn't easily give up on objectives"
        ],
        assessorRemarks: hasGoals && hasSportsAchievements
          ? "Profile shows evidence of goal-oriented behavior with achievements requiring sustained effort. Indicates determined personality."
          : "Determination to be assessed through challenging tasks. Current evidence of persistence is limited.",
        strengthIndicators: [
          hasGoals && "Clear long-term objectives",
          hasSportsAchievements && "Achievement through sustained training"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasGoals && "Define clear measurable goals",
          !hasSportsAchievements && "Pursue challenging long-term objectives"
        ].filter(Boolean) as string[]
      },
      {
        id: "courage",
        name: "Courage",
        category: "dynamic",
        icon: Heart,
        evidenceLevel: getEvidenceLevel(
          (hasAdventureHobbies ? 1 : 0) + (hasNCC ? 1 : 0) + (hasIndividualSports ? 1 : 0),
          (hasWhyArmedForces ? 1 : 0) + (hasLeadership ? 1 : 0)
        ),
        contextSources: [
          hasAdventureHobbies && "Adventure activities indicate comfort with risk",
          hasNCC && "NCC involves challenging physical activities",
          hasIndividualSports && "Individual sports require facing fears alone",
          hasWhyArmedForces && "Armed forces aspiration implies courage orientation"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Willingness to take calculated risks",
          "Faces fears rather than avoiding them",
          "Stands up for convictions"
        ],
        assessorRemarks: hasAdventureHobbies && hasNCC
          ? "Adventure pursuits and NCC exposure indicate comfort with challenging situations. Shows willingness to face uncertainty."
          : "Courage indicators are limited in current profile. Would benefit from exposure to challenging/adventurous activities.",
        strengthIndicators: [
          hasAdventureHobbies && "Engaged in adventure activities",
          hasNCC && "NCC camp and training exposure"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasAdventureHobbies && "Try adventure sports or outdoor activities",
          !hasNCC && "Seek challenging physical experiences"
        ].filter(Boolean) as string[]
      },
      {
        id: "stamina",
        name: "Stamina",
        category: "dynamic",
        icon: Activity,
        evidenceLevel: getEvidenceLevel(
          (hasSports ? 1 : 0) + (hasNCC ? 1 : 0) + (hasAdventureHobbies ? 1 : 0),
          (hasWorkExp ? 1 : 0) + (hasSportsAchievements ? 1 : 0)
        ),
        contextSources: [
          hasSports && "Regular sports indicate physical endurance",
          hasNCC && "NCC training builds physical stamina",
          hasAdventureHobbies && "Adventure activities require sustained energy",
          hasSportsAchievements && "Sports achievements need consistent training"
        ].filter(Boolean) as string[],
        behavioralCues: [
          "Physical endurance in demanding activities",
          "Mental stamina for prolonged focus",
          "Doesn't tire easily under pressure"
        ],
        assessorRemarks: hasSports && (hasNCC || hasAdventureHobbies)
          ? "Active physical pursuits suggest good stamina. Regular sports and outdoor activities indicate sustained energy capacity."
          : "Stamina indicators are limited. Physical activity level appears low based on current profile.",
        strengthIndicators: [
          hasSports && "Regular physical activity",
          hasNCC && "Exposure to physical training",
          hasAdventureHobbies && "Endurance-based activities"
        ].filter(Boolean) as string[],
        developmentAreas: [
          !hasSports && "Develop regular physical exercise routine",
          !hasAdventureHobbies && "Engage in endurance activities like running/cycling"
        ].filter(Boolean) as string[]
      }
    ];
  }, [piqData]);

  const getEvidenceBadgeStyles = (level: EvidenceLevel) => {
    switch (level) {
      case "observed":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "partial":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "not_evident":
        return "bg-slate-100 text-slate-600 border-slate-300";
    }
  };

  const getEvidenceIcon = (level: EvidenceLevel) => {
    switch (level) {
      case "observed":
        return <CheckCircle2 className="h-3.5 w-3.5" />;
      case "partial":
        return <AlertCircle className="h-3.5 w-3.5" />;
      case "not_evident":
        return <HelpCircle className="h-3.5 w-3.5" />;
    }
  };

  const getEvidenceLabel = (level: EvidenceLevel) => {
    switch (level) {
      case "observed":
        return "Observed";
      case "partial":
        return "Partially Observed";
      case "not_evident":
        return "Not Evident";
    }
  };

  const getCategoryColor = (category: "planning" | "social" | "dynamic") => {
    switch (category) {
      case "planning":
        return "from-blue-500 to-indigo-600";
      case "social":
        return "from-emerald-500 to-teal-600";
      case "dynamic":
        return "from-orange-500 to-red-600";
    }
  };

  const getCategoryBg = (category: "planning" | "social" | "dynamic") => {
    switch (category) {
      case "planning":
        return "bg-blue-50 border-blue-200";
      case "social":
        return "bg-emerald-50 border-emerald-200";
      case "dynamic":
        return "bg-orange-50 border-orange-200";
    }
  };

  const getCategoryLabel = (category: "planning" | "social" | "dynamic") => {
    switch (category) {
      case "planning":
        return "Planning & Organizing";
      case "social":
        return "Social Adjustment";
      case "dynamic":
        return "Dynamic";
    }
  };

  const strengths = analyzeOLQs.filter(olq => olq.evidenceLevel === "observed");
  const developments = analyzeOLQs.filter(olq => olq.evidenceLevel === "not_evident");
  const partial = analyzeOLQs.filter(olq => olq.evidenceLevel === "partial");

  const displayOLQs = activeTab === "strengths" ? strengths : 
                      activeTab === "development" ? developments : 
                      analyzeOLQs;

  if (!piqData) {
    return (
      <Card className="border-2 border-dashed border-muted">
        <CardContent className="py-12 text-center">
          <Eye className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No PIQ data available for OLQ analysis</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="text-xl">OLQ Pattern Analysis</CardTitle>
              <CardDescription className="mt-1">
                Qualitative assessment of 15 Officer Like Qualities based on PIQ profile
                {candidateName && <span className="font-medium text-foreground"> • {candidateName}</span>}
              </CardDescription>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {strengths.length} Observed
              </Badge>
              <Badge className="bg-amber-100 text-amber-800 border border-amber-300 gap-1">
                <AlertCircle className="h-3 w-3" />
                {partial.length} Partial
              </Badge>
              <Badge className="bg-slate-100 text-slate-600 border border-slate-300 gap-1">
                <HelpCircle className="h-3 w-3" />
                {developments.length} Not Evident
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Category Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-2 border-blue-200 bg-blue-50/50">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-blue-900">Planning & Organizing</p>
              <p className="text-xs text-blue-700">Intellectual & Administrative</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 border-emerald-200 bg-emerald-50/50">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-emerald-900">Social Adjustment</p>
              <p className="text-xs text-emerald-700">Interpersonal & Team</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-2 border-orange-200 bg-orange-50/50">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-orange-900">Dynamic Qualities</p>
              <p className="text-xs text-orange-700">Action & Drive</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for filtering */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all" className="gap-2">
            <Eye className="h-4 w-4" />
            All OLQs
          </TabsTrigger>
          <TabsTrigger value="strengths" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Strengths ({strengths.length})
          </TabsTrigger>
          <TabsTrigger value="development" className="gap-2">
            <BookOpen className="h-4 w-4" />
            Development ({developments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayOLQs.map((olq) => {
              const IconComponent = olq.icon;
              return (
                <Card 
                  key={olq.id} 
                  className={`border-2 transition-all hover:shadow-lg ${getCategoryBg(olq.category)}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getCategoryColor(olq.category)} flex items-center justify-center shadow-sm`}>
                          <IconComponent className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{olq.name}</CardTitle>
                          <p className="text-xs text-muted-foreground">{getCategoryLabel(olq.category)}</p>
                        </div>
                      </div>
                    </div>
                    <Badge className={`w-fit gap-1 mt-2 ${getEvidenceBadgeStyles(olq.evidenceLevel)}`}>
                      {getEvidenceIcon(olq.evidenceLevel)}
                      {getEvidenceLabel(olq.evidenceLevel)}
                    </Badge>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    {/* Context Sources */}
                    {olq.contextSources.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Inferred From</p>
                        <div className="space-y-1.5">
                          {olq.contextSources.slice(0, 3).map((source, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-sm">
                              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                              <span className="text-muted-foreground">{source}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Assessor Remarks */}
                    <div className="p-3 rounded-lg bg-background/80 border border-border/50">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Assessor Observation</p>
                      <p className="text-sm text-foreground/90 italic leading-relaxed">
                        "{olq.assessorRemarks}"
                      </p>
                    </div>

                    {/* Behavioral Cues */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Behavioral Indicators</p>
                      <div className="flex flex-wrap gap-1.5">
                        {olq.behavioralCues.map((cue, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs font-normal bg-background">
                            {cue}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Strength/Development Split */}
                    {(olq.strengthIndicators.length > 0 || olq.developmentAreas.length > 0) && (
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/50">
                        <div>
                          <p className="text-xs font-semibold text-emerald-700 mb-1.5">✓ Strengths</p>
                          {olq.strengthIndicators.length > 0 ? (
                            <ul className="space-y-1">
                              {olq.strengthIndicators.map((s, idx) => (
                                <li key={idx} className="text-xs text-muted-foreground">{s}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">None identified</p>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-amber-700 mb-1.5">→ Develop</p>
                          {olq.developmentAreas.length > 0 ? (
                            <ul className="space-y-1">
                              {olq.developmentAreas.map((d, idx) => (
                                <li key={idx} className="text-xs text-muted-foreground">{d}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-muted-foreground italic">Maintain focus</p>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {displayOLQs.length === 0 && (
            <Card className="border-2 border-dashed">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  {activeTab === "strengths" 
                    ? "No clearly observed OLQs yet. Encourage the candidate to provide more detailed PIQ information."
                    : "No OLQs flagged for development in this category."}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PIQOLQAnalysis;
