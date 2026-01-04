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

export default function AchievementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    stats,
    collections,
    sentences,
    getCollectionProgress,
    getCompletedCollections,
  } = useStore();

  const completedCollections = getCompletedCollections();
  
  // 只展示已经翻译过至少一个句子的合集，按进度百分比从大到小排序
  const collectionsWithProgress = collections
    .map(collection => {
      const progress = getCollectionProgress(collection.id);
      const progressPercent = progress.total > 0
        ? Math.round((progress.translated / progress.total) * 100)
        : 0;
      // 获取该合集最近翻译时间
      const collectionSentences = sentences.filter(s => s.collectionId === collection.id);
      const lastTranslatedAt = collectionSentences
        .filter(s => s.lastTranslatedAt)
        .map(s => new Date(s.lastTranslatedAt!).getTime())
        .sort((a, b) => b - a)[0] || 0;
      
      return {
        ...collection,
        progress,
        progressPercent,
        lastTranslatedAt,
        isComplete: progress.total > 0 && progress.translated === progress.total,
      };
    })
    .filter(c => c.progress.translated > 0) // 只展示翻译过的
    .sort((a, b) => {
      // 先按进度百分比从大到小
      if (b.progressPercent !== a.progressPercent) {
        return b.progressPercent - a.progressPercent;
      }
      // 百分比相同按最近学习时间排序
      return b.lastTranslatedAt - a.lastTranslatedAt;
    });

  const handleBack = () => {
    router.back();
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
        <Text style={styles.headerTitle}>我的成就</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 统计数据 - 一行紧凑展示 */}
        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>📊 学习统计</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="document-text-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.statNumber}>{stats.totalSentencesTranslated}</Text>
              <Text style={styles.statLabel}>句</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="checkmark-done-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.statNumber}>{stats.totalTranslationSubmits}</Text>
              <Text style={styles.statLabel}>次</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="heart-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.statNumber}>{stats.totalFavorited}</Text>
              <Text style={styles.statLabel}>藏</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="trophy-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.statNumber}>{completedCollections.length}</Text>
              <Text style={styles.statLabel}>集</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="flame-outline" size={14} color={Colors.accent} />
              <Text style={styles.statNumber}>{stats.currentConsecutiveDays}</Text>
              <Text style={styles.statLabel}>天</Text>
            </View>
          </View>
        </View>

        {/* 合集进度 - 只展示翻译过的，按进度排序 */}
        <View style={styles.collectionsCard}>
          <Text style={styles.sectionTitle}>📚 合集进度</Text>
          {collectionsWithProgress.length === 0 ? (
            <View style={styles.emptyProgress}>
              <Text style={styles.emptyText}>还没有学习记录</Text>
              <Text style={styles.emptyHint}>开始闲逛后这里会显示你的学习进度</Text>
            </View>
          ) : (
            <View style={styles.collectionsList}>
              {collectionsWithProgress.map(collection => (
                <TouchableOpacity 
                  key={collection.id} 
                  style={styles.collectionItem}
                  onPress={() => router.push(`/collection/${collection.id}`)}
                  activeOpacity={0.7}
                >
                  {/* 左侧图片/图标区 */}
                  <View style={[
                    styles.collectionCover,
                    collection.isComplete && styles.collectionCoverComplete,
                  ]}>
                    <Text style={styles.collectionEmoji}>
                      {collection.isComplete ? '🎉' : '📖'}
                    </Text>
                  </View>
                  
                  {/* 中间信息区 */}
                  <View style={styles.collectionInfo}>
                    <Text style={styles.collectionName} numberOfLines={1}>
                      {collection.name}
                    </Text>
                    {/* 进度条 */}
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${collection.progressPercent}%` },
                          collection.isComplete && styles.progressComplete,
                        ]}
                      />
                    </View>
                  </View>
                  
                  {/* 右侧百分比 */}
                  <View style={styles.collectionPercent}>
                    <Text style={[
                      styles.percentText,
                      collection.isComplete && styles.percentTextComplete,
                    ]}>
                      {collection.progressPercent}%
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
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
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  statsCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statNumber: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    height: 16,
    backgroundColor: Colors.border,
  },
  collectionsCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyProgress: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  collectionsList: {
    gap: Spacing.sm,
  },
  collectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  collectionCover: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundCard,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  collectionCoverComplete: {
    backgroundColor: Colors.success + '20',
  },
  collectionEmoji: {
    fontSize: 20,
  },
  collectionInfo: {
    flex: 1,
  },
  collectionName: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  progressComplete: {
    backgroundColor: Colors.success,
  },
  collectionPercent: {
    marginLeft: Spacing.md,
    minWidth: 44,
    alignItems: 'flex-end',
  },
  percentText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.accent,
  },
  percentTextComplete: {
    color: Colors.success,
  },
});

