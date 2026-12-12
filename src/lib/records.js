import AsyncStorage from '@react-native-async-storage/async-storage';
import { backend, listRecords } from './backend';
import { createLocalCache } from './localCache';

const cache = createLocalCache(AsyncStorage);

export function permissionsForRole(role) {
  return {
    canCreate: ['owner', 'lawyer', 'secretary'].includes(role),
    canUpdate: ['owner', 'lawyer'].includes(role),
    canDelete: role === 'owner',
  };
}

export async function getRecords(table, firmId) {
  const result = await getRecordsWithMeta(table, firmId);
  return result.rows;
}

export async function getRecordsWithMeta(table, firmId) {
  try {
    const rows = await listRecords(table, firmId);
    await cache.writeTable(firmId, table, rows).catch(() => {});
    return { rows, fromCache: false, cachedAt: null };
  } catch (networkOrApiError) {
    const cached = await cache.readTable(firmId, table).catch(() => null);
    if (cached) {
      return { rows: cached.rows, fromCache: true, cachedAt: cached.updatedAt };
    }
    throw networkOrApiError;
  }
}

export async function saveRecord(table, firmId, values, id = null) {
  const payload = { ...values, firm_id: firmId };
  const query = id
    ? backend.from(table).update(payload).eq('id', id).eq('firm_id', firmId)
    : backend.from(table).insert(payload);
  const { error } = await query;
  if (error) throw error;
}

export async function deleteRecord(table, firmId, id) {
  if (table === 'clients') {
    const { count, error: checkError } = await backend
      .from('cases')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('client_id', id);
    if (checkError) throw checkError;
    if ((count || 0) > 0) throw new Error('Ce client possède un dossier.');
  }

  if (table === 'cases') {
    const [hearingsRes, feesRes] = await Promise.all([
      backend.from('hearings').select('id', { count: 'exact', head: true }).eq('firm_id', firmId).eq('case_id', id),
      backend.from('case_fees').select('id', { count: 'exact', head: true }).eq('firm_id', firmId).eq('case_id', id),
    ]);
    if (hearingsRes.error) throw hearingsRes.error;
    if (feesRes.error) throw feesRes.error;
    if ((hearingsRes.count || 0) > 0 || (feesRes.count || 0) > 0) {
      throw new Error('Ce dossier possède une audience ou des honoraires.');
    }
  }

  const { error } = await backend.from(table).delete().eq('id', id).eq('firm_id', firmId);
  if (error) throw error;
}

export async function clearLocalFirmCache(firmId) {
  await cache.clearFirmCache(firmId);
}
