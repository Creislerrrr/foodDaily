import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { fmt, fmtNutrient } from '../lib/nutrition';
import { radius, useTheme } from '../lib/theme';
import { NUTRIENT, NUTRIENTS, type NutrientInfo, type Nutrients } from '../lib/types';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Calorie ring: fills as the day's calories add up; turns warm when over the goal. */
export function Ring({ value, goal, size = 176, stroke = 16 }: { value: number; goal: number; size?: number; stroke?: number }) {
  const t = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = goal > 0 ? Math.min(value / goal, 1) : 0;
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(anim, { toValue: progress, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress, anim]);
  const over = value > goal;
  const left = Math.round(goal - value);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? t.danger : t.kcal}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={anim.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
        />
      </Svg>
      <Text style={{ fontSize: 34, fontWeight: '800', color: t.ink, letterSpacing: -1 }}>{fmt(Math.abs(left))}</Text>
      <Text style={{ fontSize: 13, color: t.sub, fontWeight: '600' }}>{over ? 'kcal over' : 'kcal left'}</Text>
    </View>
  );
}

export function Bar({ value, goal, color, height = 8 }: { value: number; goal: number; color: string; height?: number }) {
  const t = useTheme();
  const pct = goal > 0 ? Math.min(value / goal, 1) : 0;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: t.track, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={{ fontSize: 13, color: t.sub, fontWeight: '600' }}>{label}</Text>
      <Bar value={value} goal={goal} color={color} />
      <Text style={{ fontSize: 13, color: t.ink, fontWeight: '700' }}>
        {fmt(value)}
        <Text style={{ color: t.faint, fontWeight: '500' }}> / {fmt(goal)} g</Text>
      </Text>
    </View>
  );
}

/** Horizontal split of calories between protein, carbs and fat, with gram legend. */
export function MacroSplit({ n }: { n: Nutrients }) {
  const t = useTheme();
  const p = (n.protein ?? 0) * 4;
  const c = (n.carbs ?? 0) * 4;
  const f = (n.fat ?? 0) * 9;
  const total = p + c + f || 1;
  const parts = [
    { key: 'protein', label: 'Protein', g: n.protein ?? 0, kcal: p, color: t.protein },
    { key: 'carbs', label: 'Carbs', g: n.carbs ?? 0, kcal: c, color: t.carbs },
    { key: 'fat', label: 'Fat', g: n.fat ?? 0, kcal: f, color: t.fat },
  ];
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 3 }}>
        {parts.map((part) => (
          <View key={part.key} style={{ flex: Math.max(part.kcal / total, 0.0001), backgroundColor: part.color, borderRadius: 5 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {parts.map((part) => (
          <View key={part.key} style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: part.color }} />
              <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600' }}>{part.label}</Text>
            </View>
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: '800' }}>
              {fmtNutrient(part.g)}
              <Text style={{ fontSize: 14, fontWeight: '600', color: t.sub }}> g</Text>
            </Text>
            <Text style={{ color: t.faint, fontSize: 12 }}>{Math.round((part.kcal / total) * 100)}% of kcal</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function NutrientRow({ info, value }: { info: NutrientInfo; value: number | undefined }) {
  const t = useTheme();
  const pct = value === undefined ? undefined : (value / info.dv) * 100;
  const color = info.kind === 'limit' ? (pct !== undefined && pct > 100 ? t.danger : t.carbs) : t.fiber;
  const child = !!info.parent;
  return (
    <View style={{ paddingVertical: 9, paddingLeft: child ? 14 : 0, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={{ flex: 1, color: child ? t.sub : t.ink, fontSize: 15, fontWeight: child ? '500' : '600' }}>{info.label}</Text>
        {value === undefined ? (
          <Text style={{ color: t.faint, fontSize: 14 }}>no data</Text>
        ) : (
          <Text style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>
            {fmtNutrient(value)} <Text style={{ color: t.sub, fontWeight: '400' }}>{info.unit}</Text>
          </Text>
        )}
        <Text style={{ width: 52, textAlign: 'right', color: t.faint, fontSize: 13 }}>{pct === undefined ? '' : `${Math.round(pct)}%`}</Text>
      </View>
      <Bar value={pct ?? 0} goal={100} color={color} height={4} />
    </View>
  );
}

/** Nutrient list with % of daily value. `showMissing` lists nutrients without data as dashes. */
export function NutrientList({ n, group, showMissing = false }: { n: Nutrients; group: NutrientInfo['group']; showMissing?: boolean }) {
  const t = useTheme();
  const rows = NUTRIENTS.filter((i) => i.group === group && (showMissing || n[i.key] !== undefined));
  if (!rows.length) {
    return <Text style={{ color: t.faint, fontSize: 14, paddingVertical: 8 }}>No data for this food yet.</Text>;
  }
  return (
    <View>
      {rows.map((info) => (
        <NutrientRow key={info.key} info={info} value={n[info.key]} />
      ))}
    </View>
  );
}

export function StatPill({ label, value, color }: { label: string; value: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.cardAlt, borderRadius: radius.md, padding: 12, gap: 2 }}>
      <Text style={{ color: t.sub, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <Text style={{ color: color ?? t.ink, fontSize: 18, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

export { NUTRIENT };
