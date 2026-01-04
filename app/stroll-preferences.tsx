import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import { StarryBackground, CommonSelect, SelectedList } from '@/components/common';
import type { SelectOption, SelectedItem } from '@/components/common';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function StrollPreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const preferences = useStore(state => state.preferences);
  const updatePreferences = useStore(state => state.updatePreferences);
  const collections = useStore(state => state.collections);
  const sentences = useStore(state => state.sentences);

  // 转换为 SelectOption 格式
  const collectionOptions: SelectOption[] = useMemo(() => {
    return collections.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
    }));
  }, [collections]);

  // 获取所有可用标签
  const tagOptions: SelectOption[] = useMemo(() => {
    const tags = new Set<string>();
    sentences.forEach(s => s.tags.forEach(t => tags.add(t)));
    return Array.from(tags).map(t => ({ id: t, name: t }));
  }, [sentences]);

  // 已选合集列表
  const selectedCollections: SelectedItem[] = useMemo(() => {
    return preferences.selectedCollections
      .map(id => {
        const col = collections.find(c => c.id === id);
        return col ? { id: col.id, name: col.name } : null;
      })
      .filter(Boolean) as SelectedItem[];
  }, [preferences.selectedCollections, collections]);

  // 已选标签列表
  const selectedTags: SelectedItem[] = useMemo(() => {
    return preferences.selectedTags.map(t => ({ id: t, name: t }));
  }, [preferences.selectedTags]);

  const handleBack = () => {
    router.back();
  };

  const handleToggleCollection = useCallback((collectionId: string) => {
    const current = preferences.selectedCollections;
    const updated = current.includes(collectionId)
      ? current.filter(id => id !== collectionId)
      : [collectionId, ...current];
    
    updatePreferences({ selectedCollections: updated });
    
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [preferences.selectedCollections, updatePreferences]);

  const handleToggleTag = useCallback((tag: string) => {
    const current = preferences.selectedTags;
    const updated = current.includes(tag)
      ? current.filter(t => t !== tag)
      : [tag,...current];
    
    updatePreferences({ selectedTags: updated });
    
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [preferences.selectedTags, updatePreferences]);

  const handleClearPreferences = () => {
    updatePreferences({
      selectedCollections: [],
      selectedTags: [],
    });
    Alert.alert('已清除', '闲逛偏好已重置，将随机展示所有句子');
    
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <StarryBackground starCount={40} />
      
      {/* 顶部导航 */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.xs }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>闲逛偏好</Text>
        <TouchableOpacity style={styles.clearBtn} onPress={handleClearPreferences}>
          <Ionicons name="refresh-outline" size={20} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        contentContainerStyle={styles.content}
      >
        {/* 说明 */}
        <View style={styles.descCard}>
          <Ionicons name="information-circle" size={18} color={Colors.primary} />
          <Text style={styles.descText}>
            设置闲逛时展示的句子范围，条件之间为「或」关系。
          </Text>
        </View>

        {/* 合集选择 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionEmoji}>📚</Text>
            <Text style={styles.sectionTitle}>选择合集</Text>
            <Text style={styles.sectionHint}>
              {selectedCollections.length === 0 ? '全部' : `${selectedCollections.length}个`}
            </Text>
          </View>
          
          <CommonSelect
            options={collectionOptions}
            selectedIds={preferences.selectedCollections}
            onSelect={handleToggleCollection}
            placeholder="搜索合集名称..."
            emptyText="无匹配合集"
            maxHeight={160}
          />
          
          {/* <View style={styles.selectedSection}>
            <SelectedList
              items={selectedCollections}
              onRemove={handleToggleCollection}
              emptyText="未选择，将随机展示所有合集"
              horizontal={false}
            />
          </View> */}
        </View>

        {/* 标签选择 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionEmoji}>🏷️</Text>
            <Text style={styles.sectionTitle}>选择标签</Text>
            <Text style={styles.sectionHint}>
              {selectedTags.length === 0 ? '不限' : `${selectedTags.length}个`}
            </Text>
          </View>
          
          {tagOptions.length > 0 ? (
            <>
              <CommonSelect
                options={tagOptions}
                selectedIds={preferences.selectedTags}
                onSelect={handleToggleTag}
                placeholder="搜索标签..."
                emptyText="无匹配标签"
                maxHeight={160}
              />
              
              {/* <View style={styles.selectedSection}>
                <SelectedList
                  items={selectedTags}
                  onRemove={handleToggleTag}
                  emptyText="未选择，将不按标签筛选"
                  horizontal={false}
                />
              </View> */}
            </>
          ) : (
            <View style={styles.emptyTags}>
              <Text style={styles.emptyTagsText}>暂无可用标签</Text>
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
    paddingVertical: Spacing.xs,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  clearBtn: {
    padding: Spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  descCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryGlow,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  descText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  section: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sectionEmoji: {
    fontSize: 16,
  },
  sectionTitle: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  sectionHint: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: '500',
  },
  selectedSection: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  emptyTags: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  emptyTagsText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
});
