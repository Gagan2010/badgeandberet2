-- Add votes table for upvoting/downvoting posts and replies
CREATE TABLE public.votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  post_id UUID NULL,
  reply_id UUID NULL,
  vote_type INTEGER NOT NULL CHECK (vote_type IN (-1, 1)), -- -1 for downvote, 1 for upvote
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id),
  UNIQUE(user_id, reply_id),
  CHECK ((post_id IS NOT NULL AND reply_id IS NULL) OR (post_id IS NULL AND reply_id IS NOT NULL))
);

-- Add parent_reply_id to replies table for nested replies
ALTER TABLE public.replies 
ADD COLUMN parent_reply_id UUID NULL;

-- Add reply_count to posts table for performance
ALTER TABLE public.posts 
ADD COLUMN reply_count INTEGER NOT NULL DEFAULT 0;

-- Add vote_score to posts and replies tables
ALTER TABLE public.posts 
ADD COLUMN vote_score INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.replies 
ADD COLUMN vote_score INTEGER NOT NULL DEFAULT 0;

-- Enable RLS on votes table
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- Create policies for votes table
CREATE POLICY "Anyone can view votes" 
ON public.votes 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can create votes" 
ON public.votes 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own votes" 
ON public.votes 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own votes" 
ON public.votes 
FOR DELETE 
USING (auth.uid() = user_id);

-- Function to update vote scores
CREATE OR REPLACE FUNCTION public.update_vote_score()
RETURNS TRIGGER AS $$
BEGIN
  -- Update post vote score
  IF NEW.post_id IS NOT NULL THEN
    UPDATE posts 
    SET vote_score = (
      SELECT COALESCE(SUM(vote_type), 0) 
      FROM votes 
      WHERE post_id = NEW.post_id
    )
    WHERE id = NEW.post_id;
  END IF;
  
  -- Update reply vote score
  IF NEW.reply_id IS NOT NULL THEN
    UPDATE replies 
    SET vote_score = (
      SELECT COALESCE(SUM(vote_type), 0) 
      FROM votes 
      WHERE reply_id = NEW.reply_id
    )
    WHERE id = NEW.reply_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to update vote scores on delete
CREATE OR REPLACE FUNCTION public.update_vote_score_on_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Update post vote score
  IF OLD.post_id IS NOT NULL THEN
    UPDATE posts 
    SET vote_score = (
      SELECT COALESCE(SUM(vote_type), 0) 
      FROM votes 
      WHERE post_id = OLD.post_id
    )
    WHERE id = OLD.post_id;
  END IF;
  
  -- Update reply vote score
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

-- Function to update reply count
CREATE OR REPLACE FUNCTION public.update_reply_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts 
    SET reply_count = reply_count + 1
    WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts 
    SET reply_count = reply_count - 1
    WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create triggers
CREATE TRIGGER update_vote_score_trigger
  AFTER INSERT OR UPDATE ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_vote_score();

CREATE TRIGGER update_vote_score_on_delete_trigger
  AFTER DELETE ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_vote_score_on_delete();

CREATE TRIGGER update_reply_count_trigger
  AFTER INSERT OR DELETE ON public.replies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_reply_count();

-- Create trigger for updated_at on votes
CREATE TRIGGER update_votes_updated_at
  BEFORE UPDATE ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Update existing posts reply count
UPDATE posts SET reply_count = (
  SELECT COUNT(*)
  FROM replies
  WHERE replies.post_id = posts.id
);