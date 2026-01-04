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

export type CardActionType = 'edit' | 'delete' | 'moveUp' | 'moveDown' | 'copy';

interface CardActionModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAction: (action: CardActionType) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

const ACTION_OPTIONS: { type: CardActionType; label: string; icon: string; color: string }[] = [
  {
    type: 'edit',
    label: '编辑',
    icon: 'create-outline',
    color: Colors.primary,
  },
  {
    type: 'copy',
    label: '复制内容',
    icon: 'copy-outline',
    color: Colors.accent,
  },
  {
    type: 'moveUp',
    label: '向上移动',
    icon: 'arrow-up-outline',
    color: Colors.success,
  },
  {
    type: 'moveDown',
    label: '向下移动',
    icon: 'arrow-down-outline',
    color: Colors.success,
  },
  {
    type: 'delete',
    label: '删除',
    icon: 'trash-outline',
    color: Colors.danger,
  },
];

export function CardActionModal({
  visible,
  onClose,
  onSelectAction,
  canMoveUp = true,
  canMoveDown = true,
}: CardActionModalProps) {
  const handleSelect = (action: CardActionType) => {
    onSelectAction(action);
    onClose();
  };

  const filteredOptions = ACTION_OPTIONS.filter(option => {
    if (option.type === 'moveUp' && !canMoveUp) return false;
    if (option.type === 'moveDown' && !canMoveDown) return false;
    return true;
  });

  return (
    <Modal visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <Text style={styles.title}>选择操作</Text>
        
        <View style={styles.optionsContainer}>
          {filteredOptions.map((option) => (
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
              <Text style={[
                styles.optionLabel,
                option.type === 'delete' && styles.optionLabelDanger,
              ]}>
                {option.label}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
        
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelBtnText}>取消</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: SCREEN_HEIGHT * 0.7,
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
  optionLabel: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
  },
  optionLabelDanger: {
    color: Colors.danger,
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

export default CardActionModal;

