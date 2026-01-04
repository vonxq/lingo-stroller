import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Modal, StarryBackground } from '@/components/common';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CollectionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { collections, createCollection, getCollectionProgress, importSentences } = useStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const handleBack = () => {
    router.back();
  };

  const handleCollectionPress = (collectionId: string) => {
    router.push(`/collection/${collectionId}`);
  };

  const handleCreate = () => {
    if (!newName.trim()) {
      Alert.alert('提示', '请输入合集名称');
      return;
    }

    const collectionId = createCollection({
      name: newName.trim(),
      description: newDescription.trim(),
    });

    setNewName('');
    setNewDescription('');
    setShowCreateModal(false);

    // 跳转到新创建的合集详情
    router.push(`/collection/${collectionId}`);
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const file = result.assets[0];
      
      // 读取文件内容
      let content = '';
      if (Platform.OS !== 'web') {
        try {
          content = await FileSystem.readAsStringAsync(file.uri);
        } catch {
          Alert.alert('提示', '文件系统不可用，请使用手动创建');
          return;
        }
      } else {
        // Web 平台暂不支持
        Alert.alert('提示', 'Web 平台暂不支持文件导入，请使用手动创建');
        return;
      }

      // 简单解析 CSV
      const lines = content.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        Alert.alert('导入失败', '文件内容为空或格式不正确');
        return;
      }

      // 第一行是表头，找到合集名称
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const chineseIdx = headers.findIndex(h => h.includes('中文') || h.includes('原文') || h.includes('chinese'));
      const referenceIdx = headers.findIndex(h => h.includes('译文') || h.includes('参考') || h.includes('reference') || h.includes('english'));
      const tagsIdx = headers.findIndex(h => h.includes('标签') || h.includes('tags'));
      const collectionNameIdx = headers.findIndex(h => h.includes('合集') || h.includes('collection'));

      if (chineseIdx === -1 || referenceIdx === -1) {
        Alert.alert('导入失败', '找不到必需的列：中文/原文、译文/参考');
        return;
      }

      // 获取合集名称（从第二行或文件名）
      let collectionName = file.name?.replace(/\.[^/.]+$/, '') || '导入的合集';
      if (collectionNameIdx !== -1 && lines.length > 1) {
        const firstDataRow = lines[1].split(',');
        if (firstDataRow[collectionNameIdx]) {
          collectionName = firstDataRow[collectionNameIdx].trim().replace(/^["']|["']$/g, '');
        }
      }

      // 创建合集
      const collectionId = createCollection({
        name: collectionName,
        description: `从 ${file.name} 导入`,
      });

      // 解析句子
      const sentences: { chinese: string; reference: string; tags: string[] }[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
        const chinese = cols[chineseIdx];
        const reference = cols[referenceIdx];
        
        if (!chinese || !reference) continue;

        const tags: string[] = [];
        if (tagsIdx !== -1 && cols[tagsIdx]) {
          tags.push(...cols[tagsIdx].split(/[;；|、]/).map(t => t.trim()).filter(Boolean));
        }

        sentences.push({ chinese, reference, tags });
      }

      if (sentences.length === 0) {
        Alert.alert('导入失败', '没有找到有效的句子数据');
        return;
      }

      // 导入句子
      importSentences(collectionId, sentences);
      
      Alert.alert('导入成功', `成功导入 ${sentences.length} 个句子到「${collectionName}」`);
      router.push(`/collection/${collectionId}`);
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('导入失败', '读取文件时发生错误');
    }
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
        <Text style={styles.headerTitle}>合集列表</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => setShowCreateModal(true)}>
            <Ionicons name="add" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={handleImport}>
            <Ionicons name="download-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {collections.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📚</Text>
            <Text style={styles.emptyText}>还没有合集</Text>
            <Text style={styles.emptyHint}>点击右上角 + 创建合集</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {collections.map(collection => {
              const progress = getCollectionProgress(collection.id);
              const progressPercent = progress.total > 0
                ? Math.round((progress.translated / progress.total) * 100)
                : 0;
              const isComplete = progress.total > 0 && progress.translated === progress.total;

              return (
                <TouchableOpacity
                  key={collection.id}
                  style={styles.collectionCard}
                  onPress={() => handleCollectionPress(collection.id)}
                  activeOpacity={0.7}
                >
                  {/* 封面/图标区 */}
                  <View style={[
                    styles.coverArea,
                    isComplete && styles.coverAreaComplete,
                  ]}>
                    <Text style={styles.coverEmoji}>
                      {isComplete ? '🎉' : '📖'}
                    </Text>
                  </View>

                  {/* 信息区 */}
                  <View style={styles.cardContent}>
                    <Text style={styles.collectionName}>{collection.name}</Text>
                    {collection.description && (
                      <Text style={styles.collectionDesc} numberOfLines={1}>
                        {collection.description}
                      </Text>
                    )}
                    
                    {/* 进度 */}
                    <View style={styles.progressContainer}>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${progressPercent}%` },
                            isComplete && styles.progressComplete,
                          ]}
                        />
                      </View>
                      <Text style={styles.progressText}>
                        {progress.translated}/{progress.total}
                      </Text>
                    </View>

                    {/* 标签 */}
                    <View style={styles.badgeRow}>
                      {collection.isSystem && (
                        <View style={styles.systemBadge}>
                          <Text style={styles.badgeText}>系统</Text>
                        </View>
                      )}
                      {isComplete && (
                        <View style={styles.completeBadge}>
                          <Ionicons name="checkmark-circle" size={12} color={Colors.success} />
                          <Text style={styles.completeBadgeText}>已完成</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* 创建合集弹窗 */}
      <Modal visible={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>新建合集</Text>
          
          <Text style={styles.inputLabel}>合集名称</Text>
          <TextInput
            style={styles.textInput}
            value={newName}
            onChangeText={setNewName}
            placeholder="例如：日常对话"
            placeholderTextColor={Colors.textMuted}
          />

          <Text style={styles.inputLabel}>描述（可选）</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={newDescription}
            onChangeText={setNewDescription}
            placeholder="简单描述这个合集..."
            placeholderTextColor={Colors.textMuted}
            multiline
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowCreateModal(false)}
            >
              <Text style={styles.cancelBtnText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={handleCreate}
            >
              <Text style={styles.confirmBtnText}>创建</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  headerBtn: {
    padding: Spacing.sm,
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
  list: {
    gap: Spacing.md,
  },
  collectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  coverArea: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.backgroundHover,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  coverAreaComplete: {
    backgroundColor: Colors.success + '20',
  },
  coverEmoji: {
    fontSize: 28,
  },
  cardContent: {
    flex: 1,
  },
  collectionName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  collectionDesc: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.backgroundHover,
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
  progressText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    minWidth: 40,
    textAlign: 'right',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  systemBadge: {
    backgroundColor: Colors.backgroundHover,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  badgeText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  completeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: Colors.success + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  completeBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.success,
  },
  modalContent: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    width: '100%',
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  textInput: {
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  cancelBtn: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.background,
  },
});

