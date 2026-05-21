
-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  language TEXT DEFAULT 'uz',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  personal_data JSONB,
  football_data JSONB,
  goals_data JSONB,
  supplements_data JSONB,
  health_data JSONB,
  plan_data JSONB
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "own profile delete" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- training_logs
CREATE TABLE public.training_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  session_type TEXT,
  exercise_name TEXT NOT NULL,
  sets INTEGER,
  reps TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date, exercise_name)
);
ALTER TABLE public.training_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own training select" ON public.training_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own training insert" ON public.training_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own training update" ON public.training_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own training delete" ON public.training_logs FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_training_user_date ON public.training_logs(user_id, date);

-- supplement_logs
CREATE TABLE public.supplement_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  supplement_name TEXT NOT NULL,
  time TIME,
  dose TEXT,
  is_taken BOOLEAN NOT NULL DEFAULT FALSE,
  taken_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date, supplement_name, time)
);
ALTER TABLE public.supplement_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own supp select" ON public.supplement_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own supp insert" ON public.supplement_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own supp update" ON public.supplement_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own supp delete" ON public.supplement_logs FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_supp_user_date ON public.supplement_logs(user_id, date);

-- weight_logs
CREATE TABLE public.weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  weight_kg NUMERIC(5,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);
ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own weight all" ON public.weight_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- strength_logs
CREATE TABLE public.strength_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise TEXT NOT NULL,
  weight_kg NUMERIC(5,2) NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.strength_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own strength all" ON public.strength_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- telegram settings
CREATE TABLE public.user_telegram_settings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  chat_id TEXT,
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_time TIME NOT NULL DEFAULT '20:00',
  reminder_days TEXT[] NOT NULL DEFAULT ARRAY['monday','tuesday','wednesday','thursday','friday','saturday','sunday'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_telegram_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tg all" ON public.user_telegram_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER tg_updated BEFORE UPDATE ON public.user_telegram_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- telegram message logs
CREATE TABLE public.telegram_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type TEXT,
  status TEXT,
  error TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.telegram_message_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tg log select" ON public.telegram_message_logs FOR SELECT USING (auth.uid() = user_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.training_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.supplement_logs;
