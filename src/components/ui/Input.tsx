import { useState } from 'react';
import { View, TextInput, Text, Pressable, StyleSheet, type TextInputProps } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  className?: string;
}

export function Input({ label, error, secureTextEntry, style, ...props }: InputProps) {
  const [isFocused, setIsFocused]       = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = secureTextEntry !== undefined;

  return (
    <View>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.inputWrap, isFocused && s.focused, !!error && s.errored]}>
        <TextInput
          style={[s.input, style]}
          placeholderTextColor="#94A3B8"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isPassword && !showPassword}
          {...props}
        />
        {isPassword ? (
          <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
            {showPassword
              ? <EyeOff size={20} color="#94A3B8" />
              : <Eye    size={20} color="#94A3B8" />}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  label:     { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#fff',
  },
  focused:  { borderColor: '#3B82F6' },
  errored:  { borderColor: '#EF4444' },
  input:    { flex: 1, fontSize: 14, color: '#0F172A', padding: 0 },
  error:    { fontSize: 12, color: '#EF4444', marginTop: 4 },
});
