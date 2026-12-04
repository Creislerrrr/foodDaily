import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Empty, IconButton, success } from '../components/ui';
import { lookupBarcode } from '../lib/online';
import { useStore } from '../lib/store';
import { radius, useTheme } from '../lib/theme';

export default function Scan() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const { findByBarcode, saveMyFood } = useStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [status, setStatus] = useState<'scanning' | 'looking' | 'offline'>('scanning');
  const [manual, setManual] = useState('');
  const busy = useRef(false);

  const handle = async (code: string) => {
    if (busy.current) return;
    busy.current = true;
    const local = findByBarcode(code);
    if (local) {
      success();
      router.replace({ pathname: '/food/[id]', params: { id: local.id, meal: params.meal, date: params.date } });
      return;
    }
    setStatus('looking');
    const result = await lookupBarcode(code);
    if (result.status === 'found') {
      saveMyFood(result.food); // remembered: next time it is found offline, in search and in "My foods"
      success();
      router.replace({ pathname: '/food/[id]', params: { id: result.food.id, meal: params.meal, date: params.date } });
    } else if (result.status === 'missing') {
      router.replace({ pathname: '/custom-food', params: { barcode: code, meal: params.meal, date: params.date } });
    } else {
      setStatus('offline');
      busy.current = false;
    }
  };

  const onScanned = (r: BarcodeScanningResult) => {
    if (/^\d{8,14}$/.test(r.data)) handle(r.data);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {permission?.granted ? (
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={status === 'scanning' ? onScanned : undefined}
        />
      ) : (
        <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}>
          <Empty icon="camera-outline" title="Scan barcodes" text="Allow the camera to scan a product's barcode. Nothing is recorded or uploaded.">
            {permission && <Button title="Allow camera" icon="camera" onPress={requestPermission} style={{ marginTop: 12 }} />}
          </Empty>
        </View>
      )}

      {/* Frame and hints */}
      {permission?.granted && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: '78%', height: 170, borderRadius: radius.lg, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)' }} />
          <Text style={{ color: '#fff', marginTop: 18, fontSize: 15, fontWeight: '600' }}>
            {status === 'looking' ? 'Looking it up…' : 'Point at the barcode'}
          </Text>
          {status === 'looking' && <ActivityIndicator color="#fff" style={{ marginTop: 10 }} />}
        </View>
      )}

      <View style={{ position: 'absolute', top: insets.top + 10, left: 16 }}>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      {/* Type the number when the camera can't read it */}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 20, backgroundColor: t.card, borderRadius: radius.lg, padding: 14, gap: 10 }}>
        {status === 'offline' && <Text style={{ color: t.danger, fontWeight: '600' }}>No connection — product could not be looked up. Try again or enter it yourself.</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="keypad-outline" size={20} color={t.sub} />
          <TextInput
            value={manual}
            onChangeText={(v) => setManual(v.replace(/\D/g, ''))}
            placeholder="or type the barcode number"
            placeholderTextColor={t.faint}
            keyboardType="number-pad"
            maxLength={14}
            style={{ flex: 1, fontSize: 16, color: t.ink, paddingVertical: 8, outlineStyle: 'none' } as any}
          />
          <Button
            title="Find"
            disabled={manual.length < 8 || status === 'looking'}
            onPress={() => {
              setStatus('scanning');
              busy.current = false;
              handle(manual);
            }}
            style={{ paddingVertical: 10 }}
          />
        </View>
      </View>
    </View>
  );
}
