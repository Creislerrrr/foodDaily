import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MacroBar, Ring } from '../../components/charts';
import { useToast } from '../../components/food';
import { Card, IconButton, success, tap, Touch } from '../../components/ui';
import { addDays, dateKey, dayLabel } from '../../lib/date';
import { entryNutrients, fmt, mealForNow, MEALS, portionLabel, totals } from '../../lib/nutrition';
import { useStore } from '../../lib/store';
import { radius, useTheme } from '../../lib/theme';
import type { Entry, MealId } from '../../lib/types';

export default function Diary() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { entries, goals, date, setDate, copyEntries, onboarded, profile } = useStore();

  const day = useMemo(() => entries.filter((e) => e.date === date), [entries, date]);
  const yesterday = useMemo(() => entries.filter((e) => e.date === addDays(date, -1)), [entries, date]);
  const total = totals(day);
  const isToday = date === dateKey();

  if (!onboarded) return <Redirect href="/welcome" />;

  const openAdd = (meal: MealId) => router.push({ pathname: '/add', params: { meal, date } });

  const repeat = (meal: MealId, list: Entry[]) => {
    copyEntries(list, date, meal);
    success();
    const kcal = Math.round(totals(list).kcal ?? 0);
    toast({ text: `Copied ${list.length} item${list.length > 1 ? 's' : ''} from yesterday · ${kcal} kcal` });
  };

  const hello = (() => {
    const h = new Date().getHours();
    const part = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    return profile.name ? `${part}, ${profile.name}` : part;
  })();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 120, gap: 16 }}>
        {/* Header with day switcher */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.sub, fontSize: 14, fontWeight: '600' }}>{hello}</Text>
            <Touch onPress={() => setDate(dateKey())} disabled={isToday}>
              <Text style={{ color: t.ink, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>{dayLabel(date)}</Text>
            </Touch>
          </View>
          <IconButton icon="chevron-back" label="Previous day" onPress={() => setDate(addDays(date, -1))} />
          <IconButton icon="chevron-forward" label="Next day" onPress={() => setDate(addDays(date, 1))} />
        </View>

        {/* Calories + macros */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Ring value={total.kcal ?? 0} goal={goals.kcal} size={150} stroke={14} />
            <View style={{ flex: 1, gap: 14 }}>
              <Stat icon="restaurant" color={t.kcal} label="Eaten" value={`${fmt(total.kcal ?? 0)} kcal`} />
              <Stat icon="flag" color={t.primary} label="Goal" value={`${fmt(goals.kcal)} kcal`} />
              <Stat icon="leaf" color={t.fiber} label="Fiber" value={`${fmt(total.fiber ?? 0)} / ${goals.fiber} g`} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 20 }}>
            <MacroBar label="Protein" value={total.protein ?? 0} goal={goals.protein} color={t.protein} />
            <MacroBar label="Carbs" value={total.carbs ?? 0} goal={goals.carbs} color={t.carbs} />
            <MacroBar label="Fat" value={total.fat ?? 0} goal={goals.fat} color={t.fat} />
          </View>
        </Card>

        {/* Meals */}
        {MEALS.map((meal) => {
          const list = day.filter((e) => e.meal === meal.id);
          const prev = yesterday.filter((e) => e.meal === meal.id);
          const kcal = totals(list).kcal ?? 0;
          return (
            <Card key={meal.id} padded={false}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 16, paddingBottom: list.length ? 6 : 14, gap: 12 }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={meal.icon as any} size={20} color={t.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: t.ink, fontSize: 17, fontWeight: '700' }}>{meal.label}</Text>
                  <Text style={{ color: t.sub, fontSize: 13 }}>{list.length ? `${fmt(kcal)} kcal` : 'Nothing yet'}</Text>
                </View>
                <Touch
                  onPress={() => {
                    tap();
                    openAdd(meal.id);
                  }}
                  accessibilityLabel={`Add food to ${meal.label}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.primarySoft, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14 }}
                >
                  <Ionicons name="add" size={18} color={t.primary} />
                  <Text style={{ color: t.primary, fontWeight: '700' }}>Add</Text>
                </Touch>
              </View>

              {list.map((e) => (
                <Touch
                  key={e.id}
                  onPress={() => router.push({ pathname: '/food/[id]', params: { id: e.food.id, entry: e.id } })}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 12 }}
                >
                  <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: t.line, marginLeft: 17 }} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ color: t.ink, fontSize: 15, fontWeight: '600' }}>
                      {e.food.name}
                    </Text>
                    <Text numberOfLines={1} style={{ color: t.sub, fontSize: 13 }}>
                      {[e.food.brand, portionLabel(e)].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  <Text style={{ color: t.ink, fontWeight: '600' }}>{fmt(entryNutrients(e).kcal ?? 0)}</Text>
                </Touch>
              ))}

              {!list.length && prev.length > 0 && (
                <Touch
                  onPress={() => repeat(meal.id, prev)}
                  style={{ marginHorizontal: 18, marginBottom: 16, marginTop: -4, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: t.line }}
                >
                  <Ionicons name="repeat" size={18} color={t.sub} />
                  <Text style={{ flex: 1, color: t.sub, fontSize: 14 }} numberOfLines={1}>
                    Same as yesterday: {prev.map((e) => e.food.name).join(', ')}
                  </Text>
                  <Text style={{ color: t.ink, fontWeight: '700', fontSize: 14 }}>{fmt(totals(prev).kcal ?? 0)} kcal</Text>
                </Touch>
              )}
              {list.length > 0 && <View style={{ height: 10 }} />}
            </Card>
          );
        })}
      </ScrollView>

      {/* Floating add button: picks the meal from the time of day */}
      <Touch
        onPress={() => {
          tap();
          openAdd(isToday ? mealForNow() : 'snacks');
        }}
        accessibilityLabel="Add food"
        style={{
          position: 'absolute',
          right: 20,
          bottom: 20,
          width: 62,
          height: 62,
          borderRadius: 31,
          backgroundColor: t.primary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: t.primary,
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}
      >
        <Ionicons name="add" size={32} color={t.onPrimary} />
      </Touch>
    </View>
  );
}

function Stat({ icon, color, label, value }: { icon: any; color: string; label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: t.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={15} color={color} />
      </View>
      <View>
        <Text style={{ color: t.sub, fontSize: 12, fontWeight: '600' }}>{label}</Text>
        <Text style={{ color: t.ink, fontSize: 15, fontWeight: '700' }}>{value}</Text>
      </View>
    </View>
  );
}
