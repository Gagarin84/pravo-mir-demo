// Ex Delicto: настройки Supabase. Здесь только ПУБЛИЧНЫЕ данные.
// Ключ secret / service_role сюда вставлять нельзя.
const SUPABASE_URL = "https://cjgvhccnmijrgqvqqxaq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_LNzDfpygqCrLFc7ak8F7tg_TqqdH9aU";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
