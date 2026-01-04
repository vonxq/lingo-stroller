import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize, Spacing, BorderRadius } from '@/constants/theme';
import { Modal } from './Modal';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAX_MODAL_HEIGHT = SCREEN_HEIGHT * 0.7;

export type MessageActionType = 'translation' | 'reference' | 'knowledge' | 'copy' | 'delete';

interface MessageTypeModalProps {
  visible: boolean;
  onClose: () => void;
  /** 消息内容预览（已废弃，保留兼容性） */
  messagePreview?: string;
  /** 选择类型回调 */
  onSelectType: (type: MessageActionType) => void;
}

const ACTION_OPTIONS: { type: MessageActionType; label: string; icon: string; color: string; description: string }[] = [
  {
    type: 'copy',
    label: '复制到剪切板',
    icon: 'copy-outline',
    color: Colors.accent,
    description: '将消息内容复制到剪切板',
  },
  {
    type: 'translation',
    label: '保存到翻译历史',
    icon: 'time-outline',
    color: Colors.primary,
    description: '将此消息保存到翻译历史Tab',
  },
  {
    type: 'reference',
    label: '设为范文',
    icon: 'bookmark-outline',
    color: Colors.success,
    description: '将此消息添加到范文Tab',
  },
  {
    type: 'knowledge',
    label: '标记为知识点',
    icon: 'bulb-outline',
    color: Colors.warning,
    description: '将此消息添加到知识点Tab',
  },
  {
    type: 'delete',
    label: '删除消息',
    icon: 'trash-outline',
    color: Colors.danger,
    description: '删除此条对话消息',
  },
];

export function MessageTypeModal({
  visible,
  onClose,
  messagePreview,
  onSelectType,
}: MessageTypeModalProps) {
  const handleSelect = (type: MessageActionType) => {
    onSelectType(type);
    onClose();
  };

  return (
    <Modal visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.title}>选择操作</Text>
        
        {/* 操作选项 */}
        <View style={styles.optionsContainer}>
          {ACTION_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.type}
              style={[
                styles.optionItem,
                option.type === 'delete' && styles.optionItemDanger,
              ]}
              onPress={() => handleSelect(option.type)}
              activeOpacity={0.7}
            >
              <View style={[styles.optionIcon, { backgroundColor: option.color + '20' }]}>
                <Ionicons name={option.icon as any} size={22} color={option.color} />
              </View>
              <View style={styles.optionContent}>
                <Text style={[
                  styles.optionLabel,
                  option.type === 'delete' && styles.optionLabelDanger,
                ]}>
                  {option.label}
                </Text>
                <Text style={styles.optionDescription}>{option.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
        
        {/* 取消按钮 */}
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelBtnText}>取消</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: MAX_MODAL_HEIGHT,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  optionsContainer: {
    gap: Spacing.sm,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionItemDanger: {
    borderColor: Colors.danger + '30',
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  optionContent: {
    flex: 1,
  },
  optionLabel: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: 2,
  },
  optionLabelDanger: {
    color: Colors.danger,
  },
  optionDescription: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  cancelBtn: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.backgroundHover,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
});

export default MessageTypeModal;

