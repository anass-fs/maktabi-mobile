import React, { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSession } from '../context/Session';
import { getRecords, permissionsForRole } from '../lib/records';
import { messageErreur } from '../lib/errors';
import { formatMad, hearingUrgencyBadge } from './Home';
import { CASE_STATUS_META } from './Section';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  Icon,
  LoadingState,
  Page,
  StatCard,
  ThemedText,
  space,
  styles,
  useTheme,
} from '../ui';

export default function Detail({ route, navigation }) {
  const { kind, id } = route.params || {};
  const { firm, member } = useSession();
  const { colors } = useTheme();
  const perms = permissionsForRole(member?.role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [client, setClient] = useState(null);
  const [caseItem, setCaseItem] = useState(null);
  const [clientCases, setClientCases] = useState([]);
  const [caseHearings, setCaseHearings] = useState([]);
  const [caseFees, setCaseFees] = useState([]);

  const loadDetail = useCallback(async () => {
    if (!firm || !id) return;
    setLoading(true);
    setError('');
    try {
      if (kind === 'client') {
        const [clients, cases] = await Promise.all([
          getRecords('clients', firm.id),
          getRecords('cases', firm.id),
        ]);
        const foundClient = clients.find((c) => c.id === id) || null;
        setClient(foundClient);
        setClientCases(cases.filter((c) => c.client_id === id));
      } else {
        const [cases, clients, hearings, fees] = await Promise.all([
          getRecords('cases', firm.id),
          getRecords('clients', firm.id),
          getRecords('hearings', firm.id),
          getRecords('case_fees', firm.id),
        ]);
        const foundCase = cases.find((c) => c.id === id) || null;
        setCaseItem(foundCase);
        setClient(
          foundCase ? clients.find((c) => c.id === foundCase.client_id) || null : null
        );
        setCaseHearings(
          hearings
            .filter((h) => h.case_id === id)
            .sort((a, b) =>
              `${b.hearing_date} ${b.hearing_time || ''}`.localeCompare(
                `${a.hearing_date} ${a.hearing_time || ''}`
              )
            )
        );
        setCaseFees(fees.filter((f) => f.case_id === id));
      }
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setLoading(false);
    }
  }, [firm, id, kind]);

  useFocusEffect(
    useCallback(() => {
      void loadDetail();
    }, [loadDetail])
  );

  function openExternalUrl(url) {
    Linking.openURL(url).catch(() => {
      setError("Impossible d'ouvrir cette action sur cet appareil.");
    });
  }

  if (loading) return <LoadingState message="Chargement de la fiche..." />;

  if (kind === 'client') {
    if (!client) {
      return (
        <Page>
          <EmptyState
            icon="people-outline"
            title="Client introuvable"
            message={error || 'Ce client a été supprimé ou est inaccessible.'}
            actionLabel="Retour aux clients"
            onAction={() => navigation.navigate('clients')}
          />
        </Page>
      );
    }

    return (
      <Page>
        <Card style={{ gap: space.sm }}>
          <ThemedText variant="title">{client.full_name}</ThemedText>
          <ThemedText variant="muted">
            Téléphone : {client.phone || 'Non renseigné'}
          </ThemedText>
          <ThemedText variant="muted">
            Adresse e-mail : {client.email || 'Non renseignée'}
          </ThemedText>
          <ThemedText variant="muted">
            Carte d&apos;identité (CIN) : {client.national_id || 'Non renseignée'}
          </ThemedText>

          {(Boolean(client.phone) || Boolean(client.email)) && (
            <View style={[styles.row, { marginTop: space.xs }]}>
              {Boolean(client.phone) && (
                <Button
                  title="Appeler"
                  icon="call-outline"
                  variant="secondary"
                  onPress={() => openExternalUrl(`tel:${client.phone}`)}
                />
              )}
              {Boolean(client.email) && (
                <Button
                  title="Envoyer un e-mail"
                  icon="mail-outline"
                  variant="secondary"
                  onPress={() => openExternalUrl(`mailto:${client.email}`)}
                />
              )}
            </View>
          )}
        </Card>

        {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}

        <Divider />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: space.sm,
          }}
        >
          <ThemedText variant="sectionTitle">
            Dossiers de ce client ({clientCases.length})
          </ThemedText>
          {perms.canCreate && (
            <Button
              title="Nouveau dossier"
              icon="add-outline"
              variant="primary"
              onPress={() =>
                navigation.navigate('cases', {
                  section: 'cases',
                  prefillRelationId: client.id,
                  autoOpenCreate: true,
                })
              }
            />
          )}
        </View>

        {clientCases.length === 0 ? (
          <EmptyState
            icon="folder-open-outline"
            title="Aucun dossier rattaché"
            message="Ce client n'a encore aucun dossier enregistré."
          />
        ) : (
          <View style={{ gap: space.sm }}>
            {clientCases.map((c) => {
              const statusMeta =
                CASE_STATUS_META[c.status || 'active'] || CASE_STATUS_META.active;
              return (
                <Card
                  key={c.id}
                  onPress={() =>
                    navigation.push('FicheDetail', { kind: 'case', id: c.id })
                  }
                  style={{ gap: 4 }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <ThemedText variant="sectionTitle">{c.case_number}</ThemedText>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </View>
                  {Boolean(c.case_type) && (
                    <ThemedText variant="muted">Type : {c.case_type}</ThemedText>
                  )}
                  {Boolean(c.court_first) && (
                    <ThemedText variant="muted">Tribunal : {c.court_first}</ThemedText>
                  )}
                  {Boolean(c.opponent_name) && (
                    <ThemedText variant="muted">
                      Partie adverse : {c.opponent_name}
                    </ThemedText>
                  )}
                </Card>
              );
            })}
          </View>
        )}
      </Page>
    );
  }

  if (!caseItem) {
    return (
      <Page>
        <EmptyState
          icon="folder-open-outline"
          title="Dossier introuvable"
          message={error || 'Ce dossier a été supprimé ou est inaccessible.'}
          actionLabel="Retour aux dossiers"
          onAction={() => navigation.navigate('cases')}
        />
      </Page>
    );
  }

  const caseStatus =
    CASE_STATUS_META[caseItem.status || 'active'] || CASE_STATUS_META.active;
  const totalCaseFees = caseFees.reduce(
    (sum, item) => sum + (Number(item.agreed_amount) || 0),
    0
  );

  return (
    <Page>
      <Card style={{ gap: space.xs }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: space.sm,
          }}
        >
          <ThemedText variant="title">{caseItem.case_number}</ThemedText>
          <Badge variant={caseStatus.variant}>{caseStatus.label}</Badge>
        </View>
        <ThemedText variant="muted">
          Type : {caseItem.case_type || 'Non précisé'}
        </ThemedText>
        <ThemedText variant="muted">
          Tribunal : {caseItem.court_first || 'Non précisé'}
        </ThemedText>
        <ThemedText variant="muted">
          Partie adverse : {caseItem.opponent_name || 'Non précisée'}
        </ThemedText>
      </Card>

      {client && (
        <Card
          onPress={() =>
            navigation.push('FicheDetail', { kind: 'client', id: client.id })
          }
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText variant="muted">Client rattaché</ThemedText>
            <ThemedText variant="sectionTitle">{client.full_name}</ThemedText>
            {Boolean(client.phone) && (
              <ThemedText variant="muted">{client.phone}</ThemedText>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <ThemedText variant="muted">Voir client</ThemedText>
            <Icon name="chevron-forward" size={16} color={colors.muted} />
          </View>
        </Card>
      )}

      <View style={styles.row}>
        <StatCard label="Audiences" value={caseHearings.length} icon="calendar-outline" />
        <StatCard label="Honoraires" value={formatMad(totalCaseFees)} icon="wallet-outline" />
      </View>

      {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}

      <Divider />

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: space.sm,
        }}
      >
        <ThemedText variant="sectionTitle">
          Audiences du dossier ({caseHearings.length})
        </ThemedText>
        {perms.canCreate && (
          <Button
            title="Audience"
            icon="add-outline"
            variant="secondary"
            onPress={() =>
              navigation.navigate('hearings', {
                section: 'hearings',
                prefillRelationId: caseItem.id,
                autoOpenCreate: true,
              })
            }
          />
        )}
      </View>

      {caseHearings.length === 0 ? (
        <ThemedText variant="muted">Aucune audience enregistrée sur ce dossier.</ThemedText>
      ) : (
        <View style={{ gap: space.sm }}>
          {caseHearings.map((h) => {
            const badge = hearingUrgencyBadge(h.hearing_date);
            return (
              <Card key={h.id} style={{ gap: 3 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <ThemedText variant="body" style={{ fontWeight: '600' }}>
                    {h.hearing_date} {h.hearing_time ? `à ${h.hearing_time}` : ''}
                  </ThemedText>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </View>
                {Boolean(h.court) && (
                  <ThemedText variant="muted">Tribunal : {h.court}</ThemedText>
                )}
                {Boolean(h.notes) && (
                  <ThemedText variant="muted" style={{ fontStyle: 'italic' }}>
                    {h.notes}
                  </ThemedText>
                )}
              </Card>
            );
          })}
        </View>
      )}

      <Divider />

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: space.sm,
        }}
      >
        <ThemedText variant="sectionTitle">
          Honoraires du dossier ({caseFees.length})
        </ThemedText>
        {perms.canCreate && (
          <Button
            title="Honoraires"
            icon="add-outline"
            variant="secondary"
            onPress={() =>
              navigation.navigate('finances', {
                section: 'finances',
                prefillRelationId: caseItem.id,
                autoOpenCreate: true,
              })
            }
          />
        )}
      </View>

      {caseFees.length === 0 ? (
        <ThemedText variant="muted">Aucun honoraire enregistré sur ce dossier.</ThemedText>
      ) : (
        <View style={{ gap: space.sm }}>
          {caseFees.map((f) => (
            <Card key={f.id} style={{ gap: 2 }}>
              <ThemedText variant="sectionTitle">{formatMad(f.agreed_amount)}</ThemedText>
              {Boolean(f.notes) && <ThemedText variant="muted">{f.notes}</ThemedText>}
            </Card>
          ))}
        </View>
      )}
    </Page>
  );
}
