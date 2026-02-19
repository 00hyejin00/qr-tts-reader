// lib/supabaseAdmin.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// 이 클라이언트는 서버에서만 사용 (API Route, 서버 컴포넌트)
export const supabaseAdmin = createClient(supabaseUrl, serviceKey);
