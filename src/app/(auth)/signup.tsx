import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/theme';
import { AuthError, signUp } from '@/lib/auth';
import { signUpSchema, type SignUpFormData } from '@/lib/validation/auth';

export default function SignUpScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', username: '', email: '', password: '' },
  });

  const onSubmit = async (data: SignUpFormData) => {
    setFormError(null);
    setIsSubmitting(true);
    try {
      await signUp(data);
      router.replace('/signup-details');
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-6 py-12"
      bottomOffset={40}
    >
      {/* Ambient glow */}
      <View className="absolute left-0 right-0 top-0 items-center" style={{ height: 220 }}>
        <Svg width="100%" height={220}>
          <Defs>
            <RadialGradient id="signupGlow" cx="50%" cy="35%" r="55%">
              <Stop offset="0%" stopColor={Colors.primary} stopOpacity={0.1} />
              <Stop offset="100%" stopColor={Colors.primary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height={220} fill="url(#signupGlow)" />
        </Svg>
      </View>

      {/* Emoji anchor */}
      <View className="mb-5 items-center">
        <Text style={{ fontSize: 52 }}>🏓</Text>
        <Text className="text-2xl font-bold text-text">ServeAce</Text>
      </View>

      <Text className="mb-1 text-2xl font-bold text-text">Create account</Text>
      <Text className="mb-6 text-sm text-text-secondary">Join the table tennis community.</Text>

      {/* Form card */}
      <View
        className="mb-4 rounded-xl p-5"
        style={{
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.borderSubtle,
        }}
      >
        <Controller
          control={control}
          name="fullName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Full Name"
              placeholder=""
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.fullName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Username"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder=""
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.username?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder=""
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              placeholder=""
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        {formError ? <Text className="mb-2 text-sm text-danger">{formError}</Text> : null}

        <Button label="Sign Up" onPress={handleSubmit(onSubmit)} isLoading={isSubmitting} />
      </View>

      <Link href="/(auth)/login" asChild>
        <Text className="mt-4 text-center text-sm text-text-secondary">
          Already have an account? <Text className="font-semibold text-primary">Log in</Text>
        </Text>
      </Link>
    </KeyboardAwareScrollView>
  );
}
