import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileForm } from '../../components/profile-form';
import { Button, Card, Field, Label, parseNumber, Segmented, Title } from '../../components/ui';
import { PACKS } from '../../../data/foods';
import { bmi, computeGoals } from '../../lib/nutrition';
import { useStore } from '../../lib/store';
import { radius, useTheme } from '../../lib/theme';
import type { Goals } from '../../lib/types';

export default function ProfileScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, setProfile, goals, manualGoals, setManualGoals, entries, myFoods, favorites, resetAll } = useStore();
  const auto = computeGoals(profile);

  const goalField = (key: keyof Goals, label: string, unit: string) => (
    <Field
      key={key}
      style={{ flex: 1 }}
      label={label}
      defaultValue={String(manualGoals[key])}
      keyboardType="number-pad"
      suffix={unit}
      selectTextOnFocus
      onChangeText={(v) => {
        const n = parseNumber(v);
        if (n && n > 0) setManualGoals({ ...manualGoals, [key]: Math.round(n) });
      }}
    />
  );

  const reset = () => {
    const run = () => resetAll();
    if (Platform.OS === 'web') {
      if (window.confirm('Delete your diary, own foods and settings?')) run();
      return;
    }
    Alert.alert('Delete all data?', 'Your diary, favorites, own foods and settings will be removed from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 40, gap: 16 }} keyboardShouldPersistTaps="handled">
      <View>
        <Text style={{ color: t.sub, fontSize: 14, fontWeight: '600' }}>{profile.name || 'You'}</Text>
        <Title>Profile</Title>
      </View>

      <Card style={{ gap: 16 }}>
        <Label>Body & goal</Label>
        <ProfileForm profile={profile} onChange={setProfile} />
        <Text style={{ color: t.faint, fontSize: 13 }}>BMI {bmi(profile).toFixed(1)}</Text>
      </Card>

      <Card style={{ gap: 14 }}>
        <Label>Daily targets</Label>
        <Segmented
          options={[
            { value: 'auto', label: 'Calculated' },
            { value: 'manual', label: 'My own' },
          ]}
          value={profile.autoGoals ? 'auto' : 'manual'}
          onChange={(v) => {
            if (v === 'manual' && profile.autoGoals) setManualGoals(auto);
            setProfile({ autoGoals: v === 'auto' });
          }}
        />
        {profile.autoGoals ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[
              ['Calories', `${goals.kcal} kcal`, t.kcal],
              ['Protein', `${goals.protein} g`, t.protein],
              ['Carbs', `${goals.carbs} g`, t.carbs],
              ['Fat', `${goals.fat} g`, t.fat],
              ['Fiber', `${goals.fiber} g`, t.fiber],
            ].map(([label, value, color]) => (
              <View key={label} style={{ flexBasis: '30%', flexGrow: 1, backgroundColor: t.cardAlt, borderRadius: radius.md, padding: 12 }}>
                <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{label}</Text>
                <Text style={{ color: t.ink, fontWeight: '800', fontSize: 17 }}>{value}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {goalField('kcal', 'Calories', 'kcal')}
              {goalField('fiber', 'Fiber', 'g')}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {goalField('protein', 'Protein', 'g')}
              {goalField('carbs', 'Carbs', 'g')}
              {goalField('fat', 'Fat', 'g')}
            </View>
          </View>
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <Label>Food database</Label>
        {PACKS.map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.ink, fontSize: 15 }}>{p.name}</Text>
            <Text style={{ color: t.sub, fontSize: 15 }}>{p.foods.length}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: t.ink, fontSize: 15 }}>Your own & scanned</Text>
          <Text style={{ color: t.sub, fontSize: 15 }}>{myFoods.length}</Text>
        </View>
        <Text style={{ color: t.faint, fontSize: 12, lineHeight: 17 }}>
          Sources: {[...new Set(PACKS.map((p) => p.source).filter(Boolean))].join('; ')}. Barcode lookups use Open Food Facts.
        </Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <Label>Your data</Label>
        <Text style={{ color: t.sub, fontSize: 14, lineHeight: 20 }}>
          {entries.length} diary entries, {favorites.length} favorites. Everything is stored only on this device.
        </Text>
        <Button title="Delete all data" icon="trash-outline" kind="danger" onPress={reset} />
      </Card>
    </ScrollView>
  );
}
