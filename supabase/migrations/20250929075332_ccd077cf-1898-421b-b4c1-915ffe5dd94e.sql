-- Allow users to delete their own posts and admins to delete any post
CREATE POLICY "Users can delete their own posts" 
ON public.posts 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can delete any post" 
ON public.posts 
FOR DELETE 
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Allow users to delete their own replies and admins to delete any reply
CREATE POLICY "Users can delete their own replies" 
ON public.replies 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can delete any reply" 
ON public.replies 
FOR DELETE 
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Function to handle cleanup when a post is deleted
CREATE OR REPLACE FUNCTION public.cleanup_post_deletion()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete all replies associated with the post
  DELETE FROM replies WHERE post_id = OLD.id;
  
  -- Delete all votes associated with the post
  DELETE FROM votes WHERE post_id = OLD.id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to handle cleanup when a reply is deleted
CREATE OR REPLACE FUNCTION public.cleanup_reply_deletion()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete all nested replies (replies to this reply)
  DELETE FROM replies WHERE parent_reply_id = OLD.id;
  
  -- Delete all votes associated with the reply
  DELETE FROM votes WHERE reply_id = OLD.id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create triggers for cleanup
CREATE TRIGGER cleanup_post_deletion_trigger
  BEFORE DELETE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_post_deletion();

CREATE TRIGGER cleanup_reply_deletion_trigger
  BEFORE DELETE ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_reply_deletion();