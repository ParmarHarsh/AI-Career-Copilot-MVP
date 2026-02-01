/**
 * Supabase Admin Client
 * 
 * Initializes a Supabase client using the service role key for server-side operations.
 * This provides full administrative access to the database for API routes.
 */

import { createClient } from '@supabase/supabase-js';

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

