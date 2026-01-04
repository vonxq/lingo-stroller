/**
 * 文字+图片输入组件
 *
 * 用于需要同时输入文字和图片的场景
 */
import React from 'react';
import { View, TextInput, StyleSheet, TextInputProps, TextStyle, StyleProp } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize } from '@/constants/theme';
import { ImagePickerComponent } from './ImagePicker';

interface TextImageInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  /** 文字内容 */
  text: string;
  /** 文字变化回调 */
  onTextChange: (text: string) => void;
  /** 图片列表 */
  images: string[];
  /** 图片变化回调 */
  onImagesChange: (images: string[]) => void;
  /** 最大图片数量 */
  maxImages?: number;
  /** 输入框样式 */
  inputStyle?: StyleProp<TextStyle>;
  /** 是否显示图片选择器 */
  showImagePicker?: boolean;
  /** 点击图片预览回调 */
  onViewImage?: (images: string[], index: number) => void;
}

export function TextImageInput({
  text,
  onTextChange,
  images,
  onImagesChange,
  maxImages = 9,
  inputStyle,
  showImagePicker = true,
  onViewImage,
  placeholder = '输入内容...',
  ...textInputProps
}: TextImageInputProps) {
  return (
    <View style={styles.container}>
      <TextInput
        style={[styles.input, inputStyle]}
        value={text}
        onChangeText={onTextChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline
        maxLength={500}
        {...textInputProps}
      />
      {showImagePicker && (
        <ImagePickerComponent
          images={images}
          onImagesChange={onImagesChange}
          maxImages={maxImages}
          onViewImage={onViewImage}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  input: {
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.text,
    fontSize: FontSize.md,
    minHeight: 80,
    maxHeight: 150,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
});

