import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Asegúrate de que estas credenciales sean las correctas de tu proyecto
const SUPABASE_URL = 'https://mvtatdvpsjynvayhhksc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_XtV2kYHISXME2K-STuHmdw_UUGTZyvS';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);