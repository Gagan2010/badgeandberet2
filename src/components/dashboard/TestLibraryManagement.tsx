import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Play, Clock, FileText } from "lucide-react";
import { getYouTubeThumbnail } from "@/lib/youtube";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface TestLibraryItem {
  id: string;
  category_id: string;
  title: string;
  description: string | null;
  difficulty_level: 'easy' | 'medium' | 'hard';
  video_url: string | null;
  text_content: string | null;
  duration_minutes: number;
  instructions: string | null;
  is_active: boolean;
  order_index: number;
}

interface TestCategory {
  id: string;
  name: string;
  category: string;
}

// Define the order of category tabs - using actual category values from database
const CATEGORY_TAB_ORDER = ['psychology', 'planning', 'ppdt', 'srt'];

export const TestLibraryManagement = () => {
  const { toast } = useToast();
  const [testLibrary, setTestLibrary] = useState<TestLibraryItem[]>([]);
  const [categories, setCategories] = useState<TestCategory[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<TestLibraryItem | null>(null);
  const [activeTab, setActiveTab] = useState<string>('');
  const [videoUrl, setVideoUrl] = useState('');
  const [textContent, setTextContent] = useState('');
  const [numberOfSituations, setNumberOfSituations] = useState<number>(1);
  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    description: '',
    difficulty_level: 'medium' as 'easy' | 'medium' | 'hard',
    video_url: '',
    text_content: '',
    duration_minutes: 60,
    instructions: '',
    is_active: true,
    order_index: 0,
  });

  // Check if current tab is SRT (category is 'planning' or 'srt', or name is 'SRT')
  const isSRTCategory = () => {
    const category = sortedCategories.find(c => c.id === activeTab);
    return category?.category.toLowerCase() === 'planning' || 
           category?.category.toLowerCase() === 'srt' || 
           category?.name.toLowerCase() === 'srt';
  };

  // Filter to only show specific categories for the tabs
  const tabCategories = categories.filter(cat => 
    ['psychology', 'planning', 'ppdt', 'srt'].includes(cat.category.toLowerCase())
  );

  // Sort categories based on predefined order
  const sortedCategories = [...tabCategories].sort((a, b) => {
    const aIndex = CATEGORY_TAB_ORDER.indexOf(a.category.toLowerCase());
    const bIndex = CATEGORY_TAB_ORDER.indexOf(b.category.toLowerCase());
    if (aIndex === -1 && bIndex === -1) return 0;
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  // Set active tab to first category when categories load
  useEffect(() => {
    if (sortedCategories.length > 0 && !activeTab) {
      setActiveTab(sortedCategories[0].id);
    }
  }, [sortedCategories, activeTab]);

  // Filter tests by selected category
  const getTestsByCategory = (categoryId: string) => {
    return testLibrary.filter(test => test.category_id === categoryId);
  };

  useEffect(() => {
    fetchCategories();
    fetchTestLibrary();
  }, []);

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('test_categories')
      .select('id, name, category')
      .eq('is_active', true);
    
    if (!error && data) {
      setCategories(data);
    }
  };

  const fetchTestLibrary = async () => {
    const { data, error } = await supabase
      .from('test_library')
      .select('*')
      .order('category_id')
      .order('order_index');
    
    if (!error && data) {
      setTestLibrary(data as TestLibraryItem[]);
    }
  };

  const handleQuickAdd = async () => {
    const isSRT = isSRTCategory();
    
    if (isSRT) {
      if (!textContent.trim()) {
        toast({
          title: "Error",
          description: "Please enter the situation text",
          variant: "destructive",
        });
        return;
      }
    } else {
      if (!videoUrl.trim()) {
        toast({
          title: "Error",
          description: "Please enter a YouTube URL",
          variant: "destructive",
        });
        return;
      }
    }

    // Get current category from active tab
    const currentCategory = sortedCategories.find(c => c.id === activeTab);
    if (!currentCategory) {
      toast({
        title: "Error",
        description: "Please select a category tab first",
        variant: "destructive",
      });
      return;
    }

    // Get count for auto-naming
    const existingTests = getTestsByCategory(activeTab);
    const testNumber = existingTests.length + 1;
    const autoTitle = `${currentCategory.name} Test ${testNumber}`;

    // Calculate duration: 30 seconds per situation, convert to minutes (round up)
    const srtDurationMinutes = Math.ceil((numberOfSituations * 30) / 60);

    const newTest = {
      category_id: activeTab,
      title: autoTitle,
      video_url: isSRT ? null : videoUrl.trim(),
      text_content: isSRT ? textContent.trim() : null,
      difficulty_level: 'medium' as const,
      duration_minutes: isSRT ? srtDurationMinutes : 60,
      is_active: true,
      order_index: testNumber,
    };

    const { error } = await supabase
      .from('test_library')
      .insert([newTest]);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: `${autoTitle} added successfully`,
      });
      setVideoUrl('');
      setTextContent('');
      setNumberOfSituations(1);
      setIsDialogOpen(false);
      fetchTestLibrary();
    }
  };

  const handleSubmit = async () => {
    if (!formData.category_id || !formData.title || !formData.video_url) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from('test_library')
      .update(formData)
      .eq('id', selectedTest!.id);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: "Test updated successfully",
      });
      setIsDialogOpen(false);
      resetForm();
      fetchTestLibrary();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('test_library')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: "Test deleted successfully",
      });
      fetchTestLibrary();
    }
  };

  const openEditDialog = (test: TestLibraryItem) => {
    setSelectedTest(test);
    setFormData({
      category_id: test.category_id,
      title: test.title,
      description: test.description || '',
      difficulty_level: test.difficulty_level,
      video_url: test.video_url || '',
      text_content: test.text_content || '',
      duration_minutes: test.duration_minutes,
      instructions: test.instructions || '',
      is_active: test.is_active,
      order_index: test.order_index,
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setSelectedTest(null);
    setVideoUrl('');
    setNumberOfSituations(1);
    setTextContent('');
    setFormData({
      category_id: '',
      title: '',
      description: '',
      difficulty_level: 'medium',
      video_url: '',
      text_content: '',
      duration_minutes: 60,
      instructions: '',
      is_active: true,
      order_index: 0,
    });
  };

  const openAddDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'easy': return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'medium': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'hard': return 'bg-red-500/10 text-red-700 dark:text-red-400';
      default: return '';
    }
  };

  const renderTestCard = (test: TestLibraryItem) => {
    const category = categories.find(c => c.id === test.category_id);
    const thumbnail = test.video_url ? getYouTubeThumbnail(test.video_url) : null;
    const isSRTTest = category?.category.toLowerCase() === 'planning' || category?.name.toLowerCase() === 'srt';
    
    return (
      <Card key={test.id}>
        <CardContent className="p-4">
          <div className="flex gap-4">
            {/* Thumbnail or Text Icon */}
            <div className="flex-shrink-0">
              {isSRTTest ? (
                <div className="w-32 h-20 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <FileText className="h-8 w-8 text-primary" />
                </div>
              ) : thumbnail ? (
                <div className="w-32 h-20 rounded-lg overflow-hidden bg-secondary relative group">
                  <img 
                    src={thumbnail} 
                    alt={test.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="h-8 w-8 text-white" fill="white" />
                  </div>
                </div>
              ) : (
                <div className="w-32 h-20 rounded-lg bg-secondary flex items-center justify-center">
                  <Play className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg">{test.title}</h3>
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="outline">{category?.name}</Badge>
                    <Badge className={getDifficultyColor(test.difficulty_level)}>
                      {test.difficulty_level}
                    </Badge>
                    <Badge variant={test.is_active ? "default" : "secondary"}>
                      {test.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(test)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(test.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{test.description}</p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {test.duration_minutes} mins
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Test Library Management</h2>
          <p className="text-sm text-muted-foreground">Manage individual tests within categories</p>
        </div>
        <Button size="sm" onClick={openAddDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Add Test
        </Button>
      </div>

      {sortedCategories.length > 0 && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="h-8 p-0.5 gap-0.5">
            {sortedCategories.map((category) => (
              <TabsTrigger 
                key={category.id} 
                value={category.id}
                className="text-xs px-3 py-1 h-7"
              >
                {category.name}
                <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px]">
                  {getTestsByCategory(category.id).length}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {sortedCategories.map((category) => (
            <TabsContent key={category.id} value={category.id} className="mt-4">
              <div className="grid gap-3">
                {getTestsByCategory(category.id).length > 0 ? (
                  getTestsByCategory(category.id).map(renderTestCard)
                ) : (
                  <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                      <p>No tests in this category yet.</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-2"
                        onClick={openAddDialog}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Test
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {/* Quick Add Dialog - Simple YouTube URL only */}
      <Dialog open={isDialogOpen && !selectedTest} onOpenChange={(open) => { if (!open) { setIsDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add {sortedCategories.find(c => c.id === activeTab)?.name} Test
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {isSRTCategory() ? (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Number of Situations</label>
                  <Input
                    type="number"
                    min={1}
                    value={numberOfSituations}
                    onChange={(e) => setNumberOfSituations(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-32"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Time required: <span className="font-semibold text-primary">{numberOfSituations * 30} seconds ({Math.ceil((numberOfSituations * 30) / 60)} min)</span>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Situation Text</label>
                  <Textarea
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder="Enter the situation scenarios that students will react to..."
                    className="min-h-[150px]"
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Test will be auto-named as "{sortedCategories.find(c => c.id === activeTab)?.name} Test {getTestsByCategory(activeTab).length + 1}"
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <label className="text-sm font-medium">YouTube Video URL</label>
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  autoFocus
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Test will be auto-named as "{sortedCategories.find(c => c.id === activeTab)?.name} Test {getTestsByCategory(activeTab).length + 1}"
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button onClick={handleQuickAdd}>
              Add Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog - Full form for editing */}
      <Dialog open={isDialogOpen && !!selectedTest} onOpenChange={(open) => { if (!open) { setIsDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Test</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Category</label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData({ ...formData, category_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Test Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., SSB Interview Preparation - Set 1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">YouTube Video URL</label>
              <Input
                value={formData.video_url}
                onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>

            <div>
              <label className="text-sm font-medium">Difficulty Level</label>
              <Select
                value={formData.difficulty_level}
                onValueChange={(value: 'easy' | 'medium' | 'hard') => setFormData({ ...formData, difficulty_level: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              />
              <label htmlFor="is_active" className="text-sm font-medium">Active</label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              Update Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
