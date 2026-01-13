import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, AlertCircle, CheckCircle, XCircle, Scale, CreditCard, RefreshCw } from "lucide-react";
import logo from "@/assets/logo.png";

const TermsConditions = () => {
  const navigate = useNavigate();

  const sections = [
    {
      icon: CheckCircle,
      title: "Acceptance of Terms",
      content: [
        "By accessing or using Badge & Beret platform, you agree to be bound by these Terms and Conditions",
        "If you disagree with any part of these terms, you may not access or use our services",
        "These terms apply to all users including candidates, teachers, and administrators",
        "We reserve the right to update these terms at any time with notice to users"
      ]
    },
    {
      icon: FileText,
      title: "Use of Services",
      content: [
        "You must be at least 16 years old to use our platform",
        "You are responsible for maintaining the confidentiality of your account credentials",
        "You agree to provide accurate, current, and complete information during registration",
        "You may not use the platform for any unlawful or unauthorized purpose",
        "You agree not to share, copy, or distribute any test materials or feedback received"
      ]
    },
    {
      icon: XCircle,
      title: "Prohibited Activities",
      content: [
        "Sharing account credentials with others or allowing unauthorized access",
        "Copying, reproducing, or distributing platform content without permission",
        "Using automated tools or bots to access the platform",
        "Attempting to hack, reverse engineer, or compromise platform security",
        "Submitting false, misleading, or plagiarized content",
        "Harassing, abusing, or threatening other users or staff members"
      ]
    },
    {
      icon: CreditCard,
      title: "Payment & Subscriptions",
      content: [
        "Certain features require payment through our coin-based system",
        "All payments are processed securely through Razorpay",
        "Coins purchased are non-transferable and valid for the specified period",
        "Prices are subject to change with prior notice to users",
        "You agree to pay all applicable fees and charges for services used"
      ]
    },
    {
      icon: RefreshCw,
      title: "Refund Policy",
      content: [
        "Refund requests must be submitted within 7 days of purchase",
        "Unused coins may be eligible for refund subject to review",
        "Services already rendered (tests evaluated, feedback provided) are non-refundable",
        "Refunds will be processed within 10-15 business days to the original payment method",
        "We reserve the right to deny refunds in cases of policy violation"
      ]
    },
    {
      icon: Scale,
      title: "Intellectual Property",
      content: [
        "All content, materials, and features on the platform are owned by Badge & Beret",
        "You retain ownership of content you submit (test responses, PIQ, etc.)",
        "By submitting content, you grant us a license to use it for service delivery",
        "Trademarks, logos, and service marks are the property of Badge & Beret",
        "Unauthorized use of our intellectual property is strictly prohibited"
      ]
    },
    {
      icon: AlertCircle,
      title: "Limitation of Liability",
      content: [
        "Services are provided 'as is' without warranties of any kind",
        "We do not guarantee SSB selection or specific outcomes from using our platform",
        "We are not liable for any indirect, incidental, or consequential damages",
        "Our total liability shall not exceed the amount paid by you in the last 12 months",
        "We are not responsible for third-party content or external links"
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
            <FileText className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Terms & Conditions
          </h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto">
            Please read these terms carefully before using Badge & Beret SSB preparation platform.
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
                Welcome to Badge & Beret. These Terms and Conditions govern your use of our SSB preparation platform, including all features, services, and content provided. By using our platform, you acknowledge that you have read, understood, and agree to be bound by these terms.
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

          {/* Contact Section */}
          <Card className="mt-8 border-green-200 bg-green-50/50">
            <CardContent className="p-6">
              <h3 className="font-semibold text-green-800 mb-2">Questions About These Terms?</h3>
              <p className="text-gray-700 text-sm">
                If you have any questions about these Terms and Conditions, please contact us at legal@badgeandberet.com or through our Help & Support section.
              </p>
            </CardContent>
          </Card>

          {/* Governing Law */}
          <Card className="mt-4 border-slate-200 bg-slate-50/50">
            <CardContent className="p-6">
              <h3 className="font-semibold text-slate-800 mb-2">Governing Law</h3>
              <p className="text-gray-700 text-sm">
                These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts in India.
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

export default TermsConditions;
