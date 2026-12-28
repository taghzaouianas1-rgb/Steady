// Reusable iPhone-style building blocks.
import { Children } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors } from '../context/AppContext';
import { radius, spacing, type } from '../theme';

export function Txt({ variant = 'body', color, style, ...props }) {
  const colors = useColors();
  return <Text {...props} style={[type[variant], { color: color ? colors[color] : colors.text }, style]} />;
}

export function Screen({ title, subtitle, right, children, onRefresh, edges = ['top'] }) {
  const colors = useColors();
  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh && <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={colors.accent} />}
        >
          {title && (
            <View style={styles.header}>
              <View style={styles.flex}>
                {subtitle && <Txt variant="footnote" color="secondary" style={styles.caps}>{subtitle}</Txt>}
                <Txt variant="largeTitle" accessibilityRole="header">{title}</Txt>
              </View>
              {right}
            </View>
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }) {
  const colors = useColors();
  return <View style={[styles.card, { backgroundColor: colors.card }, style]}>{children}</View>;
}

// iOS "inset grouped" list: rows in one rounded card with hairline separators.
export function Group({ title, footer, children }) {
  const colors = useColors();
  const rows = Children.toArray(children);
  return (
    <View style={{ gap: spacing.s }}>
      {title && <Txt variant="footnote" color="secondary" style={[styles.caps, styles.inset]}>{title}</Txt>}
      <Card style={{ padding: 0, gap: 0 }}>
        {rows.map((row, i) => (
          <View key={row.key} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.separator }}>{row}</View>
        ))}
      </Card>
      {footer && <Txt variant="footnote" color="secondary" style={styles.inset}>{footer}</Txt>}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', busy, disabled }) {
  const colors = useColors();
  const primary = kind === 'primary';
  const tint = kind === 'danger' ? colors.danger : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: primary ? colors.accent : colors.fill, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}
    >
      {busy ? <ActivityIndicator color={primary ? colors.onAccent : tint} />
        : <Text style={[type.headline, { color: primary ? colors.onAccent : tint }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...props }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Txt variant="footnote" color="secondary">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.secondary} style={[type.body, styles.input, { color: colors.text }]} {...props} />
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  const colors = useColors();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.fill }]}>
      {options.map(([key, label]) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityState={{ selected: key === value }}
          onPress={() => onChange(key)}
          style={[styles.segment, key === value && { backgroundColor: colors.card }]}
        >
          <Txt variant="subhead" style={{ fontWeight: key === value ? '600' : '400', textAlign: 'center' }}>{label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function Notice({ children, color = 'secondary' }) {
  return <Txt variant="footnote" color={color} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">{children}</Txt>;
}

export function Loading() {
  const colors = useColors();
  return <ActivityIndicator style={{ padding: spacing.xxl }} color={colors.accent} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.l, paddingBottom: 110, gap: spacing.xl, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.m },
  caps: { textTransform: 'uppercase', letterSpacing: 0.4 },
  inset: { paddingHorizontal: spacing.l },
  card: { borderRadius: radius.m, padding: spacing.l, gap: spacing.m, boxShadow: '0 1px 8px rgba(0,0,0,0.05)', overflow: 'hidden' },
  button: { minHeight: 50, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.l },
  field: { paddingHorizontal: spacing.l, paddingVertical: spacing.m, gap: spacing.xs },
  input: { minHeight: 28, padding: 0 },
  segmented: { flexDirection: 'row', borderRadius: radius.s, padding: 2 },
  segment: { flex: 1, minHeight: 40, justifyContent: 'center', borderRadius: radius.s - 2, paddingHorizontal: spacing.xs },
});
