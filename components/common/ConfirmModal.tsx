import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { Modal } from './Modal';

export interface ConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  confirmDestructive?: boolean;
}

/**
 * 星空风格的确认弹窗
 */
export function ConfirmModal({
  visible,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  icon = 'alert-circle-outline',
  iconColor = Colors.primary,
  confirmDestructive = false,
}: ConfirmModalProps) {
  return (
    <Modal 
      visible={visible} 
      onClose={onClose}
      backdropColor="rgba(0, 0, 0, 0.9)"
    >
      <View style={styles.container}>
        {/* 星星装饰 */}
        <View style={styles.stars}>
          <View style={[styles.star, styles.star1]} />
          <View style={[styles.star, styles.star2]} />
          <View style={[styles.star, styles.star3]} />
          <View style={[styles.star, styles.star4]} />
        </View>
        
        {/* 图标 */}
        <View style={[styles.iconContainer, { shadowColor: iconColor }]}>
          <Ionicons name={icon} size={32} color={iconColor} />
        </View>
        
        {/* 标题 */}
        <Text style={styles.title}>{title}</Text>
        
        {/* 消息 */}
        <Text style={styles.message}>{message}</Text>
        
        {/* 按钮 */}
        <View style={styles.buttons}>
          <TouchableOpacity 
            style={styles.cancelBtn} 
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelBtnText}>{cancelText}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[
              styles.confirmBtn,
              confirmDestructive && styles.confirmBtnDestructive,
            ]} 
            onPress={onConfirm}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.confirmBtnText,
              confirmDestructive && styles.confirmBtnTextDestructive,
            ]}>
              {confirmText}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    position: 'relative',
    paddingTop: Spacing.lg,
  },
  stars: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  star: {
    position: 'absolute',
    backgroundColor: Colors.star.white,
    borderRadius: 50,
    shadowColor: Colors.star.white,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  star1: {
    width: 3,
    height: 3,
    top: 10,
    left: 20,
    opacity: 0.8,
  },
  star2: {
    width: 2,
    height: 2,
    top: 30,
    right: 30,
    opacity: 0.6,
  },
  star3: {
    width: 2.5,
    height: 2.5,
    bottom: 80,
    left: 40,
    opacity: 0.7,
  },
  star4: {
    width: 2,
    height: 2,
    bottom: 60,
    right: 50,
    opacity: 0.5,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.backgroundHover,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  message: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: FontSize.md * 1.5,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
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
  confirmBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  confirmBtnDestructive: {
    backgroundColor: Colors.danger,
  },
  confirmBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.background,
  },
  confirmBtnTextDestructive: {
    color: Colors.text,
  },
});

export default ConfirmModal;

