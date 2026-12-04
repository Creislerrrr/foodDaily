import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmt, formatAmount, scale } from '../lib/nutrition';
import { radius, useTheme } from '../lib/theme';
import type { Food } from '../lib/types';
import { tap, Touch } from './ui';

const REGION_FLAG: Record<string, string> = { DE: '🇩🇪', US: '🇺🇸', TR: '🇹🇷', AZ: '🇦🇿', AT: '🇦🇹', CH: '🇨🇭', FR: '🇫🇷', IT: '🇮🇹', UK: '🇬🇧', GB: '🇬🇧', RU: '🇷🇺' };

export function regionFlag(region?: string): string {
  return (region && REGION_FLAG[region]) ?? '';
}

/** One food in a list: tap opens it, the round + adds the usual portion in one tap. */
export function FoodRow({
  food,
  amount,
  subtitle,
  onPress,
  onQuickAdd,
}: {
  food: Food;
  amount?: number;
  subtitle?: string;
  onPress: () => void;
  onQuickAdd?: () => void;
}) {
  const t = useTheme();
  const portion = amount ?? food.servings?.[0]?.amount ?? 100;
  const kcal = scale(food.per100, portion).kcal ?? 0;
  const first = food.servings?.[0];
  const sub = subtitle ?? [food.brand, first && !amount ? `${first.label} (${formatAmount(first.amount, food.unit)})` : formatAmount(portion, food.unit)].filter(Boolean).join(' · ');
  return (
    <Touch onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, gap: 12 }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>
          {food.name}
          {food.origin === 'pack' && food.region !== 'ALL' ? <Text style={{ fontSize: 12 }}>{'  ' + regionFlag(food.region)}</Text> : null}
        </Text>
        <Text numberOfLines={1} style={{ color: t.sub, fontSize: 13 }}>
          {sub}
        </Text>
      </View>
      <Text style={{ color: t.ink, fontSize: 15, fontWeight: '700' }}>
        {fmt(kcal)}
        <Text style={{ color: t.faint, fontSize: 12, fontWeight: '500' }}> kcal</Text>
      </Text>
      {onQuickAdd && (
        <Touch
          onPress={() => {
            tap();
            onQuickAdd();
          }}
          hitSlop={10}
          accessibilityLabel={`Add ${food.name}`}
          style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="add" size={22} color={t.primary} />
        </Touch>
      )}
    </Touch>
  );
}

// ---------- Toast with optional "Undo" ----------

type ToastMsg = { text: string; action?: { label: string; run: () => void } };
const ToastCtx = createContext<(m: ToastMsg) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setMsg(null));
  }, [anim]);

  const show = useCallback(
    (m: ToastMsg) => {
      if (timer.current) clearTimeout(timer.current);
      setMsg(m);
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
      timer.current = setTimeout(hide, 3200);
    },
    [anim, hide],
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: insets.bottom + 90,
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }}
        >
          <View style={{ backgroundColor: t.ink, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name="checkmark-circle" size={20} color={t.primary} />
            <Text style={{ flex: 1, color: t.bg, fontSize: 15, fontWeight: '600' }} numberOfLines={2}>
              {msg.text}
            </Text>
            {msg.action && (
              <Touch
                onPress={() => {
                  msg.action!.run();
                  hide();
                }}
                hitSlop={10}
              >
                <Text style={{ color: t.primary, fontWeight: '800', fontSize: 15 }}>{msg.action.label}</Text>
              </Touch>
            )}
          </View>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}
