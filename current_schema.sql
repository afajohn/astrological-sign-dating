-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.astrology_descriptions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  astrology_system text NOT NULL CHECK (astrology_system = ANY (ARRAY['western'::text, 'chinese'::text, 'vedic'::text])),
  sign_name text NOT NULL,
  description text NOT NULL,
  word_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT astrology_descriptions_pkey PRIMARY KEY (id)
);
CREATE TABLE public.astrology_quotes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  content text NOT NULL,
  category character varying NOT NULL CHECK (category::text = ANY (ARRAY['life'::character varying, 'career'::character varying, 'heartbreak'::character varying, 'finances'::character varying, 'losses'::character varying, 'health'::character varying, 'motivation'::character varying]::text[])),
  time_of_day character varying NOT NULL CHECK (time_of_day::text = ANY (ARRAY['morning'::character varying, 'afternoon'::character varying, 'evening'::character varying]::text[])),
  sign character varying NOT NULL,
  generated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  date date NOT NULL,
  astrology_system character varying NOT NULL CHECK (astrology_system::text = ANY (ARRAY['western'::character varying, 'chinese'::character varying, 'vedic'::character varying]::text[])),
  CONSTRAINT astrology_quotes_pkey PRIMARY KEY (id),
  CONSTRAINT astrology_quotes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.conversations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  participant_a uuid NOT NULL,
  participant_b uuid NOT NULL,
  last_message text,
  last_message_at timestamp with time zone,
  last_message_sender uuid,
  initiated_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT conversations_pkey PRIMARY KEY (id),
  CONSTRAINT conversations_participant_a_fkey FOREIGN KEY (participant_a) REFERENCES public.profiles(id),
  CONSTRAINT conversations_participant_b_fkey FOREIGN KEY (participant_b) REFERENCES public.profiles(id),
  CONSTRAINT conversations_last_message_sender_fkey FOREIGN KEY (last_message_sender) REFERENCES public.profiles(id),
  CONSTRAINT conversations_initiated_by_fkey FOREIGN KEY (initiated_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  message_type text DEFAULT 'text'::text CHECK (message_type = ANY (ARRAY['text'::text, 'image'::text])),
  content text CHECK (length(content) <= 1000),
  image_url text,
  is_read boolean DEFAULT false,
  read_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT messages_pkey PRIMARY KEY (id),
  CONSTRAINT messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id),
  CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.profiles(id),
  CONSTRAINT messages_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.profile_views (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  viewer_id uuid NOT NULL,
  viewed_user_id uuid NOT NULL,
  source text DEFAULT 'explore'::text CHECK (source = ANY (ARRAY['explore'::text, 'hotlist'::text, 'chat'::text])),
  viewed_at timestamp with time zone DEFAULT now(),
  CONSTRAINT profile_views_pkey PRIMARY KEY (id),
  CONSTRAINT profile_views_viewer_id_fkey FOREIGN KEY (viewer_id) REFERENCES public.profiles(id),
  CONSTRAINT profile_views_viewed_user_id_fkey FOREIGN KEY (viewed_user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text NOT NULL UNIQUE,
  first_name text,
  last_name text,
  birth_date date,
  country text CHECK (country = ANY (ARRAY['Philippines'::text, 'Thailand'::text])),
  gender text NOT NULL CHECK (gender = ANY (ARRAY['male'::text, 'female'::text])),
  seeking text NOT NULL CHECK (seeking = ANY (ARRAY['male'::text, 'female'::text])),
  marital_status text CHECK (marital_status = ANY (ARRAY['single'::text, 'divorced'::text, 'widowed'::text])),
  bio text CHECK (length(bio) <= 500),
  photos ARRAY DEFAULT '{}'::text[],
  western_sign text,
  chinese_sign text,
  vedic_sign text,
  hotlist ARRAY DEFAULT '{}'::uuid[],
  profiles_browsed_today integer DEFAULT 0,
  last_browse_reset_date timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  profile_photo text,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  reported_user_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason = ANY (ARRAY['inappropriate_photos'::text, 'fake_profile'::text, 'spam'::text, 'harassment'::text, 'other'::text])),
  details text CHECK (length(details) <= 500),
  status text DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'dismissed'::text, 'action_taken'::text])),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT reports_pkey PRIMARY KEY (id),
  CONSTRAINT reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.profiles(id),
  CONSTRAINT reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.sign_descriptions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  sign character varying NOT NULL UNIQUE,
  description text NOT NULL,
  strengths ARRAY DEFAULT '{}'::text[],
  challenges ARRAY DEFAULT '{}'::text[],
  advice text NOT NULL,
  astrology_system character varying NOT NULL CHECK (astrology_system::text = ANY (ARRAY['western'::character varying, 'chinese'::character varying, 'vedic'::character varying]::text[])),
  generated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT sign_descriptions_pkey PRIMARY KEY (id)
);
CREATE TABLE public.user_activity_patterns (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  morning_active boolean DEFAULT false,
  afternoon_active boolean DEFAULT false,
  evening_active boolean DEFAULT false,
  last_active_time timestamp with time zone DEFAULT now(),
  average_active_hours ARRAY DEFAULT '{}'::integer[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_activity_patterns_pkey PRIMARY KEY (id),
  CONSTRAINT user_activity_patterns_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.user_compatibility (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  total_score integer CHECK (total_score >= 0 AND total_score <= 3),
  western_compatible boolean NOT NULL,
  chinese_compatible boolean NOT NULL,
  vedic_compatible boolean NOT NULL,
  is_match boolean DEFAULT (total_score >= 2),
  calculated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_compatibility_pkey PRIMARY KEY (id),
  CONSTRAINT user_compatibility_user_a_fkey FOREIGN KEY (user_a) REFERENCES public.profiles(id),
  CONSTRAINT user_compatibility_user_b_fkey FOREIGN KEY (user_b) REFERENCES public.profiles(id)
);
CREATE TABLE public.user_notification_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_notification_preferences_pkey PRIMARY KEY (id),
  CONSTRAINT user_notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.user_push_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  token text NOT NULL,
  platform character varying NOT NULL CHECK (platform::text = ANY (ARRAY['ios'::character varying, 'android'::character varying, 'web'::character varying]::text[])),
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_push_tokens_pkey PRIMARY KEY (id),
  CONSTRAINT user_push_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);