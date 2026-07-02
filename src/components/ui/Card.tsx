import { View, type ViewProps } from 'react-native';

export function Card({ className = '', children, ...viewProps }: ViewProps) {
  return (
    <View className={`rounded-card bg-card p-5 ${className}`} {...viewProps}>
      {children}
    </View>
  );
}
