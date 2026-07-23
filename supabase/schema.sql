-- Supabase Schema for VibePoll

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: presentations
CREATE TABLE public.presentations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  access_code VARCHAR(6) UNIQUE NOT NULL,
  current_slide_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: slides
CREATE TABLE public.slides (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN (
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
  )),
  question_text TEXT NOT NULL,
  options JSONB DEFAULT '[]'::jsonb, -- Array of strings for multiple choice
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: responses
CREATE TABLE public.responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slide_id UUID NOT NULL REFERENCES public.slides(id) ON DELETE CASCADE,
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  participant_session_id UUID NOT NULL,
  response_value TEXT NOT NULL, -- Text for word cloud or option text for multiple choice
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  -- Ensure a participant only answers once per slide (for now)
  CONSTRAINT unique_response_per_participant_slide UNIQUE (slide_id, participant_session_id)
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;

-- Policies for presentations
-- Presenters can create their own presentations
CREATE POLICY "Presenters can create presentations" 
ON public.presentations FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Presenters can view their own presentations
CREATE POLICY "Presenters can view their own presentations" 
ON public.presentations FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- Anyone (participants) can view an active presentation via access code
CREATE POLICY "Anyone can view active presentations" 
ON public.presentations FOR SELECT 
TO public 
USING (is_active = true);

-- Presenters can update their own presentations
CREATE POLICY "Presenters can update their own presentations" 
ON public.presentations FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id);

-- Presenters can delete their own presentations
CREATE POLICY "Presenters can delete their own presentations" 
ON public.presentations FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- Policies for slides
-- Anyone can view slides for active presentations
CREATE POLICY "Anyone can view slides" 
ON public.slides FOR SELECT 
TO public 
USING (
  EXISTS (
    SELECT 1 FROM public.presentations 
    WHERE id = slides.presentation_id AND is_active = true
  )
);

-- Presenters can manage their slides
CREATE POLICY "Presenters can insert slides" 
ON public.slides FOR INSERT 
TO authenticated 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.presentations 
    WHERE id = presentation_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Presenters can update slides" 
ON public.slides FOR UPDATE 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.presentations 
    WHERE id = presentation_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Presenters can delete slides" 
ON public.slides FOR DELETE 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.presentations 
    WHERE id = presentation_id AND user_id = auth.uid()
  )
);

-- Policies for responses
-- Anyone can insert responses
CREATE POLICY "Anyone can insert responses" 
ON public.responses FOR INSERT 
TO public 
WITH CHECK (true);

-- Anyone can view responses (needed for real-time visualization for presenters and participants if desired, but we can restrict to presenters later if needed. For now, public read is okay since data is anonymous).
CREATE POLICY "Anyone can view responses" 
ON public.responses FOR SELECT 
TO public 
USING (true);

-- Realtime configurations
-- Enable realtime for responses and presentations
ALTER PUBLICATION supabase_realtime ADD TABLE public.presentations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.responses;
