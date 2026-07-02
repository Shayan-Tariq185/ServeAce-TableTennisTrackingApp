import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, Text } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { OptionalProfileFields } from '@/components/profile/OptionalProfileFields';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { AuthError, saveOptionalProfileDetails } from '@/lib/auth';
import { optionalProfileSchema, type OptionalProfileFormData } from '@/lib/validation/auth';

export default function SignUpDetailsScreen() {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarPreviewUri, setAvatarPreviewUri] = useState<string | null>(null);

  const { control, handleSubmit } = useForm<OptionalProfileFormData>({
    resolver: zodResolver(optionalProfileSchema),
    defaultValues: {},
  });

  const finishSignup = async (data: OptionalProfileFormData) => {
    if (!user) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      await saveOptionalProfileDetails(user.id, data, avatarPreviewUri);
      router.replace('/community/setup');
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    router.replace('/community/setup');
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-6 py-16 pb-12"
      bottomOffset={40}
    >
      <Text className="mb-1 text-3xl font-bold text-white">Tell us more</Text>
      <Text className="mb-8 text-base text-muted">
        Totally optional — add this now or later from your profile.
      </Text>

      <OptionalProfileFields
        control={control}
        avatarPreviewUri={avatarPreviewUri}
        onAvatarPicked={setAvatarPreviewUri}
      />

      {formError ? <Text className="mb-4 text-sm text-danger">{formError}</Text> : null}

      <Button label="Finish" onPress={handleSubmit(finishSignup)} isLoading={isSubmitting} />

      <Pressable onPress={handleSkip} className="mt-4 items-center py-2">
        <Text className="text-sm font-medium text-muted">Skip for now</Text>
      </Pressable>
    </KeyboardAwareScrollView>
  );
}
