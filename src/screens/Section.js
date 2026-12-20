import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { useSession } from '../context/Session';
import { usePreferences } from '../context/Preferences';
import {
  clearLocalFirmCache,
  deleteRecord,
  getRecordsWithMeta,
  permissionsForRole,
  saveRecord,
} from '../lib/records';
import { messageErreur } from '../lib/errors';
import { normalizedForm, validateForm } from '../lib/validation';
import { formatMad, hearingUrgencyBadge } from './Home';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  Field,
  FilterChips,
  Icon,
  LoadingState,
  Page,
  SearchBar,
  StatCard,
  ThemedText,
  radius,
  space,
  styles,
  useTheme,
} from '../ui';

export const CASE_STATUS_META = {
  active: { label: 'En cours', variant: 'success' },
  closed: { label: 'Clôturé', variant: 'muted' },
  archived: { label: 'Archivé', variant: 'warning' },
};

const definitions = {
  clients: {
    title: 'Clients',
    icon: 'people-outline',
    emptyTitle: 'Aucun client',
    emptyItem: 'client',
    table: 'clients',
    label: 'full_name',
    searchFields: ['full_name', 'phone', 'email', 'national_id'],
    fields: [
      ['full_name', 'Nom complet *', 'default'],
      ['phone', 'Téléphone', 'phone-pad'],
      ['email', 'Adresse e-mail', 'email-address'],
      ['national_id', "Numéro de carte d'identité (CIN)", 'default'],
    ],
  },
  cases: {
    title: 'Dossiers',
    icon: 'folder-open-outline',
    emptyTitle: 'Aucun dossier',
    emptyItem: 'dossier',
    table: 'cases',
    label: 'case_number',
    relation: 'client_id',
    searchFields: ['case_number', 'case_type', 'court_first', 'opponent_name'],
    fields: [
      ['case_number', 'Numéro du dossier *', 'default'],
      ['case_type', 'Type de dossier (Civil, Commercial, Famille...)', 'default'],
      ['court_first', 'Tribunal', 'default'],
      ['opponent_name', 'Partie adverse', 'default'],
    ],
  },
  hearings: {
    title: 'Agenda et audiences',
    icon: 'calendar-outline',
    emptyTitle: 'Aucune audience',
    emptyItem: 'audience',
    table: 'hearings',
    label: 'hearing_date',
    relation: 'case_id',
    searchFields: ['hearing_date', 'court', 'notes'],
    fields: [
      ['hearing_date', "Date de l'audience *", 'date'],
      ['hearing_time', 'Heure (HH:MM)', 'time'],
      ['court', 'Tribunal / Salle', 'default'],
      ['notes', 'Notes', 'default', true],
    ],
  },
  finances: {
    title: 'Honoraires et finances',
    icon: 'wallet-outline',
    emptyTitle: 'Aucun honoraire',
    emptyItem: 'honoraire',
    table: 'case_fees',
    label: 'agreed_amount',
    relation: 'case_id',
    searchFields: ['notes'],
    fields: [
      ['agreed_amount', 'Montant convenu (MAD) *', 'decimal-pad'],
      ['notes', 'Notes de facturation', 'default', true],
    ],
  },
};

function localTodayIso() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function ChoiceList({ title, choices, selected, onSelect, labelKey }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <ThemedText variant="muted">{title}</ThemedText>
      {choices.length === 0 ? (
        <ThemedText variant="error">
          {`Ajoutez d'abord ${labelKey === 'full_name' ? 'un client' : 'un dossier'}.`}
        </ThemedText>
      ) : (
        choices.map((item) => {
          const isSelected = selected === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => onSelect(item.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                backgroundColor: isSelected ? colors.goldLight : colors.inputBg,
                borderColor: isSelected ? colors.gold : colors.border,
                borderWidth: isSelected ? 2 : 1,
                borderRadius: radius.md,
                paddingHorizontal: space.md,
                paddingVertical: space.sm + 2,
              }}
            >
              {isSelected && <Icon name="checkmark-circle" size={18} color={colors.gold} />}
              <ThemedText variant="body" style={{ fontWeight: isSelected ? '700' : '400' }}>
                {item[labelKey]}
              </ThemedText>
            </Pressable>
          );
        })
      )}
    </View>
  );
}

function Settings({ navigation }) {
  const { firm, member, signOut } = useSession();
  const { darkMode, toggleDarkMode } = usePreferences();
  const [error, setError] = useState('');
  const [cacheNotice, setCacheNotice] = useState('');
  const perms = permissionsForRole(member?.role);
  const roleLabel =
    { owner: 'Propriétaire', lawyer: 'Avocat', secretary: 'Secrétaire' }[member?.role] || '—';

  async function handleClearCache() {
    setError('');
    setCacheNotice('');
    try {
      await clearLocalFirmCache(firm?.id);
      setCacheNotice('Le cache local hors-ligne du cabinet a été vidé.');
    } catch (cause) {
      setError(messageErreur(cause));
    }
  }

  return (
    <Page>
      <ThemedText variant="title">Paramètres</ThemedText>

      <Card style={{ gap: space.xs }}>
        <ThemedText variant="subtitle">{firm?.name || 'Cabinet'}</ThemedText>
        <ThemedText variant="muted">Membre : {member?.full_name || '—'}</ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 4 }}>
          <Badge variant="primary">{roleLabel}</Badge>
          <ThemedText variant="muted">
            {perms.canDelete
              ? 'Droits complets (création, modification, suppression)'
              : perms.canUpdate
                ? 'Création et modification autorisées'
                : 'Création et consultation'}
          </ThemedText>
        </View>
      </Card>

      <Divider />

      <Card style={{ gap: space.sm }}>
        <ThemedText variant="sectionTitle">Apparence (stockage local AsyncStorage)</ThemedText>
        <ThemedText variant="muted">
          Ce thème est enregistré sur votre téléphone et conservé après redémarrage.
        </ThemedText>
        <Button
          title={darkMode ? 'Passer en mode clair' : 'Activer le mode sombre'}
          icon={darkMode ? 'sunny-outline' : 'moon-outline'}
          variant="secondary"
          onPress={() => toggleDarkMode().catch((cause) => setError(messageErreur(cause)))}
        />
      </Card>

      <Card style={{ gap: space.sm }}>
        <ThemedText variant="sectionTitle">Cache hors-ligne</ThemedText>
        <ThemedText variant="muted">
          Les listes du cabinet sont mises en cache localement pour rester consultables en cas de
          coupure réseau momentanée.
        </ThemedText>
        <Button
          title="Vider le cache local"
          icon="trash-outline"
          variant="secondary"
          onPress={handleClearCache}
        />
        {Boolean(cacheNotice) && <ThemedText variant="success">{cacheNotice}</ThemedText>}
      </Card>

      {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}

      <Divider />
      <Button
        title="Se déconnecter"
        icon="log-out-outline"
        variant="danger"
        onPress={() =>
          signOut()
            .then(() => navigation.reset({ index: 0, routes: [{ name: 'Accueil' }] }))
            .catch((cause) => setError(messageErreur(cause)))
        }
      />
    </Page>
  );
}

export default function Section({ route, navigation }) {
  const { section, prefillRelationId, autoOpenCreate } = route.params || {};
  const { session, member, firm } = useSession();
  const { colors } = useTheme();
  const def = definitions[section];
  const perms = permissionsForRole(member?.role);

  const initialAutoOpen = Boolean(autoOpenCreate && def && perms.canCreate);
  const [records, setRecords] = useState([]);
  const [related, setRelated] = useState([]);
  const [fromCache, setFromCache] = useState(false);
  const [form, setForm] = useState(() =>
    initialAutoOpen
      ? {
          ...(def?.relation && prefillRelationId ? { [def.relation]: prefillRelationId } : {}),
          ...(section === 'cases' ? { status: 'active' } : {}),
        }
      : {}
  );
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(initialAutoOpen);
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hearingFilter, setHearingFilter] = useState('all');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [datePickerField, setDatePickerField] = useState(null);

  const refresh = useCallback(async () => {
    if (!def || !firm) return;
    setLoadingRecords(true);
    try {
      const [mainRes, relRes] = await Promise.all([
        getRecordsWithMeta(def.table, firm.id),
        def.relation
          ? getRecordsWithMeta(section === 'cases' ? 'clients' : 'cases', firm.id)
          : Promise.resolve({ rows: [], fromCache: false }),
      ]);
      setRecords(mainRes.rows);
      setRelated(relRes.rows);
      setFromCache(Boolean(mainRes.fromCache || relRes.fromCache));
      setError('');
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setLoadingRecords(false);
    }
  }, [def, firm, section]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  useEffect(() => {
    if (!session) navigation.reset({ index: 0, routes: [{ name: 'Accueil' }] });
  }, [session, navigation]);

  function openForm(item = null) {
    Keyboard.dismiss();
    setError('');
    setConfirmId(null);
    setEditingId(item?.id || null);
    setForm(
      item
        ? {
            ...Object.fromEntries(def.fields.map(([key]) => [key, String(item[key] ?? '')])),
            ...(def.relation ? { [def.relation]: item[def.relation] || '' } : {}),
            ...(section === 'cases' ? { status: item.status || 'active' } : {}),
          }
        : {
            ...(section === 'cases' ? { status: 'active' } : {}),
          }
    );
    setShowForm(true);
  }

  function handleDateChange(_event, selectedDate) {
    const field = datePickerField;
    if (field && selectedDate) {
      if (field === 'hearing_date') {
        const yyyy = selectedDate.getFullYear();
        const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const dd = String(selectedDate.getDate()).padStart(2, '0');
        setForm((prev) => ({ ...prev, [field]: `${yyyy}-${mm}-${dd}` }));
      } else if (field === 'hearing_time') {
        const hh = String(selectedDate.getHours()).padStart(2, '0');
        const mm = String(selectedDate.getMinutes()).padStart(2, '0');
        setForm((prev) => ({ ...prev, [field]: `${hh}:${mm}` }));
      }
    }
    setShowDatePicker(false);
    setShowTimePicker(false);
    setDatePickerField(null);
  }

  function openDatePicker(field) {
    setDatePickerField(field);
    if (field === 'hearing_time') setShowTimePicker(true);
    else setShowDatePicker(true);
  }

  async function save() {
    const validationError = validateForm(section, form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const values = normalizedForm(section, form);
      if (!editingId && section === 'clients') values.client_type = 'individual';
      if (!editingId && section === 'cases') values.current_stage = 'first_instance';
      if (!editingId && section === 'hearings') values.stage = 'first_instance';
      await saveRecord(def.table, firm.id, values, editingId);
      setShowForm(false);
      setEditingId(null);
      setForm({});
      await refresh();
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    setBusy(true);
    setError('');
    try {
      await deleteRecord(def.table, firm.id, id);
      setConfirmId(null);
      await refresh();
    } catch (cause) {
      setError(messageErreur(cause));
    } finally {
      setBusy(false);
    }
  }

  const relatedLabel = section === 'cases' ? 'full_name' : 'case_number';

  const filteredRecords = useMemo(() => {
    const today = localTodayIso();
    let list = records.filter((item) =>
      def
        ? def.searchFields.some((field) =>
            String(item[field] || '').toLowerCase().includes(searchTerm.toLowerCase())
          )
        : true
    );

    if (section === 'cases' && statusFilter !== 'all') {
      list = list.filter((item) => (item.status || 'active') === statusFilter);
    }

    if (section === 'hearings') {
      if (hearingFilter === 'upcoming') {
        list = list.filter((item) => item.hearing_date >= today);
      } else if (hearingFilter === 'past') {
        list = list.filter((item) => item.hearing_date < today);
      }
      list = [...list].sort((a, b) =>
        hearingFilter === 'upcoming'
          ? `${a.hearing_date} ${a.hearing_time || '99:99'}`.localeCompare(
              `${b.hearing_date} ${b.hearing_time || '99:99'}`
            )
          : `${b.hearing_date} ${b.hearing_time || ''}`.localeCompare(
              `${a.hearing_date} ${a.hearing_time || ''}`
            )
      );
    }

    return list;
  }, [records, searchTerm, def, section, statusFilter, hearingFilter]);

  const financeSummary = useMemo(() => {
    if (section !== 'finances') return null;
    const total = records.reduce((sum, item) => sum + (Number(item.agreed_amount) || 0), 0);
    const uniqueCases = new Set(records.map((item) => item.case_id).filter(Boolean)).size;
    return { total, uniqueCases };
  }, [records, section]);

  if (!session) return null;
  if (section === 'settings') return <Settings navigation={navigation} />;
  if (!def) {
    return (
      <Page>
        <ThemedText variant="title">Page introuvable</ThemedText>
      </Page>
    );
  }
  if (!firm) return <LoadingState message="Chargement du cabinet..." />;

  const labelFor = (item) => {
    if (section === 'finances') return formatMad(item.agreed_amount);
    if (section === 'hearings') {
      return `${item.hearing_date} ${item.hearing_time ? `à ${item.hearing_time}` : ''}`;
    }
    return String(item[def.label] || '—');
  };

  return (
    <Page>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: space.sm,
        }}
      >
        <ThemedText variant="title" style={{ flex: 1 }}>
          {def.title}
        </ThemedText>
        {perms.canCreate && !showForm && (
          <Button
            title="Ajouter"
            icon="add-outline"
            variant="primary"
            onPress={() => openForm()}
          />
        )}
      </View>

      {fromCache && (
        <Card style={{ borderColor: colors.warning, backgroundColor: colors.warningBg }}>
          <ThemedText variant="bodySm" color={colors.warning}>
            Hors connexion : consultation depuis le cache local AsyncStorage.
          </ThemedText>
        </Card>
      )}

      {section === 'finances' && financeSummary && (
        <View style={styles.row}>
          <StatCard
            label="Total convenu"
            value={formatMad(financeSummary.total)}
            icon="wallet-outline"
          />
          <StatCard
            label="Dossiers facturés"
            value={financeSummary.uniqueCases}
            icon="folder-open-outline"
          />
        </View>
      )}

      {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}

      {records.length > 0 && (
        <SearchBar
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder={`Rechercher dans ${def.title.toLowerCase()}...`}
          onClear={() => setSearchTerm('')}
        />
      )}

      {section === 'cases' && (
        <FilterChips
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            ['all', 'Tous'],
            ['active', 'En cours'],
            ['closed', 'Clôturés'],
            ['archived', 'Archivés'],
          ]}
        />
      )}

      {section === 'hearings' && (
        <FilterChips
          value={hearingFilter}
          onChange={setHearingFilter}
          options={[
            ['all', 'Toutes'],
            ['upcoming', 'À venir'],
            ['past', 'Passées'],
          ]}
        />
      )}

      {showForm && (
        <Card style={{ gap: space.md }}>
          <ThemedText variant="subtitle">{editingId ? 'Modifier' : 'Ajouter'}</ThemedText>

          {Boolean(def.relation) && (
            <ChoiceList
              title={section === 'cases' ? 'Client du dossier *' : 'Dossier concerné *'}
              choices={related}
              selected={form[def.relation]}
              onSelect={(id) => setForm({ ...form, [def.relation]: id })}
              labelKey={relatedLabel}
            />
          )}

          {section === 'cases' && (
            <View style={{ gap: space.xs }}>
              <ThemedText variant="muted">Statut du dossier</ThemedText>
              <FilterChips
                value={form.status || 'active'}
                onChange={(nextStatus) => setForm({ ...form, status: nextStatus })}
                options={[
                  ['active', 'En cours'],
                  ['closed', 'Clôturé'],
                  ['archived', 'Archivé'],
                ]}
              />
            </View>
          )}

          {def.fields.map((fieldDef) => {
            const [key, label, type, multiline] = fieldDef;
            if (type === 'date' && Platform.OS !== 'web') {
              return (
                <Field key={key} label={label}>
                  <Button
                    variant="secondary"
                    icon="calendar-outline"
                    title={form[key] || 'Choisir la date'}
                    onPress={() => openDatePicker(key)}
                    style={{ width: '100%' }}
                  />
                </Field>
              );
            }
            if (type === 'time' && Platform.OS !== 'web') {
              return (
                <Field key={key} label={label}>
                  <Button
                    variant="secondary"
                    icon="time-outline"
                    title={form[key] || "Choisir l'heure"}
                    onPress={() => openDatePicker(key)}
                    style={{ width: '100%' }}
                  />
                </Field>
              );
            }
            return (
              <Field
                key={key}
                label={label}
                value={form[key] || ''}
                onChangeText={(value) => setForm({ ...form, [key]: value })}
                keyboardType={type === 'date' || type === 'time' ? 'default' : type}
                placeholder={
                  type === 'date' ? 'AAAA-MM-JJ' : type === 'time' ? 'HH:MM' : undefined
                }
                multiline={multiline}
              />
            );
          })}

          <View style={styles.row}>
            <Button
              title={busy ? 'Enregistrement...' : 'Enregistrer'}
              icon="checkmark-circle-outline"
              disabled={busy}
              onPress={save}
              loading={busy}
            />
            <Button
              title="Annuler"
              variant="secondary"
              onPress={() => {
                setShowForm(false);
                setEditingId(null);
                setError('');
              }}
            />
          </View>
        </Card>
      )}

      {showDatePicker && (
        <DateTimePicker
          testID="datePicker"
          value={form[datePickerField] ? new Date(form[datePickerField]) : new Date()}
          mode="date"
          is24Hour
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date('2020-01-01')}
          maximumDate={new Date('2035-12-31')}
        />
      )}
      {showTimePicker && (
        <DateTimePicker
          testID="timePicker"
          value={
            form[datePickerField]
              ? new Date(`1970-01-01T${form[datePickerField]}:00`)
              : new Date()
          }
          mode="time"
          is24Hour
          display="default"
          onChange={handleDateChange}
        />
      )}

      <Divider />

      {loadingRecords ? (
        <LoadingState message="Chargement..." />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon={def.icon}
          title={
            searchTerm || statusFilter !== 'all' || hearingFilter !== 'all'
              ? 'Aucun résultat'
              : def.emptyTitle
          }
          message={
            searchTerm
              ? `Aucun résultat pour "${searchTerm}".`
              : `Commencez par ajouter un ${def.emptyItem}.`
          }
          actionLabel={perms.canCreate ? 'Ajouter' : null}
          onAction={perms.canCreate ? () => openForm() : null}
        />
      ) : (
        <View style={{ gap: space.sm }}>
          {filteredRecords.map((item) => {
            const caseMeta =
              section === 'cases'
                ? CASE_STATUS_META[item.status || 'active'] || CASE_STATUS_META.active
                : null;
            const hearingBadge =
              section === 'hearings' ? hearingUrgencyBadge(item.hearing_date) : null;
            const canOpenDetail = section === 'clients' || section === 'cases';

            return (
              <Card
                key={item.id}
                onPress={
                  canOpenDetail
                    ? () =>
                        navigation.navigate('FicheDetail', {
                          kind: section === 'clients' ? 'client' : 'case',
                          id: item.id,
                        })
                    : undefined
                }
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: space.md,
                  padding: space.lg,
                }}
              >
                <View style={{ flex: 1, minWidth: 185, gap: 4 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
                    <ThemedText variant="sectionTitle" style={{ fontSize: 18 }}>
                      {labelFor(item)}
                    </ThemedText>
                    {Boolean(caseMeta) && <Badge variant={caseMeta.variant}>{caseMeta.label}</Badge>}
                    {Boolean(hearingBadge) && (
                      <Badge variant={hearingBadge.variant}>{hearingBadge.label}</Badge>
                    )}
                  </View>

                  {Boolean(def.relation) && (
                    <ThemedText variant="muted">
                      {section === 'cases' ? 'Client' : 'Dossier'} :{' '}
                      {related.find((row) => row.id === item[def.relation])?.[relatedLabel] || '—'}
                    </ThemedText>
                  )}
                  {Boolean(item.case_type) && (
                    <ThemedText variant="muted">Type : {item.case_type}</ThemedText>
                  )}
                  {Boolean(item.court_first) && (
                    <ThemedText variant="muted">Tribunal : {item.court_first}</ThemedText>
                  )}
                  {Boolean(item.opponent_name) && (
                    <ThemedText variant="muted">Partie adverse : {item.opponent_name}</ThemedText>
                  )}
                  {Boolean(item.court) && (
                    <ThemedText variant="muted">Tribunal : {item.court}</ThemedText>
                  )}
                  {Boolean(item.phone) && (
                    <ThemedText variant="muted">Téléphone : {item.phone}</ThemedText>
                  )}
                  {Boolean(item.email) && (
                    <ThemedText variant="muted">E-mail : {item.email}</ThemedText>
                  )}
                  {Boolean(item.national_id) && (
                    <ThemedText variant="muted">CIN : {item.national_id}</ThemedText>
                  )}
                  {Boolean(item.notes) && (
                    <ThemedText variant="muted" style={{ fontStyle: 'italic' }}>
                      {item.notes}
                    </ThemedText>
                  )}
                  {canOpenDetail && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <ThemedText variant="caption" color={colors.gold}>
                        Voir la fiche complète
                      </ThemedText>
                      <Icon name="chevron-forward" size={14} color={colors.gold} />
                    </View>
                  )}
                </View>

                {(perms.canUpdate || perms.canDelete) && (
                  <View style={{ flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' }}>
                    {perms.canUpdate && (
                      <Button
                        title="Modifier"
                        icon="create-outline"
                        variant="ghost"
                        onPress={() => openForm(item)}
                        style={{ paddingHorizontal: space.sm }}
                      />
                    )}
                    {perms.canDelete && (
                      <Button
                        title="Supprimer"
                        icon="trash-outline"
                        variant="ghost"
                        onPress={() => setConfirmId(item.id)}
                        style={{ paddingHorizontal: space.sm }}
                      />
                    )}
                  </View>
                )}

                {confirmId === item.id && (
                  <View
                    style={{
                      width: '100%',
                      gap: space.sm,
                      marginTop: space.sm,
                      paddingTop: space.sm,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                    }}
                  >
                    <ThemedText variant="error">Confirmer la suppression définitive ?</ThemedText>
                    <View style={styles.row}>
                      <Button
                        title="Confirmer"
                        icon="trash-outline"
                        variant="danger"
                        disabled={busy}
                        onPress={() => remove(item.id)}
                      />
                      <Button
                        title="Annuler"
                        variant="ghost"
                        onPress={() => setConfirmId(null)}
                      />
                    </View>
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      )}

      <Divider />
      <Button
        title="Actualiser"
        icon="refresh-outline"
        variant="secondary"
        onPress={refresh}
        disabled={loadingRecords || busy}
      />
    </Page>
  );
}
