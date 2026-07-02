import { ActivityIndicator, Text, type PressableProps } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type ButtonProps = PressableProps & {
  label: string;
  variant?: ButtonVariant;
  isLoading?: boolean;
};

const variantStyles: Record<ButtonVariant, { bg: string; text: string }> = {
  primary: { bg: 'bg-primary', text: 'text-black' },
  secondary: { bg: 'bg-surface border border-border-subtle', text: 'text-text' },
  ghost: { bg: 'bg-transparent', text: 'text-primary' },
  danger: { bg: 'bg-danger', text: 'text-white' },
};

export function Button({
  label,
  variant = 'primary',
  isLoading = false,
  disabled,
  ...pressableProps
}: ButtonProps) {
  const styles = variantStyles[variant];
  const isDisabled = disabled || isLoading;

  return (
    <PressableScale
      scaleTo={0.97}
      disabled={isDisabled}
      className={`items-center justify-center rounded-card px-6 py-4 ${styles.bg} ${
        isDisabled ? 'opacity-50' : ''
      }`}
      {...pressableProps}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'primary' ? '#000' : Colors.text} />
      ) : (
        <Text className={`text-base font-semibold ${styles.text}`}>{label}</Text>
      )}
    </PressableScale>
  );
}
