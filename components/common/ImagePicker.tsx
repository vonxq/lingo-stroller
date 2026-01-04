import React, { useState, useCallback, useMemo, memo } from 'react';
import { View, TouchableOpacity, StyleSheet, Image, Platform, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import * as Haptics from 'expo-haptics';

// 将图片转换为 base64 data URI
async function convertToBase64(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    // Web 平台直接返回原始 URI
    return uri;
  }
  
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    // 根据文件扩展名确定 MIME 类型
    const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const mimeType = extension === 'png' ? 'image/png' : 
                     extension === 'gif' ? 'image/gif' : 
                     extension === 'webp' ? 'image/webp' : 'image/jpeg';
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('转换图片失败:', error);
    // 如果转换失败，返回原始 URI
    return uri;
  }
}

interface ImagePickerProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
  onViewImage?: (images: string[], index: number) => void;
  /** 隐藏图片预览，只显示选择按钮 */
  hidePreview?: boolean;
  /** 在点击按钮前保持输入框焦点（防止键盘收起） */
  preventBlur?: boolean;
  /** 开始选择图片时的回调（用于通知父组件保持输入框状态） */
  onPickStart?: () => void;
}

// 单个图片组件，使用memo优化避免重渲染
const ImageItem = memo(({ 
  uri, 
  index, 
  onPress, 
  onRemove 
}: { 
  uri: string; 
  index: number; 
  onPress: () => void; 
  onRemove: () => void;
}) => {
  const [loading, setLoading] = useState(true);
  
  return (
    <View style={styles.imageWrapper}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        <Image 
          source={{ uri }} 
          style={styles.image} 
          onLoadEnd={() => setLoading(false)}
        />
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={onRemove}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <View style={styles.removeButtonInner}>
          <Ionicons name="close" size={12} color="#fff" />
        </View>
      </TouchableOpacity>
    </View>
  );
});

export function ImagePickerComponent({ images, onImagesChange, maxImages = 9, onViewImage, hidePreview = false, preventBlur = false, onPickStart }: ImagePickerProps) {
  const [isLoading, setIsLoading] = useState(false);

  const requestPermissions = useCallback(async () => {
    if (Platform.OS !== 'web') {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
        Alert.alert('需要权限', '需要相机和相册权限才能添加图片');
        return false;
      }
    }
    return true;
  }, []);

  const pickImage = useCallback(async () => {
    console.log('pickImage');
    // 通知父组件开始选择图片
    onPickStart?.();
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    setIsLoading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.6, // 降低质量以提高速度
        allowsEditing: false,
        exif: false, // 不需要exif信息
      });

      if (!result.canceled && result.assets) {
        // 立即触发haptic反馈
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        const totalImages = images.length + result.assets.length;
        if (totalImages > maxImages) {
          Alert.alert('图片数量超限', `最多只能添加${maxImages}张图片`);
          setIsLoading(false);
          return;
        }
        
        // 将图片转换为 base64 data URI
        const base64Images = await Promise.all(
          result.assets.map(asset => convertToBase64(asset.uri))
        );
        
        onImagesChange([...images, ...base64Images]);
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error('选择图片失败:', error);
      setIsLoading(false);
    }
  }, [images, maxImages, onImagesChange, requestPermissions, onPickStart]);

  const takePhoto = useCallback(async () => {
    // 通知父组件开始选择图片
    onPickStart?.();
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    setIsLoading(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.6, // 降低质量以提高速度
        allowsEditing: false,
        exif: false, // 不需要exif信息
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        // 立即触发haptic反馈
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        if (images.length >= maxImages) {
          Alert.alert('图片数量超限', `最多只能添加${maxImages}张图片`);
          setIsLoading(false);
          return;
        }
        
        // 将图片转换为 base64 data URI
        const base64Image = await convertToBase64(result.assets[0].uri);
        onImagesChange([...images, base64Image]);
        setIsLoading(false);
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error('拍照失败:', error);
      setIsLoading(false);
    }
  }, [images, maxImages, onImagesChange, requestPermissions, onPickStart]);

  const removeImage = useCallback((index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [images, onImagesChange]);

  const handleImagePress = useCallback((index: number) => {
    if (onViewImage) {
      onViewImage(images, index);
    }
  }, [images, onViewImage]);

  // 使用useMemo优化图片列表渲染
  const imageList = useMemo(() => {
    if (images.length === 0) return null;
    
    return (
      <View style={styles.imagesContainer}>
        {images.map((uri, index) => (
          <ImageItem
            key={`${uri}-${index}`}
            uri={uri}
            index={index}
            onPress={() => handleImagePress(index)}
            onRemove={() => removeImage(index)}
          />
        ))}
      </View>
    );
  }, [images, handleImagePress, removeImage]);

  return (
    <View style={styles.container}>
      {/* 已选择的图片 - 可通过 hidePreview 隐藏 */}
      {!hidePreview && imageList}

      {/* 添加图片按钮 - 两个独立按钮：相册和拍照 */}
      {images.length < maxImages && (
        <View 
          style={styles.addButtonsRow}
          // 阻止触摸事件冒泡，防止键盘收起
          onStartShouldSetResponder={() => preventBlur}
          onResponderTerminationRequest={() => !preventBlur}
        >
          {/* 相册按钮 */}
          <TouchableOpacity
            style={[styles.addButton, isLoading && styles.addButtonLoading]}
            onPress={pickImage}
            onPressIn={preventBlur ? (e) => e.stopPropagation() : undefined}
            activeOpacity={0.7}
            delayPressIn={0}
            onStartShouldSetResponder={() => preventBlur}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors.textMuted} />
            ) : (
              <Ionicons name="images-outline" size={20} color={Colors.textMuted} />
            )}
          </TouchableOpacity>
          
          {/* 拍照按钮 */}
          <TouchableOpacity
            style={[styles.addButton, isLoading && styles.addButtonLoading]}
            onPress={takePhoto}
            onPressIn={preventBlur ? (e) => e.stopPropagation() : undefined}
            activeOpacity={0.7}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors.textMuted} />
            ) : (
              <Ionicons name="camera-outline" size={20} color={Colors.textMuted} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    flexWrap: 'wrap',
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  imageWrapper: {
    position: 'relative',
    width: 60,
    height: 60,
    borderRadius: BorderRadius.md,
    overflow: 'visible', // 让删除按钮可以超出边界
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.md,
    resizeMode: 'cover',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    zIndex: 10,
  },
  removeButtonInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(128, 128, 128, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundHover,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  addButtonLoading: {
    opacity: 0.6,
  },
});
