export function messageErreur(error) {
  const message = String(error?.message || error || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (message.includes('ce client possede un dossier')) return "Supprimez d'abord les dossiers de ce client.";
  if (message.includes('ce dossier possede une audience ou des honoraires')) return "Supprimez d'abord les audiences et les honoraires de ce dossier.";
  if (message.includes('element introuvable')) return 'Élément introuvable. Actualisez la liste.';
  if (message.includes('donnees locales invalides')) return 'Les données locales sont invalides. Réinitialisez la démonstration dans les paramètres.';
  if (message.includes('invalid login credentials')) return 'Adresse e-mail ou mot de passe incorrect.';
  if (message.includes('email not confirmed')) return 'Veuillez confirmer votre adresse e-mail.';
  if (message.includes('user already registered') || message.includes('already registered') || message.includes('email already')) return 'Cette adresse e-mail est déjà utilisée.';
  if (message.includes('weak password') || message.includes('password too weak') || message.includes('password should be at least')) return 'Mot de passe trop faible. Minimum 8 caractères.';
  if (message.includes('network') || message.includes('failed to fetch') || message.includes('fetch failed')) return 'Connexion impossible. Vérifiez votre accès à Internet.';
  if (message.includes('jwt') || message.includes('token')) return 'Votre session a expiré. Veuillez vous reconnecter.';
  if (message.includes('permission') || message.includes('row-level security') || message.includes('rls')) return "Vous n'avez pas les droits nécessaires pour cette opération.";
  if (message.includes('not authenticated') || message.includes('unauthorized')) return 'Session invalide. Veuillez vous reconnecter.';
  return 'Une erreur est survenue. Veuillez réessayer.';
}