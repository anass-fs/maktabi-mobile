import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeFees } from '../src/lib/finance.js';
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

test('une audience valide accepte un tribunal renseigné, avec date ISO et dossier lié', () => {
  assert.match(
    validateForm('hearings', {
      hearing_date: '',
      hearing_time: '09:30',
      case_id: 'case-1',
      court: 'Tribunal de première instance de Rabat',
    }),
    /champ obligatoire/
  );
  assert.match(
    validateForm('hearings', {
      hearing_date: '2026-02-30',
      hearing_time: '09:30',
      case_id: 'case-1',
      court: 'Tribunal de première instance de Rabat',
    }),
    /Date invalide/
  );
  assert.match(
    validateForm('hearings', {
      hearing_date: '2026-12-20',
      hearing_time: '09:30',
      court: 'Tribunal de première instance de Rabat',
    }),
    /dossier/
  );
  assert.equal(
    validateForm('hearings', {
      hearing_date: '2026-12-20',
      hearing_time: '09:30',
      case_id: 'case-1',
      court: 'Tribunal de première instance de Rabat',
    }),
    ''
  );
});

test('les honoraires acceptent un montant français positif et exigent un dossier', () => {
  assert.match(validateForm('finances', { agreed_amount: '-5', case_id: 'case-1' }), /montant positif/);
  assert.match(validateForm('finances', { agreed_amount: '120,50' }), /dossier/);
  assert.equal(validateForm('finances', { agreed_amount: '120,50', case_id: 'case-1' }), '');
  assert.equal(normalizedForm('finances', { agreed_amount: '120,50', notes: '  ' }).agreed_amount, 120.5);
});

test('la synthèse des honoraires additionne les MAD et compte les dossiers facturés distincts', () => {
  assert.deepEqual(
    summarizeFees([
      { case_id: 'case-1', agreed_amount: '1200.50' },
      { case_id: 'case-1', agreed_amount: '300' },
      { case_id: 'case-2', agreed_amount: 750.25 },
      { case_id: null, agreed_amount: null },
    ]),
    { total: 2250.75, uniqueCases: 2 }
  );
});
