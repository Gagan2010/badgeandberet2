import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Plus, MessageCircle, User, Clock, ChevronUp, ChevronDown, Reply, Trash2, MoreVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

interface Post {
  id: string;
  title: string;
  description: string;
  tags: string[] | null;
  created_at: string;
  user_id: string;
  reply_count: number;
  vote_score: number;
  profiles?: {
    full_name: string;
    avatar_url: string;
    role: string;
  };
  replies?: Reply[];
  user_vote?: number;
}

interface Reply {
  id: string;
  content: string;
  attachment_url: string | null;
  created_at: string;
  user_id: string;
  parent_reply_id: string | null;
  vote_score: number;
  profiles?: {
    full_name: string;
    avatar_url: string;
    role: string;
  };
  user_vote?: number;
  nested_replies?: Reply[];
}

const Community = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [newPost, setNewPost] = useState({ title: "", description: "", tags: "" });
  const [newReply, setNewReply] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isPostDetailOpen, setIsPostDetailOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user, userFullName, userRole } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      // First get posts
      const { data: postsData, error: postsError } = await supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false });

      if (postsError) throw postsError;

      // Then get user profiles and votes for each post
      const postsWithProfiles = await Promise.all(
        (postsData || []).map(async (post) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name, avatar_url, role")
            .eq("user_id", post.user_id)
            .single();

          // Get user's vote on this post
          const { data: voteData } = await supabase
            .from("votes")
            .select("vote_type")
            .eq("post_id", post.id)
            .eq("user_id", user?.id)
            .single();

          return {
            ...post,
            profiles: profileData,
            user_vote: voteData?.vote_type || null
          };
        })
      );

      setPosts(postsWithProfiles);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load posts",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchReplies = async (postId: string) => {
    try {
      // First get replies
      const { data: repliesData, error: repliesError } = await supabase
        .from("replies")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

      if (repliesError) throw repliesError;

      // Then get user profiles and votes for each reply
      const repliesWithProfiles = await Promise.all(
        (repliesData || []).map(async (reply) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name, avatar_url, role")
            .eq("user_id", reply.user_id)
            .single();

          // Get user's vote on this reply
          const { data: voteData } = await supabase
            .from("votes")
            .select("vote_type")
            .eq("reply_id", reply.id)
            .eq("user_id", user?.id)
            .single();

          return {
            ...reply,
            profiles: profileData,
            user_vote: voteData?.vote_type || null
          };
        })
      );

      // Organize replies into nested structure
      const topLevelReplies = repliesWithProfiles.filter(reply => !reply.parent_reply_id);
      const nestedReplies = topLevelReplies.map(reply => ({
        ...reply,
        nested_replies: repliesWithProfiles.filter(r => r.parent_reply_id === reply.id)
      }));

      setReplies(nestedReplies);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load replies",
        variant: "destructive",
      });
    }
  };

  const createPost = async () => {
    if (!user || !newPost.title.trim() || !newPost.description.trim()) return;

    try {
      const tagsArray = newPost.tags
        ? newPost.tags.split(",").map(tag => tag.trim()).filter(tag => tag)
        : null;

      const { error } = await supabase
        .from("posts")
        .insert({
          user_id: user.id,
          title: newPost.title.trim(),
          description: newPost.description.trim(),
          tags: tagsArray,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Post created successfully",
      });

      setNewPost({ title: "", description: "", tags: "" });
      setIsCreatePostOpen(false);
      fetchPosts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to create post",
        variant: "destructive",
      });
    }
  };

  const createReply = async () => {
    if (!user || !selectedPost || !newReply.trim()) return;

    try {
      const { data: reply, error } = await supabase
        .from("replies")
        .insert({
          post_id: selectedPost.id,
          user_id: user.id,
          content: newReply.trim(),
          parent_reply_id: replyingTo,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Success",
        description: "Reply posted successfully",
      });

      // Send email notifications asynchronously
      if (reply) {
        // Notify post author
        supabase.functions.invoke('send-community-notification', {
          body: {
            user_id: selectedPost.user_id,
            post_id: selectedPost.id,
            reply_id: reply.id,
            type: 'post_reply'
          }
        }).catch(console.error); // Don't block UI if email fails

        // If replying to a specific comment, notify that user too
        if (replyingTo) {
          const parentReply = replies.find(r => r.id === replyingTo || r.nested_replies?.some(nr => nr.id === replyingTo));
          const parentUserId = parentReply?.user_id || parentReply?.nested_replies?.find(nr => nr.id === replyingTo)?.user_id;
          
          if (parentUserId) {
            supabase.functions.invoke('send-community-notification', {
              body: {
                user_id: parentUserId,
                post_id: selectedPost.id,
                reply_id: reply.id,
                type: 'nested_reply'
              }
            }).catch(console.error); // Don't block UI if email fails
          }
        }
      }

      setNewReply("");
      setReplyingTo(null);
      fetchReplies(selectedPost.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to post reply",
        variant: "destructive",
      });
    }
  };

  const handleVote = async (type: 'post' | 'reply', id: string, voteType: number) => {
    if (!user) return;

    try {
      const table = type === 'post' ? 'post_id' : 'reply_id';
      const existingVote = type === 'post' 
        ? posts.find(p => p.id === id)?.user_vote 
        : replies.find(r => r.id === id)?.user_vote;

      if (existingVote === voteType) {
        // Remove vote
        await supabase
          .from("votes")
          .delete()
          .eq("user_id", user.id)
          .eq(table, id);
      } else {
        // Insert or update vote
        await supabase
          .from("votes")
          .upsert({
            user_id: user.id,
            [table]: id,
            vote_type: voteType,
          });
      }

      // Refresh data
      if (type === 'post') {
        fetchPosts();
      } else {
        fetchReplies(selectedPost!.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to vote",
        variant: "destructive",
      });
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Post deleted successfully",
      });

      fetchPosts();
      setIsPostDetailOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete post",
        variant: "destructive",
      });
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!user || !selectedPost) return;

    try {
      console.log('Attempting to delete reply:', replyId, 'User ID:', user.id, 'User Role:', userRole);
      
      const { error } = await supabase
        .from("replies")
        .delete()
        .eq("id", replyId);

      if (error) {
        console.error('Delete reply error:', error);
        throw error;
      }

      console.log('Reply deleted successfully');

      toast({
        title: "Success",
        description: "Reply deleted successfully",
      });

      fetchReplies(selectedPost.id);
    } catch (error: any) {
      console.error('Failed to delete reply:', error);
      toast({
        title: "Error",
        description: "Failed to delete reply: " + error.message,
        variant: "destructive",
      });
    }
  };

  const canDeletePost = (post: Post) => {
    return userRole === 'admin' || post.user_id === user?.id;
  };

  const canDeleteReply = (reply: Reply) => {
    const canDelete = userRole === 'admin' || reply.user_id === user?.id;
    console.log('Can delete reply check:', {
      replyId: reply.id,
      replyUserId: reply.user_id,
      currentUserId: user?.id,
      userRole,
      canDelete
    });
    return canDelete;
  };

  const openPostDetail = (post: Post) => {
    setSelectedPost(post);
    setIsPostDetailOpen(true);
    fetchReplies(post.id);
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "teacher":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      default:
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Loading community posts...</p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['candidate', 'teacher', 'admin']}>
      <DashboardLayout role={(userRole as "candidate" | "teacher" | "admin") || 'candidate'} userName={userFullName || user?.email || "User"}>
        <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Community</h1>
          <p className="text-muted-foreground">Ask questions, share knowledge, and help each other</p>
        </div>
        
        <Dialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Post</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  placeholder="Enter post title..."
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newPost.description}
                  onChange={(e) => setNewPost({ ...newPost, description: e.target.value })}
                  placeholder="Describe your question or topic..."
                  rows={4}
                />
              </div>
              <div>
                <Label htmlFor="tags">Tags (optional)</Label>
                <Input
                  id="tags"
                  value={newPost.tags}
                  onChange={(e) => setNewPost({ ...newPost, tags: e.target.value })}
                  placeholder="Enter tags separated by commas (e.g., SSB, interview, tips)"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCreatePostOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={createPost}>Create Post</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {posts.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <MessageCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
              <p className="text-muted-foreground mb-4">
                Be the first to ask a question or share knowledge with the community!
              </p>
              <Button onClick={() => setIsCreatePostOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Post
              </Button>
            </CardContent>
          </Card>
        ) : (
          posts.map((post) => (
            <Card key={post.id} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader onClick={() => openPostDetail(post)}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <CardTitle className="text-lg">{post.title}</CardTitle>
                      {canDeletePost(post) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => e.stopPropagation()}
                              className="h-8 w-8 p-0"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete Post
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Post</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete this post? This action cannot be undone and will also delete all replies to this post.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeletePost(post.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                    <p className="text-muted-foreground line-clamp-2">{post.description}</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={post.profiles?.avatar_url} />
                        <AvatarFallback>
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{post.profiles?.full_name || "Anonymous"}</p>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary" className={getRoleBadgeColor(post.profiles?.role || "candidate")}>
                            {post.profiles?.role || "candidate"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      {/* Vote buttons */}
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVote('post', post.id, 1);
                          }}
                          className={post.user_vote === 1 ? "text-green-600" : ""}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <span className="text-sm font-medium">{post.vote_score}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleVote('post', post.id, -1);
                          }}
                          className={post.user_vote === -1 ? "text-red-600" : ""}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      {/* Reply count */}
                      <div className="flex items-center space-x-1 text-muted-foreground">
                        <MessageCircle className="h-4 w-4" />
                        <span className="text-sm">{post.reply_count}</span>
                      </div>
                    </div>
                  </div>
                  
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {post.tags.slice(0, 3).map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {post.tags.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{post.tags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
            </Card>
          ))
        )}
      </div>

      {/* Post Detail Dialog */}
      <Dialog open={isPostDetailOpen} onOpenChange={setIsPostDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          {selectedPost && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <DialogTitle className="text-xl">{selectedPost.title}</DialogTitle>
                    {canDeletePost(selectedPost) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Post
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Post</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this post? This action cannot be undone and will also delete all replies to this post.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeletePost(selectedPost.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </DialogHeader>
              
              <div className="space-y-6">
                {/* Original Post */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={selectedPost.profiles?.avatar_url} />
                      <AvatarFallback>
                        <User className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{selectedPost.profiles?.full_name || "Anonymous"}</p>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" className={getRoleBadgeColor(selectedPost.profiles?.role || "candidate")}>
                          {selectedPost.profiles?.role || "candidate"}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(selectedPost.created_at), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="whitespace-pre-wrap">{selectedPost.description}</p>
                    {selectedPost.tags && selectedPost.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {selectedPost.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Replies Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">
                    Replies ({replies.length})
                  </h3>
                  
                  {/* Reply Form */}
                  <div className="space-y-3">
                    {replyingTo && (
                      <div className="text-sm text-muted-foreground">
                        Replying to a comment...{" "}
                        <Button variant="ghost" size="sm" onClick={() => setReplyingTo(null)}>
                          Cancel
                        </Button>
                      </div>
                    )}
                    <Textarea
                      value={newReply}
                      onChange={(e) => setNewReply(e.target.value)}
                      placeholder={replyingTo ? "Write your reply to this comment..." : "Write your reply..."}
                      rows={3}
                    />
                    <div className="flex justify-end">
                      <Button onClick={createReply} disabled={!newReply.trim()}>
                        Post Reply
                      </Button>
                    </div>
                  </div>

                  {/* Replies List */}
                  <div className="space-y-4">
                    {replies.map((reply) => (
                      <div key={reply.id} className="space-y-3">
                        <div className="border-l-2 border-muted pl-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={reply.profiles?.avatar_url} />
                                <AvatarFallback>
                                  <User className="h-4 w-4" />
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium">{reply.profiles?.full_name || "Anonymous"}</p>
                                <div className="flex items-center space-x-2">
                                  <Badge variant="secondary" className={getRoleBadgeColor(reply.profiles?.role || "candidate")}>
                                    {reply.profiles?.role || "candidate"}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDistanceToNow(new Date(reply.created_at), { addSuffix: true })}
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {/* Vote buttons for reply */}
                              <div className="flex items-center space-x-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleVote('reply', reply.id, 1)}
                                  className={reply.user_vote === 1 ? "text-green-600" : ""}
                                >
                                  <ChevronUp className="h-3 w-3" />
                                </Button>
                                <span className="text-xs">{reply.vote_score}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleVote('reply', reply.id, -1)}
                                  className={reply.user_vote === -1 ? "text-red-600" : ""}
                                >
                                  <ChevronDown className="h-3 w-3" />
                                </Button>
                              </div>
                              
                              {/* Reply to reply button */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setReplyingTo(reply.id)}
                              >
                                <Reply className="h-3 w-3 mr-1" />
                                Reply
                              </Button>
                              
                              {/* Delete button */}
                              {canDeleteReply(reply) && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Reply</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete this reply? This action cannot be undone and will also delete all nested replies.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeleteReply(reply.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{reply.content}</p>
                        </div>
                        
                        {/* Nested replies */}
                        {reply.nested_replies && reply.nested_replies.length > 0 && (
                          <div className="ml-8 space-y-3">
                            {reply.nested_replies.map((nestedReply) => (
                              <div key={nestedReply.id} className="border-l-2 border-muted/50 pl-4 space-y-2">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <Avatar className="h-6 w-6">
                                      <AvatarImage src={nestedReply.profiles?.avatar_url} />
                                      <AvatarFallback>
                                        <User className="h-3 w-3" />
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <p className="text-xs font-medium">{nestedReply.profiles?.full_name || "Anonymous"}</p>
                                      <div className="flex items-center space-x-1">
                                        <Badge variant="secondary" className={`text-xs ${getRoleBadgeColor(nestedReply.profiles?.role || "candidate")}`}>
                                          {nestedReply.profiles?.role || "candidate"}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">
                                          {formatDistanceToNow(new Date(nestedReply.created_at), { addSuffix: true })}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center space-x-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleVote('reply', nestedReply.id, 1)}
                                      className={nestedReply.user_vote === 1 ? "text-green-600" : ""}
                                    >
                                      <ChevronUp className="h-3 w-3" />
                                    </Button>
                                    <span className="text-xs">{nestedReply.vote_score}</span>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleVote('reply', nestedReply.id, -1)}
                                      className={nestedReply.user_vote === -1 ? "text-red-600" : ""}
                                    >
                                      <ChevronDown className="h-3 w-3" />
                                    </Button>
                                    {canDeleteReply(nestedReply) && (
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive ml-2">
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>Delete Reply</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              Are you sure you want to delete this reply? This action cannot be undone.
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                              onClick={() => handleDeleteReply(nestedReply.id)}
                                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            >
                                              Delete
                                            </AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs whitespace-pre-wrap">{nestedReply.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    
                    {replies.length === 0 && (
                      <p className="text-center text-muted-foreground py-8">
                        No replies yet. Be the first to reply!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
        </Dialog>
      </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
};

export default Community;