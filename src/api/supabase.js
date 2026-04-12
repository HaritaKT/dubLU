import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.production.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.production.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase credentials missing! Check your .env.production file.');
} else {
  console.log('Supabase client initialized with URL:', supabaseUrl);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
