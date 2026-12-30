import { ChevronRight, ExternalLink } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ContentSection } from '../sync/repository';
import { useTheme } from '../theme';
import { fontFamilies, radius, spacing } from '../theme/tokens';
import { useSmartLink } from '../utils/actions';
import { mapWebsitePathToAppRoute } from '../utils/links';
import { parseInlineMarkdown, parseMarkdownBlocks } from '../utils/markdown';

function InlineText({
  text,
  fontSize,
  lineHeight,
}: {
  text: string;
  fontSize: number;
  lineHeight: number;
}) {
  const { colors } = useTheme();
  const smartLink = useSmartLink();
  const segs = parseInlineMarkdown(text);
  return (
    <Text style={{ fontFamily: fontFamilies.sans, fontSize, lineHeight, color: colors.text }}>
      {segs.map((seg, idx) =>
        seg.url ? (
          <Text
            key={idx}
            onPress={() => smartLink(seg.url!)}
            style={{ color: colors.accentText, textDecorationLine: 'underline' }}
          >
            {seg.text}
          </Text>
        ) : seg.bold ? (
          <Text key={idx} style={{ fontFamily: fontFamilies.sansSemi }}>
            {seg.text}
          </Text>
        ) : (
          <Text key={idx}>{seg.text}</Text>
        ),
      )}
    </Text>
  );
}

function DataTable({
  headers,
  rows,
  fontSize,
}: {
  headers: string[];
  rows: string[][];
  fontSize: number;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.tableWrap, { borderColor: colors.border, backgroundColor: colors.surface }]}
    >
      <View>
        <View
          style={[
            styles.tableRow,
            { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderStrong },
          ]}
        >
          {headers.map((h, ci) => (
            <Text
              key={ci}
              style={[
                styles.tableHeaderCell,
                {
                  color: colors.textSecondary,
                  fontSize: Math.max(11, fontSize - 3),
                  minWidth: ci === 0 ? 132 : 104,
                },
              ]}
            >
              {h.replace(/\*\*/g, '')}
            </Text>
          ))}
        </View>
        {rows.map((row, ri) => (
          <View
            key={ri}
            style={[
              styles.tableRow,
              {
                borderBottomColor: colors.border,
                borderBottomWidth: ri === rows.length - 1 ? 0 : StyleSheet.hairlineWidth,
              },
            ]}
          >
            {headers.map((_, ci) => {
              const cell = (row[ci] ?? '').replace(/\*\*/g, '');
              const looksNumeric = /^[₹−-]?\d/.test(cell);
              return (
                <Text
                  key={ci}
                  selectable
                  style={[
                    styles.tableCell,
                    {
                      color: ci === 0 ? colors.text : colors.textSecondary,
                      fontFamily: looksNumeric ? fontFamilies.monoMedium : fontFamilies.sans,
                      fontSize: Math.max(12, fontSize - 2),
                      minWidth: ci === 0 ? 132 : 104,
                      fontVariant: looksNumeric ? ['tabular-nums'] : undefined,
                    },
                  ]}
                >
                  {cell}
                </Text>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function NativeMarkdownView({ markdown, scale = 1 }: { markdown: string; scale?: number }) {
  const { colors } = useTheme();
  const blocks = parseMarkdownBlocks(markdown);
  const bodySize = Math.round(15.5 * scale);
  const lineH = Math.round(24.5 * scale);

  return (
    <View style={{ gap: spacing.md }}>
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case 'h2':
            return (
              <Text
                key={idx}
                accessibilityRole="header"
                style={[styles.h2, { color: colors.text, fontSize: Math.round(20 * scale) }]}
              >
                {block.text}
              </Text>
            );
          case 'h3':
            return (
              <Text
                key={idx}
                style={[styles.h3, { color: colors.text, fontSize: Math.round(16.5 * scale) }]}
              >
                {block.text}
              </Text>
            );
          case 'paragraph':
            return (
              <InlineText key={idx} text={block.text} fontSize={bodySize} lineHeight={lineH} />
            );
          case 'quote':
            return (
              <View
                key={idx}
                style={[
                  styles.callout,
                  { borderLeftColor: colors.accent, backgroundColor: colors.surfaceMuted },
                ]}
              >
                <InlineText text={block.text} fontSize={bodySize - 1} lineHeight={lineH - 2} />
              </View>
            );
          case 'list':
            return (
              <View key={idx} style={{ gap: spacing.sm }}>
                {block.items.map((item, li) => (
                  <View key={li} style={styles.listItem}>
                    <Text style={{ color: colors.accentText, fontSize: bodySize }}>•</Text>
                    <View style={{ flex: 1 }}>
                      <InlineText text={item} fontSize={bodySize} lineHeight={lineH} />
                    </View>
                  </View>
                ))}
              </View>
            );
          case 'table':
            return (
              <DataTable key={idx} headers={block.headers} rows={block.rows} fontSize={bodySize} />
            );
        }
      })}
    </View>
  );
}

export function StructuredSectionView({
  section,
  scale = 1,
}: {
  section: ContentSection;
  scale?: number;
}) {
  const { colors } = useTheme();
  const smartLink = useSmartLink();
  const bodySize = Math.round(15 * scale);
  const lineH = Math.round(23 * scale);

  return (
    <View style={{ gap: spacing.md }}>
      {section.blocks.map((block, idx) => {
        if (block.kind === 'subheading') {
          return (
            <Text key={idx} style={[styles.h3, { color: colors.text, fontSize: bodySize + 1 }]}>
              {block.text}
            </Text>
          );
        }
        if (block.kind === 'callout') {
          return (
            <View
              key={idx}
              style={[
                styles.callout,
                { borderLeftColor: colors.accent, backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Text
                style={{
                  fontFamily: fontFamilies.sans,
                  fontSize: bodySize - 1,
                  lineHeight: lineH - 2,
                  color: colors.text,
                }}
              >
                {block.text}
              </Text>
            </View>
          );
        }
        if (block.kind === 'paragraph') {
          return (
            <Text
              key={idx}
              selectable
              style={{
                fontFamily: fontFamilies.sans,
                fontSize: bodySize,
                lineHeight: lineH,
                color: colors.textSecondary,
              }}
            >
              {block.text}
            </Text>
          );
        }
        if (block.kind === 'list') {
          return (
            <View key={idx} style={{ gap: spacing.sm }}>
              {block.items.map((item, li) => (
                <View key={li} style={styles.listItem}>
                  <Text style={{ color: colors.accentText, fontSize: bodySize }}>•</Text>
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: fontFamilies.sans,
                      fontSize: bodySize,
                      lineHeight: lineH,
                      color: item.url ? colors.accentText : colors.textSecondary,
                    }}
                    onPress={item.url ? () => smartLink(item.url!) : undefined}
                  >
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>
          );
        }
        if (block.kind === 'table') {
          return (
            <DataTable key={idx} headers={block.headers} rows={block.rows} fontSize={bodySize} />
          );
        }
        return null;
      })}

      {section.links.length > 0 && section.blocks.length === 0 ? (
        <View style={{ gap: spacing.sm }}>
          {section.links.map((l) => {
            const isInternal = Boolean(
              (l.url.startsWith('/') || /avhishek\.in/i.test(l.url)) &&
              mapWebsitePathToAppRoute(l.url),
            );
            return (
              <Pressable
                key={l.url}
                onPress={() => smartLink(l.url)}
                android_ripple={{ color: colors.ripple }}
                style={[styles.linkRow, { borderColor: colors.border }]}
                accessibilityRole={isInternal ? 'button' : 'link'}
              >
                <Text
                  style={{
                    flex: 1,
                    fontFamily: fontFamilies.sansMedium,
                    fontSize: 14,
                    color: colors.accentText,
                  }}
                  numberOfLines={2}
                >
                  {l.label}
                </Text>
                {isInternal ? (
                  <ChevronRight size={16} color={colors.accentText} />
                ) : (
                  <ExternalLink size={16} color={colors.accentText} />
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  h2: {
    fontFamily: fontFamilies.display,
    letterSpacing: -0.35,
    marginTop: spacing.md,
  },
  h3: {
    fontFamily: fontFamilies.sansSemi,
    marginTop: spacing.xs,
  },
  callout: {
    borderLeftWidth: 3,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tableWrap: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tableHeaderCell: {
    fontFamily: fontFamilies.sansSemi,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableCell: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
