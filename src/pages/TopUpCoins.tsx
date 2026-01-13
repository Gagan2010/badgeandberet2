import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Coins, Wallet, Sparkles, Check, Edit3 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useWallet } from '@/hooks/useWallet';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import ProtectedRoute from '@/components/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { TransactionHistory } from '@/components/wallet/TransactionHistory';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const COIN_PACKS = [
  { coins: 50, price: 50, label: 'Starter', popular: false },
  { coins: 100, price: 100, label: 'Popular', popular: true },
  { coins: 200, price: 200, label: 'Best Value', popular: false },
];

const MIN_COINS = 10;
const MAX_COINS = 10000;

const TopUpCoins = () => {
  const { user, userFullName } = useAuth();
  const { balance, refetch } = useWallet();
  const { toast } = useToast();
  const [processing, setProcessing] = useState<number | null>(null);
  const [customCoins, setCustomCoins] = useState<string>('');
  const [customProcessing, setCustomProcessing] = useState(false);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleTopUp = async (coins: number, price: number, isCustom = false) => {
    if (!user) {
      toast({ title: 'Please sign in', variant: 'destructive' });
      return;
    }

    if (isCustom) {
      setCustomProcessing(true);
    } else {
      setProcessing(coins);
    }

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Failed to load payment gateway');
      }

      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) {
        throw new Error('Not authenticated');
      }

      // Create order
      const { data, error } = await supabase.functions.invoke('topup-coins', {
        body: { action: 'create-order', coins },
      });

      if (error || !data?.order_id) {
        throw new Error(data?.error || 'Failed to create order');
      }

      const options = {
        key: data.key_id,
        amount: price * 100,
        currency: 'INR',
        name: 'SSB Prep Coins',
        description: `${coins} Coins Top-up`,
        order_id: data.order_id,
        handler: async (response: any) => {
          try {
            const { data: verifyData, error: verifyError } = await supabase.functions.invoke('topup-coins', {
              body: {
                action: 'verify-payment',
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });

            if (verifyError || !verifyData?.success) {
              throw new Error(verifyData?.error || 'Payment verification failed');
            }

            toast({
              title: 'Coins Added!',
              description: `${coins} coins have been added to your wallet.`,
            });

            if (isCustom) setCustomCoins('');
            refetch();
          } catch (err: any) {
            toast({
              title: 'Payment Error',
              description: err.message,
              variant: 'destructive',
            });
          }
        },
        prefill: {
          email: user.email,
          name: userFullName || '',
        },
        theme: { color: '#6366f1' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setProcessing(null);
      setCustomProcessing(false);
    }
  };

  const handleCustomTopUp = () => {
    const coins = parseInt(customCoins, 10);
    
    if (isNaN(coins) || coins < MIN_COINS) {
      toast({
        title: 'Invalid amount',
        description: `Minimum ${MIN_COINS} coins required`,
        variant: 'destructive',
      });
      return;
    }
    
    if (coins > MAX_COINS) {
      toast({
        title: 'Invalid amount',
        description: `Maximum ${MAX_COINS} coins allowed`,
        variant: 'destructive',
      });
      return;
    }

    handleTopUp(coins, coins, true);
  };

  const customCoinsValue = parseInt(customCoins, 10) || 0;
  const isValidCustomAmount = customCoinsValue >= MIN_COINS && customCoinsValue <= MAX_COINS;

  return (
    <ProtectedRoute allowedRoles={['candidate']}>
      <DashboardLayout userName={userFullName || user?.email || ''} role="candidate">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Top Up Coins</h1>
            <p className="text-muted-foreground">
              Buy coins to unlock tests and get your assignments evaluated.
            </p>
          </div>

          {/* Current Balance */}
          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-full bg-primary/20 p-3">
                <Wallet className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Your Balance</p>
                <p className="text-3xl font-bold flex items-center gap-2">
                  <Coins className="h-6 w-6 text-yellow-500" />
                  {balance} Coins
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Coin Packs */}
          <div className="grid gap-4 md:grid-cols-3">
            {COIN_PACKS.map((pack) => (
              <Card
                key={pack.coins}
                className={`relative overflow-hidden transition-all hover:shadow-lg ${
                  pack.popular ? 'border-primary ring-2 ring-primary/20' : ''
                }`}
              >
                {pack.popular && (
                  <div className="absolute top-0 right-0">
                    <Badge className="rounded-none rounded-bl-lg bg-primary">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Popular
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-2">
                  <CardTitle className="text-lg">{pack.label}</CardTitle>
                  <CardDescription>
                    <span className="text-4xl font-bold text-foreground">{pack.coins}</span>
                    <span className="text-muted-foreground"> coins</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <span className="text-2xl font-semibold">₹{pack.price}</span>
                  </div>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Unlock {Math.floor(pack.coins / 50)} tests
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      Instant delivery
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      No expiry
                    </li>
                  </ul>
                  <Button
                    className="w-full"
                    variant={pack.popular ? 'default' : 'outline'}
                    onClick={() => handleTopUp(pack.coins, pack.price)}
                    disabled={processing !== null || customProcessing}
                  >
                    {processing === pack.coins ? 'Processing...' : `Buy ${pack.coins} Coins`}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Custom Amount */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Edit3 className="h-5 w-5" />
                Custom Amount
              </CardTitle>
              <CardDescription>
                Enter any amount between {MIN_COINS} and {MAX_COINS} coins (₹1 = 1 coin)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="customCoins">Number of Coins</Label>
                  <div className="relative">
                    <Coins className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-yellow-500" />
                    <Input
                      id="customCoins"
                      type="number"
                      placeholder={`${MIN_COINS} - ${MAX_COINS}`}
                      value={customCoins}
                      onChange={(e) => setCustomCoins(e.target.value)}
                      min={MIN_COINS}
                      max={MAX_COINS}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Total Price</Label>
                  <div className="h-10 px-3 rounded-md border bg-muted/50 flex items-center text-lg font-semibold">
                    ₹{isValidCustomAmount ? customCoinsValue : 0}
                  </div>
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={handleCustomTopUp}
                    disabled={!isValidCustomAmount || processing !== null || customProcessing}
                    className="w-full sm:w-auto"
                  >
                    {customProcessing ? 'Processing...' : 'Buy Coins'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">How it works</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• TAT costs <strong>150 coins</strong>, WAT & SRT cost <strong>100 coins</strong> each</li>
                <li>• Once unlocked, you can upload your assignment <strong>once</strong></li>
                <li>• Our mentors will evaluate and provide feedback</li>
                <li>• Coins never expire - use them anytime</li>
              </ul>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <TransactionHistory />
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default TopUpCoins;
