import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Edit, Clock, FileText, Play, Settings, X, GripVertical, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface WATTest {
  id: string;
  name: string;
  description: string | null;
  word_count: number;
  time_per_word_seconds: number;
  is_active: boolean;
  created_at: string;
  words?: WATWord[];
}

interface WATWord {
  id: string;
  test_id: string;
  word: string;
  order_index: number;
}

const WATAdminManagement = () => {
  const [tests, setTests] = useState<WATTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isWordsDialogOpen, setIsWordsDialogOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<WATTest | null>(null);
  const [words, setWords] = useState<WATWord[]>([]);
  const [newWord, setNewWord] = useState('');
  const [bulkWords, setBulkWords] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    word_count: 60,
    time_per_word_seconds: 15,
  });
  
  const { toast } = useToast();

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('wat_tests')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setTests((data as WATTest[]) || []);
    } catch (error) {
      console.error('Error fetching WAT tests:', error);
      toast({
        title: "Error",
        description: "Failed to fetch WAT tests",
        variant: "destructive"
      });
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
      setWords((data as WATWord[]) || []);
    } catch (error) {
      console.error('Error fetching words:', error);
    }
  };

  const handleCreateTest = async () => {
    if (!formData.name.trim()) {
      toast({ title: "Error", description: "Please enter a test name", variant: "destructive" });
      return;
    }

    try {
      const { error } = await supabase
        .from('wat_tests')
        .insert({
          name: formData.name,
          description: formData.description || null,
          word_count: formData.word_count,
          time_per_word_seconds: formData.time_per_word_seconds,
        });

      if (error) throw error;

      toast({ title: "Success", description: "WAT test created successfully" });
      setIsCreateDialogOpen(false);
      resetForm();
      fetchTests();
    } catch (error) {
      console.error('Error creating test:', error);
      toast({ title: "Error", description: "Failed to create test", variant: "destructive" });
    }
  };

  const handleUpdateTest = async () => {
    if (!selectedTest) return;

    try {
      const { error } = await supabase
        .from('wat_tests')
        .update({
          name: formData.name,
          description: formData.description || null,
          word_count: formData.word_count,
          time_per_word_seconds: formData.time_per_word_seconds,
        })
        .eq('id', selectedTest.id);

      if (error) throw error;

      toast({ title: "Success", description: "WAT test updated successfully" });
      setIsEditDialogOpen(false);
      resetForm();
      fetchTests();
    } catch (error) {
      console.error('Error updating test:', error);
      toast({ title: "Error", description: "Failed to update test", variant: "destructive" });
    }
  };

  const handleDeleteTest = async (id: string) => {
    try {
      const { error } = await supabase
        .from('wat_tests')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Success", description: "WAT test deleted successfully" });
      fetchTests();
    } catch (error) {
      console.error('Error deleting test:', error);
      toast({ title: "Error", description: "Failed to delete test", variant: "destructive" });
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('wat_tests')
        .update({ is_active: isActive })
        .eq('id', id);

      if (error) throw error;

      toast({ title: "Success", description: `Test ${isActive ? 'activated' : 'deactivated'}` });
      fetchTests();
    } catch (error) {
      console.error('Error toggling test:', error);
    }
  };

  const handleAddWord = async () => {
    if (!selectedTest || !newWord.trim()) return;

    try {
      const { error } = await supabase
        .from('wat_words')
        .insert({
          test_id: selectedTest.id,
          word: newWord.trim().toUpperCase(),
          order_index: words.length,
        });

      if (error) throw error;

      setNewWord('');
      fetchWords(selectedTest.id);
      toast({ title: "Word added" });
    } catch (error) {
      console.error('Error adding word:', error);
    }
  };

  const handleBulkAddWords = async () => {
    if (!selectedTest || !bulkWords.trim()) return;

    const wordList = bulkWords
      .split(/[\n,]/)
      .map(w => w.trim().toUpperCase())
      .filter(w => w.length > 0);

    if (wordList.length === 0) return;

    try {
      const { error } = await supabase
        .from('wat_words')
        .insert(
          wordList.map((word, index) => ({
            test_id: selectedTest.id,
            word,
            order_index: words.length + index,
          }))
        );

      if (error) throw error;

      setBulkWords('');
      fetchWords(selectedTest.id);
      toast({ title: "Words added", description: `${wordList.length} words added successfully` });
    } catch (error) {
      console.error('Error adding words:', error);
    }
  };

  const handleDeleteWord = async (wordId: string) => {
    try {
      const { error } = await supabase
        .from('wat_words')
        .delete()
        .eq('id', wordId);

      if (error) throw error;

      if (selectedTest) fetchWords(selectedTest.id);
    } catch (error) {
      console.error('Error deleting word:', error);
    }
  };

  const handleClearAllWords = async () => {
    if (!selectedTest) return;

    try {
      const { error } = await supabase
        .from('wat_words')
        .delete()
        .eq('test_id', selectedTest.id);

      if (error) throw error;

      fetchWords(selectedTest.id);
      toast({ title: "All words cleared" });
    } catch (error) {
      console.error('Error clearing words:', error);
    }
  };

  const openEditDialog = (test: WATTest) => {
    setSelectedTest(test);
    setFormData({
      name: test.name,
      description: test.description || '',
      word_count: test.word_count,
      time_per_word_seconds: test.time_per_word_seconds,
    });
    setIsEditDialogOpen(true);
  };

  const openWordsDialog = async (test: WATTest) => {
    setSelectedTest(test);
    await fetchWords(test.id);
    setIsWordsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      word_count: 60,
      time_per_word_seconds: 15,
    });
    setSelectedTest(null);
  };

  const TestFormFields = () => (
    <div className="space-y-4">
      <div>
        <Label>Test Name</Label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., WAT Practice Set 1"
        />
      </div>
      <div>
        <Label>Description (Optional)</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Brief description of this WAT test..."
          rows={3}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Number of Words</Label>
          <Input
            type="number"
            value={formData.word_count}
            onChange={(e) => setFormData({ ...formData, word_count: parseInt(e.target.value) || 60 })}
            min={1}
            max={100}
          />
          <p className="text-xs text-muted-foreground mt-1">Standard SSB: 60 words</p>
        </div>
        <div>
          <Label>Time per Word (seconds)</Label>
          <Input
            type="number"
            value={formData.time_per_word_seconds}
            onChange={(e) => setFormData({ ...formData, time_per_word_seconds: parseInt(e.target.value) || 15 })}
            min={5}
            max={60}
          />
          <p className="text-xs text-muted-foreground mt-1">Standard SSB: 15 seconds</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                WAT Test Management
              </CardTitle>
              <CardDescription>
                Create and manage Word Association Tests for SSB preparation
              </CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create WAT Test
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New WAT Test</DialogTitle>
                  <DialogDescription>
                    Set up a new Word Association Test with custom word count and timing.
                  </DialogDescription>
                </DialogHeader>
                <TestFormFields />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateTest}>Create Test</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Tests Table */}
      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading tests...</div>
          ) : tests.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No WAT Tests Yet</h3>
              <p className="text-muted-foreground mb-4">Create your first Word Association Test to get started.</p>
              <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Create WAT Test
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Words</TableHead>
                  <TableHead>Time/Word</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tests.map((test) => (
                  <TableRow key={test.id}>
                    <TableCell className="font-medium">
                      <div>
                        <p>{test.name}</p>
                        {test.description && (
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {test.description}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{test.word_count} words</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" />
                        {test.time_per_word_seconds}s
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {Math.round((test.word_count * test.time_per_word_seconds) / 60)} min
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={test.is_active}
                        onCheckedChange={(checked) => handleToggleActive(test.id, checked)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openWordsDialog(test)}
                          className="gap-1"
                        >
                          <Settings className="h-3 w-3" />
                          Words
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEditDialog(test)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost" className="text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete WAT Test?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete "{test.name}" and all its words.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteTest(test.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Test Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit WAT Test</DialogTitle>
          </DialogHeader>
          <TestFormFields />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateTest}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Words Management Dialog */}
      <Dialog open={isWordsDialogOpen} onOpenChange={setIsWordsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Manage Words - {selectedTest?.name}</span>
              <Badge variant="outline">{words.length} / {selectedTest?.word_count} words</Badge>
            </DialogTitle>
            <DialogDescription>
              Add words one by one or bulk import. Words will be shown in order during the test.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto space-y-4">
            {/* Add single word */}
            <div className="flex gap-2">
              <Input
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Enter a word..."
                onKeyDown={(e) => e.key === 'Enter' && handleAddWord()}
              />
              <Button onClick={handleAddWord} className="gap-1">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {/* Bulk add */}
            <div className="space-y-2">
              <Label>Bulk Add Words (comma or newline separated)</Label>
              <Textarea
                value={bulkWords}
                onChange={(e) => setBulkWords(e.target.value)}
                placeholder="Leader, Success, Challenge&#10;Brave, Strong, Victory..."
                rows={3}
              />
              <Button variant="secondary" onClick={handleBulkAddWords} className="gap-1">
                <Save className="h-4 w-4" />
                Add All Words
              </Button>
            </div>

            {/* Words list */}
            <div className="border rounded-lg p-4 max-h-[300px] overflow-auto">
              {words.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No words added yet</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {words.map((word, index) => (
                    <Badge
                      key={word.id}
                      variant="secondary"
                      className="py-1.5 px-3 text-sm gap-2 group"
                    >
                      <span className="text-muted-foreground text-xs">{index + 1}.</span>
                      {word.word}
                      <button
                        onClick={() => handleDeleteWord(word.id)}
                        className="opacity-50 hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex justify-between border-t pt-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive gap-1" disabled={words.length === 0}>
                  <Trash2 className="h-4 w-4" />
                  Clear All
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear All Words?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove all {words.length} words from this test.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleClearAllWords}>Clear All</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button onClick={() => setIsWordsDialogOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WATAdminManagement;
