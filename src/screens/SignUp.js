import React, { useState } from 'react';
import { View } from 'react-native';
import { backend, configured } from '../lib/backend';
import { usePreferences } from '../context/Preferences';
import {
  BrandLogo,
  Button,
  Card,
  Divider,
  Field,
  IconBadge,
  LoadingState,
  Page,
  ThemedText,
  space,
  styles,
} from '../ui';
import { messageErreur } from '../lib/errors';

export default function SignUp({ navigation }) {
  const { saveLastEmail } = usePreferences();
  const [fullName, setFullName] = useState('');
  const [firmName, setFirmName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('form');
  const [error, setLocalError] = useState('');

  function validateSignUp() {
    if (!fullName.trim()) return 'Le nom complet est requis.';
    if (!firmName.trim()) return 'Le nom du cabinet est requis.';
    if (!email.trim()) return "L'adresse e-mail est requise.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Adresse e-mail invalide.';
    if (!password) return 'Le mot de passe est requis.';
    if (password.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
    if (password !== confirmPassword) return 'Les mots de passe ne correspondent pas.';
    return '';
  }

  async function signUp() {
    const validationError = validateSignUp();
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setBusy(true);
    setLocalError('');
    try {
      const cleanEmail = email.trim();
      const { error: authError, data } = await backend.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: fullName.trim(), firm_name: firmName.trim() } },
      });

      if (authError) {
        setLocalError(messageErreur(authError));
        return;
      }

      await saveLastEmail(cleanEmail).catch(() => {});

      if (data?.session) {
        setStep('creating-firm');
        const { error: rpcError } = await backend.rpc('create_new_firm_with_owner', {
          p_name: firmName.trim(),
          p_full_name: fullName.trim(),
        });
        if (rpcError) throw rpcError;
        navigation.reset({ index: 0, routes: [{ name: 'Accueil' }] });
      } else {
        setStep('email-sent');
      }
    } catch (cause) {
      setLocalError(messageErreur(cause));
      setStep('form');
    } finally {
      setBusy(false);
    }
  }

  function goToLogin() {
    navigation.navigate('Accueil');
  }

  if (!configured) {
    return (
      <Page>
        <Card style={{ gap: space.md }}>
          <ThemedText variant="sectionTitle">Configuration Supabase absente</ThemedText>
          <ThemedText variant="muted">
            Configurez le fichier .env avant de créer un compte.
          </ThemedText>
          <Button title="Retour à la connexion" variant="secondary" onPress={goToLogin} />
        </Card>
      </Page>
    );
  }

  if (step === 'creating-firm') {
    return <LoadingState message="Création de votre cabinet..." />;
  }

  if (step === 'email-sent') {
    return (
      <Page>
        <View style={[styles.center, { marginTop: space.xxl, gap: space.sm }]}>
          <IconBadge name="mail-outline" size={64} iconSize={30} />
          <ThemedText variant="title">Vérifiez votre e-mail</ThemedText>
        </View>
        <Divider />
        <Card style={{ gap: space.md }}>
          <ThemedText variant="body">
            Un lien de confirmation a été envoyé à {email.trim()}.
          </ThemedText>
          <ThemedText variant="muted">
            Confirmez votre adresse e-mail, puis revenez vous connecter.
          </ThemedText>
          {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}
          <Button title="Aller à la connexion" variant="primary" onPress={goToLogin} />
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <View style={[styles.center, { marginTop: space.lg, gap: space.xs }]}>
        <BrandLogo size={58} />
        <ThemedText variant="title">Créer un cabinet</ThemedText>
        <ThemedText variant="muted" style={{ textAlign: 'center' }}>
          Créez votre compte propriétaire et votre espace cabinet
        </ThemedText>
      </View>

      <Divider />

      <Card style={{ gap: space.md }}>
        <Field
          label="Votre nom complet"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Ex. Me Salma Alaoui"
          autoCapitalize="words"
        />
        <Field
          label="Nom du cabinet d'avocats"
          value={firmName}
          onChangeText={setFirmName}
          placeholder="Ex. Cabinet Alaoui & Associés"
          autoCapitalize="words"
        />
        <Field
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          placeholder="contact@cabinet.ma"
          autoCapitalize="none"
        />
        <Field
          label="Mot de passe (minimum 8 caractères)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <Field
          label="Confirmer le mot de passe"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}
        <Button
          title={busy ? 'Création en cours...' : 'Créer le compte et le cabinet'}
          icon="briefcase-outline"
          disabled={busy}
          onPress={signUp}
          loading={busy}
        />
      </Card>

      <Card style={{ gap: space.sm }}>
        <ThemedText variant="muted" style={{ textAlign: 'center' }}>
          Vous avez déjà un compte ?
        </ThemedText>
        <Button title="Retour à la connexion" variant="ghost" onPress={goToLogin} />
      </Card>
    </Page>
  );
}
