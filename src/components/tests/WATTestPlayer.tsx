import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Clock, Target, FileText, ChevronRight, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface WATTest {
  id: string;
  name: string;
  description: string | null;
  word_count: number;
  time_per_word_seconds: number;
  is_active: boolean;
}

interface WATWord {
  id: string;
  test_id: string;
  word: string;
  order_index: number;
}

type TestPhase = 'select' | 'instructions' | 'countdown' | 'running' | 'completed';

const WATTestPlayer = () => {
  const [tests, setTests] = useState<WATTest[]>([]);
  const [selectedTest, setSelectedTest] = useState<WATTest | null>(null);
  const [words, setWords] = useState<WATWord[]>([]);
  const [phase, setPhase] = useState<TestPhase>('select');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [countdown, setCountdown] = useState(5);
  const [isPaused, setIsPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchTests();
    // Initialize audio context
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('wat_tests')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTests((data as WATTest[]) || []);
    } catch (error) {
      console.error('Error fetching tests:', error);
      toast({ title: "Error", description: "Failed to load tests", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchWords = async (testId: string) => {
    try {
      const { data, error } = await supabase
        .from('wat_words')
        .select('*')
        .eq('test_id', testId)
        .order('order_index');

      if (error) throw error;
      return (data as WATWord[]) || [];
    } catch (error) {
      console.error('Error fetching words:', error);
      return [];
    }
  };

  const playBeep = useCallback((frequency: number = 800, duration: number = 150) => {
    if (!soundEnabled || !audioContextRef.current) return;

    try {
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration / 1000);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration / 1000);
    } catch (error) {
      console.error('Audio error:', error);
    }
  }, [soundEnabled]);

  const startTest = async (test: WATTest) => {
    setSelectedTest(test);
    const fetchedWords = await fetchWords(test.id);
    
    if (fetchedWords.length === 0) {
      toast({ 
        title: "No Words", 
        description: "This test has no words configured yet.", 
        variant: "destructive" 
      });
      return;
    }
    
    // Limit words to the configured word_count
    const limitedWords = fetchedWords.slice(0, test.word_count);
    setWords(limitedWords);
    setPhase('instructions');
  };

  const beginCountdown = () => {
    setPhase('countdown');
    setCountdown(5);
  };

  // Countdown timer
  useEffect(() => {
    if (phase !== 'countdown') return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setPhase('running');
          setCurrentWordIndex(0);
          if (selectedTest) {
            setTimeLeft(selectedTest.time_per_word_seconds);
          }
          playBeep(1000, 200);
          return 0;
        }
        playBeep(600, 100);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, playBeep, selectedTest]);

  // Word timer
  useEffect(() => {
    if (phase !== 'running' || isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Move to next word
          if (currentWordIndex < words.length - 1) {
            setCurrentWordIndex((i) => i + 1);
            playBeep(800, 150);
            return selectedTest?.time_per_word_seconds || 15;
          } else {
            // Test completed
            clearInterval(timer);
            setPhase('completed');
            playBeep(1200, 300);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, isPaused, currentWordIndex, words.length, playBeep, selectedTest]);

  const resetTest = () => {
    setPhase('select');
    setSelectedTest(null);
    setWords([]);
    setCurrentWordIndex(0);
    setTimeLeft(15);
    setIsPaused(false);
  };

  const progress = words.length > 0 ? ((currentWordIndex + 1) / words.length) * 100 : 0;

  // Instructions screen
  const renderInstructions = () => (
    <Card className="max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-2xl">Word Association Test (WAT)</CardTitle>
        <CardDescription>{selectedTest?.name}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold text-primary">{words.length}</p>
            <p className="text-sm text-muted-foreground">Words</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold text-primary">{selectedTest?.time_per_word_seconds}s</p>
            <p className="text-sm text-muted-foreground">Per Word</p>
          </div>
        </div>

        <div className="space-y-4 text-sm">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            Instructions
          </h3>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex gap-2">
              <span className="font-bold text-primary">1.</span>
              Words will flash on screen one at a time for {selectedTest?.time_per_word_seconds} seconds each.
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-primary">2.</span>
              Write your first immediate response on paper for each word.
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-primary">3.</span>
              Make a sentence using the word shown. Be spontaneous!
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-primary">4.</span>
              A sound will indicate when the next word appears.
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-primary">5.</span>
              Keep your paper and pen ready before starting.
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-amber-600" />
            <span className="text-sm font-medium">Sound Effects</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={soundEnabled ? 'text-amber-600' : 'text-muted-foreground'}
          >
            {soundEnabled ? 'Enabled' : 'Disabled'}
          </Button>
        </div>

        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={resetTest} className="flex-1">
            Back
          </Button>
          <Button onClick={beginCountdown} className="flex-1 gap-2">
            <Play className="h-4 w-4" />
            Start Test
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  // Countdown screen
  const renderCountdown = () => (
    <div className="fixed inset-0 bg-background flex items-center justify-center">
      <div className="text-center">
        <p className="text-2xl mb-4 text-muted-foreground">Get Ready!</p>
        <div className="relative w-40 h-40 mx-auto">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="8"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="8"
              strokeDasharray={440}
              strokeDashoffset={440 - (440 * countdown) / 5}
              strokeLinecap="round"
              className="transition-all duration-1000"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-6xl font-bold text-primary">
            {countdown}
          </span>
        </div>
        <p className="mt-6 text-muted-foreground">Keep your pen ready...</p>
      </div>
    </div>
  );

  // Running test screen
  const renderRunningTest = () => (
    <div className="fixed inset-0 bg-background flex flex-col">
      {/* Header */}
      <div className="p-4 border-b bg-card/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="gap-1">
              <Target className="h-3 w-3" />
              {currentWordIndex + 1} / {words.length}
            </Badge>
            <Badge variant="secondary" className="gap-1">
              <Clock className="h-3 w-3" />
              {Math.round((words.length - currentWordIndex) * (selectedTest?.time_per_word_seconds || 15) / 60)} min left
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsPaused(!isPaused)}
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="max-w-4xl mx-auto mt-2">
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-4">
        {isPaused ? (
          <div className="text-center">
            <Pause className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-2xl font-medium text-muted-foreground">Paused</p>
            <Button onClick={() => setIsPaused(false)} className="mt-4">
              Resume
            </Button>
          </div>
        ) : (
          <div className="text-center w-full max-w-3xl">
            {/* Timer circle */}
            <div className="relative w-24 h-24 mx-auto mb-8">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth="6"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  fill="none"
                  stroke={timeLeft <= 3 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                  strokeWidth="6"
                  strokeDasharray={251}
                  strokeDashoffset={251 - (251 * timeLeft) / (selectedTest?.time_per_word_seconds || 15)}
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              </svg>
              <span className={cn(
                "absolute inset-0 flex items-center justify-center text-2xl font-bold",
                timeLeft <= 3 ? "text-destructive" : "text-primary"
              )}>
                {timeLeft}
              </span>
            </div>

            {/* Word display */}
            <div className="py-8 px-4">
              <p className="text-6xl md:text-8xl font-bold tracking-wide text-foreground animate-in fade-in duration-300">
                {words[currentWordIndex]?.word}
              </p>
            </div>

            {/* Word number */}
            <p className="text-muted-foreground mt-8">
              Word {currentWordIndex + 1} of {words.length}
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t bg-card/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto flex justify-center">
          <Button variant="destructive" onClick={resetTest} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            End Test
          </Button>
        </div>
      </div>
    </div>
  );

  // Completed screen
  const renderCompleted = () => (
    <Card className="max-w-lg mx-auto text-center">
      <CardHeader>
        <div className="mx-auto w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
          <CheckCircle className="h-10 w-10 text-green-500" />
        </div>
        <CardTitle className="text-2xl">Test Completed!</CardTitle>
        <CardDescription>
          Great work completing the WAT test
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold text-primary">{words.length}</p>
            <p className="text-sm text-muted-foreground">Words Completed</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold text-primary">
              {Math.round((words.length * (selectedTest?.time_per_word_seconds || 15)) / 60)}
            </p>
            <p className="text-sm text-muted-foreground">Minutes</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <p className="text-sm text-muted-foreground">
            💡 <strong>Tip:</strong> Review your responses and analyze patterns in your thinking. 
            Look for recurring themes and emotional reactions.
          </p>
        </div>

        <Button onClick={resetTest} className="w-full gap-2">
          <RotateCcw className="h-4 w-4" />
          Take Another Test
        </Button>
      </CardContent>
    </Card>
  );

  // Test selection screen
  const renderTestSelection = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Word Association Test (WAT)
          </CardTitle>
          <CardDescription>
            Practice WAT tests as per SSB pattern. Words flash for limited time - write your responses on paper.
          </CardDescription>
        </CardHeader>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Loading available tests...
          </CardContent>
        </Card>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No Tests Available</h3>
            <p className="text-muted-foreground">
              WAT tests will appear here once created by admin.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tests.map((test) => (
            <Card
              key={test.id}
              className="cursor-pointer hover:border-primary/50 transition-colors group"
              onClick={() => startTest(test)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  {test.name}
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </CardTitle>
                {test.description && (
                  <CardDescription className="line-clamp-2">{test.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex gap-3">
                  <Badge variant="outline">{test.word_count} words</Badge>
                  <Badge variant="secondary" className="gap-1">
                    <Clock className="h-3 w-3" />
                    {test.time_per_word_seconds}s/word
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Duration: ~{Math.round((test.word_count * test.time_per_word_seconds) / 60)} minutes
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  // Render based on phase
  switch (phase) {
    case 'instructions':
      return renderInstructions();
    case 'countdown':
      return renderCountdown();
    case 'running':
      return renderRunningTest();
    case 'completed':
      return renderCompleted();
    default:
      return renderTestSelection();
  }
};

export default WATTestPlayer;
