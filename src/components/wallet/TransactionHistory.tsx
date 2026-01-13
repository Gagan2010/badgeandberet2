import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Coins, History, ArrowUpRight, ArrowDownLeft, Search, Filter, 
  Calendar, X, ChevronRight, Receipt, Clock, CheckCircle2, XCircle, AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format, isWithinInterval, startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, isToday, isYesterday } from 'date-fns';

interface Transaction {
  id: string;
  coins: number;
  amount: number;
  status: string;
  transaction_type: string;
  created_at: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
}

type FilterType = 'all' | 'topup' | 'spend';
type FilterStatus = 'all' | 'completed' | 'pending' | 'failed';
type FilterPeriod = 'all' | 'today' | 'week' | 'month' | '3months';

export const TransactionHistory = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user) return;
      
      const { data, error } = await supabase
        .from('coin_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setTransactions(data);
      }
      setLoading(false);
    };

    fetchTransactions();
  }, [user]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesId = tx.id.toLowerCase().includes(query);
        const matchesType = tx.transaction_type.toLowerCase().includes(query);
        const matchesCoins = tx.coins.toString().includes(query);
        const matchesAmount = tx.amount.toString().includes(query);
        if (!matchesId && !matchesType && !matchesCoins && !matchesAmount) return false;
      }

      // Type filter
      if (filterType !== 'all') {
        if (filterType === 'topup' && tx.transaction_type !== 'topup') return false;
        if (filterType === 'spend' && tx.transaction_type === 'topup') return false;
      }

      // Status filter
      if (filterStatus !== 'all' && tx.status !== filterStatus) return false;

      // Period filter
      if (filterPeriod !== 'all') {
        const txDate = new Date(tx.created_at);
        const now = new Date();
        
        switch (filterPeriod) {
          case 'today':
            if (!isToday(txDate)) return false;
            break;
          case 'week':
            if (!isWithinInterval(txDate, { start: startOfWeek(now), end: endOfWeek(now) })) return false;
            break;
          case 'month':
            if (!isWithinInterval(txDate, { start: startOfMonth(now), end: endOfMonth(now) })) return false;
            break;
          case '3months':
            const threeMonthsAgo = subMonths(now, 3);
            if (txDate < threeMonthsAgo) return false;
            break;
        }
      }

      return true;
    });
  }, [transactions, searchQuery, filterType, filterStatus, filterPeriod]);

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    
    filteredTransactions.forEach(tx => {
      const date = new Date(tx.created_at);
      let groupKey: string;
      
      if (isToday(date)) {
        groupKey = 'Today';
      } else if (isYesterday(date)) {
        groupKey = 'Yesterday';
      } else {
        groupKey = format(date, 'MMMM dd, yyyy');
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(tx);
    });
    
    return groups;
  }, [filteredTransactions]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Completed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setFilterStatus('all');
    setFilterPeriod('all');
  };

  const hasActiveFilters = searchQuery || filterType !== 'all' || filterStatus !== 'all' || filterPeriod !== 'all';

  const totalStats = useMemo(() => {
    const completed = filteredTransactions.filter(tx => tx.status === 'completed');
    const topups = completed.filter(tx => tx.transaction_type === 'topup');
    const spends = completed.filter(tx => tx.transaction_type !== 'topup');
    
    return {
      totalTopup: topups.reduce((sum, tx) => sum + tx.coins, 0),
      totalSpend: spends.reduce((sum, tx) => sum + tx.coins, 0),
      transactionCount: filteredTransactions.length
    };
  }, [filteredTransactions]);

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="h-5 w-5" />
                Transaction History
              </CardTitle>
              <CardDescription>All your coin transactions</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'bg-primary/10' : ''}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {hasActiveFilters && (
                <span className="ml-2 h-2 w-2 rounded-full bg-primary" />
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-muted/50 border">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Type</label>
                <Select value={filterType} onValueChange={(v: FilterType) => setFilterType(v)}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="topup">Top-ups Only</SelectItem>
                    <SelectItem value="spend">Spendings Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Status</label>
                <Select value={filterStatus} onValueChange={(v: FilterStatus) => setFilterStatus(v)}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Period</label>
                <Select value={filterPeriod} onValueChange={(v: FilterPeriod) => setFilterPeriod(v)}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="3months">Last 3 Months</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasActiveFilters && (
                <div className="col-span-full">
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                    <X className="h-3 w-3 mr-1" />
                    Clear all filters
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Stats Summary */}
          {filteredTransactions.length > 0 && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <p className="text-xs text-muted-foreground">Total Top-up</p>
                <p className="text-lg font-semibold text-green-500 flex items-center justify-center gap-1">
                  <Coins className="h-4 w-4" />
                  {totalStats.totalTopup}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <p className="text-xs text-muted-foreground">Total Spent</p>
                <p className="text-lg font-semibold text-red-500 flex items-center justify-center gap-1">
                  <Coins className="h-4 w-4" />
                  {totalStats.totalSpend}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-xs text-muted-foreground">Transactions</p>
                <p className="text-lg font-semibold text-primary">{totalStats.transactionCount}</p>
              </div>
            </div>
          )}

          {/* Transaction List */}
          <ScrollArea className="h-[400px] pr-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="text-center py-12">
                <Receipt className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">
                  {hasActiveFilters ? 'No transactions match your filters' : 'No transactions yet'}
                </p>
                {hasActiveFilters && (
                  <Button variant="link" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedTransactions).map(([date, txs]) => (
                  <div key={date}>
                    <h3 className="text-xs font-medium text-muted-foreground mb-2 sticky top-0 bg-background py-1">
                      {date}
                    </h3>
                    <div className="space-y-2">
                      {txs.map((tx) => (
                        <button
                          key={tx.id}
                          onClick={() => setSelectedTransaction(tx)}
                          className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 border border-transparent hover:border-border transition-all text-left group"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-full ${
                              tx.transaction_type === 'topup' 
                                ? 'bg-green-500/10' 
                                : 'bg-red-500/10'
                            }`}>
                              {tx.transaction_type === 'topup' ? (
                                <ArrowDownLeft className="h-4 w-4 text-green-500" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {tx.transaction_type === 'topup' ? 'Coins Added' : tx.transaction_type.replace('_', ' ')}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {getStatusIcon(tx.status)}
                                <span>{format(new Date(tx.created_at), 'h:mm a')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <p className={`font-semibold flex items-center gap-1 ${
                                tx.transaction_type === 'topup' ? 'text-green-500' : 'text-red-500'
                              }`}>
                                {tx.transaction_type === 'topup' ? '+' : '-'}
                                <Coins className="h-3 w-3" />
                                {tx.coins}
                              </p>
                              <p className="text-xs text-muted-foreground">₹{tx.amount}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Transaction Detail Modal */}
      <Dialog open={!!selectedTransaction} onOpenChange={() => setSelectedTransaction(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Transaction Details
            </DialogTitle>
            <DialogDescription>
              Complete information about this transaction
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-6">
              {/* Amount Section */}
              <div className="text-center py-4">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-3 ${
                  selectedTransaction.transaction_type === 'topup' 
                    ? 'bg-green-500/10' 
                    : 'bg-red-500/10'
                }`}>
                  {selectedTransaction.transaction_type === 'topup' ? (
                    <ArrowDownLeft className="h-8 w-8 text-green-500" />
                  ) : (
                    <ArrowUpRight className="h-8 w-8 text-red-500" />
                  )}
                </div>
                <p className={`text-3xl font-bold flex items-center justify-center gap-2 ${
                  selectedTransaction.transaction_type === 'topup' ? 'text-green-500' : 'text-red-500'
                }`}>
                  {selectedTransaction.transaction_type === 'topup' ? '+' : '-'}
                  <Coins className="h-6 w-6" />
                  {selectedTransaction.coins}
                </p>
                <p className="text-lg text-muted-foreground">₹{selectedTransaction.amount}</p>
                <div className="mt-2">
                  {getStatusBadge(selectedTransaction.status)}
                </div>
              </div>

              <Separator />

              {/* Details Section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Type</span>
                  <span className="text-sm font-medium capitalize">
                    {selectedTransaction.transaction_type === 'topup' ? 'Coins Top-up' : selectedTransaction.transaction_type.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Date</span>
                  <span className="text-sm font-medium">
                    {format(new Date(selectedTransaction.created_at), 'MMM dd, yyyy')}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Time</span>
                  <span className="text-sm font-medium">
                    {format(new Date(selectedTransaction.created_at), 'h:mm:ss a')}
                  </span>
                </div>

                <Separator />

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Transaction ID</span>
                  <span className="text-xs font-mono bg-muted px-2 py-1 rounded">
                    {selectedTransaction.id.slice(0, 8)}...
                  </span>
                </div>

                {selectedTransaction.razorpay_order_id && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Order ID</span>
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">
                      {selectedTransaction.razorpay_order_id}
                    </span>
                  </div>
                )}

                {selectedTransaction.razorpay_payment_id && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Payment ID</span>
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">
                      {selectedTransaction.razorpay_payment_id}
                    </span>
                  </div>
                )}
              </div>

              <Separator />

              <Button variant="outline" className="w-full" onClick={() => setSelectedTransaction(null)}>
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
