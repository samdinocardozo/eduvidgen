import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ocqpvrdfnpcwfpgjnojx.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jcXB2cmRmbnBjd2ZwZ2pub2p4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyMTE1ODYsImV4cCI6MjA5MDc4NzU4Nn0.ztvhoPcardBMs8dW5woQaK1uBjjjoN4w5bBRaGTC86U';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
