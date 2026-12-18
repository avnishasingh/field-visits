import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Opens the camera and returns a URI that is safe to store.
 * The camera result lives in the cache folder, which the OS may clear, so the
 * photo is copied into the app's document folder first. Returns null if the
 * agent cancels or denies camera permission.
 */
export async function takeShopPhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;

  const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.5 });
  if (result.canceled || !result.assets[0]) return null;

  const source = result.assets[0].uri;
  try {
    const dir = new Directory(Paths.document, 'photos');
    dir.create({ idempotent: true, intermediates: true });
    const dest = new File(dir, `${Date.now()}.jpg`);
    new File(source).copy(dest);
    return dest.uri;
  } catch {
    return source; // still usable this session; better than losing the photo
  }
}
