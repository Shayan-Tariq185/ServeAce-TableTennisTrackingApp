import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

export class AvatarError extends Error {}

/**
 * Opens the native photo picker with built-in square cropping
 * (allowsEditing + aspect [1,1]) — gives the user a real crop/adjust step
 * before the image is used, rather than uploading whatever raw photo they
 * tapped. Returns the local URI of the cropped image, or null if the user
 * cancelled.
 */
export async function pickAndCropAvatar(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new AvatarError('Photo library access is required to set a profile picture.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (result.canceled || result.assets.length === 0) {
    return null;
  }

  return result.assets[0].uri;
}

/**
 * Uploads a local image URI to the `avatars` Storage bucket, at a path
 * scoped to the user's own folder (required by the bucket's RLS policies
 * — see migration 006). Returns the public URL to store on the profile.
 *
 * Reads the file via expo-file-system's File.bytes() rather than
 * fetch(localUri).then(r => r.blob()) — the fetch+blob pattern is known to
 * be unreliable for local file:// URIs in React Native (inconsistent
 * across iOS/Android/Hermes), and was the actual cause of upload failures
 * here. Reading bytes directly from the file system is the robust path.
 */
export async function uploadAvatar(userId: string, localUri: string): Promise<string> {
  let fileBytes: Uint8Array;
  try {
    const file = new File(localUri);
    fileBytes = await file.bytes();
  } catch {
    throw new AvatarError('Could not read the selected photo. Please try a different one.');
  }

  // Always store as .jpg — the picker's quality/compression option already
  // outputs JPEG, and a fixed extension keeps the storage path predictable.
  const path = `${userId}/avatar.jpg`;

  const { error: uploadError } = await supabase.storage.from('avatars').upload(path, fileBytes, {
    contentType: 'image/jpeg',
    upsert: true,
  });

  if (uploadError) {
    throw new AvatarError(uploadError.message);
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}
