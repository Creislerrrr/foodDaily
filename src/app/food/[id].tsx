import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MacroSplit, NutrientList } from '../../components/charts';
import { regionFlag, useToast } from '../../components/food';
import { Button, Card, Chip, Empty, IconButton, Label, parseNumber, success, tap, Touch } from '../../components/ui';
import { dateKey } from '../../lib/date';
import { fmt, fmtCount, mealLabel, MEALS, scale } from '../../lib/nutrition';
import { lastPortion, useStore } from '../../lib/store';
import { radius, useTheme } from '../../lib/theme';
import type { MealId, Serving } from '../../lib/types';

const STEPS = [0.5, 1, 1.5, 2, 3];

export default function FoodScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ id: string; entry?: string; meal?: MealId; date?: string }>();
  const { entries, findFood, addEntry, updateEntry, removeEntry, restoreEntry, toggleFavorite, isFavorite } = useStore();

  const editing = params.entry ? entries.find((e) => e.id === params.entry) : undefined;
  const food = editing?.food ?? findFood(params.id);

  // Portion choices: the food's servings, then plain grams / millilitres.
  const servings: Serving[] = food?.servings ?? [];
  const initial = editing ?? (food ? lastPortion(entries, food.id) : undefined);
  const initialServing = initial?.serving ? servings.findIndex((s) => s.label === initial.serving!.label) : initial ? -1 : servings.length ? 0 : -1;

  const [servingIdx, setServingIdx] = useState(initialServing); // -1 = by weight
  const [count, setCount] = useState(initial?.serving?.count ?? 1);
  const [gramsText, setGramsText] = useState(String(Math.round((initial?.amount ?? 100) * 10) / 10));
  const [meal, setMeal] = useState<MealId>(editing?.meal ?? params.meal ?? 'snacks');

  if (!food) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}>
        <Empty icon="help-circle-outline" title="Food not found" text="It may have been removed from the database.">
          <Button title="Close" kind="soft" onPress={() => router.back()} />
        </Empty>
      </View>
    );
  }

  const serving = servingIdx >= 0 ? servings[servingIdx] : undefined;
  const amount = serving ? serving.amount * count : (parseNumber(gramsText) ?? 0);
  const n = scale(food.per100, amount);
  const fav = isFavorite(food.id);
  const unit = food.unit;

  const save = () => {
    if (!(amount > 0)) return;
    const portion = { amount, serving: serving ? { label: serving.label, count } : undefined };
    if (editing) {
      updateEntry(editing.id, { ...portion, meal });
      toast({ text: 'Saved' });
    } else {
      const entry = addEntry({ date: params.date ?? dateKey(), meal, food, ...portion });
      toast({ text: `${food.name} · ${fmt(n.kcal ?? 0)} kcal → ${mealLabel(meal)}`, action: { label: 'Undo', run: () => removeEntry(entry.id) } });
    }
    success();
    router.back();
  };

  const remove = () => {
    if (!editing) return;
    const removed = removeEntry(editing.id);
    toast({ text: `Removed ${food.name}`, action: removed ? { label: 'Undo', run: () => restoreEntry(removed) } : undefined });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: insets.top > 30 ? 10 : insets.top + 10, gap: 8 }}>
        <IconButton icon="chevron-down" label="Close" onPress={() => router.back()} />
        <View style={{ flex: 1 }} />
        <IconButton
          icon={fav ? 'heart' : 'heart-outline'}
          color={fav ? t.fat : t.ink}
          label={fav ? 'Remove from favorites' : 'Add to favorites'}
          onPress={() => {
            toggleFavorite(food);
            toast({ text: fav ? 'Removed from favorites' : 'Added to favorites' });
          }}
        />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          {!!food.brand && <Text style={{ color: t.primary, fontWeight: '700', fontSize: 14 }}>{food.brand}</Text>}
          <Text style={{ color: t.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.4 }}>{food.name}</Text>
          <Text style={{ color: t.sub, fontSize: 13 }}>
            {[
              `${fmt(food.per100.kcal ?? 0)} kcal per 100 ${unit}`,
              food.origin === 'pack' && food.region !== 'ALL' ? `${regionFlag(food.region)} ${food.region}` : null,
              food.origin === 'online' ? 'Open Food Facts' : food.origin === 'custom' ? 'Your food' : null,
            ]
              .filter(Boolean)
              .join('  ·  ')}
          </Text>
        </View>

        {/* Portion */}
        <Card style={{ gap: 14 }}>
          <Label>Portion</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {servings.map((s, i) => (
              <Chip
                key={s.label + i}
                label={`${s.label} · ${fmt(s.amount)} ${unit}`}
                active={servingIdx === i}
                onPress={() => {
                  setServingIdx(i);
                  setCount(1);
                }}
              />
            ))}
            <Chip
              label={unit === 'ml' ? 'Millilitres' : 'Grams'}
              active={servingIdx === -1}
              onPress={() => {
                setServingIdx(-1);
                setGramsText(String(Math.round(amount * 10) / 10 || 100));
              }}
            />
          </View>

          {serving ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Stepper icon="remove" onPress={() => setCount((c) => Math.max(0.5, c - 0.5))} label="Less" />
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ fontSize: 28, fontWeight: '800', color: t.ink }}>{fmtCount(count)}</Text>
                <Text style={{ color: t.sub, fontSize: 13 }}>
                  × {serving.label} = {fmt(amount, 1)} {unit}
                </Text>
              </View>
              <Stepper icon="add" onPress={() => setCount((c) => c + 0.5)} label="More" />
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: radius.md, paddingHorizontal: 16 }}>
                <TextInput
                  value={gramsText}
                  onChangeText={setGramsText}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                  accessibilityLabel={`Amount in ${unit}`}
                  style={{ flex: 1, fontSize: 28, fontWeight: '800', color: t.ink, paddingVertical: 10, outlineStyle: 'none' } as any}
                />
                <Text style={{ fontSize: 18, color: t.sub, fontWeight: '600' }}>{unit}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[50, 100, 150, 200, 250].map((g) => (
                  <Touch
                    key={g}
                    onPress={() => {
                      tap();
                      setGramsText(String(g));
                    }}
                    style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, backgroundColor: t.cardAlt, alignItems: 'center' }}
                  >
                    <Text style={{ color: t.ink, fontWeight: '600', fontSize: 13 }}>{g}</Text>
                  </Touch>
                ))}
              </View>
            </View>
          )}
          {serving && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {STEPS.map((s) => (
                <Touch
                  key={s}
                  onPress={() => {
                    tap();
                    setCount(s);
                  }}
                  style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, backgroundColor: count === s ? t.ink : t.cardAlt, alignItems: 'center' }}
                >
                  <Text style={{ color: count === s ? t.bg : t.ink, fontWeight: '600', fontSize: 13 }}>{fmtCount(s)}</Text>
                </Touch>
              ))}
            </View>
          )}
        </Card>

        {/* Calories and macros for this portion */}
        <Card style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View>
              <Label>This portion</Label>
              <Text style={{ fontSize: 40, fontWeight: '800', color: t.ink, letterSpacing: -1, marginTop: 4 }}>
                {fmt(n.kcal ?? 0)}
                <Text style={{ fontSize: 18, color: t.sub, fontWeight: '600' }}> kcal</Text>
              </Text>
            </View>
            <View style={{ backgroundColor: t.cardAlt, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ color: t.sub, fontWeight: '600', fontSize: 13 }}>
                {fmt(amount, 1)} {unit}
              </Text>
            </View>
          </View>
          <MacroSplit n={n} />
        </Card>

        <Card>
          <Label style={{ marginBottom: 4 }}>Nutrition facts</Label>
          <NutrientList n={n} group="macro" />
        </Card>
        <Card>
          <Label style={{ marginBottom: 4 }}>Vitamins</Label>
          <NutrientList n={n} group="vitamin" />
        </Card>
        <Card>
          <Label style={{ marginBottom: 4 }}>Minerals</Label>
          <NutrientList n={n} group="mineral" />
        </Card>
        <Text style={{ color: t.faint, fontSize: 12, textAlign: 'center' }}>% = share of the daily value for an average adult.</Text>
      </ScrollView>

      {/* Meal + action */}
      <View style={{ backgroundColor: t.card, borderTopWidth: 1, borderTopColor: t.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {MEALS.map((m) => (
            <Touch
              key={m.id}
              onPress={() => {
                tap();
                setMeal(m.id);
              }}
              style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center', backgroundColor: meal === m.id ? t.primarySoft : 'transparent' }}
            >
              <Ionicons name={m.icon as any} size={18} color={meal === m.id ? t.primary : t.faint} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: meal === m.id ? t.primary : t.sub, marginTop: 2 }}>{m.label}</Text>
            </Touch>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {editing && <Button title="" icon="trash-outline" kind="danger" onPress={remove} style={{ paddingHorizontal: 18 }} />}
          <Button
            style={{ flex: 1 }}
            disabled={!(amount > 0)}
            icon={editing ? 'checkmark' : 'add'}
            title={editing ? 'Save changes' : `Add to ${mealLabel(meal)} · ${fmt(n.kcal ?? 0)} kcal`}
            onPress={save}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Stepper({ icon, onPress, label }: { icon: 'add' | 'remove'; onPress: () => void; label: string }) {
  const t = useTheme();
  return (
    <Touch
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityLabel={label}
      style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.cardAlt, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name={icon} size={26} color={t.ink} />
    </Touch>
  );
}
