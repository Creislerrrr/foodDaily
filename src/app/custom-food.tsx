import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Field, IconButton, Label, parseNumber, Segmented, success } from '../components/ui';
import { useStore } from '../lib/store';
import { useTheme } from '../lib/theme';
import type { Food, NutrientKey, Nutrients } from '../lib/types';

const FIELDS: { key: NutrientKey; label: string; unit: string; required?: boolean }[] = [
  { key: 'kcal', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g', required: true },
  { key: 'carbs', label: 'Carbs', unit: 'g', required: true },
  { key: 'sugar', label: 'of which sugar', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g', required: true },
  { key: 'satFat', label: 'of which saturated', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'salt', label: 'Salt', unit: 'g' },
];

/** Create your own food, e.g. from a nutrition label. Fields follow the order printed on EU/US labels. */
export default function CustomFood() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ barcode?: string; name?: string; meal?: string; date?: string }>();
  const { saveMyFood } = useStore();

  const [name, setName] = useState(params.name ?? '');
  const [brand, setBrand] = useState('');
  const [unit, setUnit] = useState<'g' | 'ml'>('g');
  const [values, setValues] = useState<Partial<Record<NutrientKey, string>>>({});
  const [servingLabel, setServingLabel] = useState('');
  const [servingAmount, setServingAmount] = useState('');

  const num = (k: NutrientKey) => parseNumber(values[k] ?? '');
  const estimatedKcal = Math.round((num('protein') ?? 0) * 4 + (num('carbs') ?? 0) * 4 + (num('fat') ?? 0) * 9);
  const kcal = num('kcal') ?? estimatedKcal;
  const valid = name.trim().length > 1 && FIELDS.every((f) => !f.required || num(f.key) !== undefined);

  const save = () => {
    const per100: Nutrients = { kcal };
    for (const f of FIELDS) {
      const v = num(f.key);
      if (v !== undefined && f.key !== 'kcal') per100[f.key] = v;
    }
    if (per100.salt !== undefined) per100.sodium = per100.salt * 400;
    const amount = parseNumber(servingAmount);
    const food: Food = {
      id: params.barcode ? `my-${params.barcode}` : `my-${Date.now().toString(36)}`,
      name: name.trim(),
      brand: brand.trim() || undefined,
      barcode: params.barcode,
      unit,
      per100,
      servings: amount ? [{ label: servingLabel.trim() || '1 serving', amount }] : [],
      origin: 'custom',
    };
    saveMyFood(food);
    success();
    router.replace({ pathname: '/food/[id]', params: { id: food.id, meal: params.meal, date: params.date } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: insets.top > 30 ? 10 : insets.top + 10, gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 24, fontWeight: '800', color: t.ink }}>New food</Text>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
        {params.barcode && (
          <Text style={{ color: t.sub, fontSize: 14, lineHeight: 20 }}>
            Barcode {params.barcode} is not in the database yet. Copy the label once — next time a scan finds it instantly.
          </Text>
        )}
        <Card style={{ gap: 12 }}>
          <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Oat yogurt with berries" autoFocus={!params.name} />
          <Field label="Brand (optional)" value={brand} onChangeText={setBrand} placeholder="e.g. Alpro" />
          <Segmented options={[{ value: 'g', label: 'Solid (g)' }, { value: 'ml', label: 'Drink (ml)' }]} value={unit} onChange={setUnit} />
        </Card>

        <Card style={{ gap: 12 }}>
          <Label>Per 100 {unit}</Label>
          {FIELDS.map((f) => (
            <Field
              key={f.key}
              label={f.label + (f.required ? '' : f.key === 'kcal' ? '' : ' (optional)')}
              value={values[f.key] ?? ''}
              onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
              keyboardType="decimal-pad"
              suffix={f.unit}
              placeholder={f.key === 'kcal' && estimatedKcal ? `${estimatedKcal} (from macros)` : '0'}
            />
          ))}
        </Card>

        <Card style={{ gap: 12 }}>
          <Label>Usual portion (optional)</Label>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field style={{ flex: 1.4 }} value={servingLabel} onChangeText={setServingLabel} placeholder="1 cup" />
            <Field style={{ flex: 1 }} value={servingAmount} onChangeText={setServingAmount} keyboardType="decimal-pad" placeholder="150" suffix={unit} />
          </View>
        </Card>

        <Button title="Save food" icon="checkmark" disabled={!valid} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
