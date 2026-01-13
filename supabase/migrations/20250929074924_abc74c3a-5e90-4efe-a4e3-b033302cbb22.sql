-- Enhanced function to notify post author and send email notification
CREATE OR REPLACE FUNCTION public.notify_and_email_post_author_on_reply()
RETURNS TRIGGER AS $$
DECLARE
  post_author_id UUID;
  post_title TEXT;
  replier_name TEXT;
  notification_payload JSONB;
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
    
    -- Prepare payload for email notification
    notification_payload := jsonb_build_object(
      'user_id', post_author_id,
      'post_id', NEW.post_id,
      'reply_id', NEW.id,
      'type', 'post_reply'
    );
    
    -- Call edge function to send email notification
    -- This is a fire-and-forget call, we don't wait for the response
    PERFORM net.http_post(
      url := (SELECT value FROM pg_settings WHERE name = 'app.settings.supabase_url') || '/functions/v1/send-community-notification',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (SELECT value FROM pg_settings WHERE name = 'app.settings.supabase_service_role_key')
      ),
      body := notification_payload::text
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Enhanced function to notify parent reply author and send email
CREATE OR REPLACE FUNCTION public.notify_and_email_reply_author_on_nested_reply()
RETURNS TRIGGER AS $$
DECLARE
  parent_reply_author_id UUID;
  replier_name TEXT;
  parent_reply_content TEXT;
  notification_payload JSONB;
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
      
      -- Prepare payload for email notification
      notification_payload := jsonb_build_object(
        'user_id', parent_reply_author_id,
        'post_id', NEW.post_id,
        'reply_id', NEW.id,
        'type', 'nested_reply'
      );
      
      -- Call edge function to send email notification
      PERFORM net.http_post(
        url := (SELECT value FROM pg_settings WHERE name = 'app.settings.supabase_url') || '/functions/v1/send-community-notification',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT value FROM pg_settings WHERE name = 'app.settings.supabase_service_role_key')
        ),
        body := notification_payload::text
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop old triggers
DROP TRIGGER IF EXISTS notify_post_author_trigger ON public.replies;
DROP TRIGGER IF EXISTS notify_reply_author_trigger ON public.replies;

-- Create new enhanced triggers
CREATE TRIGGER notify_and_email_post_author_trigger
  AFTER INSERT ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_and_email_post_author_on_reply();

CREATE TRIGGER notify_and_email_reply_author_trigger
  AFTER INSERT ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_and_email_reply_author_on_nested_reply();