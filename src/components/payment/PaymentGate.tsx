import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Lock, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PaymentGateProps {
  freeTestsUsed: number;
  isPremium: boolean;
  onUpgrade: () => void;
  onContinue: () => void;
  disabled?: boolean;
  price?: number;
  planLabel?: string;
  billingPeriodLabel?: string;
}

export const PaymentGate = ({
  freeTestsUsed,
  isPremium,
  onUpgrade,
  onContinue,
  disabled = false,
  price = 499,
  planLabel = "Premium",
  billingPeriodLabel = "/month",
}: PaymentGateProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const freeTestsRemaining = Math.max(0, 100 - freeTestsUsed);
  const canContinueFree = freeTestsRemaining > 0;

  const handleRazorpayPayment = async () => {
    setIsProcessing(true);
    try {
      // Get user session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Authentication required",
          description: "Please log in to proceed with payment",
          variant: "destructive"
        });
        return;
      }

      // Create Razorpay order
      const { data: orderData, error: orderError } = await supabase.functions.invoke(
        'create-razorpay-order',
        {
          body: {
            amount: price,
            currency: 'INR',
            receipt: `plan_${Date.now()}`
          }
        }
      );

      if (orderError) {
        console.error('Order creation error:', orderError);
        throw new Error('Failed to create payment order');
      }

      // Load Razorpay script
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);

      script.onload = () => {
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'SSB Prep Hub',
          description: 'Secure online payment via Razorpay',
          order_id: orderData.orderId,
          handler: async (response: any) => {
            try {
              // Verify payment
              const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
                'verify-razorpay-payment',
                {
                  body: {
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature
                  }
                }
              );

              if (verifyError) {
                throw new Error('Payment verification failed');
              }

              toast({
                title: "Payment Successful!",
                description: "Welcome to Premium! You now have unlimited access to test evaluations.",
              });

              // Call onUpgrade to refresh the parent component
              onUpgrade();
            } catch (error) {
              console.error('Payment verification error:', error);
              toast({
                title: "Payment verification failed",
                description: "Please contact support if amount was deducted.",
                variant: "destructive"
              });
            }
          },
          prefill: {
            email: session.user.email,
            name: session.user.user_metadata?.full_name || session.user.email
          },
          theme: {
            color: '#D4AF37'
          },
          modal: {
            ondismiss: () => {
              setIsProcessing(false);
              toast({
                title: "Payment cancelled",
                description: "You can retry payment anytime.",
              });
            }
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      };

      script.onerror = () => {
        throw new Error('Failed to load payment gateway');
      };

    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: "Payment failed",
        description: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isPremium) {
    return (
      <Card className="border-success bg-success/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-success" />
            Premium Member
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            You have unlimited access to test evaluations.
          </p>
          <Button 
            onClick={onContinue} 
            className="w-full gradient-primary"
            disabled={disabled}
          >
            Continue to Test
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {canContinueFree && (
        <Card className="border-primary bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Free Test Available
              <Badge variant="secondary">{freeTestsRemaining} remaining</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              You have {freeTestsRemaining} free test evaluation{freeTestsRemaining !== 1 ? 's' : ''} remaining.
            </p>
            <Button 
              onClick={onContinue} 
              className="w-full gradient-primary"
              disabled={disabled}
            >
              Use Free Test
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-ssb-gold bg-ssb-gold-light">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-ssb-gold" />
            Upgrade to Premium
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-success" />
              Unlimited test evaluations
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-success" />
              Detailed feedback reports
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-success" />
              Priority evaluation queue
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-success" />
              Expert teacher reviews
            </div>
          </div>
          
          <div className="text-center py-2">
            <span className="text-2xl font-bold text-ssb-gold">₹499</span>
            <span className="text-sm text-muted-foreground">/month</span>
          </div>

          <Button 
            onClick={handleRazorpayPayment} 
            className="w-full bg-ssb-gold hover:bg-ssb-gold/90 text-white"
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Upgrade Now - ₹499'}
          </Button>

          {!canContinueFree && (
            <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
              <Lock className="h-3 w-3" />
              Premium required - Free tests exhausted
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};