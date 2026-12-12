const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const validCaseStatuses = ['active', 'closed', 'archived'];

export function validDate(value) {
  if (!datePattern.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function normalizedForm(section, form) {
  const values = Object.fromEntries(
    Object.entries(form).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.trim() || null : value,
    ])
  );
  if (section === 'finances') {
    values.agreed_amount = Number(String(form.agreed_amount ?? '').replace(',', '.'));
  }
  if (section === 'cases') {
    values.status = values.status || 'active';
  }
  return values;
}

export function validateForm(section, form) {
  const required =
    section === 'clients'
      ? 'full_name'
      : section === 'cases'
        ? 'case_number'
        : section === 'hearings'
          ? 'hearing_date'
          : section === 'finances'
            ? 'agreed_amount'
            : null;

  if (required && !String(form[required] ?? '').trim()) {
    return 'Veuillez remplir le champ obligatoire.';
  }
  if (section === 'clients' && form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    return 'Adresse e-mail invalide.';
  }
  if (section === 'cases' && !form.client_id) {
    return 'Sélectionnez un client.';
  }
  if (section === 'cases' && form.status && !validCaseStatuses.includes(form.status)) {
    return 'Statut de dossier invalide.';
  }
  if (section === 'hearings' && !validDate(form.hearing_date)) {
    return 'Date invalide. Format attendu : AAAA-MM-JJ.';
  }
  if (section === 'hearings' && form.hearing_time && !timePattern.test(form.hearing_time)) {
    return 'Heure invalide. Format attendu : HH:MM.';
  }
  if (section === 'hearings' && !form.case_id) {
    return 'Sélectionnez un dossier.';
  }
  if (section === 'finances' && !form.case_id) {
    return 'Sélectionnez un dossier.';
  }
  if (
    section === 'finances' &&
    (!Number.isFinite(normalizedForm(section, form).agreed_amount) ||
      normalizedForm(section, form).agreed_amount <= 0)
  ) {
    return 'Saisissez un montant positif.';
  }
  return '';
}
