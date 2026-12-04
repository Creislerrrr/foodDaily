import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileForm } from '../components/profile-form';
import { Button, Card, Field } from '../components/ui';
import { computeGoals } from '../lib/nutrition';
import { useStore } from '../lib/store';
import { radius, useTheme } from '../lib/theme';

export default function Welcome() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, setProfile, finishOnboarding } = useStore();
  const goals = computeGoals(profile);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 30, gap: 20 }}>
      <View style={{ gap: 8 }}>
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 28 }}>🥗</Text>
        </View>
        <Text style={{ fontSize: 32, fontWeight: '800', color: t.ink, letterSpacing: -0.8, marginTop: 8 }}>Welcome to foodDaily</Text>
        <Text style={{ fontSize: 16, color: t.sub, lineHeight: 23 }}>
          Count calories, protein, fat, carbs and vitamins without the typing. A few details and we will set your daily targets.
        </Text>
      </View>

      <Card style={{ gap: 16 }}>
        <Field label="Your name (optional)" defaultValue={profile.name} onChangeText={(name) => setProfile({ name: name.trim() })} placeholder="Alex" />
        <ProfileForm profile={profile} onChange={setProfile} />
      </Card>

      <Card style={{ gap: 12, backgroundColor: t.primarySoft }}>
        <Text style={{ color: t.primary, fontWeight: '700', fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.8 }}>Your daily target</Text>
        <Text style={{ color: t.ink, fontSize: 36, fontWeight: '800', letterSpacing: -1 }}>
          {goals.kcal} <Text style={{ fontSize: 18, color: t.sub }}>kcal</Text>
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            ['Protein', goals.protein, t.protein],
            ['Carbs', goals.carbs, t.carbs],
            ['Fat', goals.fat, t.fat],
          ].map(([label, g, color]) => (
            <View key={label as string} style={{ flex: 1, backgroundColor: t.card, borderRadius: radius.md, padding: 10 }}>
              <Text style={{ color: color as string, fontWeight: '700', fontSize: 12 }}>{label}</Text>
              <Text style={{ color: t.ink, fontWeight: '800', fontSize: 17 }}>{g} g</Text>
            </View>
          ))}
        </View>
        <Text style={{ color: t.sub, fontSize: 12, lineHeight: 17 }}>
          Estimate from the Mifflin–St Jeor formula. You can change it any time in Profile. Not medical advice.
        </Text>
      </Card>

      <Button
        title="Let's start"
        icon="arrow-forward"
        onPress={() => {
          finishOnboarding();
          router.replace('/');
        }}
      />
    </ScrollView>
  );
}
