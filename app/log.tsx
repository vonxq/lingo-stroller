import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import { StarryBackground } from '@/components/common';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';

export default function LogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getTranslationLog } = useStore();

  const translationLog = getTranslationLog();

  const handleBack = () => {
    router.back();
  };

  const handleSentencePress = (sentenceId: string) => {
    router.push(`/sentence/${sentenceId}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <StarryBackground starCount={40} />
      
      {/* 顶部导航 */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>漫游日志</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {translationLog.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyText}>还没有翻译记录</Text>
            <Text style={styles.emptyHint}>开始闲逛，翻译句子吧</Text>
          </View>
        ) : (
          <View style={styles.logList}>
            {translationLog.map(sentence => (
              <TouchableOpacity
                key={sentence.id}
                style={styles.logItem}
                onPress={() => handleSentencePress(sentence.id)}
                activeOpacity={0.7}
              >
                <View style={styles.logContent}>
                  {/* 中文句子 */}
                  <Text style={styles.chineseText} numberOfLines={2}>
                    {sentence.chinese}
                  </Text>

                  {/* 翻译次数和最近翻译时间 */}
                  <View style={styles.logMeta}>
                    <View style={styles.metaItem}>
                      <Ionicons name="chatbubble-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.metaText}>
                        {sentence.translations.length} 次翻译
                      </Text>
                    </View>
                    {sentence.lastTranslatedAt && (
                      <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={14} color={Colors.textMuted} />
                        <Text style={styles.metaText}>
                          {format(new Date(sentence.lastTranslatedAt), 'MM-dd HH:mm')}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* 标签 */}
                  <View style={styles.tagsRow}>
                    {sentence.tags.slice(0, 3).map((tag, idx) => (
                      <View key={idx} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  logList: {
    gap: Spacing.md,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logContent: {
    flex: 1,
  },
  chineseText: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: FontSize.md * 1.5,
    marginBottom: Spacing.sm,
  },
  logMeta: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  metaText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  tag: {
    backgroundColor: Colors.backgroundHover,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  tagText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
});

