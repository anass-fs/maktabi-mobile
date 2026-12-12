import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizedForm, validateForm } from '../src/lib/validation.js';

test('un client doit avoir un nom et une adresse e-mail valide si renseignée', () => {
  assert.match(validateForm('clients', { full_name: '   ' }), /champ obligatoire/);
  assert.match(
    validateForm('clients', { full_name: 'Sara El Amrani', email: 'email-invalide' }),
    /Adresse e-mail invalide/
  );
  assert.equal(
    validateForm('clients', { full_name: 'Sara El Amrani', email: 'sara@cabinet.ma' }),
    ''
  );
});

test('un dossier doit être rattaché à un client et avoir un statut valide', () => {
  assert.match(validateForm('cases', { case_number: '2026/101' }), /client/);
  assert.match(
    validateForm('cases', { case_number: '2026/101', client_id: 'client-1', status: 'inconnu' }),
    /Statut de dossier invalide/
  );
  assert.equal(
    validateForm('cases', { case_number: '2026/101', client_id: 'client-1', status: 'closed' }),
    ''
  );
  assert.equal(
    normalizedForm('cases', { case_number: ' 2026/101 ', client_id: 'client-1' }).status,
    'active'
  );
});

test('une audience requiert une date calendaire réelle, une heure valide et un dossier', () => {
  assert.match(validateForm('hearings', { hearing_date: '25/11/2026' }), /Date invalide/);
  assert.match(validateForm('hearings', { hearing_date: '2026-02-30' }), /Date invalide/);
  assert.match(
    validateForm('hearings', { hearing_date: '2026-12-20', hearing_time: '25:00', case_id: 'case-1' }),
    /Heure invalide/
  );
  assert.match(validateForm('hearings', { hearing_date: '2026-12-20' }), /dossier/);
  assert.equal(
    validateForm('hearings', { hearing_date: '2026-12-20', hearing_time: '09:30', case_id: 'case-1' }),
    ''
  );
});

test('les honoraires acceptent un montant français positif et exigent un dossier', () => {
  assert.match(validateForm('finances', { agreed_amount: '-5', case_id: 'case-1' }), /montant positif/);
  assert.match(validateForm('finances', { agreed_amount: '120,50' }), /dossier/);
  assert.equal(validateForm('finances', { agreed_amount: '120,50', case_id: 'case-1' }), '');
  assert.equal(normalizedForm('finances', { agreed_amount: '120,50', notes: '  ' }).agreed_amount, 120.5);
});
