import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Colors, FontSize, Spacing, BorderRadius } from '@/constants/theme';
import { ContentCard } from '@/store/useStore';
import { MarkdownRenderer, Modal, ImageViewer, CardActionModal, UniversalInput, useToast } from '@/components/common';
import type { CardActionType } from '@/components/common';
import * as Haptics from 'expo-haptics';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAX_MODAL_HEIGHT = SCREEN_HEIGHT * 0.8;

interface ContentCardListProps {
  cards: ContentCard[];
  emptyText: string;
  emptyHint: string;
  onDelete: (cardId: string) => void;
  onUpdate: (cardId: string, content: string, images?: string[]) => void;
  onReorder: (cardIds: string[]) => void;
}

export function ContentCardList({
  cards,
  emptyText,
  emptyHint,
  onDelete,
  onUpdate,
  onReorder,
}: ContentCardListProps) {
  const { showToast } = useToast();
  const [editingCard, setEditingCard] = useState<ContentCard | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);
  
  // 长按菜单状态
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedCard, setSelectedCard] = useState<{ card: ContentCard; index: number } | null>(null);

  const sortedCards = [...cards].sort((a, b) => a.order - b.order);

  const handleEdit = useCallback((card: ContentCard) => {
    setEditingCard(card);
    setEditContent(card.content);
    setEditImages(card.images || []);
    setShowPreview(false);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (editingCard) {
      onUpdate(editingCard.id, editContent, editImages.length > 0 ? editImages : undefined);
      setEditingCard(null);
      setEditContent('');
      setEditImages([]);
    }
  }, [editingCard, editContent, editImages, onUpdate]);

  // 长按显示菜单
  const handleLongPress = useCallback((card: ContentCard, index: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setSelectedCard({ card, index });
    setShowActionModal(true);
  }, []);

  // 处理菜单操作
  const handleAction = useCallback(async (action: CardActionType) => {
    if (!selectedCard) return;
    
    const { card, index } = selectedCard;
    
    switch (action) {
      case 'edit':
        handleEdit(card);
        break;
      case 'copy':
        await Clipboard.setStringAsync(card.content);
        showToast('已复制到剪切板');
        break;
      case 'moveUp':
        if (index > 0) {
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          const newCards = [...sortedCards];
          [newCards[index - 1], newCards[index]] = [newCards[index], newCards[index - 1]];
          onReorder(newCards.map(c => c.id));
        }
        break;
      case 'moveDown':
        if (index < sortedCards.length - 1) {
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          const newCards = [...sortedCards];
          [newCards[index], newCards[index + 1]] = [newCards[index + 1], newCards[index]];
          onReorder(newCards.map(c => c.id));
        }
        break;
      case 'delete':
        onDelete(card.id);
        break;
    }
    
    setSelectedCard(null);
  }, [selectedCard, sortedCards, handleEdit, onDelete, onReorder, showToast]);

  if (cards.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{emptyText}</Text>
        <Text style={styles.emptyHint}>{emptyHint}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {sortedCards.map((card, index) => (
          <TouchableOpacity
            key={card.id}
            style={styles.cardContent}
            onPress={() => handleEdit(card)}
            onLongPress={() => handleLongPress(card, index)}
            delayLongPress={300}
            activeOpacity={0.8}
          >
            <View style={styles.cardInner}>
              <MarkdownRenderer
                content={card.content}
                images={card.images}
                selectable
                compact
              />
            </View>
            {/* 长按提示 */}
            <View style={styles.cardHint}>
              <Text style={styles.cardHintText}>长按更多操作</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 长按操作菜单 */}
      <CardActionModal
        visible={showActionModal}
        onClose={() => {
          setShowActionModal(false);
          setSelectedCard(null);
        }}
        onSelectAction={handleAction}
        canMoveUp={selectedCard ? selectedCard.index > 0 : false}
        canMoveDown={selectedCard ? selectedCard.index < sortedCards.length - 1 : false}
      />

      {/* 编辑弹窗 */}
      <Modal visible={!!editingCard} onClose={() => setEditingCard(null)}>
        <View style={styles.editModal}>
          <Text style={styles.editModalTitle}>编辑内容</Text>
          
          {/* 切换编辑/预览 */}
          <View style={styles.editTabs}>
            <TouchableOpacity
              style={[styles.editTab, !showPreview && styles.editTabActive]}
              onPress={() => setShowPreview(false)}
            >
              <Text style={[styles.editTabText, !showPreview && styles.editTabTextActive]}>
                编辑
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.editTab, showPreview && styles.editTabActive]}
              onPress={() => setShowPreview(true)}
            >
              <Text style={[styles.editTabText, showPreview && styles.editTabTextActive]}>
                预览
              </Text>
            </TouchableOpacity>
          </View>

          {/* 内容区域 */}
          <View style={styles.editContentScroll}>
            {showPreview ? (
              <ScrollView 
                style={styles.previewScrollView}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled
              >
                <View style={styles.previewContent}>
                  <MarkdownRenderer content={editContent} images={editImages} />
                </View>
              </ScrollView>
            ) : (
              <View style={styles.editInputContainer}>
                <UniversalInput
                  value={editContent}
                  onChange={setEditContent}
                  images={editImages}
                  onImagesChange={setEditImages}
                  showImagePicker
                  placeholder="输入内容（支持Markdown格式）"
                  alwaysExpanded
                  hideSubmitButton
                  maxHeight={200}
                />
              </View>
            )}
          </View>

          {/* 按钮 */}
          <View style={styles.editButtons}>
            <TouchableOpacity
              style={styles.editCancelBtn}
              onPress={() => setEditingCard(null)}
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
      </Modal>

      {/* 图片查看器 */}
      <ImageViewer
        visible={showImageViewer}
        images={viewerImages}
        initialIndex={viewerInitialIndex}
        onClose={() => setShowImageViewer(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  emptyHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  cardContent: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardInner: {
    flexShrink: 1,
  },
  cardHint: {
    marginTop: Spacing.sm,
    alignItems: 'flex-end',
  },
  cardHintText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  editModal: {
    maxHeight: MAX_MODAL_HEIGHT,
  },
  editModalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  editTabs: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
    marginBottom: Spacing.md,
  },
  editTab: {
    flex: 1,
    paddingVertical: Spacing.xs,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  editTabActive: {
    backgroundColor: Colors.primary,
  },
  editTabText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  editTabTextActive: {
    color: Colors.text,
  },
  editContentScroll: {
    minHeight: 200,
    maxHeight: 320,
    marginBottom: Spacing.md,
  },
  editInputContainer: {
    // flex: 1,
  },
  previewScrollView: {
    flex: 1,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewContent: {
    padding: Spacing.md,
    minHeight: 260,
  },
  editButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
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

export default ContentCardList;
