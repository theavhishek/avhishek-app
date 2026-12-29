import { Image } from 'expo-image';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { BANK_LOGOS, CARD_THUMBS } from '@/data/assets-map';
import { useTheme } from '../theme';
import { radius } from '../theme/tokens';
import { bankInitials, bankLogoKeyFromName, bankLogoKeyFromUrl } from '../utils/links';

export function BankLogo({
  bankName,
  logoUrl,
  size = 36,
  style,
}: {
  bankName: string;
  logoUrl?: string;
  size?: number;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const key = bankLogoKeyFromUrl(logoUrl) || bankLogoKeyFromName(bankName);
  const localSrc = key ? BANK_LOGOS[key] : undefined;

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: Math.max(8, Math.round(size * 0.24)),
          backgroundColor: colors.scheme === 'dark' ? '#FFFFFF' : colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {localSrc ? (
        <Image
          source={localSrc}
          style={{ width: size - 10, height: size - 10 }}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      ) : (
        <Text
          style={{
            fontSize: Math.max(10, Math.round(size * 0.34)),
            fontWeight: '700',
            color: '#141416',
          }}
        >
          {bankInitials(bankName)}
        </Text>
      )}
    </View>
  );
}

export function CardThumb({
  artKey,
  imageUrl,
  width = 64,
  height = 40,
}: {
  artKey?: string;
  imageUrl?: string;
  width?: number;
  height?: number;
}) {
  const { colors } = useTheme();
  const cleanKey = artKey?.replace(/\.webp$|\.png$|\.jpg$/i, '');
  const local = cleanKey ? CARD_THUMBS[cleanKey] : undefined;

  if (local) {
    return (
      <Image
        source={local}
        style={{
          width,
          height,
          borderRadius: radius.xs + 2,
          backgroundColor: colors.surfaceMuted,
        }}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    );
  }
  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{
          width,
          height,
          borderRadius: radius.xs + 2,
          backgroundColor: colors.surfaceMuted,
        }}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    );
  }
  return (
    <View
      style={{
        width,
        height,
        borderRadius: radius.xs + 2,
        backgroundColor: colors.surfaceMuted,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
