import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from './supabaseEnv';

export const supabase = supabaseEnv.isConfigured
  ? createClient(supabaseEnv.url, supabaseEnv.anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
