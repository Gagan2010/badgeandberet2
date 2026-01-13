-- Add token_price column to test_categories table
ALTER TABLE public.test_categories
ADD COLUMN token_price integer NOT NULL DEFAULT 50;

-- Add comment for documentation
COMMENT ON COLUMN public.test_categories.token_price IS 'Number of tokens/coins required to take tests in this category';