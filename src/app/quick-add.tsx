import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '../components/food';
import { Button, Card, Chip, Field, IconButton, parseNumber, success } from '../components/ui';
import { dateKey } from '../lib/date';
import { mealLabel, MEALS } from '../lib/nutrition';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import type { MealId } from '../lib/types';

const quickId = () => `quick-${Date.now().toString(36)}`;

/** Log calories without looking anything up — e.g. a restaurant meal with a known estimate. */
export default function QuickAdd() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ meal?: MealId; date?: string }>();
  const { addEntry, removeEntry } = useStore();
  const [meal, setMeal] = useState<MealId>(params.meal ?? 'snacks');
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const value = parseNumber(kcal);

  const save = () => {
    if (!value) return;
    const entry = addEntry({
      date: params.date ?? dateKey(),
      meal,
      amount: 100, // values below are "per 100", so 100 = exactly what was typed
      food: {
        id: quickId(),
        name: name.trim() || 'Quick add',
        unit: 'g',
        origin: 'quick',
        per100: { kcal: value, protein: parseNumber(protein) ?? 0, carbs: parseNumber(carbs) ?? 0, fat: parseNumber(fat) ?? 0 },
      },
    });
    success();
    toast({ text: `${Math.round(value)} kcal → ${mealLabel(meal)}`, action: { label: 'Undo', run: () => removeEntry(entry.id) } });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: insets.top > 30 ? 10 : insets.top + 10 }}>
        <Text style={{ flex: 1, fontSize: 24, fontWeight: '800', color: t.ink }}>Quick add</Text>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {MEALS.map((m) => (
            <Chip key={m.id} label={m.label} active={m.id === meal} onPress={() => setMeal(m.id)} />
          ))}
        </View>
        <Card style={{ gap: 12 }}>
          <Field label="Calories" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" suffix="kcal" placeholder="450" autoFocus />
          <Field label="Name (optional)" value={name} onChangeText={setName} placeholder="e.g. Lunch at the canteen" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field style={{ flex: 1 }} label="Protein" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" suffix="g" placeholder="0" />
            <Field style={{ flex: 1 }} label="Carbs" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" suffix="g" placeholder="0" />
            <Field style={{ flex: 1 }} label="Fat" value={fat} onChangeText={setFat} keyboardType="decimal-pad" suffix="g" placeholder="0" />
          </View>
        </Card>
        <Button title={value ? `Add ${Math.round(value)} kcal` : 'Add'} icon="flash" disabled={!value} onPress={save} />
        <View style={{ height: insets.bottom }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
