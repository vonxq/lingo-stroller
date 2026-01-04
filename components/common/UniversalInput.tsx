/**
 * 通用输入组件 - 简化版
 * 
 * 特点：
 * - 支持文本输入
 * - 支持图片选择（可选）
 * - 支持受控模式（value/onChange）
 * - 支持嵌入模式（embedded）
 * - 样式简洁，类似小红书
 * - 自动检测键盘状态，无键盘时压缩显示
 */
import React, { useState, useCallback, useImperativeHandle, forwardRef, useRef, ReactNode, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
  TextInputProps,
  Image,
  ScrollView,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { ImagePickerComponent } from './ImagePicker';
import { ImageViewer } from './ImageViewer';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface UniversalInputRef {
  focus: () => void;
  blur: () => void;
  clear: () => void;
  isFocused: () => boolean;
}

export interface UniversalInputProps extends Omit<TextInputProps, 'value' | 'onChangeText' | 'onSubmitEditing' | 'onChange'> {
  /** 占位文字 */
  placeholder?: string;
  /** 提交回调 */
  onSubmit?: (text: string, images?: string[]) => void;
  /** 是否显示图片选择器 */
  showImagePicker?: boolean;
  /** 最大图片数量 */
  maxImages?: number;
  /** 发送按钮文字 */
  submitText?: string | ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 初始显示键盘（自动聚焦） */
  autoFocus?: boolean;
  /** 受控模式：文本值 */
  value?: string;
  /** 受控模式：文本变化回调 */
  onChange?: (text: string) => void;
  /** 受控模式：图片值 */
  images?: string[];
  /** 受控模式：图片变化回调 */
  onImagesChange?: (images: string[]) => void;
  /** 是否隐藏发送按钮 */
  hideSubmitButton?: boolean;
  /** 自定义按钮区域（替换发送按钮） */
  customButtonArea?: ReactNode;
  /** 嵌入模式：始终显示完整输入框 */
  embedded?: boolean;
  /** 是否始终展开（覆盖自动检测） */
  alwaysExpanded?: boolean;
  /** 最小高度（压缩状态） */
  minHeight?: number;
  /** 最大高度（展开状态） */
  maxHeight?: number;
  /** @deprecated 请使用 placeholder */
  triggerPlaceholder?: string;
  /** @deprecated 不再使用 */
  showImagesWhenCollapsed?: boolean;
  /** @deprecated 不再使用 */
  onKeyboardHide?: () => void;
  /** @deprecated 不再使用 */
  extraToolbarButtons?: ReactNode;
}

export const UniversalInput = forwardRef<UniversalInputRef, UniversalInputProps>(function UniversalInput({
  placeholder = '写点什么...',
  triggerPlaceholder,
  onSubmit,
  showImagePicker = false,
  maxImages = 9,
  submitText = '发送',
  disabled = false,
  autoFocus = false,
  value,
  onChange,
  images: controlledImages,
  onImagesChange,
  hideSubmitButton = false,
  customButtonArea,
  embedded = false,
  alwaysExpanded = false,
  minHeight = 44,
  maxHeight = 120,
  ...textInputProps
}: UniversalInputProps, ref) {
  // 受控/非受控模式支持
  const isControlled = value !== undefined;
  const isImagesControlled = controlledImages !== undefined;
  
  const [internalText, setInternalText] = useState('');
  const [internalImages, setInternalImages] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(alwaysExpanded);
  const inputRef = useRef<TextInput>(null);
  const isMyKeyboardActive = useRef(false);
  // 获取当前文本和图片值
  const text = isControlled ? value : internalText;
  const images = isImagesControlled ? controlledImages : internalImages;
  const displayPlaceholder = triggerPlaceholder || placeholder;
  const [viewingImages, setViewingImages] = useState<{ images: string[]; index: number } | null>(null);

  // 计算是否显示内容
  const hasContent = text.trim() || images.length > 0;
  const shouldShowSendButton = hasContent && !hideSubmitButton;
  const shouldShowImages = images.length > 0 || isFocused;
  const isCompressed = !isExpanded && !alwaysExpanded;
  const shouldShowImagesPreview = images.length > 0;

  // 暴露方法给外部
  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus();
      setFocusState();
    },
    blur: () => {
      inputRef.current?.blur();
      setBlurState();
    },
    clear: () => {
      if (!isControlled) setInternalText('');
      if (!isImagesControlled) setInternalImages([]);
      onChange?.('');
      onImagesChange?.([]);
    },
    isFocused: () => isFocused,
  }));
  const setFocusState = useCallback(() => {
    setIsFocused(true);
    if (!alwaysExpanded) setIsExpanded(true);
  }, []);
  const setBlurState = useCallback(() => {
    setIsFocused(false);
    if (!alwaysExpanded) setIsExpanded(false);
  }, []);
  // 处理聚焦事件
  const handleFocus = useCallback((e: any) => {
    setFocusState();
    textInputProps.onFocus?.(e);
  }, [textInputProps.onFocus]);

  // 处理失焦事件
  const handleBlur = useCallback((e: any) => {
    setBlurState();
    textInputProps.onBlur?.(e);
  }, [textInputProps.onBlur]);

  // 更新文本
  const handleTextChange = useCallback((newText: string) => {
    if (!isControlled) {
      setInternalText(newText);
    }
    onChange?.(newText);
  }, [isControlled, onChange]);

  // 更新图片
  const handleImagesChange = useCallback((newImages: string[]) => {
    if (!isImagesControlled) {
      setInternalImages(newImages);
    }
    onImagesChange?.(newImages);
  }, [isImagesControlled, onImagesChange]);

  const handleSubmit = useCallback(() => {
    if (!hasContent || disabled || !onSubmit) return;
    
    onSubmit(text.trim(), images.length > 0 ? images : undefined);
    
    // 只有非受控模式才清空
    if (!isControlled) setInternalText('');
    if (!isImagesControlled) setInternalImages([]);
    
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [text, images, hasContent, disabled, onSubmit, isControlled, isImagesControlled]);

  // 删除图片
  const handleRemoveImage = useCallback((index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    handleImagesChange(newImages);
  }, [images, handleImagesChange]);

  // 处理图片预览点击
  const handlePreviewPress = useCallback((index: number) => {
    // 阻止键盘收起
    inputRef.current?.focus();
    setViewingImages({ images, index });
  }, [images]);
   // 监听键盘事

  // 监听自己的输入框焦点
  useEffect(() => {
    const focusSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        console.log('keyboardWillShow', event, isFocused, inputRef.current?.isFocused?.());
        // 只有当前输入框是焦点状态才处理
        if (isFocused || inputRef.current?.isFocused?.()) {
          console.log('keyboardWillShow1', isFocused, inputRef.current?.isFocused?.());
          isMyKeyboardActive.current = true;
          setFocusState();
          // // 可以记录键盘高度用于自己的布局
          // const keyboardHeight = event.endCoordinates?.height || 0;
          // // ... 处理键盘高度
        }
      }
    );

    const hideSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      (event) => {
        // 只在自己键盘活跃时处理隐藏
        if (isMyKeyboardActive.current) {
          setBlurState();
          isMyKeyboardActive.current = false;
        }
      }
    );

    return () => {
      focusSubscription.remove();
      hideSubscription.remove();
    };
  }, [isFocused, isExpanded]);
  // 处理容器点击，用于展开输入框
  const handleContainerPress = useCallback(() => {
    if (!isExpanded && !isFocused) {
      inputRef.current?.focus();
    }
  }, [isExpanded, isFocused]);

  return (
    <View 
      style={[
        styles.container,
        isCompressed && styles.containerCompressed,
        isFocused && styles.containerFocused,
      ]}
      // 点击容器展开输入框
      onStartShouldSetResponder={() => true}
      onResponderStart={handleContainerPress}
    >
      {/* 图片查看器 */}
      {viewingImages && (
        <ImageViewer
          visible={!!viewingImages}
          images={viewingImages.images}
          initialIndex={viewingImages.index}
          onClose={() => {
            setViewingImages(null);
            // 关闭预览后保持键盘显示
            setTimeout(() => {
              inputRef.current?.focus();
            }, 100);
          }}
        />
      )}
      
      <View style={[
        styles.contentWrapper,
        isCompressed && styles.contentWrapperCompressed,
      ]}>
        {/* 输入区域 */}
        <View style={isCompressed ? styles.inputAreaCompressed : styles.inputArea}>
          <TextInput
            ref={inputRef}
            style={[
              isCompressed ? styles.textInputCompressed : styles.textInput,
              { 
                minHeight: isCompressed ? minHeight : Math.min(maxHeight, Math.max(minHeight, 20 + 22 * (text.split('\n').length || 1))),
                maxHeight: isCompressed ? minHeight : maxHeight
              }
            ]}
            placeholderTextColor={Colors.textMuted}
            placeholder={displayPlaceholder}
            value={text}
            onChangeText={handleTextChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            multiline={!isCompressed}
            autoFocus={autoFocus}
            blurOnSubmit={false}
            {...textInputProps}
          />
          
          {/* 压缩状态下的工具栏 */}
          {isCompressed && (
            <View style={styles.compressedToolbar}>
              {showImagePicker && (
                <View style={styles.compressedImagePicker}>
                  <ImagePickerComponent
                    images={images}
                    onImagesChange={handleImagesChange}
                    maxImages={maxImages}
                    hidePreview
                    compact
                  />
                </View>
              )}
              {shouldShowSendButton && !customButtonArea && (
                <TouchableOpacity
                  style={styles.compressedSubmitBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleSubmit();
                  }}
                  disabled={disabled}
                  activeOpacity={0.7}
                >
                  {typeof submitText === 'string' ? (
                    <Text style={styles.compressedSubmitBtnText}>
                      {submitText}
                    </Text>
                  ) : (
                    submitText
                  )}
                </TouchableOpacity>
              )}
              {customButtonArea && isCompressed && customButtonArea}
            </View>
          )}
        </View>

        {/* 展开状态下的工具栏 */}
        {!isCompressed && (
          <View style={styles.expandedToolbar}>
            <View style={styles.expandedToolbarLeft}>
              {showImagePicker && (
                <ImagePickerComponent
                  images={images}
                  onImagesChange={handleImagesChange}
                  maxImages={maxImages}
                  hidePreview
                />
              )}
            </View>
            
            {/* 按钮区域 */}
            {customButtonArea ? (
              customButtonArea
            ) : shouldShowSendButton && (
              <TouchableOpacity
                style={[styles.submitBtn, disabled && styles.submitBtnDisabled]}
                onPress={(e) => {
                  e.stopPropagation();
                  handleSubmit();
                }}
                disabled={disabled}
                activeOpacity={0.7}
              >
                {typeof submitText === 'string' ? (
                  <Text style={[styles.submitBtnText, !disabled && styles.submitBtnTextActive]}>
                    {submitText}
                  </Text>
                ) : (
                  submitText
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* 图片预览区域（只在展开或有图片时显示） */}
      {shouldShowImages && shouldShowImagesPreview && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={[
            styles.imagesContainer,
            isCompressed && styles.imagesContainerCompressed
          ]}
          contentContainerStyle={styles.imagesContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
        >
          {images.map((uri, index) => (
            <View 
              key={index} 
              style={styles.imageWrapper}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  handlePreviewPress(index);
                }}
                onPressIn={(e) => e.stopPropagation()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Image source={{ uri }} style={styles.imagePreview} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.imageRemoveBtn}
                onPress={() => {
                  handleRemoveImage(index);
                  // 删除后保持焦点
                  setTimeout(() => {
                    inputRef.current?.focus();
                  }, 10);
                }}
                onPressIn={(e) => e.stopPropagation()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <View style={styles.imageRemoveBtnInner}>
                  <Ionicons name="close" size={12} color="#fff" />
                </View>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  containerCompressed: {
    minHeight: 44,
  },
  containerFocused: {
    borderColor: Colors.primary,
  },
  contentWrapper: {
    paddingHorizontal: Spacing.md,
  },
  contentWrapperCompressed: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  inputArea: {
  },
  inputAreaCompressed: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    color: Colors.text,
    fontSize: FontSize.md,
    lineHeight: 22,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    padding: 0,
  },
  textInputCompressed: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.md,
    lineHeight: 22,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    padding: 0,
  },
  // 压缩状态工具栏
  compressedToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  compressedImagePicker: {
    opacity: 0.7,
  },
  compressedSubmitBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  compressedSubmitBtnText: {
    color: Colors.text,
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
  // 展开状态工具栏
  expandedToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  expandedToolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  submitBtnDisabled: {
    backgroundColor: Colors.backgroundHover,
  },
  submitBtnText: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
  submitBtnTextActive: {
    color: Colors.text,
  },
  // 图片预览
  imagesContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingVertical: Spacing.sm,
  },
  imagesContainerCompressed: {
    paddingVertical: Spacing.xs,
  },
  imagesContent: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  imageWrapper: {
    position: 'relative',
    marginRight: Spacing.sm,
  },
  imagePreview: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.sm,
  },
  imageRemoveBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
  },
  imageRemoveBtnInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});