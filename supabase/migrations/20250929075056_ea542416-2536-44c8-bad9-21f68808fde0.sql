-- Simplify the triggers to only handle database notifications
-- Remove the email sending from triggers as it's complex with HTTP calls
CREATE OR REPLACE FUNCTION public.notify_post_author_on_reply()
RETURNS TRIGGER AS $$
DECLARE
  post_author_id UUID;
  post_title TEXT;
  replier_name TEXT;
BEGIN
  -- Get the post author and title
  SELECT user_id, title INTO post_author_id, post_title
  FROM posts 
  WHERE id = NEW.post_id;
  
  -- Get the replier's name
  SELECT full_name INTO replier_name
  FROM profiles 
  WHERE user_id = NEW.user_id;
  
  -- Don't notify if the author is replying to their own post
  IF post_author_id != NEW.user_id THEN
    -- Create notification for post author
    INSERT INTO notifications (
      title,
      message,
      type,
      admin_id
    ) VALUES (
      'New Reply on Your Post',
      COALESCE(replier_name, 'Someone') || ' replied to your post "' || post_title || '"',
      'community_reply',
      post_author_id
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to notify parent reply author
CREATE OR REPLACE FUNCTION public.notify_reply_author_on_nested_reply()
RETURNS TRIGGER AS $$
DECLARE
  parent_reply_author_id UUID;
  replier_name TEXT;
  parent_reply_content TEXT;
BEGIN
  -- Only process if this is a nested reply (has parent_reply_id)
  IF NEW.parent_reply_id IS NOT NULL THEN
    -- Get the parent reply author
    SELECT user_id, LEFT(content, 50) INTO parent_reply_author_id, parent_reply_content
    FROM replies 
    WHERE id = NEW.parent_reply_id;
    
    -- Get the replier's name
    SELECT full_name INTO replier_name
    FROM profiles 
    WHERE user_id = NEW.user_id;
    
    -- Don't notify if the author is replying to their own reply
    IF parent_reply_author_id != NEW.user_id THEN
      -- Create notification for parent reply author
      INSERT INTO notifications (
        title,
        message,
        type,
        admin_id
      ) VALUES (
        'New Reply to Your Comment',
        COALESCE(replier_name, 'Someone') || ' replied to your comment: "' || parent_reply_content || '..."',
        'community_nested_reply',
        parent_reply_author_id
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop the complex triggers
DROP TRIGGER IF EXISTS notify_and_email_post_author_trigger ON public.replies;
DROP TRIGGER IF EXISTS notify_and_email_reply_author_trigger ON public.replies;

-- Create simple notification triggers
CREATE TRIGGER notify_post_author_trigger
  AFTER INSERT ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_post_author_on_reply();

CREATE TRIGGER notify_reply_author_trigger
  AFTER INSERT ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_reply_author_on_nested_reply();