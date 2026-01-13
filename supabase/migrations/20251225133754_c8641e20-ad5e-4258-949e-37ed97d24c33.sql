-- Add text_content column for SRT text-based tests
ALTER TABLE public.test_library 
ADD COLUMN text_content TEXT NULL;

-- Make video_url nullable since SRT tests use text instead
ALTER TABLE public.test_library 
ALTER COLUMN video_url DROP NOT NULL;