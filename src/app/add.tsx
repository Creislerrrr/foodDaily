import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FoodRow, regionFlag, useToast } from '../components/food';
import { Chip, Empty, IconButton, success, Touch } from '../components/ui';
import { dateKey } from '../lib/date';
import { PACK_FOODS, REGIONS, searchFoods } from '../lib/foods';
import { defaultPortion, fmt, mealLabel, MEALS, scale } from '../lib/nutrition';
import { lastPortion, recentFoods, useStore } from '../lib/store';
import { radius, useTheme } from '../lib/theme';
import type { Food, MealId } from '../lib/types';

type Tab = 'recent' | 'favorites' | 'mine';

export default function AddFood() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ meal?: MealId; date?: string }>();
  const store = useStore();
  const { entries, favorites, myFoods, profile, addEntry, removeEntry } = store;

  const [meal, setMeal] = useState<MealId>(params.meal ?? 'snacks');
  const date = params.date ?? dateKey();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('recent');
  const [region, setRegion] = useState<string>('ALL');
  const deferred = useDeferredValue(query);

  const recents = useMemo(() => recentFoods(entries), [entries]);
  const personal = useMemo(() => new Set([...recents.map((r) => r.food.id), ...favorites.map((f) => f.id)]), [recents, favorites]);
  const allFoods = useMemo(() => [...myFoods, ...PACK_FOODS], [myFoods]);

  const results = useMemo(
    () => (deferred.trim() ? searchFoods(allFoods, deferred, { region: profile.region, onlyRegion: region === 'ALL' ? undefined : region, personal }) : []),
    [allFoods, deferred, profile.region, region, personal],
  );

  const open = (food: Food) => router.push({ pathname: '/food/[id]', params: { id: food.id, meal, date } });

  const quickAdd = (food: Food) => {
    const portion = lastPortion(entries, food.id) ?? defaultPortion(food);
    const entry = addEntry({ date, meal, food, ...portion });
    success();
    const kcal = fmt(scale(food.per100, portion.amount).kcal ?? 0);
    toast({
      text: `${food.name} · ${kcal} kcal → ${mealLabel(meal)}`,
      action: { label: 'Undo', run: () => removeEntry(entry.id) },
    });
  };

  const searching = query.trim().length > 0;
  const list: { food: Food; amount?: number; times?: number }[] = searching
    ? results.map((food) => ({ food }))
    : tab === 'recent'
      ? recents.map((r) => ({ food: r.food, amount: r.amount, times: r.times }))
      : tab === 'favorites'
        ? favorites.map((food) => ({ food, amount: lastPortion(entries, food.id)?.amount }))
        : myFoods.map((food) => ({ food }));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top > 30 ? 8 : insets.top + 8 }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 24, fontWeight: '800', color: t.ink }}>Add food</Text>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      {/* Meal picker */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 12, flexWrap: 'wrap' }}>
        {MEALS.map((m) => (
          <Chip key={m.id} label={m.label} active={m.id === meal} onPress={() => setMeal(m.id)} />
        ))}
      </View>

      {/* Search */}
      <View style={{ marginHorizontal: 16, marginTop: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: t.card, borderRadius: radius.md, paddingHorizontal: 14, borderWidth: 1, borderColor: t.line }}>
        <Ionicons name="search" size={19} color={t.faint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${PACK_FOODS.length} foods and brands`}
          placeholderTextColor={t.faint}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 10, fontSize: 16, color: t.ink, outlineStyle: 'none' } as any}
        />
        {searching && (
          <Touch onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={19} color={t.faint} />
          </Touch>
        )}
      </View>

      {/* Shortcuts: less typing */}
      {!searching && (
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 14 }}>
          <Shortcut icon="barcode-outline" label="Scan" onPress={() => router.push({ pathname: '/scan', params: { meal, date } })} />
          <Shortcut icon="flash-outline" label="Quick add" onPress={() => router.push({ pathname: '/quick-add', params: { meal, date } })} />
          <Shortcut icon="create-outline" label="New food" onPress={() => router.push({ pathname: '/custom-food', params: { meal, date } })} />
        </View>
      )}

      {/* Tabs or region filter */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 16, marginBottom: 6 }}>
        {searching ? (
          <>
            <Chip label="All" active={region === 'ALL'} onPress={() => setRegion('ALL')} />
            {REGIONS.map((r) => (
              <Chip key={r} label={`${regionFlag(r)} ${r}`} active={region === r} onPress={() => setRegion(r)} />
            ))}
          </>
        ) : (
          <>
            <Chip label="Recent" icon="time-outline" active={tab === 'recent'} onPress={() => setTab('recent')} />
            <Chip label="Favorites" icon="heart-outline" active={tab === 'favorites'} onPress={() => setTab('favorites')} />
            <Chip label="My foods" icon="person-outline" active={tab === 'mine'} onPress={() => setTab('mine')} />
          </>
        )}
      </View>

      <FlatList
        data={list}
        keyExtractor={(item) => item.food.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.line, marginLeft: 16 }} />}
        renderItem={({ item }) => (
          <FoodRow
            food={item.food}
            amount={item.amount}
            subtitle={item.times && item.times > 1 ? `${[item.food.brand, `${fmt(item.amount ?? 100)} ${item.food.unit}`].filter(Boolean).join(' · ')} · ${item.times}×` : undefined}
            onPress={() => open(item.food)}
            onQuickAdd={() => quickAdd(item.food)}
          />
        )}
        ListEmptyComponent={
          searching ? (
            <Empty icon="search" title={`No match for “${query.trim()}”`} text="Check the spelling, scan the barcode, or add it as your own food once — next time it is one tap away.">
              <Touch onPress={() => router.push({ pathname: '/custom-food', params: { meal, date, name: query.trim() } })} style={{ marginTop: 8 }}>
                <Text style={{ color: t.primary, fontWeight: '700', fontSize: 15 }}>Create “{query.trim()}”</Text>
              </Touch>
            </Empty>
          ) : tab === 'recent' ? (
            <Empty icon="time-outline" title="Nothing logged yet" text="Search above or scan a barcode. Foods you eat show up here, with the portion you used, so you can add them again with one tap." />
          ) : tab === 'favorites' ? (
            <Empty icon="heart-outline" title="No favorites yet" text="Tap the heart on any food to keep it here." />
          ) : (
            <Empty icon="person-outline" title="No own foods yet" text="Foods you create or scan appear here." />
          )
        }
      />
    </View>
  );
}

function Shortcut({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Touch
      onPress={onPress}
      accessibilityRole="button"
      style={{ flex: 1, backgroundColor: t.card, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: t.line }}
    >
      <Ionicons name={icon} size={24} color={t.primary} />
      <Text style={{ color: t.ink, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Touch>
  );
}

