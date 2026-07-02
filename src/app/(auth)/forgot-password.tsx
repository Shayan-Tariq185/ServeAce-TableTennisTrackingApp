import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthError, sendPasswordReset } from '@/lib/auth';
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/lib/validation/auth';

export default function ForgotPasswordScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setFormError(null);
    setIsSubmitting(true);
    try {
      await sendPasswordReset(data);
      setIsSent(true);
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSent) {
    return (
      <KeyboardAwareScrollView
        className="flex-1 bg-background"
        contentContainerClassName="flex-1 justify-center px-6"
      >
        <Text className="mb-2 text-2xl font-bold text-white">Check your email</Text>
        <Text className="mb-8 text-base text-muted">
          We&apos;ve sent a password reset link to your email. Follow the link to set a new
          password, then come back and log in.
        </Text>
        <Link href="/(auth)/login" asChild>
          <Text className="text-center text-base font-semibold text-primary">Back to login</Text>
        </Link>
      </KeyboardAwareScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="flex-1 justify-center px-6"
      bottomOffset={40}
    >
      <Text className="mb-1 text-3xl font-bold text-white">Reset password</Text>
      <Text className="mb-8 text-base text-muted">
        Enter the email you signed up with and we&apos;ll send you a reset link.
      </Text>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.email?.message}
          />
        )}
      />

      {formError ? <Text className="mb-4 text-sm text-danger">{formError}</Text> : null}

      <Button label="Send Reset Link" onPress={handleSubmit(onSubmit)} isLoading={isSubmitting} />

      <Link href="/(auth)/login" asChild>
        <Text className="mt-6 text-center text-sm text-muted">Back to login</Text>
      </Link>
    </KeyboardAwareScrollView>
  );
}
