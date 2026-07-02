import { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors } from '@/constants/theme';

type InputProps = TextInputProps & {
  label: string;
  error?: string;
};

export function Input({ label, error, onFocus, onBlur, ...textInputProps }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View className="mb-4">
      <Text className="mb-2 text-xs font-medium tracking-wide text-text-secondary">{label}</Text>
      <TextInput
        placeholderTextColor={Colors.textTertiary}
        className={`rounded-card bg-sunken px-4 py-4 text-base text-text`}
        style={{
          borderWidth: 1,
          borderColor: error ? Colors.danger : isFocused ? Colors.primary : Colors.borderSubtle,
        }}
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
        {...textInputProps}
      />
      {error ? <Text className="mt-1 text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
