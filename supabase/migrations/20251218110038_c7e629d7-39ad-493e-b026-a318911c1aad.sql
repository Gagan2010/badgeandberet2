-- Add self-assessment columns to test_responses table
ALTER TABLE public.test_responses
ADD COLUMN self_assessment_positive TEXT,
ADD COLUMN self_assessment_improve TEXT;