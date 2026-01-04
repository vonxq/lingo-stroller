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

export default function FavoritesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getFavoritedSentences, collections } = useStore();

  const favoritedSentences = getFavoritedSentences();

  const handleBack = () => {
    router.back();
  };

  const handleSentencePress = (sentenceId: string) => {
    router.push(`/sentence/${sentenceId}`);
  };

  const getCollectionName = (collectionId: string) => {
    const collection = collections.find(c => c.id === collectionId);
    return collection?.name || '未知合集';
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
        <Text style={styles.headerTitle}>收藏列表</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 统计 */}
        <View style={styles.statsBar}>
          <Ionicons name="heart" size={18} color={Colors.danger} />
          <Text style={styles.statsText}>共 {favoritedSentences.length} 个收藏</Text>
        </View>

        {favoritedSentences.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>💝</Text>
            <Text style={styles.emptyText}>还没有收藏</Text>
            <Text style={styles.emptyHint}>在句子详情页点击心形图标收藏</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {favoritedSentences.map(sentence => (
              <TouchableOpacity
                key={sentence.id}
                style={styles.item}
                onPress={() => handleSentencePress(sentence.id)}
                activeOpacity={0.7}
              >
                <View style={styles.itemContent}>
                  {/* 中文句子 */}
                  <Text style={styles.chineseText} numberOfLines={2}>
                    {sentence.chinese}
                  </Text>

                  {/* 合集和收藏时间 */}
                  <View style={styles.itemMeta}>
                    <View style={styles.metaItem}>
                      <Ionicons name="folder-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.metaText}>
                        {getCollectionName(sentence.collectionId)}
                      </Text>
                    </View>
                    {sentence.favoritedAt && (
                      <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={14} color={Colors.textMuted} />
                        <Text style={styles.metaText}>
                          {format(new Date(sentence.favoritedAt), 'MM-dd HH:mm')}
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

                <Ionicons name="heart" size={20} color={Colors.danger} />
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
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statsText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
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
    textAlign: 'center',
  },
  list: {
    gap: Spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemContent: {
    flex: 1,
  },
  chineseText: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: FontSize.md * 1.5,
    marginBottom: Spacing.sm,
  },
  itemMeta: {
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

