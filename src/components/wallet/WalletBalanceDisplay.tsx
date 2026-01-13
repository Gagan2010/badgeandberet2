import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Coins, Plus } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
export const WalletBalanceDisplay = () => {
  const {
    balance,
    loading
  } = useWallet();
  const navigate = useNavigate();
  if (loading) {
    return <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 animate-pulse">
        <Coins className="h-4 w-4 text-yellow-500" />
        <span className="text-sm font-medium">...</span>
      </div>;
  }
  return (
    <button
      onClick={() => navigate('/topup-coins')}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20 hover:from-yellow-500/20 hover:to-amber-500/20 transition-colors cursor-pointer"
    >
      <Coins className="h-4 w-4 text-yellow-500" />
      <span className="text-sm font-semibold">{balance}</span>
      <span className="text-xs text-muted-foreground">coins</span>
      <Plus className="h-3 w-3 text-yellow-500 ml-1" />
    </button>
  );
};