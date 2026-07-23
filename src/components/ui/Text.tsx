import { Text as RNText, type TextProps } from 'react-native';
import { typography, fontFamilies } from '@/src/constants/typography';
import type { TypographyKey } from '@/src/constants/typography';

interface AppTextProps extends TextProps {
  variant?: TypographyKey;
  weight?: keyof typeof fontFamilies;
  className?: string;
}

export function Text({
  variant = 'body',
  weight,
  style,
  className,
  ...props
}: AppTextProps) {
  const variantStyle = typography[variant];
  const fontFamily = weight ? fontFamilies[weight] : undefined;

  return (
    <RNText
      className={className}
      style={[
        variantStyle,
        fontFamily ? { fontFamily } : undefined,
        style,
      ]}
      {...props}
    />
  );
}
