import { Shield, Users, Target, Award, Heart, Lightbulb, CheckCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/logo.png";
import aboutBackground from "@/assets/about-background.webp";
const AboutUs = () => {
  const navigate = useNavigate();
  const values = [{
    icon: Target,
    title: "Mission-Driven",
    description: "We are committed to preparing aspirants for the SSB with the same discipline and dedication expected in the Armed Forces."
  }, {
    icon: Heart,
    title: "Candidate-Centric",
    description: "Every feature, every assessment, and every feedback is designed keeping the aspirant's growth at the center."
  }, {
    icon: Lightbulb,
    title: "Innovation",
    description: "We leverage AI and modern technology to provide insights that were previously only available through expensive coaching."
  }, {
    icon: Shield,
    title: "Integrity",
    description: "We believe in honest feedback and transparent evaluation. No shortcuts, just genuine improvement paths."
  }];
  const teamHighlights = [{
    title: "Veteran Guidance",
    description: "Our team includes retired defense officers who have served on SSB boards and understand exactly what it takes to get recommended."
  }];
  return <div className="min-h-screen bg-background military-texture relative">
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-15"
        style={{ backgroundImage: `url(${aboutBackground})` }}
      />
      <div className="relative z-10">
      {/* Header */}
      <header className="bg-background/95 backdrop-blur-sm border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <button onClick={() => navigate("/")} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <img src={logo} alt="BadgeAndBeret" className="h-10 w-10 rounded-full border border-military-gold/60 shadow-card" />
              <span className="text-lg font-bold text-foreground">BadgeAndBeret</span>
            </button>

            <Button variant="ghost" onClick={() => navigate("/")} className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-military-olive/10 to-background">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-military-olive mb-4">About Us</p>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-6">Empowering Future Officers</h1>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            At Badge and Beret, we prepare dreamers who aspire to command, lead and wear the uniform with pride.
Here, candidates practise psychological tests, submit responses, get professional evaluation and understand how to improve step-by-step.
Your journey matters. Your effort matters. Your dream matters.
We help you move closer to that final chest number and the moment your beret is placed on your head.
          </p>
        </div>
      </section>

      {/* Our Story Section */}
      <section className="py-12 md:py-16 bg-background">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Our Story</h2>
              <div className="space-y-4 text-muted-foreground">
                <p className="bg-primary-foreground text-lg">
                  This platform has been created based on personal experience as an SSB aspirant who faced repeated
                  attempts, financial strain and extensive travel during preparation, including to centres such as
                  Chandigarh and Nagpur. Like many aspirants, the challenge was not a lack of effort, but the absence of
                  structured practice and honest, basic feedback. The aim of this initiative is to provide SSB aspirants
                  with a structured environment to practise common SSB tasks and gain a broad understanding of what the
                  SSB generally expects from candidates. The feedback offered is indicative in nature and intended to
                  highlight basic strengths and areas requiring improvement.
                </p>

                <p className="font-extralight text-lg">The underlying belief of this initiative is that disciplined practice, self-awareness and clarity of direction play a decisive role in preparation. This platform seeks to support aspirants in preparing with confidence, responsibility and realism.





Disclaimer: Feedback provided on this platform is general in nature and intended solely for practice and self-improvement. <br />
                  <span className="italic text-sm">
                    Disclaimer: Feedback provided on this platform is general in nature and intended solely for practice
                    and self-improvement.
                  </span>
                   
                </p>
              </div>
            </div>
            <div className="flex justify-center">
              <div className="w-64 h-64 rounded-full bg-gradient-to-br from-military-gold/20 to-military-olive/20 flex items-center justify-center border border-military-gold/30 shadow-2xl">
                <Shield className="h-24 w-24 text-military-gold" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}

      {/* Our Team Highlights */}
      

      {/* CTA Section */}
      <section className="py-12 md:py-16 bg-gradient-to-t from-military-olive/10 to-background">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Ready to Start Your Journey?</h2>
          <p className="text-muted-foreground mb-6">
            Join thousands of aspirants who have taken the first step towards their dream of serving the nation.
          </p>
          <Button size="lg" onClick={() => navigate("/auth/candidate")} className="bg-primary text-primary-foreground hover:bg-primary/90">
            Begin Your SSB Preparation
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50 bg-background">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">© 2025 BadgeAndBeret.</p>
        </div>
      </footer>
      </div>
    </div>;
};
export default AboutUs;