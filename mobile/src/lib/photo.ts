import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

// Pick a photo from the library (or the camera), shrink it like the website does, and hand back a data URL
// the backend accepts (jpeg, well under its 3 MB cap).
export async function pickPhoto(max = 1400, camera = false): Promise<{ uri: string; dataUrl: string } | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: max <= 600, aspect: max <= 600 ? [1, 1] : undefined };
  if (camera) {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) throw new Error('Baton Club needs the camera for that. You can allow it in Settings.');
  }
  const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  const k = Math.min(1, max / Math.max(a.width || max, a.height || max));
  const out = await manipulateAsync(a.uri, k < 1 ? [{ resize: { width: Math.round((a.width || max) * k) } }] : [], { compress: 0.8, format: SaveFormat.JPEG, base64: true });
  return { uri: out.uri, dataUrl: 'data:image/jpeg;base64,' + out.base64 };
}
