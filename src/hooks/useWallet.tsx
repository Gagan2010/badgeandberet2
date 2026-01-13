import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface TestUnlock {
  id: string;
  test_type: string;
  unlocked_at: string;
  has_uploaded: boolean;
  coins_spent: number;
}

export const useWallet = () => {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [unlocks, setUnlocks] = useState<TestUnlock[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWalletData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      // Fetch balance
      const { data: profile } = await supabase
        .from('profiles')
        .select('wallet_balance')
        .eq('user_id', user.id)
        .single();

      setBalance(profile?.wallet_balance || 0);

      // Fetch unlocks
      const { data: unlocksData } = await supabase
        .from('test_unlocks')
        .select('*')
        .eq('user_id', user.id);

      setUnlocks((unlocksData || []) as TestUnlock[]);
    } catch (error) {
      console.error('Error fetching wallet data:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchWalletData();
  }, [fetchWalletData]);

  const isTestUnlocked = useCallback((testType: string) => {
    return unlocks.some(u => u.test_type === testType);
  }, [unlocks]);

  const hasUploaded = useCallback((testType: string) => {
    const unlock = unlocks.find(u => u.test_type === testType);
    return unlock?.has_uploaded || false;
  }, [unlocks]);

  const markAsUploaded = async (testType: string) => {
    if (!user?.id) return;

    await supabase
      .from('test_unlocks')
      .update({ has_uploaded: true })
      .eq('user_id', user.id)
      .eq('test_type', testType);

    await fetchWalletData();
  };

  return {
    balance,
    unlocks,
    loading,
    isTestUnlocked,
    hasUploaded,
    markAsUploaded,
    refetch: fetchWalletData,
  };
};
