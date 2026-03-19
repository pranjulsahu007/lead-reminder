import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from './supabaseEnv';

export const supabase = supabaseEnv.isConfigured
  ? createClient(supabaseEnv.url, supabaseEnv.anonKey)
  : null;
