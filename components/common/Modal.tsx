import React, { ReactNode, useEffect } from 'react';
import {
  View,
  Modal as RNModal,
  StyleSheet,
  TouchableOpacity,
  ModalProps as RNModalProps,
  ViewStyle,
  StyleProp,
  Keyboard,
  Platform,
  BackHandler,
} from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';

export interface ModalProps extends Omit<RNModalProps, 'children'> {
  /** Modal内容 */
  children: ReactNode;
  /** 是否显示 */
  visible: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 点击背景关闭 */
  closeOnBackdrop?: boolean;
  /** 背景颜色 */
  backdropColor?: string;
  /** 内容容器样式 */
  contentStyle?: StyleProp<ViewStyle>;
  /** 是否显示默认内容容器（带圆角和边框） */
  showDefaultContainer?: boolean;
}

/**
 * 统一封装的Modal组件
 * 
 * 功能：
 * - 统一的背景遮罩样式
 * - 可选的点击背景关闭
 * - 统一的动画效果
 * - 可自定义内容样式
 * 
 * 使用示例：
 * ```tsx
 * <Modal visible={showModal} onClose={() => setShowModal(false)}>
 *   <Text>Modal内容</Text>
 * </Modal>
 * ```
 */
export function Modal({
  children,
  visible,
  onClose,
  closeOnBackdrop = true,
  backdropColor = 'rgba(0, 0, 0, 0.85)',
  contentStyle,
  showDefaultContainer = true,
  animationType = 'fade',
  transparent = true,
  ...restProps
}: ModalProps) {
  // Android返回键处理：优先收起键盘，然后关闭弹窗
  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return;
    
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      // 先收起键盘
      Keyboard.dismiss();
      // 关闭弹窗
      onClose();
      return true; // 阻止默认返回行为
    });
    
    return () => subscription.remove();
  }, [visible, onClose]);
  if (!visible) return null;
  return (
    <View style={styles.modalContainer}>
      <RNModal
        visible={visible}
        transparent={transparent}
        animationType={animationType}
        onRequestClose={onClose}
        {...restProps}
      >
        <View style={[styles.overlay, { backgroundColor: backdropColor }]}>
          {/* 背景点击层 */}
          {closeOnBackdrop && (
            <TouchableOpacity
              style={styles.backdrop}
              activeOpacity={1}
              onPress={onClose}
            />
          )}
          {/* 内容层 */}
          {showDefaultContainer ? (
            <View
              style={[styles.contentContainer, contentStyle]}
              onStartShouldSetResponder={() => true}
            >
              {children}
            </View>
          ) : (
            <View
              style={[styles.fullContent, contentStyle]}
              onStartShouldSetResponder={() => true}
            >
              {children}
            </View>
          )}
        </View>
      </RNModal>
    </View>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  contentContainer: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fullContent: {
    // 不添加默认容器样式，让使用者完全自定义
  },
});

export default Modal;

