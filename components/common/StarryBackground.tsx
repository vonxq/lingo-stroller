import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface StarProps {
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
  duration: number;
}

/**
 * 单个闪烁的星星
 */
function Star({ x, y, size, delay, color, duration }: StarProps) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: duration, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.2, { duration: duration * 0.8, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, [delay, duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.star,
        animatedStyle,
        {
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          shadowColor: color,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: size * 2,
        },
      ]}
    />
  );
}

interface StarryBackgroundProps {
  /** 星星数量 */
  starCount?: number;
  /** 是否显示星云效果 */
  showNebula?: boolean;
}

/**
 * 星空背景组件
 * 
 * 提供统一的星空背景效果，包含随机闪烁的星星
 */
export function StarryBackground({ 
  starCount = 50, 
  showNebula = true 
}: StarryBackgroundProps) {
  // 生成随机星星数据
  const stars = useMemo(() => {
    const starColors = [
      Colors.star.white,
      Colors.star.white,
      Colors.star.white,
      Colors.star.blue,
      Colors.star.purple,
      Colors.star.gold,
    ];
    
    return Array.from({ length: starCount }, (_, i) => ({
      id: i,
      x: Math.random() * SCREEN_WIDTH,
      y: Math.random() * SCREEN_HEIGHT,
      size: Math.random() * 2.5 + 0.5, // 0.5 - 3px
      delay: Math.random() * 3000,
      color: starColors[Math.floor(Math.random() * starColors.length)],
      duration: Math.random() * 1500 + 1000, // 1000 - 2500ms
    }));
  }, [starCount]);

  return (
    <View style={styles.container} pointerEvents="none">
      {/* 星云渐变效果 */}
      {showNebula && (
        <>
          <View style={[styles.nebula, styles.nebula1]} />
          <View style={[styles.nebula, styles.nebula2]} />
          <View style={[styles.nebula, styles.nebula3]} />
        </>
      )}
      
      {/* 闪烁的星星 */}
      {stars.map((star) => (
        <Star key={star.id} {...star} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  star: {
    position: 'absolute',
  },
  nebula: {
    position: 'absolute',
    borderRadius: 999,
  },
  nebula1: {
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * 0.8,
    top: -SCREEN_WIDTH * 0.2,
    right: -SCREEN_WIDTH * 0.3,
    backgroundColor: 'rgba(96, 165, 250, 0.03)',
  },
  nebula2: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    bottom: SCREEN_HEIGHT * 0.2,
    left: -SCREEN_WIDTH * 0.2,
    backgroundColor: 'rgba(167, 139, 250, 0.03)',
  },
  nebula3: {
    width: SCREEN_WIDTH * 0.5,
    height: SCREEN_WIDTH * 0.5,
    bottom: -SCREEN_WIDTH * 0.1,
    right: SCREEN_WIDTH * 0.1,
    backgroundColor: 'rgba(52, 211, 153, 0.02)',
  },
});

export default StarryBackground;

