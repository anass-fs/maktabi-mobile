const CACHE_PREFIX = 'maktabi_mobile_cache_v1';
const validTables = ['clients', 'cases', 'hearings', 'case_fees'];

function keyFor(firmId, table) {
  if (!validTables.includes(table)) throw new Error('Table inconnue.');
  if (!firmId) throw new Error('Identifiant du cabinet requis.');
  return `${CACHE_PREFIX}:${firmId}:${table}`;
}

export function createLocalCache(storage) {
  async function writeTable(firmId, table, rows) {
    const key = keyFor(firmId, table);
    const payload = {
      updatedAt: new Date().toISOString(),
      rows: Array.isArray(rows) ? rows : [],
    };
    await storage.setItem(key, JSON.stringify(payload));
  }

  async function readTable(firmId, table) {
    const key = keyFor(firmId, table);
    const raw = await storage.getItem(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed?.rows)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  async function clearFirmCache(firmId) {
    if (!firmId) return;
    await Promise.all(
      validTables.map((table) => storage.removeItem(keyFor(firmId, table)))
    );
  }

  return { writeTable, readTable, clearFirmCache };
}
