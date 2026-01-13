import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Shield, Lock, Eye, Database, Mail, FileText } from "lucide-react";
import logo from "@/assets/logo.png";

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        "Personal information (name, email, phone number) provided during registration",
        "Profile information including educational background and SSB preparation details",
        "Test submissions, responses, and performance data",
        "Usage data including pages visited, features used, and time spent on platform",
        "Device information such as browser type, IP address, and operating system"
      ]
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        "To provide and maintain our SSB preparation services",
        "To personalize your learning experience and provide relevant feedback",
        "To track your progress and generate performance analytics",
        "To communicate important updates, notifications, and promotional content",
        "To improve our platform, services, and user experience",
        "To ensure security and prevent fraudulent activities"
      ]
    },
    {
      icon: Lock,
      title: "Data Protection & Security",
      content: [
        "We implement industry-standard encryption for data transmission and storage",
        "Access to personal data is restricted to authorized personnel only",
        "Regular security audits and vulnerability assessments are conducted",
        "We use secure cloud infrastructure with multiple layers of protection",
        "Your payment information is processed through secure third-party providers"
      ]
    },
    {
      icon: FileText,
      title: "Data Sharing & Disclosure",
      content: [
        "We do not sell or rent your personal information to third parties",
        "Data may be shared with teachers/evaluators for test assessment purposes",
        "We may share anonymized, aggregated data for research and analytics",
        "Legal disclosures may be required by law enforcement or regulatory authorities",
        "Service providers may access data to perform functions on our behalf"
      ]
    },
    {
      icon: Shield,
      title: "Your Rights & Choices",
      content: [
        "Access and review your personal information through your profile settings",
        "Request correction or update of inaccurate personal data",
        "Request deletion of your account and associated data",
        "Opt-out of promotional communications at any time",
        "Export your data in a portable format upon request"
      ]
    },
    {
      icon: Mail,
      title: "Contact Us",
      content: [
        "For privacy-related inquiries, contact us at privacy@badgeandberet.com",
        "Response to privacy requests will be provided within 30 business days",
        "You may also reach us through the Help & Support section of the platform"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-orange-50/20">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md border-b-2 border-orange-500/20 sticky top-0 z-40 shadow-md">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-3 hover:opacity-80 transition-all group"
            >
              <img
                src={logo}
                alt="Badge & Beret"
                className="h-10 w-10 rounded-full border-2 border-orange-500 shadow-lg"
              />
              <span className="text-lg font-bold text-black">BadgeAndBeret</span>
            </button>
            <Button
              variant="outline"
              onClick={() => navigate("/")}
              className="border-orange-500 text-orange-600 hover:bg-orange-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center shadow-xl">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto">
            Your privacy is important to us. This policy explains how Badge & Beret collects, uses, and protects your personal information.
          </p>
          <p className="text-sm text-white/60 mt-4">
            Last updated: December 2024
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <Card className="mb-8 border-orange-200 shadow-lg">
            <CardContent className="p-6">
              <p className="text-gray-700 leading-relaxed">
                Badge & Beret ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy describes how we collect, use, disclose, and safeguard your information when you use our SSB preparation platform and related services.
              </p>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {sections.map((section, index) => {
              const IconComponent = section.icon;
              return (
                <Card key={index} className="border-orange-200 shadow-md hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-3 text-xl">
                      <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg flex items-center justify-center">
                        <IconComponent className="h-5 w-5 text-white" />
                      </div>
                      {section.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {section.content.map((item, itemIndex) => (
                        <li key={itemIndex} className="flex items-start gap-2 text-gray-700">
                          <span className="text-orange-500 mt-1">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Additional Info */}
          <Card className="mt-8 border-green-200 bg-green-50/50">
            <CardContent className="p-6">
              <h3 className="font-semibold text-green-800 mb-2">Policy Updates</h3>
              <p className="text-gray-700 text-sm">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically for any changes.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-orange-500/20 bg-gradient-to-b from-slate-50 to-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-gray-600">
            © 2025 Badge & Beret. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
