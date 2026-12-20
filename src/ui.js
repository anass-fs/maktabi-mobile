import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { usePreferences } from './context/Preferences';

// =============================================================================
// DESIGN TOKENS — Thèmes Clair & Sombre
// =============================================================================
export const lightPalette = {
  bg: '#f6f5f1',
  ink: '#172130',
  gold: '#9c7735',
  goldLight: '#f4ecd8',
  card: '#ffffff',
  inputBg: '#ffffff',
  border: '#e7e2d7',
  muted: '#68717d',
  danger: '#a62d2d',
  dangerBg: '#fdf0f0',
  success: '#2d7a4d',
  successBg: '#eefaf2',
  warning: '#b4690e',
  warningBg: '#fdf6e3',
  headerBg: '#172130',
  primaryBtnBg: '#172130',
  primaryBtnText: '#ffffff',
};

export const darkPalette = {
  bg: '#0f1622',
  ink: '#f1f4f9',
  gold: '#d4a857',
  goldLight: '#2a2418',
  card: '#1a2333',
  inputBg: '#131b28',
  border: '#2c394f',
  muted: '#9ba6b5',
  danger: '#f07171',
  dangerBg: '#331a1e',
  success: '#5cd18b',
  successBg: '#163024',
  warning: '#f0b24a',
  warningBg: '#332714',
  headerBg: '#0b1019',
  primaryBtnBg: '#d4a857',
  primaryBtnText: '#101722',
};

export const palette = lightPalette;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
};

export const typo = {
  h1: { fontSize: 30, fontWeight: '700', lineHeight: 38 },
  h2: { fontSize: 22, fontWeight: '700', lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  bodySm: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  button: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 };

export const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
};

export function useTheme() {
  const prefs = usePreferences();
  const darkMode = Boolean(prefs?.darkMode);
  return {
    darkMode,
    colors: darkMode ? darkPalette : lightPalette,
  };
}

export const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: space.lg,
    gap: space.md,
    paddingBottom: space.xxxl,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  center: { justifyContent: 'center', alignItems: 'center' },
});

// =============================================================================
// ICÔNES VECTORIELLES PROFESSIONNELLES (@expo/vector-icons)
// =============================================================================

export function Icon({ name, size = 20, color, style }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={size} color={color || colors.ink} style={style} />;
}

export function IconBadge({ name, size = 42, iconSize = 20, style }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: colors.goldLight,
          borderWidth: 1,
          borderColor: colors.border,
          justifyContent: 'center',
          alignItems: 'center',
        },
        style,
      ]}
    >
      <Ionicons name={name} size={iconSize} color={colors.gold} />
    </View>
  );
}

export function BrandLogo({ size = 64 }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.xl,
        backgroundColor: colors.headerBg,
        borderWidth: 2,
        borderColor: colors.gold,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadow.md,
      }}
    >
      <MaterialCommunityIcons name="scale-balance" size={Math.round(size * 0.5)} color="#d4a857" />
    </View>
  );
}

// =============================================================================
// COMPOSANTS RÉUTILISABLES (compatibles Mode Clair & Mode Sombre)
// =============================================================================

export function Page({ children, style, contentStyle }) {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={[{ flex: 1, backgroundColor: colors.bg }, style]}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function ThemedText({ variant = 'body', color, style, children, ...props }) {
  const { colors } = useTheme();
  const variantMap = {
    title: { ...typo.h1, color: colors.ink },
    subtitle: { ...typo.h2, color: colors.ink },
    sectionTitle: { ...typo.h3, color: colors.ink },
    body: { ...typo.body, color: colors.ink },
    bodySm: { ...typo.bodySm, color: colors.ink },
    muted: { ...typo.bodySm, color: colors.muted },
    caption: { ...typo.caption, color: colors.muted },
    error: { ...typo.bodySm, color: colors.danger },
    success: { ...typo.bodySm, color: colors.success },
  };
  const resolved = variantMap[variant] || variantMap.body;
  return (
    <Text style={[resolved, color ? { color } : null, style]} {...props}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, ...props }) {
  const { colors } = useTheme();
  const cardStyle = [
    {
      backgroundColor: colors.card,
      padding: space.lg,
      borderRadius: radius.lg,
      gap: space.sm,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadow.sm,
    },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && { opacity: 0.88 }]}
        android_ripple={{ color: colors.goldLight }}
        {...props}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} {...props}>
      {children}
    </View>
  );
}

export function Button({
  title,
  icon,
  onPress,
  disabled,
  variant = 'primary',
  loading,
  style,
  children,
}) {
  const { colors } = useTheme();
  const variantStyles = {
    primary: [
      {
        backgroundColor: colors.primaryBtnBg,
        paddingVertical: space.md,
        paddingHorizontal: space.xl,
        borderRadius: radius.md,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow.sm,
      },
      { ...typo.button, color: colors.primaryBtnText },
    ],
    secondary: [
      {
        backgroundColor: colors.card,
        paddingVertical: space.md,
        paddingHorizontal: space.xl,
        borderRadius: radius.md,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
      },
      { ...typo.button, color: colors.ink },
    ],
    danger: [
      {
        backgroundColor: colors.dangerBg,
        paddingVertical: space.md,
        paddingHorizontal: space.xl,
        borderRadius: radius.md,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.danger,
      },
      { ...typo.button, color: colors.danger },
    ],
    ghost: [
      {
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        flexDirection: 'row',
        gap: space.xs + 2,
        alignItems: 'center',
        justifyContent: 'center',
      },
      { ...typo.button, color: colors.gold },
    ],
  };

  const [btnStyle, txtStyle] = variantStyles[variant] || variantStyles.primary;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={Boolean(disabled || loading)}
      style={[btnStyle, { opacity: disabled || loading ? 0.55 : 1 }, style]}
      android_ripple={{ color: colors.gold }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? colors.primaryBtnText : colors.ink}
        />
      ) : (
        children || (
          <>
            {Boolean(icon) && <Ionicons name={icon} size={18} color={txtStyle.color} />}
            <Text style={txtStyle}>{title}</Text>
          </>
        )
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  error,
  secureTextEntry,
  keyboardType = 'default',
  multiline,
  style,
  children,
  ...props
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ gap: space.xs }, style]}>
      {Boolean(label) && <ThemedText variant="muted">{label}</ThemedText>}
      {children || (
        <TextInput
          style={[
            {
              backgroundColor: colors.inputBg,
              borderWidth: 1,
              borderColor: Boolean(error) ? colors.danger : colors.border,
              borderRadius: radius.md,
              paddingHorizontal: space.md,
              paddingVertical: space.sm,
              color: colors.ink,
              ...typo.body,
            },
            Boolean(multiline) && { minHeight: 96, textAlignVertical: 'top' },
          ]}
          placeholderTextColor={colors.muted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={Boolean(secureTextEntry)}
          keyboardType={keyboardType}
          multiline={Boolean(multiline)}
          autoCapitalize="none"
          accessibilityLabel={label}
          {...props}
        />
      )}
      {Boolean(error) && <ThemedText variant="error">{error}</ThemedText>}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder = 'Rechercher...', onClear }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.inputBg,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: space.md,
        gap: space.sm,
      }}
    >
      <Ionicons name="search-outline" size={18} color={colors.muted} />
      <TextInput
        style={{ flex: 1, ...typo.body, color: colors.ink, paddingVertical: space.sm }}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
      />
      {Boolean(value) && Boolean(onClear) && (
        <Pressable onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function FilterChips({ options, value, onChange }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map(([key, label]) => {
        const active = value === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            onPress={() => onChange(key)}
            style={{
              paddingHorizontal: space.md,
              paddingVertical: space.xs + 2,
              borderRadius: radius.full,
              borderWidth: 1,
              borderColor: active ? colors.gold : colors.border,
              backgroundColor: active ? colors.goldLight : colors.card,
            }}
          >
            <Text
              style={{
                ...typo.caption,
                color: active ? colors.gold : colors.muted,
                fontWeight: active ? '700' : '600',
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatCard({ label, value, icon, onPress }) {
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: 145 }}>
      <View style={styles.rowCenter}>
        {Boolean(icon) && <IconBadge name={icon} size={40} iconSize={19} />}
        <View style={{ flex: 1 }}>
          <ThemedText variant="muted">{label}</ThemedText>
          <ThemedText variant="sectionTitle" style={{ fontSize: 19, fontWeight: '700' }}>
            {value}
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

export function Badge({ children, variant = 'primary', style }) {
  const { colors } = useTheme();
  const map = {
    primary: { bg: colors.goldLight, fg: colors.gold },
    success: { bg: colors.successBg, fg: colors.success },
    warning: { bg: colors.warningBg, fg: colors.warning },
    danger: { bg: colors.dangerBg, fg: colors.danger },
    muted: { bg: colors.border, fg: colors.muted },
  };
  const chosen = map[variant] || map.primary;
  return (
    <View
      style={[
        {
          backgroundColor: chosen.bg,
          paddingHorizontal: space.sm + 2,
          paddingVertical: 3,
          borderRadius: radius.full,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <Text style={{ ...typo.caption, color: chosen.fg }}>{children}</Text>
    </View>
  );
}

export function EmptyState({ title, message, actionLabel, onAction, icon = 'folder-open-outline' }) {
  return (
    <Card style={[styles.center, { padding: space.xxxl, gap: space.md }]}>
      {Boolean(icon) && <IconBadge name={icon} size={54} iconSize={26} />}
      <ThemedText variant="sectionTitle" style={{ textAlign: 'center' }}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" style={{ textAlign: 'center' }}>
        {message}
      </ThemedText>
      {Boolean(actionLabel) && Boolean(onAction) && (
        <Button title={actionLabel} icon="add-outline" onPress={onAction} variant="primary" />
      )}
    </Card>
  );
}

export function LoadingState({ message = 'Chargement...' }) {
  const { colors } = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg, padding: space.xxxl, gap: space.md }, styles.center]}>
      <ActivityIndicator size="large" color={colors.gold} />
      <ThemedText variant="muted">{message}</ThemedText>
    </View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: space.xs }} />;
}
