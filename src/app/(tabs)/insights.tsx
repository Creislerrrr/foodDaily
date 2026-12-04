import { useMemo, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { MacroSplit, NutrientList, StatPill } from '../../components/charts';
import { Card, Chip, IconButton, Label, Title } from '../../components/ui';
import { addDays, dateKey, dayLabel, shortWeekday } from '../../lib/date';
import { fmt, totals } from '../../lib/nutrition';
import { useStore } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import type { NutrientKey } from '../../lib/types';

const MICRO_KEYS: NutrientKey[] = ['vitA', 'vitC', 'vitD', 'vitE', 'vitB12', 'folate', 'calcium', 'iron', 'magnesium', 'potassium', 'zinc'];

export default function Insights() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { entries, goals, date, setDate } = useStore();
  const [width, setWidth] = useState(340);

  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));
    return days.map((d) => {
      const list = entries.filter((e) => e.date === d);
      return { date: d, n: totals(list), count: list.length };
    });
  }, [entries, date]);

  const logged = week.filter((d) => d.count > 0);
  const avg = (k: NutrientKey) => (logged.length ? logged.reduce((s, d) => s + (d.n[k] ?? 0), 0) / logged.length : 0);

  const day = week[6];
  const dayEntries = entries.filter((e) => e.date === date);
  const withMicros = dayEntries.filter((e) => MICRO_KEYS.some((k) => e.food.per100[k] !== undefined)).length;

  // Bar chart geometry
  const h = 170;
  const top = Math.max(goals.kcal * 1.25, ...week.map((d) => d.n.kcal ?? 0));
  const slot = width / 7;
  const barW = Math.min(30, slot * 0.55);
  const y = (v: number) => h - 24 - (v / top) * (h - 40);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.sub, fontSize: 14, fontWeight: '600' }}>Week until {dayLabel(date).toLowerCase()}</Text>
          <Title>Insights</Title>
        </View>
        <IconButton icon="chevron-back" label="Previous week" onPress={() => setDate(addDays(date, -7))} />
        <IconButton icon="chevron-forward" label="Next week" onPress={() => setDate(addDays(date, 7))} />
      </View>

      <Card style={{ gap: 14 }}>
        <Label>Calories, 7 days</Label>
        <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <Svg width={width} height={h}>
            <Line x1={0} x2={width} y1={y(goals.kcal)} y2={y(goals.kcal)} stroke={t.primary} strokeDasharray="5 5" strokeWidth={1.5} />
            {week.map((d, i) => {
              const v = d.n.kcal ?? 0;
              const x = slot * i + (slot - barW) / 2;
              const over = v > goals.kcal * 1.05;
              const selected = d.date === date;
              return (
                <Rect
                  key={d.date}
                  x={x}
                  y={y(v)}
                  width={barW}
                  height={Math.max(h - 24 - y(v), v > 0 ? 3 : 0)}
                  rx={8}
                  fill={over ? t.kcal : t.primary}
                  opacity={selected ? 1 : 0.55}
                  onPress={() => setDate(d.date)}
                />
              );
            })}
            {week.map((d, i) => (
              <SvgText key={d.date} x={slot * i + slot / 2} y={h - 6} fontFamily={Platform.OS === 'web' ? 'system-ui, -apple-system, Roboto, sans-serif' : undefined} fontSize={12} fontWeight={d.date === date ? '700' : '400'} fill={d.date === date ? t.ink : t.sub} textAnchor="middle">
                {d.date === dateKey() ? 'Today' : shortWeekday(d.date)}
              </SvgText>
            ))}
          </Svg>
        </View>
        <Text style={{ color: t.faint, fontSize: 12 }}>Dashed line: your goal of {goals.kcal} kcal. Tap a bar to see that day.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <StatPill label="Avg kcal" value={fmt(avg('kcal'))} color={t.kcal} />
          <StatPill label="Avg protein" value={`${fmt(avg('protein'))} g`} color={t.protein} />
          <StatPill label="Days logged" value={`${logged.length}/7`} />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: t.ink }}>{dayLabel(date)}</Text>
        {date !== dateKey() && <Chip label="Back to today" onPress={() => setDate(dateKey())} />}
      </View>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Label>Macros</Label>
          <Text style={{ color: t.ink, fontWeight: '800', fontSize: 18 }}>
            {fmt(day.n.kcal ?? 0)} <Text style={{ color: t.sub, fontWeight: '500', fontSize: 14 }}>/ {goals.kcal} kcal</Text>
          </Text>
        </View>
        <MacroSplit n={day.n} />
        <NutrientList n={day.n} group="macro" showMissing />
      </Card>

      <Card>
        <Label>Vitamins</Label>
        {dayEntries.length > 0 && (
          <Text style={{ color: t.faint, fontSize: 12, marginTop: 4 }}>
            {withMicros} of {dayEntries.length} items have vitamin or mineral data — totals can be higher in reality.
          </Text>
        )}
        <NutrientList n={day.n} group="vitamin" showMissing />
      </Card>
      <Card>
        <Label>Minerals</Label>
        <NutrientList n={day.n} group="mineral" showMissing />
      </Card>
    </ScrollView>
  );
}
