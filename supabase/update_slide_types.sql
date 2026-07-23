-- Migration: Add all new slide types to the constraint.
-- Run this in Supabase SQL Editor if you already have the original schema.

-- Drop the existing constraint
ALTER TABLE public.slides DROP CONSTRAINT IF EXISTS slides_type_check;

-- Add the new constraint with all supported types
ALTER TABLE public.slides ADD CONSTRAINT slides_type_check CHECK (
  type IN (
    'multiple-choice', 
    'word-cloud', 
    'open-ended', 
    'scales', 
    'ranking', 
    'q-and-a', 
    'guess-the-number', 
    '100-points', 
    '2x2-grid', 
    'pin-on-image', 
    'select-answer',  
    'type-answer',
    'heading',
    'paragraph',
    'bullets',
    'image'
  )
);

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
