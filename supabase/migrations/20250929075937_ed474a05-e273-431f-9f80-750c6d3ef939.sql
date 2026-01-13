-- Fix delete error by moving cleanup to AFTER DELETE and avoiding updates to rows being deleted

-- Drop existing BEFORE DELETE triggers
DROP TRIGGER IF EXISTS cleanup_post_deletion_trigger ON public.posts;
DROP TRIGGER IF EXISTS cleanup_reply_deletion_trigger ON public.replies;

-- Replace cleanup functions with AFTER DELETE versions
CREATE OR REPLACE FUNCTION public.cleanup_post_deletion_after()
RETURNS TRIGGER AS $$
BEGIN
  -- First delete all replies for this post (this will in turn clean up their votes via reply cleanup)
  DELETE FROM replies WHERE post_id = OLD.id;

  -- Then delete any direct post votes (safe: post already deleted, vote triggers will noop on post update)
  DELETE FROM votes WHERE post_id = OLD.id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.cleanup_reply_deletion_after()
RETURNS TRIGGER AS $$
BEGIN
  -- Delete votes associated with this reply (safe: reply already deleted, vote triggers will noop)
  DELETE FROM votes WHERE reply_id = OLD.id;

  -- Delete nested replies (recursively via this same AFTER DELETE trigger)
  DELETE FROM replies WHERE parent_reply_id = OLD.id;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create AFTER DELETE triggers
CREATE TRIGGER cleanup_post_deletion_after_trigger
  AFTER DELETE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_post_deletion_after();

CREATE TRIGGER cleanup_reply_deletion_after_trigger
  AFTER DELETE ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_reply_deletion_after();

-- Additionally, guard vote score update to skip when parent row no longer exists
CREATE OR REPLACE FUNCTION public.update_vote_score_on_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Update post vote score if post still exists
  IF OLD.post_id IS NOT NULL THEN
    UPDATE posts 
    SET vote_score = (
      SELECT COALESCE(SUM(vote_type), 0) 
      FROM votes 
      WHERE post_id = OLD.post_id
    )
    WHERE id = OLD.post_id;
  END IF;
  
  -- Update reply vote score if reply still exists
  IF OLD.reply_id IS NOT NULL THEN
    UPDATE replies 
    SET vote_score = (
      SELECT COALESCE(SUM(vote_type), 0) 
      FROM votes 
      WHERE reply_id = OLD.reply_id
    )
    WHERE id = OLD.reply_id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;