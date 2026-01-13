import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Image, FileText, MessageSquare, Trash2, Edit, Eye, Clock, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface TestItem {
  id: string;
  title: string;
  content: string;
  image_url?: string;
  duration_seconds: number;
  difficulty_level: string;
  order_index: number;
  is_active: boolean;
  created_at: string;
}

interface TestCategory {
  id: string;
  name: string;
  type: 'tat' | 'wat' | 'srt';
  description: string;
  items: TestItem[];
}

const CreateTestsManagement = () => {
  const [activeTab, setActiveTab] = useState<'tat' | 'wat' | 'srt'>('tat');
  const [tatItems, setTatItems] = useState<any[]>([]);
  const [watItems, setWatItems] = useState<any[]>([]);
  const [srtItems, setSrtItems] = useState<any[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    image_url: '',
    duration_seconds: 30,
    difficulty_level: 'medium',
    order_index: 0
  });
  
  const { toast } = useToast();

  useEffect(() => {
    fetchTestItems();
  }, []);

  const fetchTestItems = async () => {
    try {
      // Fetch TAT items (Thematic Apperception Test - image-based)
      const { data: tatData } = await supabase
        .from('test_library')
        .select('*, test_categories!inner(*)')
        .eq('test_categories.category', 'psychology')
        .ilike('title', '%TAT%')
        .order('order_index');
      setTatItems(tatData || []);

      // Fetch WAT items (Word Association Test)
      const { data: watData } = await supabase
        .from('test_library')
        .select('*, test_categories!inner(*)')
        .eq('test_categories.category', 'psychology')
        .ilike('title', '%WAT%')
        .order('order_index');
      setWatItems(watData || []);

      // Fetch SRT items (Situation Reaction Test)
      const { data: srtData } = await supabase
        .from('test_library')
        .select('*, test_categories!inner(*)')
        .eq('test_categories.category', 'srt')
        .order('order_index');
      setSrtItems(srtData || []);
    } catch (error) {
      console.error('Error fetching test items:', error);
    }
  };

  const getCategoryIdForType = async (type: 'tat' | 'wat' | 'srt') => {
    const categoryType = type === 'srt' ? 'srt' : 'psychology';
    const { data } = await supabase
      .from('test_categories')
      .select('id')
      .eq('category', categoryType)
      .eq('is_active', true)
      .limit(1)
      .single();
    return data?.id;
  };

  const handleAddItem = async () => {
    try {
      const categoryId = await getCategoryIdForType(activeTab);
      if (!categoryId) {
        toast({
          title: "Error",
          description: `No active ${activeTab.toUpperCase()} category found. Please create one first.`,
          variant: "destructive"
        });
        return;
      }

      const prefix = activeTab.toUpperCase();
      const currentItems = activeTab === 'tat' ? tatItems : activeTab === 'wat' ? watItems : srtItems;
      const nextIndex = currentItems.length + 1;

      const { error } = await supabase
        .from('test_library')
        .insert({
          category_id: categoryId,
          title: formData.title || `${prefix} Item ${nextIndex}`,
          description: formData.content,
          video_url: activeTab === 'tat' ? formData.image_url : null,
          text_content: activeTab !== 'tat' ? formData.content : null,
          duration_minutes: Math.ceil(formData.duration_seconds / 60),
          difficulty_level: formData.difficulty_level,
          order_index: formData.order_index || nextIndex,
          is_active: true
        });

      if (error) throw error;

      toast({
        title: "Item added",
        description: `${prefix} item has been added successfully`,
      });

      resetForm();
      setIsDialogOpen(false);
      fetchTestItems();
    } catch (error) {
      console.error('Error adding item:', error);
      toast({
        title: "Error",
        description: "Failed to add test item",
        variant: "destructive"
      });
    }
  };

  const handleUpdateItem = async () => {
    if (!editingItem) return;

    try {
      const { error } = await supabase
        .from('test_library')
        .update({
          title: formData.title,
          description: formData.content,
          video_url: activeTab === 'tat' ? formData.image_url : null,
          text_content: activeTab !== 'tat' ? formData.content : null,
          duration_minutes: Math.ceil(formData.duration_seconds / 60),
          difficulty_level: formData.difficulty_level,
          order_index: formData.order_index
        })
        .eq('id', editingItem.id);

      if (error) throw error;

      toast({
        title: "Item updated",
        description: "Test item has been updated successfully",
      });

      resetForm();
      setIsDialogOpen(false);
      setEditingItem(null);
      fetchTestItems();
    } catch (error) {
      console.error('Error updating item:', error);
      toast({
        title: "Error",
        description: "Failed to update test item",
        variant: "destructive"
      });
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from('test_library')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Item deleted",
        description: "Test item has been deleted successfully",
      });

      fetchTestItems();
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({
        title: "Error",
        description: "Failed to delete test item",
        variant: "destructive"
      });
    }
  };

  const openEditDialog = (item: any) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      content: item.description || item.text_content || '',
      image_url: item.video_url || '',
      duration_seconds: (item.duration_minutes || 1) * 60,
      difficulty_level: item.difficulty_level || 'medium',
      order_index: item.order_index || 0
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      image_url: '',
      duration_seconds: 30,
      difficulty_level: 'medium',
      order_index: 0
    });
    setEditingItem(null);
  };

  const openAddDialog = () => {
    resetForm();
    const currentItems = activeTab === 'tat' ? tatItems : activeTab === 'wat' ? watItems : srtItems;
    setFormData(prev => ({
      ...prev,
      order_index: currentItems.length + 1
    }));
    setIsDialogOpen(true);
  };

  const renderTATForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="TAT Image 1"
        />
      </div>
      <div>
        <Label>Image URL</Label>
        <Input
          value={formData.image_url}
          onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
          placeholder="https://example.com/image.jpg"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Upload image to storage and paste URL here
        </p>
      </div>
      <div>
        <Label>Description / Instructions</Label>
        <Textarea
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="Describe what the candidate should do..."
          rows={3}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Duration (seconds)</Label>
          <Input
            type="number"
            value={formData.duration_seconds}
            onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <Label>Order Index</Label>
          <Input
            type="number"
            value={formData.order_index}
            onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) })}
          />
        </div>
      </div>
      <div>
        <Label>Difficulty</Label>
        <Select
          value={formData.difficulty_level}
          onValueChange={(value) => setFormData({ ...formData, difficulty_level: value })}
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
    </div>
  );

  const renderWATForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="WAT Word Set 1"
        />
      </div>
      <div>
        <Label>Words (one per line or comma-separated)</Label>
        <Textarea
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="Leader&#10;Challenge&#10;Success&#10;..."
          rows={6}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Enter each word on a new line. These will be shown one at a time.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Time per word (seconds)</Label>
          <Input
            type="number"
            value={formData.duration_seconds}
            onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <Label>Order Index</Label>
          <Input
            type="number"
            value={formData.order_index}
            onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) })}
          />
        </div>
      </div>
      <div>
        <Label>Difficulty</Label>
        <Select
          value={formData.difficulty_level}
          onValueChange={(value) => setFormData({ ...formData, difficulty_level: value })}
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
    </div>
  );

  const renderSRTForm = () => (
    <div className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="SRT Situation 1"
        />
      </div>
      <div>
        <Label>Situation Description</Label>
        <Textarea
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          placeholder="You are leading a team when suddenly..."
          rows={5}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Write the complete situation that candidates will respond to.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Response time (seconds)</Label>
          <Input
            type="number"
            value={formData.duration_seconds}
            onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <Label>Order Index</Label>
          <Input
            type="number"
            value={formData.order_index}
            onChange={(e) => setFormData({ ...formData, order_index: parseInt(e.target.value) })}
          />
        </div>
      </div>
      <div>
        <Label>Difficulty</Label>
        <Select
          value={formData.difficulty_level}
          onValueChange={(value) => setFormData({ ...formData, difficulty_level: value })}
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
    </div>
  );

  const renderItemsTable = (items: any[], type: 'tat' | 'wat' | 'srt') => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          <TableHead>Title</TableHead>
          <TableHead>{type === 'tat' ? 'Image' : 'Content'}</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Difficulty</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
              <div className="flex flex-col items-center gap-2">
                {type === 'tat' ? <Image className="h-8 w-8 opacity-50" /> : 
                 type === 'wat' ? <MessageSquare className="h-8 w-8 opacity-50" /> :
                 <FileText className="h-8 w-8 opacity-50" />}
                <p>No {type.toUpperCase()} items yet. Click "Add Item" to create one.</p>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          items.map((item, index) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.order_index || index + 1}</TableCell>
              <TableCell>{item.title}</TableCell>
              <TableCell className="max-w-[200px] truncate">
                {type === 'tat' ? (
                  item.video_url ? (
                    <a href={item.video_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-sm">
                      View Image
                    </a>
                  ) : '—'
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {(item.text_content || item.description || '').substring(0, 50)}...
                  </span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="gap-1">
                  <Clock className="h-3 w-3" />
                  {item.duration_minutes || 1}m
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={
                  item.difficulty_level === 'easy' ? 'secondary' :
                  item.difficulty_level === 'hard' ? 'destructive' : 'default'
                }>
                  {item.difficulty_level}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => openEditDialog(item)}>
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
                        <AlertDialogTitle>Delete Item</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{item.title}"? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteItem(item.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  const getTabInfo = (type: 'tat' | 'wat' | 'srt') => {
    switch (type) {
      case 'tat':
        return {
          title: 'Thematic Apperception Test (TAT)',
          description: 'Upload images that candidates will view and write stories about.',
          icon: Image,
          items: tatItems
        };
      case 'wat':
        return {
          title: 'Word Association Test (WAT)',
          description: 'Add words that candidates will respond to with the first thought that comes to mind.',
          icon: MessageSquare,
          items: watItems
        };
      case 'srt':
        return {
          title: 'Situation Reaction Test (SRT)',
          description: 'Create situations that candidates will read and provide their reactions to.',
          icon: FileText,
          items: srtItems
        };
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Create Tests
          </CardTitle>
          <CardDescription>
            Create and manage TAT, WAT, and SRT test materials for psychological assessment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'tat' | 'wat' | 'srt')}>
            <div className="flex items-center justify-between mb-4">
              <TabsList>
                <TabsTrigger value="tat" className="gap-2">
                  <Image className="h-4 w-4" />
                  TAT
                  <Badge variant="secondary" className="ml-1">{tatItems.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="wat" className="gap-2">
                  <MessageSquare className="h-4 w-4" />
                  WAT
                  <Badge variant="secondary" className="ml-1">{watItems.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="srt" className="gap-2">
                  <FileText className="h-4 w-4" />
                  SRT
                  <Badge variant="secondary" className="ml-1">{srtItems.length}</Badge>
                </TabsTrigger>
              </TabsList>

              <Button onClick={openAddDialog} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </div>

            {(['tat', 'wat', 'srt'] as const).map((type) => {
              const info = getTabInfo(type);
              return (
                <TabsContent key={type} value={type}>
                  <div className="mb-4 p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <info.icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{info.title}</h3>
                        <p className="text-sm text-muted-foreground">{info.description}</p>
                      </div>
                    </div>
                  </div>
                  {renderItemsTable(info.items, type)}
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? `Edit ${activeTab.toUpperCase()} Item` : `Add ${activeTab.toUpperCase()} Item`}
            </DialogTitle>
          </DialogHeader>
          
          {activeTab === 'tat' && renderTATForm()}
          {activeTab === 'wat' && renderWATForm()}
          {activeTab === 'srt' && renderSRTForm()}

          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={editingItem ? handleUpdateItem : handleAddItem}>
              {editingItem ? 'Update' : 'Add'} Item
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateTestsManagement;
