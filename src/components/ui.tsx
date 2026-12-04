import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { radius, useTheme } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function success() {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Pressable that shrinks slightly while pressed. */
export function Touch({ style, children, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [style, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        { backgroundColor: t.card, borderRadius: radius.lg, padding: padded ? 18 : 0, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Title({ children, style }: { children: ReactNode; style?: any }) {
  const t = useTheme();
  return <Text style={[{ fontSize: 28, fontWeight: '800', color: t.ink, letterSpacing: -0.5 }, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: ReactNode; style?: any }) {
  const t = useTheme();
  return <Text style={[{ fontSize: 13, fontWeight: '700', color: t.sub, textTransform: 'uppercase', letterSpacing: 0.8 }, style]}>{children}</Text>;
}

export function Button({
  title,
  icon,
  onPress,
  kind = 'primary',
  style,
  disabled,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.primary : kind === 'soft' ? t.primarySoft : 'transparent';
  const fg = kind === 'primary' ? t.onPrimary : kind === 'danger' ? t.danger : t.primary;
  return (
    <Touch
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      style={[
        { backgroundColor: bg, borderRadius: radius.pill, paddingVertical: 15, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : 1 },
        kind === 'danger' && { borderWidth: 1, borderColor: t.line },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={19} color={fg} />}
      <Text style={{ color: fg, fontSize: 16, fontWeight: '700' }}>{title}</Text>
    </Touch>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Touch
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: radius.pill,
        backgroundColor: active ? t.ink : t.card,
        borderWidth: 1,
        borderColor: active ? t.ink : t.line,
      }}
    >
      {icon && <Ionicons name={icon} size={15} color={active ? t.bg : t.sub} />}
      <Text style={{ color: active ? t.bg : t.ink, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Touch>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.cardAlt, borderRadius: radius.md, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: radius.sm + 2,
              alignItems: 'center',
              backgroundColor: active ? t.card : 'transparent',
              shadowColor: '#000',
              shadowOpacity: active ? 0.06 : 0,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 1 },
            }}
          >
            <Text style={{ fontWeight: active ? '700' : '500', color: active ? t.ink : t.sub, fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function IconButton({ icon, onPress, label, size = 22, color, style }: { icon: IconName; onPress: () => void; label: string; size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Touch
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={8}
      style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: t.card }, style]}
    >
      <Ionicons name={icon} size={size} color={color ?? t.ink} />
    </Touch>
  );
}

export function Field({ label, suffix, style, ...props }: TextInputProps & { label?: string; suffix?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={style}>
      {label && <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>{label}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: radius.md, paddingHorizontal: 14 }}>
        <TextInput
          placeholderTextColor={t.faint}
          {...props}
          style={{ flex: 1, minWidth: 0, width: '100%', paddingVertical: 13, fontSize: 16, color: t.ink, outlineStyle: 'none' } as any}
        />
        {suffix && <Text style={{ color: t.sub, fontSize: 15, marginLeft: 6 }}>{suffix}</Text>}
      </View>
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
        <Ionicons name={icon} size={28} color={t.primary} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: '700', color: t.ink, textAlign: 'center' }}>{title}</Text>
      {text && <Text style={{ fontSize: 14, color: t.sub, textAlign: 'center', lineHeight: 20 }}>{text}</Text>}
      {children}
    </View>
  );
}

export const hairline = StyleSheet.hairlineWidth;

/** Parses user input like "12,5" or "12.5"; returns undefined for empty or invalid. */
export function parseNumber(text: string): number | undefined {
  const v = Number(text.replace(',', '.').trim());
  return text.trim() === '' || Number.isNaN(v) ? undefined : v;
}
