import { router, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';

/**
 * Implements the Phase 1 authentication flow:
 *   - While the initial session check is running, show a loading screen.
 *   - If there's no session and the user is outside (auth), redirect to login.
 *   - If there IS a session and the user is still inside (auth) or at the
 *     root, redirect into the app.
 *
 * This runs on every navigation segment change, so it also catches the
 * "user logs out while deep in the app" case automatically.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)/home');
    }
  }, [session, isLoading, segments]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#22C55E" />
      </View>
    );
  }

  return children;
}
