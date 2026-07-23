import { useState } from 'react';
import {
  View,
  TextInput,
  type TextInputProps,
  Pressable,
} from 'react-native';
import { Text } from './Text';
import { Eye, EyeOff } from 'lucide-react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  className?: string;
}

export function Input({ label, error, secureTextEntry, className, ...props }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = secureTextEntry !== undefined;

  return (
    <View className={className}>
      {label ? (
        <Text variant="label" weight="medium" className="text-neutral-700 mb-2">
          {label}
        </Text>
      ) : null}
      <View
        className={[
          'flex-row items-center rounded-xl border px-4 py-3',
          isFocused ? 'border-primary-500' : 'border-neutral-200',
          error ? 'border-danger-400' : '',
        ].join(' ')}
      >
        <TextInput
          className="flex-1 text-base text-neutral-900"
          placeholderTextColor="#94A3B8"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isPassword && !showPassword}
          {...props}
        />
        {isPassword ? (
          <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
            {showPassword ? (
              <EyeOff size={20} color="#94A3B8" />
            ) : (
              <Eye size={20} color="#94A3B8" />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" className="text-danger-500 mt-1.5">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
