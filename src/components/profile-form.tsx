import { Text, View } from 'react-native';
import { REGIONS } from '../lib/foods';
import { ACTIVITY_LEVELS, GOAL_KINDS } from '../lib/nutrition';
import { useTheme } from '../lib/theme';
import type { Profile } from '../lib/types';
import { regionFlag } from './food';
import { Chip, Field, parseNumber, Segmented } from './ui';

/** Body data and preferences; used by onboarding and the profile tab. */
export function ProfileForm({ profile, onChange }: { profile: Profile; onChange: (patch: Partial<Profile>) => void }) {
  const t = useTheme();
  const numberField = (label: string, key: 'age' | 'heightCm' | 'weightKg', suffix: string) => (
    <Field
      style={{ flex: 1 }}
      label={label}
      defaultValue={String(profile[key])}
      keyboardType="decimal-pad"
      suffix={suffix}
      selectTextOnFocus
      onChangeText={(v) => {
        const n = parseNumber(v);
        if (n && n > 0) onChange({ [key]: n });
      }}
    />
  );
  const activity = ACTIVITY_LEVELS.find((a) => a.value === profile.activity) ?? ACTIVITY_LEVELS[1];
  return (
    <View style={{ gap: 16 }}>
      <Segmented options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]} value={profile.sex} onChange={(sex) => onChange({ sex })} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {numberField('Age', 'age', 'y')}
        {numberField('Height', 'heightCm', 'cm')}
        {numberField('Weight', 'weightKg', 'kg')}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600' }}>Activity</Text>
        <Segmented options={ACTIVITY_LEVELS.map((a) => ({ value: a.value, label: a.label }))} value={activity.value} onChange={(v) => onChange({ activity: v })} />
        <Text style={{ color: t.faint, fontSize: 13 }}>{activity.hint}</Text>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600' }}>Goal</Text>
        <Segmented options={GOAL_KINDS} value={profile.goal} onChange={(goal) => onChange({ goal })} />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600' }}>Where do you shop? (brands shown first)</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {REGIONS.map((r) => (
            <Chip key={r} label={`${regionFlag(r)} ${r}`} active={profile.region === r} onPress={() => onChange({ region: r })} />
          ))}
        </View>
      </View>
    </View>
  );
}
