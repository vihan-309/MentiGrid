-- Migration: Create participants table to track student attendance
-- Run this in the Supabase SQL Editor

-- Table: participants (tracks students who join presentations)
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  student_name TEXT,
  registration_no TEXT,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  -- One entry per student per presentation
  CONSTRAINT unique_participant_per_presentation UNIQUE (presentation_id, session_id)
);

-- Enable RLS
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (students joining)
CREATE POLICY "Anyone can register as participant"
ON public.participants FOR INSERT
TO public
WITH CHECK (true);

-- Anyone can view participants (needed for presenter to see attendance)
CREATE POLICY "Anyone can view participants"
ON public.participants FOR SELECT
TO public
USING (true);

-- Allow upsert (ON CONFLICT needs update permission)
CREATE POLICY "Anyone can update participants"
ON public.participants FOR UPDATE
TO public
USING (true);

-- Enable realtime for participants
ALTER PUBLICATION supabase_realtime ADD TABLE public.participants;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
