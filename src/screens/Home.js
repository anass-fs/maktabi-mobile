import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { backend, configured } from '../lib/backend';
import { getRecordsWithMeta } from '../lib/records';
import { useSession } from '../context/Session';
import { usePreferences } from '../context/Preferences';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  Divider,
  Field,
  Icon,
  IconBadge,
  LoadingState,
  Page,
  StatCard,
  ThemedText,
  radius,
  space,
  styles,
  useTheme,
} from '../ui';
import { messageErreur } from '../lib/errors';

const modules = [
  ['clients', 'Clients', 'people-outline', 'Coordonnées, CIN et dossiers rattachés'],
  ['cases', 'Dossiers', 'folder-open-outline', 'Suivi par statut, tribunal et partie adverse'],
  ['hearings', 'Agenda et audiences', 'calendar-outline', 'Dates, heures et alertes des audiences'],
  ['finances', 'Honoraires et finances', 'wallet-outline', 'Montants convenus et total en MAD'],
  ['settings', 'Paramètres', 'settings-outline', 'Mode sombre, cache hors-ligne et session'],
];

function localIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function hearingUrgencyBadge(hearingDate) {
  const today = localIsoDate(0);
  const tomorrow = localIsoDate(1);
  if (hearingDate === today) return { label: "Aujourd'hui", variant: 'danger' };
  if (hearingDate === tomorrow) return { label: 'Demain', variant: 'warning' };
  if (hearingDate > today) return { label: 'À venir', variant: 'primary' };
  return { label: 'Passée', variant: 'muted' };
}

export function formatMad(amount) {
  const num = Number(amount || 0);
  return `${num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD`;
}

export default function Home({ navigation }) {
  const { session, member, firm, loading, error, setError, signOut } = useSession();
  const { lastEmail, saveLastEmail } = usePreferences();
  const { colors } = useTheme();

  const [emailDraft, setEmailDraft] = useState(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const email = emailDraft ?? lastEmail;

  const [stats, setStats] = useState({
    clients: 0,
    activeCases: 0,
    upcomingHearings: 0,
    totalFeesMad: 0,
  });
  const [upcomingHearings, setUpcomingHearings] = useState([]);
  const [casesById, setCasesById] = useState({});
  const [usingCache, setUsingCache] = useState(false);

  const refreshDashboard = useCallback(async () => {
    if (!session || !backend || !firm) return;
    try {
      const [clientsRes, casesRes, hearingsRes, feesRes] = await Promise.all([
        getRecordsWithMeta('clients', firm.id),
        getRecordsWithMeta('cases', firm.id),
        getRecordsWithMeta('hearings', firm.id),
        getRecordsWithMeta('case_fees', firm.id),
      ]);

      const today = localIsoDate(0);
      const activeCases = casesRes.rows.filter((c) => (c.status || 'active') === 'active').length;
      const upcoming = hearingsRes.rows
        .filter((h) => h.hearing_date >= today)
        .sort((a, b) =>
          `${a.hearing_date} ${a.hearing_time || '99:99'}`.localeCompare(
            `${b.hearing_date} ${b.hearing_time || '99:99'}`
          )
        );
      const totalFeesMad = feesRes.rows.reduce(
        (sum, row) => sum + (Number(row.agreed_amount) || 0),
        0
      );

      setCasesById(Object.fromEntries(casesRes.rows.map((c) => [c.id, c])));
      setStats({
        clients: clientsRes.rows.length,
        activeCases,
        upcomingHearings: upcoming.length,
        totalFeesMad,
      });
      setUpcomingHearings(upcoming.slice(0, 5));
      setUsingCache(
        clientsRes.fromCache || casesRes.fromCache || hearingsRes.fromCache || feesRes.fromCache
      );
    } catch {
      // L'utilisateur peut continuer à naviguer vers les modules même si l'aperçu échoue.
    }
  }, [session, firm]);

  useFocusEffect(
    useCallback(() => {
      void refreshDashboard();
    }, [refreshDashboard])
  );

  async function login() {
    setBusy(true);
    setError('');
    setResetNotice('');
    try {
      const cleanEmail = email.trim();
      const { error: authError } = await backend.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (authError) {
        setError(messageErreur(authError));
      } else {
        await saveLastEmail(cleanEmail).catch(() => {});
      }
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    const cleanEmail = email.trim();
    setError('');
    setResetNotice('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Saisissez une adresse e-mail valide pour réinitialiser votre mot de passe.');
      return;
    }
    setResetBusy(true);
    try {
      const { error: resetError } = await backend.auth.resetPasswordForEmail(cleanEmail);
      if (resetError) {
        setError(messageErreur(resetError));
      } else {
        await saveLastEmail(cleanEmail).catch(() => {});
        // Message volontairement générique : il ne révèle pas si un compte existe.
        setResetNotice(
          "Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d'être envoyé. Vérifiez aussi vos spams."
        );
      }
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setResetBusy(false);
    }
  }

  if (loading) return <LoadingState message="Chargement de la session..." />;

  if (!session) {
    return (
      <Page>
        <View style={[styles.center, { marginTop: space.xxl, gap: space.sm }]}>
          <BrandLogo size={68} />
          <ThemedText variant="title">Maktabi</ThemedText>
          <ThemedText variant="muted" style={{ textAlign: 'center' }}>
            Gestion mobile d&apos;un cabinet d&apos;avocats
          </ThemedText>
        </View>

        <Divider />

        {configured ? (
          <Card style={{ gap: space.md }}>
            <ThemedText variant="subtitle">Connexion au cabinet</ThemedText>
            <Field
              label="Adresse e-mail"
              value={email}
              onChangeText={setEmailDraft}
              keyboardType="email-address"
              placeholder="avocat@cabinet.ma"
              autoCapitalize="none"
            />
            <Field
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Votre mot de passe"
              autoCapitalize="none"
            />
            {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}
            <Button
              title={busy ? 'Connexion en cours...' : 'Se connecter'}
              icon="shield-checkmark-outline"
              disabled={busy || !email.trim() || !password}
              onPress={login}
              loading={busy}
            />
            <Button
              title={resetBusy ? 'Envoi en cours...' : 'Mot de passe oublié ?'}
              icon="mail-outline"
              variant="ghost"
              disabled={busy || resetBusy || !email.trim()}
              onPress={forgotPassword}
              loading={resetBusy}
            />
            {Boolean(resetNotice) && (
              <ThemedText variant="muted" style={{ textAlign: 'center' }}>
                {resetNotice}
              </ThemedText>
            )}
            <Divider />
            <ThemedText variant="muted" style={{ textAlign: 'center' }}>
              Nouveau cabinet sur Maktabi ?
            </ThemedText>
            <Button
              title="Créer un compte et un cabinet"
              icon="briefcase-outline"
              variant="secondary"
              onPress={() => navigation.navigate('Inscription')}
            />
          </Card>
        ) : (
          <Card style={{ gap: space.sm }}>
            <ThemedText variant="sectionTitle">Configuration Supabase requise</ThemedText>
            <ThemedText variant="muted">
              Copiez le fichier .env.example vers .env et renseignez EXPO_PUBLIC_SUPABASE_URL ainsi
              que EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, puis redémarrez Expo.
            </ThemedText>
          </Card>
        )}
      </Page>
    );
  }

  if (!member || !firm) {
    return (
      <Page>
        <Card style={{ gap: space.md }}>
          <ThemedText variant="subtitle">Aucun cabinet associé à ce compte</ThemedText>
          <ThemedText variant="muted">
            {error || 'Vérifiez votre adhésion au cabinet ou reconnectez-vous.'}
          </ThemedText>
          <Button
            title="Se déconnecter"
            icon="log-out-outline"
            variant="danger"
            onPress={() => signOut().catch((cause) => setError(messageErreur(cause)))}
          />
        </Card>
      </Page>
    );
  }

  const roleLabels = {
    owner: 'Propriétaire',
    lawyer: 'Avocat',
    secretary: 'Secrétaire',
  };
  const roleLabel = roleLabels[member.role] || member.role;

  return (
    <Page>
      <Card style={{ gap: space.sm }}>
        <View style={styles.rowCenter}>
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: radius.full,
              backgroundColor: colors.gold,
              ...styles.center,
            }}
          >
            <Text style={{ fontSize: 20, color: '#ffffff', fontWeight: '700' }}>
              {member.full_name?.charAt(0).toUpperCase() || 'M'}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <ThemedText variant="subtitle">Bonjour, {member.full_name}</ThemedText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
              <ThemedText variant="muted">{firm.name}</ThemedText>
              <Badge variant="primary">{roleLabel}</Badge>
            </View>
          </View>
        </View>
      </Card>

      {usingCache && (
        <Card style={{ borderColor: colors.warning, backgroundColor: colors.warningBg }}>
          <ThemedText variant="bodySm" color={colors.warning}>
            Mode hors connexion : affichage des dernières données enregistrées dans le cache local.
          </ThemedText>
        </Card>
      )}

      <ThemedText variant="sectionTitle">Aperçu du cabinet</ThemedText>
      <View style={styles.row}>
        <StatCard
          label="Clients"
          value={stats.clients}
          icon="people-outline"
          onPress={() => navigation.navigate('clients')}
        />
        <StatCard
          label="Dossiers en cours"
          value={stats.activeCases}
          icon="folder-open-outline"
          onPress={() => navigation.navigate('cases')}
        />
      </View>
      <View style={styles.row}>
        <StatCard
          label="Audiences à venir"
          value={stats.upcomingHearings}
          icon="calendar-outline"
          onPress={() => navigation.navigate('hearings')}
        />
        <StatCard
          label="Honoraires"
          value={formatMad(stats.totalFeesMad)}
          icon="wallet-outline"
          onPress={() => navigation.navigate('finances')}
        />
      </View>

      {upcomingHearings.length > 0 && (
        <>
          <Divider />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="sectionTitle">Prochaines audiences</ThemedText>
            <Button
              title="Voir tout"
              variant="ghost"
              onPress={() => navigation.navigate('hearings')}
            />
          </View>
          <View style={{ gap: space.sm }}>
            {upcomingHearings.map((h) => {
              const urgency = hearingUrgencyBadge(h.hearing_date);
              const linkedCase = casesById[h.case_id];
              return (
                <Card
                  key={h.id}
                  onPress={() =>
                    linkedCase
                      ? navigation.navigate('FicheDetail', { kind: 'case', id: linkedCase.id })
                      : navigation.navigate('hearings')
                  }
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <ThemedText variant="bodySm" style={{ fontWeight: '600' }}>
                      {linkedCase ? `Dossier ${linkedCase.case_number}` : 'Audience'} ·{' '}
                      {h.court || 'Tribunal non précisé'}
                    </ThemedText>
                    <ThemedText variant="muted">
                      {h.hearing_date} {h.hearing_time ? `à ${h.hearing_time}` : ''}
                    </ThemedText>
                  </View>
                  <Badge variant={urgency.variant}>{urgency.label}</Badge>
                </Card>
              );
            })}
          </View>
        </>
      )}

      <Divider />
      <ThemedText variant="sectionTitle">Modules</ThemedText>
      <View style={{ gap: space.sm }}>
        {modules.map(([route, title, iconName, subtitle]) => (
          <Card
            key={route}
            onPress={() => navigation.navigate(route)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
          >
            <IconBadge name={iconName} />
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText variant="body" style={{ fontWeight: '600' }}>
                {title}
              </ThemedText>
              <ThemedText variant="muted">{subtitle}</ThemedText>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.muted} />
          </Card>
        ))}
      </View>

      <Divider />
      <Button
        title="Se déconnecter"
        icon="log-out-outline"
        variant="danger"
        onPress={() => signOut().catch((cause) => setError(messageErreur(cause)))}
      />
    </Page>
  );
}
