-- Add evaluation criteria columns to evaluations table
ALTER TABLE evaluations
ADD COLUMN leadership INTEGER,
ADD COLUMN decision_making INTEGER,
ADD COLUMN communication INTEGER,
ADD COLUMN analytical_skills INTEGER;