-- Migration: Add timer_seconds column to slides table
-- This stores the per-slide timer setting separately from slide options
-- to avoid conflicts with array-based option types (multiple-choice, ranking, etc.)
-- Run this in Supabase SQL Editor.

-- Add timer_seconds column (default 30 seconds, 0 = unlimited)
ALTER TABLE public.slides
ADD COLUMN IF NOT EXISTS timer_seconds INTEGER DEFAULT 30;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
