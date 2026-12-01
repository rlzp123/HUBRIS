import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type AccountSave = Record<string, unknown>;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const accountSaveKey = (accountId: string) => `hubris-save:${accountId}`;

export function readAccountSave(accountId: string): AccountSave | null {
  try {
    const value = localStorage.getItem(accountSaveKey(accountId));
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function writeAccountSave(accountId: string, save: AccountSave) {
  localStorage.setItem(accountSaveKey(accountId), JSON.stringify(save));
}

export function migrateLegacySave(accountId: string) {
  const accountSave = readAccountSave(accountId);
  if (accountSave) return accountSave;

  const legacy = localStorage.getItem('hubris-save') || localStorage.getItem('ws-save');
  if (!legacy) return null;

  try {
    const parsed = JSON.parse(legacy) as AccountSave;
    writeAccountSave(accountId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function loadCloudSave(accountId: string): Promise<AccountSave | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('game_saves')
    .select('save_data, updated_at')
    .eq('user_id', accountId)
    .maybeSingle();
  if (error) return null;
  return data?.save_data ? (data.save_data as AccountSave) : null;
}

export async function saveCloudSave(accountId: string, save: AccountSave) {
  if (!supabase) return false;
  const { error } = await supabase
    .from('game_saves')
    .upsert({ user_id: accountId, save_data: save, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return !error;
}
