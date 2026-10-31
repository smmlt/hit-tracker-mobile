// EN: Renders the canonical bilingual legal Markdown as an accessible public screen on web and native platforms.
// UK: Відображає канонічний двомовний юридичний Markdown як доступний публічний екран у web і native застосунках.
import React, { useContext, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import legalDocuments from '../constants/legalDocuments.generated.json';
import { useTheme } from '../context/ThemeContext';
import { LanguageContext } from '../localization/LanguageContext';

const routeToDocument = {
  LegalTerms: 'terms',
  LegalPrivacy: 'privacy',
  LegalHealth: 'health-disclaimer',
  LegalDeletion: 'deletion',
  LegalSubprocessors: 'subprocessors',
  LegalDeleteAccount: 'deletion',
};

const stripInlineMarkdown = (value) => value
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 — $2')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/`([^`]+)`/g, '$1');

function MarkdownBlocks({ markdown, theme }) {
  return markdown.split(/\r?\n/).map((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return <View key={index} style={styles.spacer} />;
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      return (
        <Text accessibilityRole="header" key={index} style={[styles[`heading${level}`], { color: theme.textPrimary }]}>
          {stripInlineMarkdown(heading[2])}
        </Text>
      );
    }
    if (/^\|(?:\s*:?-+:?\s*\|)+$/.test(line)) return null;
    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line.slice(1, -1).split('|').map((cell) => stripInlineMarkdown(cell.trim())).filter(Boolean);
      return <Text key={index} style={[styles.tableRow, { borderBottomColor: theme.border, color: theme.textPrimary }]}>{cells.join('  ·  ')}</Text>;
    }
    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      return (
        <View key={index} style={styles.bulletRow}>
          <Text style={[styles.bullet, { color: theme.primary }]}>•</Text>
          <Text style={[styles.paragraph, styles.bulletText, { color: theme.textPrimary }]}>{stripInlineMarkdown(bullet[1])}</Text>
        </View>
      );
    }
    return <Text key={index} style={[styles.paragraph, { color: theme.textPrimary }]}>{stripInlineMarkdown(line)}</Text>;
  });
}

export default function LegalDocumentScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { locale } = useContext(LanguageContext);
  const { width } = useWindowDimensions();
  const language = locale === 'uk' ? 'uk' : 'en';
  const documentKey = routeToDocument[route.name];
  const markdown = legalDocuments[language][documentKey];
  const title = markdown.match(/^#\s+(.+)$/m)?.[1] || 'Hit Tracker';

  const contentStyle = useMemo(() => [styles.content, { width: Math.min(width - 32, 900) }], [width]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        {navigation.canGoBack() ? (
          <Pressable accessibilityLabel={language === 'uk' ? 'Назад' : 'Back'} accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons color={theme.textPrimary} name="arrow-back" size={24} />
          </Pressable>
        ) : <View style={styles.backButton} />}
        <Text numberOfLines={2} style={[styles.headerTitle, { color: theme.textPrimary }]}>{title}</Text>
        <View style={styles.backButton} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
        <View style={contentStyle}>
          <MarkdownBlocks markdown={markdown} theme={theme} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', minHeight: 58, paddingHorizontal: 12 },
  backButton: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 },
  headerTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 17, textAlign: 'center' },
  scrollContent: { alignItems: 'center', paddingBottom: 56, paddingHorizontal: 16, paddingTop: 24 },
  content: { maxWidth: 900 },
  spacer: { height: 8 },
  heading1: { fontFamily: 'Inter-Bold', fontSize: 30, lineHeight: 38, marginBottom: 14 },
  heading2: { fontFamily: 'Inter-Bold', fontSize: 22, lineHeight: 29, marginBottom: 8, marginTop: 14 },
  heading3: { fontFamily: 'Inter-SemiBold', fontSize: 18, lineHeight: 25, marginBottom: 6, marginTop: 10 },
  paragraph: { fontFamily: 'Inter', fontSize: 16, lineHeight: 25 },
  tableRow: { borderBottomWidth: StyleSheet.hairlineWidth, fontFamily: 'Inter', fontSize: 14, lineHeight: 21, paddingVertical: 8 },
  bulletRow: { alignItems: 'flex-start', flexDirection: 'row', marginBottom: 6, paddingRight: 8 },
  bullet: { fontSize: 20, lineHeight: 25, marginRight: 10 },
  bulletText: { flex: 1 },
});
