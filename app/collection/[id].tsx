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
  Image,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Modal, StarryBackground } from '@/components/common';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type FilterType = 'all' | 'translated' | 'untranslated';

export default function CollectionDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    collections,
    sentences,
    getCollectionProgress,
    addSentence,
    importSentences,
    updateCollection,
    deleteCollection,
  } = useStore();

  const collection = collections.find(c => c.id === id);
  const collectionSentences = sentences.filter(s => s.collectionId === id);

  const [filter, setFilter] = useState<FilterType>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newChinese, setNewChinese] = useState('');
  const [newReference, setNewReference] = useState('');
  const [newTags, setNewTags] = useState('');
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);

  if (!collection) {
    return (
      <View style={styles.container}>
        <StarryBackground starCount={30} />
        <View style={[styles.errorContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorText}>合集不存在</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>返回</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const progress = getCollectionProgress(collection.id);
  const progressPercent = progress.total > 0
    ? Math.round((progress.translated / progress.total) * 100)
    : 0;
  const isComplete = progress.total > 0 && progress.translated === progress.total;

  // 过滤句子
  const filteredSentences = collectionSentences.filter(s => {
    if (filter === 'translated') return s.translations.length > 0;
    if (filter === 'untranslated') return s.translations.length === 0;
    return true;
  });

  const handleBack = () => {
    router.back();
  };

  const handleSentencePress = (sentenceId: string) => {
    router.push(`/sentence/${sentenceId}`);
  };

  const handleAddSentence = () => {
    if (!newChinese.trim() || !newReference.trim()) {
      Alert.alert('提示', '请填写中文原文和参考译文');
      return;
    }

    addSentence(collection.id, {
      chinese: newChinese.trim(),
      reference: newReference.trim(),
      tags: newTags.split(/[,，;；]/).map(t => t.trim()).filter(Boolean),
    });

    setNewChinese('');
    setNewReference('');
    setNewTags('');
    setShowAddModal(false);
    Alert.alert('成功', '句子已添加');
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const file = result.assets[0];
      
      let content = '';
      if (Platform.OS !== 'web') {
        try {
          content = await FileSystem.readAsStringAsync(file.uri);
        } catch {
          Alert.alert('提示', '文件系统不可用');
          return;
        }
      } else {
        Alert.alert('提示', 'Web 平台暂不支持文件导入');
        return;
      }

      const lines = content.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        Alert.alert('导入失败', '文件内容为空或格式不正确');
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const chineseIdx = headers.findIndex(h => h.includes('中文') || h.includes('原文') || h.includes('chinese'));
      const referenceIdx = headers.findIndex(h => h.includes('译文') || h.includes('参考') || h.includes('reference') || h.includes('english'));
      const tagsIdx = headers.findIndex(h => h.includes('标签') || h.includes('tags'));

      if (chineseIdx === -1 || referenceIdx === -1) {
        Alert.alert('导入失败', '找不到必需的列：中文/原文、译文/参考');
        return;
      }

      const newSentences: { chinese: string; reference: string; tags: string[] }[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
        const chinese = cols[chineseIdx];
        const reference = cols[referenceIdx];
        
        if (!chinese || !reference) continue;

        const tags: string[] = [];
        if (tagsIdx !== -1 && cols[tagsIdx]) {
          tags.push(...cols[tagsIdx].split(/[;；|、]/).map(t => t.trim()).filter(Boolean));
        }

        newSentences.push({ chinese, reference, tags });
      }

      if (newSentences.length === 0) {
        Alert.alert('导入失败', '没有找到有效的句子数据');
        return;
      }

      importSentences(collection.id, newSentences);
      Alert.alert('导入成功', `成功导入 ${newSentences.length} 个句子`);
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('导入失败', '读取文件时发生错误');
    }
  };

  const handleExport = async () => {
    try {
      // 生成 CSV
      const headers = '中文,参考译文,标签';
      const rows = collectionSentences.map(s => 
        `"${s.chinese}","${s.reference}","${s.tags.join(';')}"`
      );
      const csv = [headers, ...rows].join('\n');

      if (Platform.OS === 'web') {
        // Web 平台下载
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${collection.name}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        // 移动端分享
        try {
          const fileUri = FileSystem.documentDirectory + `${collection.name}.csv`;
          await FileSystem.writeAsStringAsync(fileUri, csv);
          await Sharing.shareAsync(fileUri);
        } catch {
          Alert.alert('提示', '分享功能不可用');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('导出失败', '导出时发生错误');
    }
  };

  const openEditModal = () => {
    setEditName(collection.name);
    setEditDescription(collection.description);
    setShowEditModal(true);
  };

  const handleUpdateCollection = () => {
    if (!editName.trim()) {
      Alert.alert('提示', '合集名称不能为空');
      return;
    }

    updateCollection(collection.id, {
      name: editName.trim(),
      description: editDescription.trim(),
    });

    setShowEditModal(false);
    Alert.alert('成功', '合集信息已更新');
  };

  const handleDeleteCollection = () => {
    if (collection.isSystem) {
      Alert.alert('提示', '系统合集不能删除');
      return;
    }

    Alert.alert(
      '确认删除',
      `确定要删除合集「${collection.name}」吗？这将同时删除该合集下的所有句子。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            deleteCollection(collection.id);
            router.back();
          },
        },
      ]
    );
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
        <Text style={styles.headerTitle} numberOfLines={1}>{collection.name}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleExport}>
            <Ionicons name="share-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={openEditModal}>
            <Ionicons name="create-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 合集信息卡片 */}
        <View style={styles.infoCard}>
          {/* 封面图片 */}
          {collection.coverImage && (
            <TouchableOpacity 
              style={styles.coverImageContainer}
              onPress={() => setShowImageModal(true)}
              activeOpacity={0.9}
            >
              <Image 
                source={{ uri: collection.coverImage }} 
                style={styles.coverImage}
                resizeMode="cover"
              />
              <View style={styles.zoomHint}>
                <Ionicons name="expand-outline" size={16} color={Colors.text} />
              </View>
            </TouchableOpacity>
          )}
          
          <View style={styles.infoHeader}>
            <Text style={styles.infoEmoji}>{isComplete ? '🎉' : '📖'}</Text>
            <View style={styles.infoContent}>
              <Text style={styles.infoName}>{collection.name}</Text>
              {collection.description && (
                <Text style={styles.infoDesc}>{collection.description}</Text>
              )}
            </View>
          </View>

          {/* 进度 */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>翻译进度</Text>
              <Text style={styles.progressStats}>{progressPercent}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPercent}%` },
                  isComplete && styles.progressComplete,
                ]}
              />
            </View>
            <Text style={styles.progressDetail}>
              已翻译 {progress.translated} / 共 {progress.total} 句
            </Text>
          </View>
        </View>

        {/* 操作栏 */}
        <View style={styles.actionBar}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            <Text style={styles.actionBtnText}>新增句子</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleImport}
          >
            <Ionicons name="download-outline" size={20} color={Colors.text} />
            <Text style={styles.actionBtnText}>导入</Text>
          </TouchableOpacity>
        </View>

        {/* 筛选器 */}
        <View style={styles.filterBar}>
          {(['all', 'translated', 'untranslated'] as FilterType[]).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterBtnText, filter === f && styles.filterBtnTextActive]}>
                {f === 'all' ? '全部' : f === 'translated' ? '已翻译' : '未翻译'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 句子列表 */}
        {filteredSentences.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyText}>
              {collectionSentences.length === 0 ? '还没有句子' : '没有符合条件的句子'}
            </Text>
            {collectionSentences.length === 0 && (
              <Text style={styles.emptyHint}>点击上方"新增句子"添加</Text>
            )}
          </View>
        ) : (
          <View style={styles.sentenceList}>
            {filteredSentences.map(sentence => (
              <TouchableOpacity
                key={sentence.id}
                style={styles.sentenceItem}
                onPress={() => handleSentencePress(sentence.id)}
                activeOpacity={0.7}
              >
                <View style={styles.sentenceStatus}>
                  <Ionicons
                    name={sentence.translations.length > 0 ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={sentence.translations.length > 0 ? Colors.success : Colors.textMuted}
                  />
                </View>
                <View style={styles.sentenceContent}>
                  <Text style={styles.sentenceText} numberOfLines={2}>
                    {sentence.chinese}
                  </Text>
                  {sentence.tags.length > 0 && (
                    <View style={styles.tagsRow}>
                      {sentence.tags.slice(0, 3).map((tag, idx) => (
                        <View key={idx} style={styles.tag}>
                          <Text style={styles.tagText}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* 删除按钮（非系统合集） */}
        {!collection.isSystem && (
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteCollection}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            <Text style={styles.deleteBtnText}>删除合集</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* 新增句子弹窗 */}
      <Modal visible={showAddModal} onClose={() => setShowAddModal(false)}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>新增句子</Text>
          
          <Text style={styles.inputLabel}>中文原文 *</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={newChinese}
            onChangeText={setNewChinese}
            placeholder="输入中文句子..."
            placeholderTextColor={Colors.textMuted}
            multiline
          />

          <Text style={styles.inputLabel}>参考译文 *</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={newReference}
            onChangeText={setNewReference}
            placeholder="输入英文翻译..."
            placeholderTextColor={Colors.textMuted}
            multiline
          />

          <Text style={styles.inputLabel}>标签（可选，用逗号分隔）</Text>
          <TextInput
            style={styles.textInput}
            value={newTags}
            onChangeText={setNewTags}
            placeholder="例如：日常,问候"
            placeholderTextColor={Colors.textMuted}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowAddModal(false)}
            >
              <Text style={styles.cancelBtnText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={handleAddSentence}
            >
              <Text style={styles.confirmBtnText}>添加</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 编辑合集弹窗 */}
      <Modal visible={showEditModal} onClose={() => setShowEditModal(false)}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>编辑合集</Text>
          
          <Text style={styles.inputLabel}>合集名称</Text>
          <TextInput
            style={styles.textInput}
            value={editName}
            onChangeText={setEditName}
            placeholder="合集名称"
            placeholderTextColor={Colors.textMuted}
          />

          <Text style={styles.inputLabel}>描述</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={editDescription}
            onChangeText={setEditDescription}
            placeholder="合集描述..."
            placeholderTextColor={Colors.textMuted}
            multiline
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowEditModal(false)}
            >
              <Text style={styles.cancelBtnText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={handleUpdateCollection}
            >
              <Text style={styles.confirmBtnText}>保存</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 图片放大查看弹窗 */}
      <Modal visible={showImageModal} onClose={() => setShowImageModal(false)}>
        <TouchableOpacity 
          style={styles.imageModalContent}
          onPress={() => setShowImageModal(false)}
          activeOpacity={1}
        >
          {collection.coverImage && (
            <Image 
              source={{ uri: collection.coverImage }} 
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
          <View style={styles.closeImageHint}>
            <Text style={styles.closeImageText}>点击关闭</Text>
          </View>
        </TouchableOpacity>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  backLink: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
  infoCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  coverImageContainer: {
    position: 'relative',
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: 120,
    borderRadius: BorderRadius.lg,
  },
  zoomHint: {
    position: 'absolute',
    bottom: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BorderRadius.full,
    padding: Spacing.xs,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  infoEmoji: {
    fontSize: 48,
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoName: {
    fontSize: FontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  infoDesc: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  progressSection: {},
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  progressLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  progressStats: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  progressComplete: {
    backgroundColor: Colors.success,
  },
  progressDetail: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  actionBar: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnText: {
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterBtnText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  filterBtnTextActive: {
    color: Colors.background,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: Spacing.md,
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
  sentenceList: {
    gap: Spacing.sm,
  },
  sentenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sentenceStatus: {
    marginRight: Spacing.md,
  },
  sentenceContent: {
    flex: 1,
  },
  sentenceText: {
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: FontSize.md * 1.5,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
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
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xxl,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.danger + '15',
  },
  deleteBtnText: {
    fontSize: FontSize.md,
    color: Colors.danger,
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
  imageModalContent: {
    width: SCREEN_WIDTH - Spacing.lg * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: SCREEN_WIDTH - Spacing.lg * 2,
    height: SCREEN_WIDTH - Spacing.lg * 2,
    borderRadius: BorderRadius.lg,
  },
  closeImageHint: {
    marginTop: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BorderRadius.full,
  },
  closeImageText: {
    fontSize: FontSize.sm,
    color: Colors.text,
  },
});

