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
import { AuthError, login } from '@/lib/auth';
import { loginSchema, type LoginFormData } from '@/lib/validation/auth';

export default function LoginScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    setFormError(null);
    setIsSubmitting(true);
    try {
      await login(data);
      router.replace('/(tabs)/home');
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="flex-1 justify-center px-6 py-10"
      bottomOffset={40}
    >
      {/* Ambient glow behind the emoji */}
      <View className="absolute left-0 right-0 top-0 items-center" style={{ height: 260 }}>
        <Svg width="100%" height={260}>
          <Defs>
            <RadialGradient id="loginGlow" cx="50%" cy="40%" r="55%">
              <Stop offset="0%" stopColor={Colors.primary} stopOpacity={0.12} />
              <Stop offset="100%" stopColor={Colors.primary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height={260} fill="url(#loginGlow)" />
        </Svg>
      </View>

      {/* Emoji anchor */}
      <View className="mb-6 items-center">
        <Text style={{ fontSize: 64 }}>🏓</Text>
        <Text className="text-2xl font-bold text-text">ServeAce</Text>
      </View>

      <Text className="mb-1 text-3xl font-bold text-text">Welcome back</Text>
      <Text className="mb-8 text-base text-text-secondary">Log in to keep your rally going.</Text>

      {/* Form card with subtle surface treatment */}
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
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Username"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="your_username"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.username?.message}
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
              placeholder="••••••••"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        {formError ? <Text className="mb-2 text-sm text-danger">{formError}</Text> : null}

        <Button label="Log In" onPress={handleSubmit(onSubmit)} isLoading={isSubmitting} />
      </View>

      <Link href="/(auth)/forgot-password" asChild>
        <Text className="mt-3 text-center underline text-sm text-text-secondary">
          Forgot password?
        </Text>
      </Link>

      <View className="mt-6 flex-row justify-center">
        <Text className="text-sm text-text-secondary">Don&apos;t have an account? </Text>
        <Link href="/(auth)/signup" asChild>
          <Text className="text-sm font-semibold text-primary">Sign up</Text>
        </Link>
      </View>
    </KeyboardAwareScrollView>
  );
}
