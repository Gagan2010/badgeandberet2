import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Coins, Wallet, Search, ArrowUpRight, ArrowDownRight, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CandidateWallet {
  user_id: string;
  full_name: string;
  email: string;
  wallet_balance: number;
}

interface CoinTransaction {
  id: string;
  user_id: string;
  amount: number;
  coins: number;
  transaction_type: string;
  status: string;
  created_at: string;
  profile?: { full_name: string; email: string };
}

interface TestUnlock {
  id: string;
  user_id: string;
  test_type: string;
  coins_spent: number;
  has_uploaded: boolean;
  unlocked_at: string;
  profile?: { full_name: string; email: string };
}

export const WalletManagement = () => {
  const [candidates, setCandidates] = useState<CandidateWallet[]>([]);
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [unlocks, setUnlocks] = useState<TestUnlock[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Add coins dialog state
  const [addCoinsDialogOpen, setAddCoinsDialogOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWallet | null>(null);
  const [coinsToAdd, setCoinsToAdd] = useState('');
  const [addingCoins, setAddingCoins] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch candidates with wallet balance
      const { data: candidatesData } = await supabase
        .from('profiles')
        .select('user_id, full_name, email, wallet_balance')
        .eq('role', 'candidate')
        .order('wallet_balance', { ascending: false });

      setCandidates(candidatesData || []);

      // Fetch coin transactions
      const { data: txData } = await supabase
        .from('coin_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      // Enrich with profile data
      const userIds = [...new Set(txData?.map(t => t.user_id) || [])];
      const { data: profiles } = userIds.length > 0 ? await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', userIds) : { data: [] };

      const enrichedTx = (txData || []).map(tx => ({
        ...tx,
        profile: profiles?.find(p => p.user_id === tx.user_id)
      }));

      setTransactions(enrichedTx);

      // Fetch test unlocks
      const { data: unlocksData } = await supabase
        .from('test_unlocks')
        .select('*')
        .order('unlocked_at', { ascending: false })
        .limit(100);

      const unlockUserIds = [...new Set(unlocksData?.map(u => u.user_id) || [])];
      const { data: unlockProfiles } = unlockUserIds.length > 0 ? await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', unlockUserIds) : { data: [] };

      const enrichedUnlocks = (unlocksData || []).map(u => ({
        ...u,
        profile: unlockProfiles?.find(p => p.user_id === u.user_id)
      }));

      setUnlocks(enrichedUnlocks as TestUnlock[]);
    } catch (error) {
      console.error('Error fetching wallet data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCoinsClick = (candidate: CandidateWallet) => {
    setSelectedCandidate(candidate);
    setCoinsToAdd('');
    setAddCoinsDialogOpen(true);
  };

  const handleAddCoins = async () => {
    if (!selectedCandidate || !coinsToAdd) return;
    
    const coins = parseInt(coinsToAdd);
    if (isNaN(coins) || coins <= 0) {
      toast.error('Please enter a valid positive number');
      return;
    }

    setAddingCoins(true);
    try {
      // Update wallet balance
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ wallet_balance: (selectedCandidate.wallet_balance || 0) + coins })
        .eq('user_id', selectedCandidate.user_id);

      if (updateError) throw updateError;

      // Log the transaction
      const { error: txError } = await supabase
        .from('coin_transactions')
        .insert({
          user_id: selectedCandidate.user_id,
          coins: coins,
          amount: 0, // Admin adding, no payment
          transaction_type: 'admin_credit',
          status: 'completed'
        });

      if (txError) throw txError;

      toast.success(`Added ${coins} coins to ${selectedCandidate.full_name}'s wallet`);
      setAddCoinsDialogOpen(false);
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error adding coins:', error);
      toast.error('Failed to add coins');
    } finally {
      setAddingCoins(false);
    }
  };

  const filteredCandidates = candidates.filter(c =>
    c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalCoinsInCirculation = candidates.reduce((sum, c) => sum + (c.wallet_balance || 0), 0);
  const totalTopups = transactions.filter(t => t.transaction_type === 'topup' && t.status === 'completed').length;
  const totalUnlocks = unlocks.length;

  if (loading) {
    return <div className="text-center py-8">Loading wallet data...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Coins className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-2xl font-bold">{totalCoinsInCirculation}</p>
                <p className="text-sm text-muted-foreground">Total Coins in Wallets</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <ArrowUpRight className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{totalTopups}</p>
                <p className="text-sm text-muted-foreground">Successful Top-ups</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <ArrowDownRight className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{totalUnlocks}</p>
                <p className="text-sm text-muted-foreground">Tests Unlocked</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Student Wallet Balances */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Student Wallet Balances
          </CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search students..."
              className="pl-9 max-w-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Wallet Balance</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCandidates.slice(0, 20).map((candidate) => (
                <TableRow key={candidate.user_id}>
                  <TableCell className="font-medium">{candidate.full_name || 'N/A'}</TableCell>
                  <TableCell>{candidate.email}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                      <Coins className="h-3 w-3 mr-1" />
                      {candidate.wallet_balance || 0}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddCoinsClick(candidate)}
                      className="gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      Add Coins
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Top-up History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpRight className="h-5 w-5 text-green-500" />
            Top-up History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Amount (₹)</TableHead>
                <TableHead>Coins</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.filter(t => t.transaction_type === 'topup').slice(0, 20).map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="font-medium">{tx.profile?.full_name || 'N/A'}</TableCell>
                  <TableCell>₹{tx.amount}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-yellow-500/10">
                      +{tx.coins}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={tx.status === 'completed' ? 'default' : 'secondary'}>
                      {tx.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(tx.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Unlock History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowDownRight className="h-5 w-5 text-blue-500" />
            Unlock History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Test Type</TableHead>
                <TableHead>Coins Spent</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unlocks.slice(0, 20).map((unlock) => (
                <TableRow key={unlock.id}>
                  <TableCell className="font-medium">{unlock.profile?.full_name || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{unlock.test_type.toUpperCase()}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-red-500/10 text-red-600">
                      -{unlock.coins_spent}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {unlock.has_uploaded ? (
                      <Badge className="bg-green-500">Yes</Badge>
                    ) : (
                      <Badge variant="secondary">No</Badge>
                    )}
                  </TableCell>
                  <TableCell>{new Date(unlock.unlocked_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Coins Dialog */}
      <Dialog open={addCoinsDialogOpen} onOpenChange={setAddCoinsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Coins to Wallet</DialogTitle>
            <DialogDescription>
              Add coins to {selectedCandidate?.full_name}'s wallet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Current Balance</Label>
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-yellow-500" />
                <span className="font-medium">{selectedCandidate?.wallet_balance || 0} coins</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="coins">Coins to Add</Label>
              <Input
                id="coins"
                type="number"
                min="1"
                placeholder="Enter number of coins"
                value={coinsToAdd}
                onChange={(e) => setCoinsToAdd(e.target.value)}
              />
            </div>
            {coinsToAdd && parseInt(coinsToAdd) > 0 && (
              <div className="text-sm text-muted-foreground">
                New balance will be: <span className="font-medium text-foreground">
                  {(selectedCandidate?.wallet_balance || 0) + parseInt(coinsToAdd)} coins
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCoinsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddCoins} disabled={addingCoins || !coinsToAdd}>
              {addingCoins ? 'Adding...' : 'Add Coins'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};