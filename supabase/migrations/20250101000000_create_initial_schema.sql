-- Phase B0: Supabase Schema & Initial Migration
-- This script creates the `profiles` and `validations` tables and configures RLS

-- 1. Create Profiles Table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile." 
  ON public.profiles FOR SELECT 
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile." 
  ON public.profiles FOR INSERT 
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile." 
  ON public.profiles FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Trigger to create a profile automatically on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if trigger exists before creating to prevent errors on re-runs
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created') THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END $$;

-- 2. Create Validations Table
CREATE TABLE IF NOT EXISTS public.validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  elevator TEXT NOT NULL,
  description TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}'::TEXT[],
  ai_response_markdown TEXT,
  verdict TEXT CHECK (verdict IN ('proceed', 'pivot', 'kill')),
  market_matches JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  metadata JSONB DEFAULT '{}'::JSONB,
  input_hash TEXT -- Added for Phase B3 caching
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_validations_user_id ON public.validations(user_id);
CREATE INDEX IF NOT EXISTS idx_validations_created_at ON public.validations(created_at);
CREATE INDEX IF NOT EXISTS idx_validations_input_hash ON public.validations(input_hash);

-- RLS Policies for Validations
ALTER TABLE public.validations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own validations." 
  ON public.validations FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own validations." 
  ON public.validations FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own validations." 
  ON public.validations FOR UPDATE 
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own validations." 
  ON public.validations FOR DELETE 
  USING (auth.uid() = user_id);

-- Migration Usage Instructions:
-- supabase migration new create_initial_schema
-- copy this SQL into the generated file (supabase/migrations/<timestamp>_create_initial_schema.sql)
-- supabase db push
