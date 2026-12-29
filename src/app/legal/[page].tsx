import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ExternalLink } from 'lucide-react-native';

import { legalPages } from '@/shared/sync/repository';
import { useTheme } from '@/shared/theme';
import { fontFamilies, spacing } from '@/shared/theme/tokens';
import { StructuredSectionView } from '@/shared/ui/article-content';
import { ActionButton, EmptyState, Hairline } from '@/shared/ui/primitives';
import { openWebLink } from '@/shared/utils/actions';

export default function LegalPageRoute() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const { colors } = useTheme();
  const doc = page ? legalPages[page] : undefined;

  if (!doc) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState
          title="Page unavailable"
          message="Open avhishek.in directly to read this page."
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: doc.title }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          {doc.title}
        </Text>
        {doc.sections.map((sec, idx) => (
          <View key={sec.id} style={{ gap: spacing.sm }}>
            {idx > 0 ? <Hairline /> : null}
            <Text style={[styles.secHead, { color: colors.text }]}>{sec.heading}</Text>
            <StructuredSectionView section={sec} />
          </View>
        ))}
        <ActionButton
          label={`Open ${doc.canonicalUrl.replace('https://', '')}`}
          variant="outline"
          onPress={() => openWebLink(doc.canonicalUrl)}
          icon={<ExternalLink size={15} color={colors.text} />}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl + 24 },
  title: { fontFamily: fontFamilies.display, fontSize: 25, letterSpacing: -0.5 },
  secHead: { fontFamily: fontFamilies.displaySemi, fontSize: 18, marginTop: spacing.xs },
});
