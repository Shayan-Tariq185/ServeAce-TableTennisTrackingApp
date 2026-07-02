import { Controller, type Control } from 'react-hook-form';
import { Alert, Image, Pressable, Text, View } from 'react-native';

import { ChoiceChip } from '@/components/ui/ChoiceChip';
import { Input } from '@/components/ui/Input';
import { AvatarError, pickAndCropAvatar } from '@/lib/avatar';
import type { OptionalProfileFormData } from '@/lib/validation/auth';

type OptionalProfileFieldsProps = {
  control: Control<OptionalProfileFormData>;
  avatarPreviewUri: string | null;
  existingAvatarUrl?: string | null;
  onAvatarPicked: (uri: string) => void;
  onRemovePhoto?: () => void;
};

export function OptionalProfileFields({
  control,
  avatarPreviewUri,
  existingAvatarUrl,
  onAvatarPicked,
  onRemovePhoto,
}: OptionalProfileFieldsProps) {
  const displayedAvatarUri = avatarPreviewUri ?? existingAvatarUrl;

  const handlePickPhoto = async () => {
    try {
      const uri = await pickAndCropAvatar();
      if (uri) {
        onAvatarPicked(uri);
      }
    } catch (err) {
      if (err instanceof AvatarError) {
        Alert.alert('Photo access needed', err.message);
      }
    }
  };

  return (
    <>
      {/* Photo */}
      <View className="mb-6 items-center">
        <Pressable
          onPress={handlePickPhoto}
          className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-card"
        >
          {displayedAvatarUri ? (
            <Image source={{ uri: displayedAvatarUri }} className="h-24 w-24" />
          ) : (
            <Text className="text-xs text-muted">Add Photo</Text>
          )}
        </Pressable>
        <View className="mt-2 flex-row gap-4">
          <Pressable onPress={handlePickPhoto}>
            <Text className="text-sm font-medium text-primary">
              {displayedAvatarUri ? 'Change Photo' : 'Add Photo'}
            </Text>
          </Pressable>
          {displayedAvatarUri && onRemovePhoto ? (
            <Pressable onPress={onRemovePhoto}>
              <Text className="text-sm font-medium text-danger">Remove Photo</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Dominant hand */}
      <Text className="mb-2 text-sm font-medium text-muted">Dominant Hand</Text>
      <Controller
        control={control}
        name="dominantHand"
        render={({ field: { value, onChange } }) => (
          <View className="mb-6 flex-row gap-2">
            <ChoiceChip
              label="Left"
              isSelected={value === 'left'}
              onPress={() => onChange('left')}
            />
            <ChoiceChip
              label="Right"
              isSelected={value === 'right'}
              onPress={() => onChange('right')}
            />
          </View>
        )}
      />

      {/* Racket type + sub-fields — all inside ONE Controller so the
          sub-fields read from `value` directly, guaranteeing a re-render
          when chips are tapped even when the form starts empty (signup). */}
      <Text className="mb-2 text-sm font-medium text-muted">Racket Setup</Text>
      <Controller
        control={control}
        name="racketType"
        render={({ field: { value, onChange } }) => (
          <>
            <View className="mb-4 flex-row gap-2">
              <ChoiceChip
                label="Readymade"
                isSelected={value === 'readymade'}
                onPress={() => onChange('readymade')}
              />
              <ChoiceChip
                label="Custom"
                isSelected={value === 'custom'}
                onPress={() => onChange('custom')}
              />
            </View>

            {value === 'readymade' ? (
              <Controller
                control={control}
                name="racketName"
                render={({ field: { value: v, onChange: oc, onBlur } }) => (
                  <Input
                    label="Racket Name"
                    placeholder="e.g. Butterfly Timo Boll ALC"
                    value={v}
                    onChangeText={oc}
                    onBlur={onBlur}
                  />
                )}
              />
            ) : null}

            {value === 'custom' ? (
              <>
                <Controller
                  control={control}
                  name="bladeName"
                  render={({ field: { value: v, onChange: oc, onBlur } }) => (
                    <Input
                      label="Blade"
                      placeholder="e.g. Butterfly Viscaria"
                      value={v}
                      onChangeText={oc}
                      onBlur={onBlur}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="rubberRedName"
                  render={({ field: { value: v, onChange: oc, onBlur } }) => (
                    <Input
                      label="Rubber — Red Side"
                      placeholder="e.g. Tenergy 05"
                      value={v}
                      onChangeText={oc}
                      onBlur={onBlur}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="rubberBlackName"
                  render={({ field: { value: v, onChange: oc, onBlur } }) => (
                    <Input
                      label="Rubber — Black Side"
                      placeholder="e.g. Tenergy 05"
                      value={v}
                      onChangeText={oc}
                      onBlur={onBlur}
                    />
                  )}
                />
              </>
            ) : null}
          </>
        )}
      />
    </>
  );
}
