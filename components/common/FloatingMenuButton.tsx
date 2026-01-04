import React, { useState, useCallback, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Dimensions, Text } from 'react-native';
import { useRouter, usePathname, Href } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  runOnJS,
  interpolate,
  Extrapolate,
  Easing,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, FontSize } from '@/constants/theme';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const BUTTON_SIZE = 28;
const MINIMIZED_SIZE = 8;
const EXPANDED_RADIUS = 130; // 增大半径让间距更大
const EDGE_PADDING = 12;

// 扇形菜单项配置 - 星空主题配色
const MENU_ITEMS = [
  { id: 'achievements', icon: 'trophy' as const, label: '成就', route: '/achievements', color: '#F59E0B', glowColor: '#FBBF24' }, // 金色奖杯
  { id: 'collections', icon: 'albums' as const, label: '合集', route: '/collections', color: '#10B981', glowColor: '#34D399' }, // 翡翠绿
  { id: 'favorites', icon: 'heart' as const, label: '收藏', route: '/favorites', color: '#EC4899', glowColor: '#F472B6' }, // 玫红心
  { id: 'settings', icon: 'settings' as const, label: '设置', route: '/settings', color: '#6366F1', glowColor: '#818CF8' }, // 靛蓝紫
  { id: 'log', icon: 'time' as const, label: '日志', route: '/log', color: '#8B5CF6', glowColor: '#A78BFA' }, // 紫罗兰
];

// 星星闪烁粒子
function StarParticle({ delay, size, offsetX, offsetY }: { delay: number; size: number; offsetX: number; offsetY: number }) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.9, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.2, { duration: 1200, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.8, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }, delay);
    return () => clearTimeout(timeout);
  }, [delay, opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.starParticle,
        style,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: offsetX,
          top: offsetY,
        },
      ]}
    />
  );
}

export function FloatingMenuButton() {
  const router = useRouter();
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  
  // 位置状态 - 右下角初始位置
  const translateX = useSharedValue(SCREEN_WIDTH - BUTTON_SIZE - EDGE_PADDING);
  const translateY = useSharedValue(SCREEN_HEIGHT - BUTTON_SIZE - 140);
  const contextX = useSharedValue(0);
  const contextY = useSharedValue(0);

  // 展开动画
  const expandProgress = useSharedValue(0);

  // 按下时的透明度变化
  const pressOpacity = useSharedValue(0.7);

  // 最小化状态
  const minimizeProgress = useSharedValue(0);

  // 星星闪烁动画
  const starGlow = useSharedValue(0.5);

  useEffect(() => {
    // 星星脉冲闪烁
    starGlow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [starGlow]);

  // 在详情页时隐藏
  const shouldHide = pathname.startsWith('/sentence/');

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const toggleExpand = useCallback(() => {
    if (isMinimized) {
      // 从最小化恢复
      setIsMinimized(false);
      minimizeProgress.value = withSpring(0, { damping: 15 });
      return;
    }
    triggerHaptic();
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    expandProgress.value = withSpring(newExpanded ? 1 : 0, {
      damping: 15,
      stiffness: 200,
    });
    pressOpacity.value = withTiming(newExpanded ? 0.95 : 0.7, { duration: 200 });
  }, [isExpanded, isMinimized, expandProgress, pressOpacity, minimizeProgress, triggerHaptic]);

  const handleMenuItemPress = useCallback((route: string) => {
    triggerHaptic();
    setIsExpanded(false);
    expandProgress.value = withSpring(0);
    pressOpacity.value = withTiming(0.7, { duration: 200 });
    router.push(route as Href);
  }, [router, expandProgress, pressOpacity, triggerHaptic]);

  // 拖拽手势
  const panGesture = Gesture.Pan()
    .onStart(() => {
      contextX.value = translateX.value;
      contextY.value = translateY.value;
      pressOpacity.value = withTiming(0.95, { duration: 100 });
    })
    .onUpdate((e) => {
      translateX.value = contextX.value + e.translationX;
      translateY.value = contextY.value + e.translationY;
    })
    .onEnd(() => {
      // 检测是否拖到屏幕边缘 - 隐藏到侧边栏
      const isNearEdge = translateX.value < -BUTTON_SIZE / 2 || translateX.value > SCREEN_WIDTH - BUTTON_SIZE / 2;
      
      if (isNearEdge) {
        // 隐藏到侧边栏
        runOnJS(setIsMinimized)(true);
        minimizeProgress.value = withSpring(1, { damping: 15 });
        const snapToRight = translateX.value > SCREEN_WIDTH / 2;
        translateX.value = withSpring(
          snapToRight ? SCREEN_WIDTH - MINIMIZED_SIZE : 0,
          { damping: 20 }
        );
      } else {
        // 吸附到最近的边缘
        const centerX = translateX.value + BUTTON_SIZE / 2;
        const snapToRight = centerX > SCREEN_WIDTH / 2;
        translateX.value = withSpring(
          snapToRight ? SCREEN_WIDTH - BUTTON_SIZE - EDGE_PADDING : EDGE_PADDING,
          { damping: 20 }
        );
      }

      // 限制Y轴范围
      const clampedY = Math.max(
        100,
        Math.min(SCREEN_HEIGHT - BUTTON_SIZE - 100, translateY.value)
      );
      translateY.value = withSpring(clampedY, { damping: 20 });
      
      if (!isExpanded) {
        pressOpacity.value = withTiming(0.7, { duration: 200 });
      }
    });

  // 点击手势
  const tapGesture = Gesture.Tap().onEnd(() => {
    runOnJS(toggleExpand)();
  });

  // 组合手势
  const composedGesture = Gesture.Exclusive(panGesture, tapGesture);

  // 主按钮动画样式
  const buttonStyle = useAnimatedStyle(() => {
    const rotation = interpolate(expandProgress.value, [0, 1], [0, 45]);
    const size = interpolate(minimizeProgress.value, [0, 1], [BUTTON_SIZE, MINIMIZED_SIZE]);
    
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotation}deg` },
      ],
      opacity: pressOpacity.value,
      width: size,
      height: size,
    };
  });

  // 圆球内部样式
  const innerStyle = useAnimatedStyle(() => {
    const size = interpolate(minimizeProgress.value, [0, 1], [BUTTON_SIZE, MINIMIZED_SIZE]);
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
    };
  });

  // 星星发光效果
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(minimizeProgress.value, [0, 1], [starGlow.value * 0.6, 0]),
    transform: [{ scale: interpolate(starGlow.value, [0.4, 1], [1, 1.3]) }],
  }));

  // 菜单项动画样式生成器
  const createMenuItemStyle = (index: number, total: number) => {
    return useAnimatedStyle(() => {
      const centerX = translateX.value + BUTTON_SIZE / 2;
      const isOnRight = centerX > SCREEN_WIDTH / 2;
      
      const startAngle = isOnRight ? 135 : 45;
      const endAngle = isOnRight ? 225 : -45;
      const angleStep = (endAngle - startAngle) / (total - 1);
      const angle = startAngle + angleStep * index;
      const rad = (angle * Math.PI) / 180;

      const distance = interpolate(
        expandProgress.value,
        [0, 1],
        [0, EXPANDED_RADIUS],
        Extrapolate.CLAMP
      );

      const offsetX = Math.cos(rad) * distance;
      const offsetY = Math.sin(rad) * distance;

      const scale = interpolate(
        expandProgress.value,
        [0, 0.5, 1],
        [0, 0.5, 1],
        Extrapolate.CLAMP
      );

      const opacity = interpolate(
        expandProgress.value,
        [0, 0.3, 1],
        [0, 0.5, 1],
        Extrapolate.CLAMP
      );

      return {
        transform: [
          { translateX: translateX.value + offsetX },
          { translateY: translateY.value + offsetY },
          { scale },
        ],
        opacity,
      };
    });
  };

  const menuItemStyles = MENU_ITEMS.map((_, index) => 
    createMenuItemStyle(index, MENU_ITEMS.length)
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandProgress.value, [0, 1], [0, 0.5]),
    pointerEvents: expandProgress.value > 0.1 ? 'auto' : 'none',
  }));

  if (shouldHide) return null;

  return (
    <>
      {/* 背景遮罩 */}
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            setIsExpanded(false);
            expandProgress.value = withSpring(0);
            pressOpacity.value = withTiming(0.7, { duration: 200 });
          }}
        />
      </Animated.View>

      {/* 菜单项 */}
      {MENU_ITEMS.map((item, index) => (
        <Animated.View
          key={item.id}
          style={[styles.menuItem, menuItemStyles[index]]}
          pointerEvents={isExpanded ? 'auto' : 'none'}
        >
          {/* 外层光晕 */}
          <View style={[styles.menuGlow, { backgroundColor: item.glowColor }]} />
          {/* 按钮主体 */}
          <TouchableOpacity
            style={[styles.menuButton, { backgroundColor: item.color }]}
            onPress={() => handleMenuItemPress(item.route)}
            activeOpacity={0.85}
          >
            {/* 内层渐变效果 */}
            <View style={styles.menuButtonInner}>
              <Ionicons name={item.icon} size={20} color="#fff" />
            </View>
          </TouchableOpacity>
          {/* 标签 */}
          {/* <View style={[styles.menuLabel, { backgroundColor: item.color + 'E6' }]}>
            <Text style={styles.menuLabelText}>{item.label}</Text>
          </View> */}
        </Animated.View>
      ))}

      {/* 主按钮 - 小圆球 + 星星闪烁效果 */}
      <GestureDetector gesture={composedGesture}>
        <Animated.View style={[styles.mainButton, buttonStyle]}>
          {/* 星星发光效果 */}
          {!isMinimized && (
            <Animated.View style={[styles.starGlow, glowStyle]} />
          )}
          
          {/* 圆球主体 */}
          <Animated.View style={[styles.buttonInner, innerStyle]}>
            {!isMinimized && (
              <>
                {/* 星星闪烁粒子 */}
                <StarParticle delay={0} size={3} offsetX={-5} offsetY={-8} />
                <StarParticle delay={500} size={2} offsetX={10} offsetY={-5} />
                <StarParticle delay={1000} size={2.5} offsetX={-8} offsetY={5} />
              </>
            )}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 998,
  },
  mainButton: {
    position: 'absolute',
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
  },
  starGlow: {
    position: 'absolute',
    width: BUTTON_SIZE + 16,
    height: BUTTON_SIZE + 16,
    borderRadius: (BUTTON_SIZE + 16) / 2,
    backgroundColor: Colors.primary,
    opacity: 0.3,
  },
  buttonInner: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'visible',
  },
  starParticle: {
    position: 'absolute',
    backgroundColor: '#fff',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  menuItem: {
    position: 'absolute',
    width: 56,
    height: 72,
    marginLeft: -14,
    marginTop: -14,
    zIndex: 999,
    alignItems: 'center',
  },
  menuGlow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    opacity: 0.4,
    transform: [{ scale: 1.3 }],
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  menuButtonInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  menuLabelText: {
    fontSize: FontSize.xs - 2,
    color: '#fff',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});

