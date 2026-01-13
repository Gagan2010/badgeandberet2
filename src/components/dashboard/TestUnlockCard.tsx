import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Unlock, Upload, CheckCircle, Coins, AlertCircle } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';

interface TestUnlockCardProps {
  testType: string;
  title: string;
  description: string;
  icon: LucideIcon;
  cost?: number;
  onUpload?: () => void;
}

export const TestUnlockCard = ({
  testType,
  title,
  description,
  icon: Icon,
  cost = 50,
  onUpload,
}: TestUnlockCardProps) => {
  const { user } = useAuth();
  const { balance, isTestUnlocked, hasUploaded, refetch } = useWallet();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [unlocking, setUnlocking] = useState(false);

  const unlocked = isTestUnlocked(testType);
  const uploaded = hasUploaded(testType);

  const handleUnlock = async () => {
    if (!user) {
      toast({ title: 'Please sign in', variant: 'destructive' });
      return;
    }

    if (balance < cost) {
      toast({
        title: 'Not enough coins',
        description: 'Please top-up your wallet to unlock this test.',
        variant: 'destructive',
      });
      navigate('/topup-coins');
      return;
    }

    setUnlocking(true);
    try {
      const { data, error } = await supabase.functions.invoke('unlock-test', {
        body: { test_type: testType },
      });

      if (error || !data?.success) {
        if (data?.insufficient_balance) {
          toast({
            title: 'Not enough coins',
            description: `You need ${cost} coins. Current balance: ${data.current}`,
            variant: 'destructive',
          });
          navigate('/topup-coins');
          return;
        }
        throw new Error(data?.error || 'Failed to unlock test');
      }

      toast({
        title: 'Test Unlocked!',
        description: `${title} is now unlocked. You can upload your assignment.`,
      });

      refetch();
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <Card className={`transition-all ${unlocked ? 'border-green-500/50 bg-green-500/5' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Icon className="h-5 w-5 text-primary" />
            {title}
          </CardTitle>
          {unlocked ? (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
              <Unlock className="h-3 w-3 mr-1" />
              Unlocked
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-muted">
              <Lock className="h-3 w-3 mr-1" />
              Locked
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{description}</p>

        {!unlocked && (
          <Button
            onClick={handleUnlock}
            disabled={unlocking}
            className="w-full"
            variant="outline"
          >
            {unlocking ? (
              'Unlocking...'
            ) : (
              <>
                <Coins className="h-4 w-4 mr-2 text-yellow-500" />
                Unlock for {cost} Coins
              </>
            )}
          </Button>
        )}

        {unlocked && !uploaded && (
          <Button onClick={onUpload} className="w-full">
            <Upload className="h-4 w-4 mr-2" />
            Upload Assignment
          </Button>
        )}

        {unlocked && uploaded && (
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-500/10 rounded-lg p-3">
            <CheckCircle className="h-4 w-4" />
            <span>Assignment submitted. Awaiting evaluation.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
