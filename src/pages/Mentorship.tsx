import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Star, 
  CheckCircle, 
  Users, 
  Target, 
  BookOpen, 
  MessageSquare, 
  Award,
  Clock,
  Video,
  Phone,
  Mail
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

// Validation schema for mentorship request
const mentorshipRequestSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters").trim(),
  email: z.string().email("Invalid email address").max(255, "Email must be less than 255 characters").trim(),
  phone: z.string().regex(/^[0-9]{10}$/, "Phone number must be 10 digits").optional().or(z.literal("")),
  exam_target: z.string().min(1, "Please select a target exam"),
  current_preparation_stage: z.string().min(1, "Please select your preparation stage"),
  preferred_mentor_type: z.string().optional(),
  specific_subjects: z.array(z.string()).optional(),
  goals: z.string().max(1000, "Goals must be less than 1000 characters").optional(),
  availability: z.string().optional(),
  budget_range: z.string().optional(),
  message: z.string().max(1000, "Message must be less than 1000 characters").optional(),
});

const mentors = [
  {
    id: 1,
    name: "Col. Rajesh Kumar",
    rank: "Retired Colonel",
    experience: "15+ years",
    specialization: "SSB Psychology & Leadership",
    rating: 4.9,
    students: 500,
    selections: 120,
    image: "/placeholder-mentor-1.jpg",
    bio: "Former SSB interviewer with extensive experience in candidate assessment and personality development."
  },
  {
    id: 2,
    name: "Maj. Priya Sharma",
    rank: "Retired Major",
    experience: "12+ years", 
    specialization: "GTO Tasks & Group Planning",
    rating: 4.8,
    students: 350,
    selections: 85,
    image: "/placeholder-mentor-2.jpg",
    bio: "Expert in Group Testing Officer procedures and team building exercises."
  },
  {
    id: 3,
    name: "Lt. Col. Arun Singh",
    rank: "Retired Lieutenant Colonel",
    experience: "18+ years",
    specialization: "Personal Interview & Communication",
    rating: 4.9,
    students: 600,
    selections: 150,
    image: "/placeholder-mentor-3.jpg",
    bio: "Specialist in interview techniques and personality enhancement for SSB selection."
  }
];

const benefits = [
  {
    icon: Target,
    title: "Personalized Strategy",
    description: "Get a customized preparation plan tailored to your strengths and weaknesses"
  },
  {
    icon: MessageSquare,
    title: "Instant Doubt Clearing",
    description: "Get immediate answers to your questions from experienced mentors"
  },
  {
    icon: Video,
    title: "1-on-1 Video Sessions",
    description: "Face-to-face mentoring sessions for better understanding and guidance"
  },
  {
    icon: BookOpen,
    title: "Study Material Access",
    description: "Exclusive access to curated study materials and practice tests"
  },
  {
    icon: Users,
    title: "Mock Interviews",
    description: "Regular mock interviews to build confidence and improve performance"
  },
  {
    icon: Award,
    title: "Success Tracking",
    description: "Monitor your progress with detailed analytics and feedback"
  }
];

const testimonials = [
  {
    name: "Rahul Verma",
    rank: "Selected in Indian Army",
    content: "The personalized guidance from my mentor helped me understand my weaknesses and work on them systematically. Highly recommended!",
    rating: 5,
    image: "/placeholder-student-1.jpg"
  },
  {
    name: "Anita Sharma",
    rank: "Selected in Indian Navy",
    content: "My mentor's experience and insights were invaluable. The mock interviews prepared me perfectly for the real SSB.",
    rating: 5,
    image: "/placeholder-student-2.jpg"
  },
  {
    name: "Vikash Kumar",
    rank: "Selected in Indian Air Force",
    content: "The one-on-one sessions helped me build confidence and improve my communication skills significantly.",
    rating: 5,
    image: "/placeholder-student-3.jpg"
  }
];

const faqs = [
  {
    question: "How does one-on-one mentorship work?",
    answer: "You'll be matched with an experienced mentor based on your needs. You can schedule regular video calls, get personalized study plans, and receive continuous guidance throughout your preparation."
  },
  {
    question: "What qualifications do the mentors have?",
    answer: "All our mentors are retired defense officers with extensive experience in SSB selection processes. They have personally conducted interviews and understand what selectors look for."
  },
  {
    question: "How often can I interact with my mentor?",
    answer: "You can interact with your mentor daily through chat, and schedule weekly video calls. Additional sessions can be arranged based on your package."
  },
  {
    question: "What's the success rate of mentored candidates?",
    answer: "Our mentored candidates have shown a 75% higher success rate compared to self-preparation. Over 350+ candidates have been selected through our mentorship program."
  },
  {
    question: "Can I change my mentor if needed?",
    answer: "Yes, if you feel the mentor-student fit isn't right, we can assign you a different mentor based on your preferences and requirements."
  }
];

const Mentorship = () => {
  const { user, userFullName } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    exam_target: "",
    current_preparation_stage: "",
    preferred_mentor_type: "",
    specific_subjects: [] as string[],
    goals: "",
    availability: "",
    budget_range: "",
    message: ""
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    if (!user) {
      toast({
        title: "Error",
        description: "Please log in to submit mentorship request",
        variant: "destructive"
      });
      return;
    }

    // Validate form data
    const validationResult = mentorshipRequestSchema.safeParse(formData);
    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      validationResult.error.errors.forEach((err) => {
        if (err.path[0]) {
          errors[err.path[0] as string] = err.message;
        }
      });
      setFormErrors(errors);
      toast({
        title: "Validation Error",
        description: "Please check the form for errors",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const sanitizedData = validationResult.data;
      
      const { error } = await supabase.from('mentorship_requests').insert({
        candidate_id: user.id,
        full_name: sanitizedData.full_name,
        email: sanitizedData.email,
        phone: sanitizedData.phone || null,
        exam_target: sanitizedData.exam_target,
        current_preparation_stage: sanitizedData.current_preparation_stage,
        preferred_mentor_type: sanitizedData.preferred_mentor_type || null,
        specific_subjects: sanitizedData.specific_subjects?.filter(Boolean) || [],
        goals: sanitizedData.goals || null,
        availability: sanitizedData.availability || null,
        budget_range: sanitizedData.budget_range || null,
        message: sanitizedData.message || null,
      });

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Mentorship request submitted successfully!"
      });
      setFormData({
        full_name: "",
        email: "",
        phone: "",
        exam_target: "",
        current_preparation_stage: "",
        preferred_mentor_type: "",
        specific_subjects: [],
        goals: "",
        availability: "",
        budget_range: "",
        message: ""
      });
      setFormErrors({});
    } catch (error) {
      console.error('Error submitting mentorship request:', error);
      toast({
        title: "Error",
        description: "Failed to submit request. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['candidate']}>
      <DashboardLayout role="candidate" userName={userFullName || user?.email || "Candidate"}>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
          {/* Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="relative container mx-auto px-6 py-20">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-8">
                  <div className="space-y-4">
                    <Badge className="bg-yellow-500 text-yellow-900 hover:bg-yellow-400">
                      ⭐ #1 SSB Mentorship Platform
                    </Badge>
                    <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                      Everything you need to crack the SSB, with
                      <span className="text-yellow-400"> personal guidance</span>
                    </h1>
                    <p className="text-xl text-blue-100">
                      Get one-on-one mentorship from retired defense officers and experienced SSB experts
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex -space-x-2">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="w-10 h-10 rounded-full bg-white/20 border-2 border-white flex items-center justify-center">
                          <span className="text-sm font-semibold">{i}</span>
                        </div>
                      ))}
                    </div>
                    <span className="text-lg font-semibold">350+ successful selections in 2024</span>
                  </div>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300">
                        Book Your Mentor
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Request One-to-One Mentorship</DialogTitle>
                        <DialogDescription>
                          Fill out this form to connect with a personalized mentor for your exam preparation
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="full_name">Full Name *</Label>
                            <Input
                              id="full_name"
                              value={formData.full_name}
                              onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="email">Email *</Label>
                            <Input
                              id="email"
                              type="email"
                              value={formData.email}
                              onChange={(e) => setFormData({...formData, email: e.target.value})}
                              required
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                              id="phone"
                              value={formData.phone}
                              onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            />
                          </div>
                          <div>
                            <Label htmlFor="exam_target">Target Exam *</Label>
                            <Select value={formData.exam_target} onValueChange={(value) => setFormData({...formData, exam_target: value})}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select your target exam" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="UPSC CSE">UPSC Civil Services</SelectItem>
                                <SelectItem value="SSC CGL">SSC CGL</SelectItem>
                                <SelectItem value="Banking">Banking Exams</SelectItem>
                                <SelectItem value="Railways">Railway Exams</SelectItem>
                                <SelectItem value="State PSC">State PSC</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="current_preparation_stage">Current Preparation Stage *</Label>
                          <Select value={formData.current_preparation_stage} onValueChange={(value) => setFormData({...formData, current_preparation_stage: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select your preparation stage" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Beginner">Just Starting</SelectItem>
                              <SelectItem value="Intermediate">6 months - 1 year</SelectItem>
                              <SelectItem value="Advanced">1+ years preparation</SelectItem>
                              <SelectItem value="Revision">Revision phase</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="preferred_mentor_type">Preferred Mentor Type</Label>
                          <Select value={formData.preferred_mentor_type} onValueChange={(value) => setFormData({...formData, preferred_mentor_type: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select mentor type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Subject Expert">Subject Expert</SelectItem>
                              <SelectItem value="Strategy Expert">Strategy Expert</SelectItem>
                              <SelectItem value="All-rounder">All-rounder</SelectItem>
                              <SelectItem value="Motivational">Motivational Coach</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="goals">Your Goals & Expectations</Label>
                          <Textarea
                            id="goals"
                            value={formData.goals}
                            onChange={(e) => setFormData({...formData, goals: e.target.value})}
                            placeholder="What do you hope to achieve through mentorship?"
                            rows={3}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="availability">Preferred Availability</Label>
                            <Select value={formData.availability} onValueChange={(value) => setFormData({...formData, availability: value})}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select availability" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Weekdays Morning">Weekdays Morning</SelectItem>
                                <SelectItem value="Weekdays Evening">Weekdays Evening</SelectItem>
                                <SelectItem value="Weekends">Weekends</SelectItem>
                                <SelectItem value="Flexible">Flexible</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="budget_range">Budget Range</Label>
                            <Select value={formData.budget_range} onValueChange={(value) => setFormData({...formData, budget_range: value})}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select budget range" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Under 5000">Under ₹5,000/month</SelectItem>
                                <SelectItem value="5000-10000">₹5,000 - ₹10,000/month</SelectItem>
                                <SelectItem value="10000-20000">₹10,000 - ₹20,000/month</SelectItem>
                                <SelectItem value="Above 20000">Above ₹20,000/month</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="message">Additional Message</Label>
                          <Textarea
                            id="message"
                            value={formData.message}
                            onChange={(e) => setFormData({...formData, message: e.target.value})}
                            placeholder="Any specific requirements or questions?"
                            rows={3}
                          />
                        </div>

                        <Button type="submit" disabled={isSubmitting} className="w-full">
                          {isSubmitting ? "Submitting..." : "Submit Request"}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="relative">
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-400">75%</div>
                        <div className="text-sm text-blue-100">Success Rate</div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-400">350+</div>
                        <div className="text-sm text-blue-100">Selections</div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-400">50+</div>
                        <div className="text-sm text-blue-100">Expert Mentors</div>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl font-bold text-yellow-400">5K+</div>
                        <div className="text-sm text-blue-100">Happy Students</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Benefits Section */}
          <section className="py-20">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Why Choose One-on-One Mentorship?
                </h2>
                <p className="text-xl text-muted-foreground">
                  Experience personalized guidance that adapts to your unique needs
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {benefits.map((benefit, index) => (
                  <Card key={index} className="text-center p-6 hover:shadow-lg transition-shadow">
                    <CardContent className="space-y-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto">
                        <benefit.icon className="h-6 w-6 text-blue-600" />
                      </div>
                      <h3 className="text-xl font-semibold">{benefit.title}</h3>
                      <p className="text-muted-foreground">{benefit.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Mentors Section */}
          <section className="py-20 bg-gray-50 dark:bg-gray-900">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Meet Our Expert Mentors
                </h2>
                <p className="text-xl text-muted-foreground">
                  Learn from retired defense officers and experienced SSB experts
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {mentors.map((mentor) => (
                  <Card key={mentor.id} className="bg-white shadow-lg overflow-hidden">
                    <CardContent className="p-6">
                      <div className="text-center space-y-4">
                        <Avatar className="w-20 h-20 mx-auto">
                          <AvatarFallback className="bg-blue-600 text-white text-lg">
                            {mentor.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="text-xl font-bold">{mentor.name}</h3>
                          <p className="text-blue-600 font-medium">{mentor.rank}</p>
                          <p className="text-sm text-muted-foreground">{mentor.specialization}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">{mentor.bio}</p>
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="font-bold text-green-600">{mentor.students}+</div>
                            <div className="text-xs text-muted-foreground">Students</div>
                          </div>
                          <div>
                            <div className="font-bold text-blue-600">{mentor.selections}</div>
                            <div className="text-xs text-muted-foreground">Selections</div>
                          </div>
                          <div>
                            <div className="font-bold text-orange-600">{mentor.experience}</div>
                            <div className="text-xs text-muted-foreground">Experience</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium">{mentor.rating}</span>
                          </div>
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                            Book Session
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Testimonials Section */}
          <section className="py-20 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Success Stories
                </h2>
                <p className="text-xl text-muted-foreground">
                  Hear from candidates who achieved their dreams with our mentorship
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {testimonials.map((testimonial, index) => (
                  <Card key={index} className="bg-white shadow-lg">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-1 mb-4">
                        {[...Array(testimonial.rating)].map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="text-muted-foreground mb-4 italic">"{testimonial.content}"</p>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-green-500 text-white">
                            {testimonial.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold">{testimonial.name}</p>
                          <p className="text-sm text-green-600">{testimonial.rank}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="py-20">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Frequently Asked Questions
                </h2>
                <p className="text-xl text-muted-foreground">
                  Everything you need to know about our mentorship program
                </p>
              </div>

              <div className="max-w-3xl mx-auto">
                <Accordion type="single" collapsible className="space-y-4">
                  {faqs.map((faq, index) => (
                    <AccordionItem key={index} value={`item-${index}`} className="border border-gray-200 rounded-lg px-6">
                      <AccordionTrigger className="text-left hover:no-underline">
                        <span className="font-semibold">{faq.question}</span>
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-700">
            <div className="container mx-auto px-6 text-center">
              <div className="max-w-3xl mx-auto text-white space-y-8">
                <h2 className="text-3xl md:text-4xl font-bold">
                  Ready to Transform Your Preparation?
                </h2>
                <p className="text-xl text-blue-100">
                  Join thousands of successful candidates who have achieved their dreams with our mentorship
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Button 
                    size="lg" 
                    className="bg-yellow-500 text-yellow-900 hover:bg-yellow-400 text-lg px-8 py-4"
                  >
                    Start Your Journey Today
                    <Award className="ml-2 h-5 w-5" />
                  </Button>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4" />
                    <span>Call us: +91-9876543210</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-8">
                  <div>
                    <div className="text-3xl font-bold text-yellow-400">350+</div>
                    <div className="text-sm text-blue-100">Selections in 2024</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-yellow-400">75%</div>
                    <div className="text-sm text-blue-100">Success Rate</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-yellow-400">50+</div>
                    <div className="text-sm text-blue-100">Expert Mentors</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-yellow-400">5000+</div>
                    <div className="text-sm text-blue-100">Happy Students</div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default Mentorship;