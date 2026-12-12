import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalCache } from '../src/lib/localCache.js';
import { messageErreur } from '../src/lib/errors.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: async (key) => map.get(key) ?? null,
    setItem: async (key, value) => {
      map.set(key, value);
    },
    removeItem: async (key) => {
      map.delete(key);
    },
  };
}

test('le cache local conserve et isole les données par cabinet (AsyncStorage)', async () => {
  const storage = memoryStorage();
  const cache = createLocalCache(storage);

  await cache.writeTable('firm-1', 'clients', [{ id: 'c1', full_name: 'Salma Alaoui' }]);
  await cache.writeTable('firm-2', 'clients', [{ id: 'c2', full_name: 'Youssef Idrissi' }]);

  const firm1 = await cache.readTable('firm-1', 'clients');
  const firm2 = await cache.readTable('firm-2', 'clients');

  assert.equal(firm1.rows.length, 1);
  assert.equal(firm1.rows[0].full_name, 'Salma Alaoui');
  assert.ok(firm1.updatedAt);

  assert.equal(firm2.rows.length, 1);
  assert.equal(firm2.rows[0].full_name, 'Youssef Idrissi');

  await cache.clearFirmCache('firm-1');
  assert.equal(await cache.readTable('firm-1', 'clients'), null);
  assert.equal((await cache.readTable('firm-2', 'clients')).rows.length, 1);
});

test('le cache local gère proprement un contenu JSON corrompu et rejette une table inconnue', async () => {
  const storage = memoryStorage();
  const cache = createLocalCache(storage);

  await storage.setItem('maktabi_mobile_cache_v1:firm-1:cases', '{invalide');
  assert.equal(await cache.readTable('firm-1', 'cases'), null);
  await assert.rejects(cache.readTable('firm-1', 'unknown_table'), /Table inconnue/);
});

test('messageErreur normalise les accents et traduit les protections de suppression et erreurs Auth', () => {
  assert.match(
    messageErreur(new Error('Ce client possède un dossier.')),
    /Supprimez d'abord les dossiers/
  );
  assert.match(
    messageErreur(new Error('Ce dossier possède une audience ou des honoraires.')),
    /Supprimez d'abord les audiences/
  );
  assert.match(
    messageErreur({ message: 'Invalid login credentials' }),
    /mot de passe incorrect/
  );
  assert.match(
    messageErreur({ message: 'new row violates row-level security policy' }),
    /droits nécessaires/
  );
});
