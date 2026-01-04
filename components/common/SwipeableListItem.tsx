import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';

interface SwipeableListItemProps {
  children: React.ReactNode;
  onDelete: () => void;
  /** 是否禁用滑动 */
  disabled?: boolean;
  /** 自定义容器样式 */
  containerStyle?: object;
}

export function SwipeableListItem({ 
  children, 
  onDelete, 
  disabled = false,
  containerStyle,
}: SwipeableListItemProps) {
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .enabled(!disabled)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onStart(() => {
      startX.value = translateX.value;
    })
    .onUpdate((event) => {
      const newTranslationX = startX.value + event.translationX;
      translateX.value = Math.max(Math.min(newTranslationX, 0), -80);
    })
    .onEnd((event) => {
      if (event.translationX < -40) {
        translateX.value = withTiming(-80, { duration: 150 });
      } else {
        translateX.value = withTiming(0, { duration: 150 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleDelete = () => {
    translateX.value = withTiming(0, { duration: 150 });
    setTimeout(() => {
      if (onDelete && typeof onDelete === 'function') {
        onDelete();
      }
    }, 160);
  };

  const handleContentPress = () => {
    if (translateX.value < 0) {
      translateX.value = withTiming(0, { duration: 150 });
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.deleteBackground}>
        <TouchableOpacity 
          style={styles.deleteAction} 
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Ionicons name="trash-outline" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.content, animatedStyle]}>
          <TouchableOpacity 
            style={styles.contentTouchable}
            onPress={handleContentPress}
            activeOpacity={1}
            delayPressIn={50}
          >
            {children}
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: Colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  deleteAction: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    zIndex: 1,
  },
  contentTouchable: {
    flex: 1,
  },
});

export default SwipeableListItem;

