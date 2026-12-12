import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const configured = Boolean(url && key && /^https:\/\//.test(url));

const storage = Platform.OS === 'web'
  ? {
      getItem: async (name) => globalThis.localStorage.getItem(name),
      setItem: async (name, value) => globalThis.localStorage.setItem(name, value),
      removeItem: async (name) => globalThis.localStorage.removeItem(name),
    }
  : {
      getItem: (name) => SecureStore.getItemAsync(name),
      setItem: (name, value) => SecureStore.setItemAsync(name, value),
      removeItem: (name) => SecureStore.deleteItemAsync(name),
    };

export const backend = configured
  ? createClient(url, key, {
      auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

export async function loadWorkspace(userId, options = {}) {
  const memberResult = await backend
    .from('members')
    .select('id,firm_id,role,full_name')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (memberResult.error) throw memberResult.error;

  const member = memberResult.data;
  if (!member) {
    if (options.firmName && options.fullName) {
      const { error } = await backend.rpc('create_new_firm_with_owner', {
        p_name: options.firmName,
        p_full_name: options.fullName,
      });
      if (error) throw error;

      const newMemberResult = await backend
        .from('members')
        .select('id,firm_id,role,full_name')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();
      if (newMemberResult.error) throw newMemberResult.error;

      if (newMemberResult.data) {
        const firmResult = await backend
          .from('firms')
          .select('id,name')
          .eq('id', newMemberResult.data.firm_id)
          .single();
        if (firmResult.error) throw firmResult.error;
        return { member: newMemberResult.data, firm: firmResult.data };
      }
    }
    return { member: null, firm: null };
  }

  const firmResult = await backend
    .from('firms')
    .select('id,name')
    .eq('id', member.firm_id)
    .single();
  if (firmResult.error) throw firmResult.error;

  return { member, firm: firmResult.data };
}

export async function listRecords(table, firmId) {
  const result = await backend
    .from(table)
    .select('*')
    .eq('firm_id', firmId)
    .order('created_at', { ascending: false })
    .limit(200);
  if (result.error) throw result.error;
  return result.data || [];
}
