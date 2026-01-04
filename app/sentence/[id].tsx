import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Keyboard,
  BackHandler,
  StatusBar,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import { 
  StarryBackground, 
  Modal, 
  ImageViewer, 
  ConfirmModal, 
  UniversalInput, 
  TagSelector,
  MessageTypeModal,
  MarkdownRenderer,
  useToast,
} from '@/components/common';
import type { MessageActionType } from '@/components/common';
import { ContentCardList } from '@/components/sentence/ContentCardList';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { format } from 'date-fns';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type TabType = 'dialogue' | 'reference' | 'knowledge' | 'history';

export default function SentenceDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { id, fromTranslation } = useLocalSearchParams<{ id: string; fromTranslation?: string }>();
  const sentences = useStore(state => state.sentences);
  const collections = useStore(state => state.collections);
  const submitTranslation = useStore(state => state.submitTranslation);
  const toggleFavorite = useStore(state => state.toggleFavorite);
  const addContentCard = useStore(state => state.addContentCard);
  const updateContentCard = useStore(state => state.updateContentCard);
  const deleteContentCard = useStore(state => state.deleteContentCard);
  const reorderContentCards = useStore(state => state.reorderContentCards);
  const deleteDialogueMessage = useStore(state => state.deleteDialogueMessage);
  const refreshSentence = useStore(state => state.refreshSentence);
  const scrollViewRef = useRef<ScrollView>(null);

  const [activeTab, setActiveTab] = useState<TabType>('dialogue');
  const [newTranslation, setNewTranslation] = useState('');
  const [newImages, setNewImages] = useState<string[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editChinese, setEditChinese] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editCollectionId, setEditCollectionId] = useState('');
  const [collectionSearch, setCollectionSearch] = useState('');
  const [showCollectionDropdown, setShowCollectionDropdown] = useState(false);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);
  
  // 消息类型设置
  const [showMessageTypeModal, setShowMessageTypeModal] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<{ id: string; content: string; images?: string[] } | null>(null);
  
  const closeStroll = useStore(state => state.closeStroll);

  const isFromTranslation = fromTranslation === 'true';

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    sentences.forEach(s => s.tags.forEach(t => tags.add(t)));
    return Array.from(tags);
  }, [sentences]);

  const currentSentence = useMemo(() => {
    return sentences.find(s => s.id === id);
  }, [sentences, id]);

  const collection = useMemo(() => {
    return currentSentence ? collections.find(c => c.id === currentSentence.collectionId) : null;
  }, [collections, currentSentence]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  useEffect(() => {
    if (currentSentence && activeTab === 'dialogue') {
      scrollToBottom();
    }
  }, [currentSentence, activeTab, scrollToBottom]);

  useEffect(() => {
    if (currentSentence?.translations.length && activeTab === 'dialogue') {
      scrollToBottom();
    }
  }, [currentSentence?.translations.length, activeTab, scrollToBottom]);

  if (!currentSentence) {
    return (
      <View style={styles.container}>
        <StarryBackground starCount={30} />
        <View style={[styles.errorContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorText}>句子不存在</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>返回</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleBack = () => {
    if (isFromTranslation) {
      // 刷新下一个闲逛句子，保持闲逛状态
      const nextSentence = refreshSentence();
      if (nextSentence) {
        // 有下一个句子，回到主页并保持闲逛状态
        router.replace('/');
      } else {
        // 没有更多句子，关闭闲逛
        closeStroll();
        router.replace('/');
      }
    } else {
      router.back();
    }
  };
  
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  // 长按消息处理
  const handleMessageLongPress = (messageId: string, content: string, images?: string[]) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setSelectedMessage({ id: messageId, content, images });
    setShowMessageTypeModal(true);
  };

  // 处理消息类型选择
  const handleMessageTypeSelect = async (type: MessageActionType) => {
    if (!selectedMessage || !currentSentence) return;

    switch (type) {
      case 'copy':
        await Clipboard.setStringAsync(selectedMessage.content);
        showToast('已复制到剪切板');
        break;
      case 'translation':
        addContentCard(currentSentence.id, 'translationHistory', selectedMessage.content, selectedMessage.images);
        break;
      case 'reference':
        addContentCard(currentSentence.id, 'references', selectedMessage.content, selectedMessage.images);
        break;
      case 'knowledge':
        addContentCard(currentSentence.id, 'knowledgePoints', selectedMessage.content, selectedMessage.images);
        break;
      case 'delete':
        deleteDialogueMessage(currentSentence.id, selectedMessage.id);
        break;
    }

    if (Platform.OS !== 'web' && type !== 'copy') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setSelectedMessage(null);
  };
  
  // 长按原文复制
  const handleChineseLongPress = async () => {
    if (!currentSentence) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    await Clipboard.setStringAsync(currentSentence.chinese);
    showToast('已复制到剪切板');
  };

  const handleToggleFavorite = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    toggleFavorite(currentSentence.id);
  };

  const openEditModal = () => {
    setEditChinese(currentSentence.chinese);
    setEditTags([...currentSentence.tags]);
    setEditCollectionId(currentSentence.collectionId);
    setCollectionSearch('');
    setShowCollectionDropdown(false);
    setShowEditModal(true);
  };

  const filteredCollections = useMemo(() => {
    if (!collectionSearch.trim()) return collections;
    return collections.filter(c => 
      c.name.toLowerCase().includes(collectionSearch.toLowerCase())
    );
  }, [collections, collectionSearch]);

  const selectedCollectionName = useMemo(() => {
    const collection = collections.find(c => c.id === editCollectionId);
    return collection?.name || '';
  }, [collections, editCollectionId]);

  const handleSaveEdit = () => {
    if (!editChinese.trim()) return;
    
    const updatedSentences = sentences.map(s => {
      if (s.id === currentSentence.id) {
        return {
          ...s,
          chinese: editChinese.trim(),
          tags: editTags,
          collectionId: editCollectionId,
        };
      }
      return s;
    });
    
    useStore.setState({ sentences: updatedSentences });
    
    setShowEditModal(false);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleSubmitTranslation = (text: string, images?: string[]) => {
    if (!text.trim()) return;
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Keyboard.dismiss();
    submitTranslation(currentSentence.id, text.trim(), images || []);
    setNewTranslation('');
    setNewImages([]);
    scrollToBottom();
  };

  // Tab配置
  const tabs: { key: TabType; label: string }[] = [
    { key: 'dialogue', label: '对话' },
    { key: 'reference', label: '范文' },
    { key: 'knowledge', label: '知识点' },
    { key: 'history', label: '翻译历史' },
  ];

  // 获取当前Tab的内容卡片
  const getTabCards = () => {
    switch (activeTab) {
      case 'reference':
        return currentSentence.references || [];
      case 'knowledge':
        return currentSentence.knowledgePoints || [];
      case 'history':
        return currentSentence.translationHistory || [];
      default:
        return [];
    }
  };

  // 获取Tab对应的类型
  const getTabType = (): 'references' | 'knowledgePoints' | 'translationHistory' => {
    switch (activeTab) {
      case 'reference':
        return 'references';
      case 'knowledge':
        return 'knowledgePoints';
      case 'history':
        return 'translationHistory';
      default:
        return 'references';
    }
  };

  return (
    <View style={styles.container}>
      {/* 图片查看器 */}
      <View style={styles.imageViewerContainer}>
        <ImageViewer
          visible={showImageViewer}
          images={viewerImages}
          initialIndex={viewerInitialIndex}
          onClose={() => setShowImageViewer(false)}
        />
      </View>
      <StatusBar barStyle="light-content" />
      <StarryBackground starCount={40} />
      {/* 顶部导航栏 */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerSpacer} />
        <TouchableOpacity 
          style={styles.editBtn} 
          onPress={openEditModal}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="create-outline" size={22} color={Colors.text} />
        </TouchableOpacity>
        {isFromTranslation && (
          <TouchableOpacity 
            style={styles.completeBtn} 
            onPress={handleBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="checkmark-circle-outline" size={22} color={Colors.success} />
          </TouchableOpacity>
        )}
      </View>

      {/* 中文原文卡片 */}
      <View style={styles.sentenceCardWrapper}>
        <TouchableOpacity 
          style={styles.sentenceCard}
          onLongPress={handleChineseLongPress}
          delayLongPress={300}
          activeOpacity={0.9}
        >
          <TouchableOpacity 
            style={styles.cardFavoriteBtn} 
            onPress={handleToggleFavorite}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={currentSentence.favorited ? 'heart' : 'heart-outline'}
              size={18}
              color={currentSentence.favorited ? Colors.danger : Colors.textMuted}
            />
          </TouchableOpacity>
          
          <Text style={styles.chineseText}>{currentSentence.chinese}</Text>
          <Text style={styles.longPressHint}>长按复制</Text>
          
          <View style={styles.metaRow}>
            {currentSentence.tags.length > 0 && (
              <View style={styles.tagsInline}>
                {currentSentence.tags.slice(0, 2).map((tag, idx) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
                {currentSentence.tags.length > 2 && (
                  <Text style={styles.moreTagsText}>+{currentSentence.tags.length - 2}</Text>
                )}
              </View>
            )}

            {collection && (
              <View style={styles.collectionInfo}>
                <Ionicons name="folder" size={12} color={Colors.textMuted} />
                <Text style={styles.collectionName}>{collection.name}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Tab 切换 - 四个Tab */}
      <View style={styles.tabContainerWrapper}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
        >
          <View style={styles.tabContainer}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Tab 内容 */}
      <View style={styles.contentArea}>
        {activeTab === 'dialogue' ? (
          <ScrollView
            ref={scrollViewRef}
            style={styles.dialogueScrollView}
            contentContainerStyle={styles.dialogueScrollContent}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollToBottom()}
          >
            {currentSentence.translations.length === 0 ? (
              <View style={styles.emptyDialogue}>
                <Text style={styles.emptyDialogueText}>还没有对话记录</Text>
                <Text style={styles.emptyDialogueHint}>在下方说点什么吧</Text>
              </View>
            ) : (
              <>
                <View style={styles.dialogueHint}>
                  <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.dialogueHintText}>长按消息可设置类型或删除</Text>
                </View>
                {currentSentence.translations.map((record) => (
                  <View key={record.id} style={styles.dialogueItem}>
                    <View style={styles.dialogueLeft} />
                    
                    <View style={styles.dialogueRight}>
                      <TouchableOpacity
                        style={styles.userBubble}
                        onLongPress={() => handleMessageLongPress(record.id, record.translation, record.images)}
                        delayLongPress={300}
                        activeOpacity={0.8}
                      >
                        <MarkdownRenderer 
                          content={record.translation} 
                          images={record.images}
                          selectable 
                          compact
                        />
                      </TouchableOpacity>
                      <Text style={styles.dialogueTime}>
                        {format(new Date(record.createdAt), 'MM-dd HH:mm')}
                      </Text>
                    </View>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        ) : (
          <ContentCardList
            cards={getTabCards()}
            emptyText={
              activeTab === 'reference' ? '暂无范文' :
              activeTab === 'knowledge' ? '暂无知识点' : '暂无翻译历史'
            }
            emptyHint={
              activeTab === 'reference' ? '在对话中长按消息添加范文' :
              activeTab === 'knowledge' ? '在对话中长按消息添加知识点' : '在对话中长按消息保存到历史'
            }
            onDelete={(cardId) => deleteContentCard(currentSentence.id, getTabType(), cardId)}
            onUpdate={(cardId, content, images) => updateContentCard(currentSentence.id, getTabType(), cardId, content, images)}
            onReorder={(cardIds) => reorderContentCards(currentSentence.id, getTabType(), cardIds)}
          />
        )}
      </View>

      {/* 底部输入区 */}
      {activeTab === 'dialogue' && (
        <View style={[styles.inputBar, { paddingBottom: insets.bottom }]}>
          <UniversalInput
            embedded
            placeholder="说点什么..."
            value={newTranslation}
            onChange={setNewTranslation}
            images={newImages}
            onImagesChange={setNewImages}
            showImagePicker
            maxImages={3}
            onSubmit={handleSubmitTranslation}
            submitText={<Ionicons name="send" size={18} color={Colors.primary} />}
          />
        </View>
      )}

      {/* 编辑弹窗 */}
      <Modal visible={showEditModal} onClose={() => setShowEditModal(false)}>
        <ScrollView style={styles.editModalScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.editModalContent}>
            <Text style={styles.editModalTitle}>编辑句子</Text>
            
            <Text style={styles.editLabel}>原文</Text>
            <TextInput
              style={styles.editChineseInput}
              value={editChinese}
              onChangeText={setEditChinese}
              placeholder="输入原文..."
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
            />
            
            <TagSelector
              selectedTags={editTags}
              onTagsChange={setEditTags}
              allTags={allTags}
            />
            
            <Text style={styles.editLabel}>所属合集</Text>
            <TouchableOpacity
              style={styles.collectionSelectBtn}
              onPress={() => setShowCollectionDropdown(true)}
            >
              <Text style={styles.collectionSelectText} numberOfLines={1}>
                {selectedCollectionName || '选择合集'}
              </Text>
              <Ionicons 
                name="chevron-down" 
                size={18} 
                color={Colors.textSecondary} 
              />
            </TouchableOpacity>
            
            <View style={styles.editModalButtons}>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.editCancelBtnText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editSaveBtn}
                onPress={handleSaveEdit}
              >
                <Text style={styles.editSaveBtnText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </Modal>


      {/* 消息类型设置弹窗 */}
      <MessageTypeModal
        visible={showMessageTypeModal}
        onClose={() => {
          setShowMessageTypeModal(false);
          setSelectedMessage(null);
        }}
        messagePreview={selectedMessage?.content || ''}
        onSelectType={handleMessageTypeSelect}
      />

      {/* 合集选择弹窗 */}
      <Modal visible={showCollectionDropdown} onClose={() => setShowCollectionDropdown(false)}>
        <View style={styles.collectionModal}>
          <Text style={styles.collectionModalTitle}>选择合集</Text>
          <TextInput
            style={styles.collectionSearchInput}
            value={collectionSearch}
            onChangeText={setCollectionSearch}
            placeholder="搜索合集..."
            placeholderTextColor={Colors.textMuted}
          />
          <ScrollView 
            style={styles.collectionList}
            showsVerticalScrollIndicator={true}
          >
            {filteredCollections.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.collectionItem,
                  editCollectionId === c.id && styles.collectionItemActive,
                ]}
                onPress={() => {
                  setEditCollectionId(c.id);
                  setShowCollectionDropdown(false);
                  setCollectionSearch('');
                }}
              >
                <Text
                  style={[
                    styles.collectionItemText,
                    editCollectionId === c.id && styles.collectionItemTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {c.name}
                </Text>
                {editCollectionId === c.id && (
                  <Ionicons name="checkmark" size={18} color={Colors.primary} />
                )}
              </TouchableOpacity>
            ))}
            {filteredCollections.length === 0 && (
              <Text style={styles.noCollectionText}>没有找到匹配的合集</Text>
            )}
          </ScrollView>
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
  imageViewerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.sm,
  },
  headerSpacer: {
    flex: 1,
  },
  editBtn: {
    padding: Spacing.sm,
  },
  completeBtn: {
    padding: Spacing.sm,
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
  sentenceCardWrapper: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  sentenceCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    paddingTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    position: 'relative',
  },
  cardFavoriteBtn: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    zIndex: 10,
    padding: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.backgroundHover,
  },
  chineseText: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: FontSize.md * 1.5,
    textAlign: 'left',
    paddingRight: Spacing.xl,
  },
  longPressHint: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'right',
    marginTop: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  tagsInline: {
    flexDirection: 'row',
    alignItems: 'center',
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
  moreTagsText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  collectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  collectionName: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  tabContainerWrapper: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  tabScrollContent: {
    flexGrow: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
    flex: 1,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: Colors.text,
  },
  contentArea: {
    flex: 1,
  },
  dialogueScrollView: {
    flex: 1,
  },
  dialogueScrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  emptyDialogue: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyDialogueText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  emptyDialogueHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  dialogueHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
  },
  dialogueHintText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  dialogueItem: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
    justifyContent: 'flex-end',
  },
  dialogueLeft: {
    width: '15%',
  },
  dialogueRight: {
    maxWidth: '85%',
    alignItems: 'flex-end',
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    borderTopRightRadius: Spacing.xs,
    padding: Spacing.md,
    flexShrink: 1,
  },
  userBubbleText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    lineHeight: FontSize.sm * 1.6,
  },
  dialogueTime: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  inputBar: {
    backgroundColor: Colors.backgroundCard,
  },
  editModalScroll: {
    maxHeight: SCREEN_HEIGHT * 0.7,
  },
  editModalContent: {
    width: '100%',
  },
  editModalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  editLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  editChineseInput: {
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text,
    minHeight: 80,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    lineHeight: FontSize.md * 1.5,
  },
  collectionSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  collectionSelectText: {
    fontSize: FontSize.md,
    color: Colors.text,
    flex: 1,
  },
  collectionModal: {
    maxHeight: SCREEN_HEIGHT * 0.6,
  },
  collectionModalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  collectionSearchInput: {
    backgroundColor: Colors.backgroundHover,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  collectionList: {
    maxHeight: 300,
  },
  collectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
    backgroundColor: Colors.backgroundHover,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  collectionItemActive: {
    backgroundColor: Colors.primary + '20',
    borderColor: Colors.primary + '40',
  },
  collectionItemText: {
    fontSize: FontSize.md,
    color: Colors.text,
    flex: 1,
  },
  collectionItemTextActive: {
    color: Colors.primary,
    fontWeight: '500',
  },
  noCollectionText: {
    padding: Spacing.md,
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
  editModalButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  editCancelBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.backgroundHover,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  editCancelBtnText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  editSaveBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  editSaveBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
});
