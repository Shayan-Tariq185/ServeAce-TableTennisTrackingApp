import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { OptionalProfileFields } from '@/components/profile/OptionalProfileFields';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { AuthError, saveOptionalProfileDetails } from '@/lib/auth';
import { queryClient } from '@/lib/queryClient';
import { optionalProfileSchema, type OptionalProfileFormData } from '@/lib/validation/auth';

export default function EditProfileScreen() {
  const { user } = useAuth();
  const { data: profile, isLoading: isLoadingProfile } = useProfile();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarPreviewUri, setAvatarPreviewUri] = useState<string | null>(null);
  const [wantsToRemovePhoto, setWantsToRemovePhoto] = useState(false);
  const hasPrefilled = useRef(false);

  const { control, handleSubmit, reset } = useForm<OptionalProfileFormData>({
    resolver: zodResolver(optionalProfileSchema),
    defaultValues: {},
  });

  // Pre-fill the form once the existing profile data has loaded — can't
  // set defaultValues synchronously since the profile fetch is async. The
  // `hasPrefilled` guard ensures this only runs ONCE: without it, any
  // background refetch of `profile` (React Query does these periodically)
  // would re-fire this effect and silently overwrite whatever the user has
  // already changed in the form, mid-edit.
  useEffect(() => {
    if (profile && !hasPrefilled.current) {
      hasPrefilled.current = true;
      reset({
        dominantHand: profile.dominant_hand ?? undefined,
        racketType: profile.racket_type ?? undefined,
        racketName: profile.racket_name ?? undefined,
        bladeName: profile.blade_name ?? undefined,
        rubberRedName: profile.rubber_red_name ?? undefined,
        rubberBlackName: profile.rubber_black_name ?? undefined,
      });
    }
  }, [profile, reset]);

  const onSave = async (data: OptionalProfileFormData) => {
    if (!user) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      const avatarAction = wantsToRemovePhoto ? 'REMOVE' : avatarPreviewUri;
      await saveOptionalProfileDetails(user.id, data, avatarAction);
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      router.back();
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingProfile || !profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-6 pb-12"
      bottomOffset={40}
    >
      <View className="mb-6 flex-row items-center gap-3 pt-16">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        <Text className="text-2xl font-bold text-white">Edit Profile</Text>
      </View>

      <Text className="mb-6 text-sm text-muted">
        Your name and username can&apos;t be changed. Everything below is optional.
      </Text>

      <OptionalProfileFields
        control={control}
        avatarPreviewUri={avatarPreviewUri}
        existingAvatarUrl={wantsToRemovePhoto ? null : profile.avatar_url}
        onAvatarPicked={(uri) => {
          setWantsToRemovePhoto(false);
          setAvatarPreviewUri(uri);
        }}
        onRemovePhoto={() => {
          setAvatarPreviewUri(null);
          setWantsToRemovePhoto(true);
        }}
      />

      {formError ? <Text className="mb-4 text-sm text-danger">{formError}</Text> : null}

      <Button label="Save Changes" onPress={handleSubmit(onSave)} isLoading={isSubmitting} />
    </KeyboardAwareScrollView>
  );
}
