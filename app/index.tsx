import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  BackHandler,
  StatusBar,
  Animated,
  Easing,
} from 'react-native';
import { useRouter, Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore, MANUAL_INPUT_COLLECTION_ID } from '@/store/useStore';
import { StarryBackground, ConfirmModal, FloatingMenuButton, UniversalInput } from '@/components/common';
import * as Haptics from 'expo-haptics';
import AnimatedRN, { 
  FadeIn, 
  SlideInDown, 
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

// 看书休息的小人组件（用于主页静态状态）
function ReadingPerson({ size = 80 }: { size?: number }) {
  const breathe = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 轻微的呼吸动画
    Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const breatheScale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.02],
  });

  return (
    <Animated.View style={{ transform: [{ scale: breatheScale }] }}>
      <View style={{ width: size, height: size * 1.2, alignItems: 'center' }}>
        {/* 头部 - 微微低下看书 */}
        <View style={{
          width: size * 0.35,
          height: size * 0.35,
          borderRadius: size * 0.175,
          backgroundColor: Colors.primary,
          marginBottom: 2,
          transform: [{ rotate: '10deg' }],
          shadowColor: Colors.primaryGlow,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 10,
        }} />
        
        {/* 身体 - 坐姿 */}
        <View style={{
          width: size * 0.35,
          height: size * 0.4,
          backgroundColor: Colors.primary,
          borderRadius: size * 0.1,
        }}>
          {/* 左手臂 - 举起拿书 */}
          <View style={{
            position: 'absolute',
            left: -size * 0.08,
            top: size * 0.05,
            width: size * 0.12,
            height: size * 0.25,
            backgroundColor: Colors.primaryLight,
            borderRadius: size * 0.06,
            transform: [{ rotate: '-30deg' }],
          }} />
          
          {/* 右手臂 - 举起拿书 */}
          <View style={{
            position: 'absolute',
            right: -size * 0.08,
            top: size * 0.05,
            width: size * 0.12,
            height: size * 0.25,
            backgroundColor: Colors.primaryLight,
            borderRadius: size * 0.06,
            transform: [{ rotate: '30deg' }],
          }} />
          
          {/* 书本 */}
          <View style={{
            position: 'absolute',
            top: -size * 0.05,
            left: '50%',
            marginLeft: -size * 0.15,
            width: size * 0.3,
            height: size * 0.22,
            backgroundColor: Colors.accent,
            borderRadius: size * 0.03,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 3,
          }}>
            {/* 书本中线 */}
            <View style={{
              position: 'absolute',
              left: '50%',
              top: 0,
              bottom: 0,
              width: 1,
              backgroundColor: Colors.background,
            }} />
          </View>
        </View>
        
        {/* 腿部 - 盘腿坐姿 */}
        <View style={{ 
          flexDirection: 'row', 
          marginTop: -size * 0.05,
        }}>
          <View style={{
            width: size * 0.35,
            height: size * 0.12,
            backgroundColor: Colors.primaryDark,
            borderRadius: size * 0.06,
          }} />
        </View>
      </View>
    </Animated.View>
  );
}

// 侧身行走的小人组件（用于闲逛中状态）
function WalkingPerson({ size = 80, isWalking = false }: { size?: number; isWalking?: boolean }) {
  const legRotation = useRef(new Animated.Value(0)).current;
  const armRotation = useRef(new Animated.Value(0)).current;
  const bobbing = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isWalking) {
      // 腿部摆动动画
      Animated.loop(
        Animated.sequence([
          Animated.timing(legRotation, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(legRotation, {
            toValue: -1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // 手臂摆动动画（与腿相反）
      Animated.loop(
        Animated.sequence([
          Animated.timing(armRotation, {
            toValue: -1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(armRotation, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // 身体上下起伏
      Animated.loop(
        Animated.sequence([
          Animated.timing(bobbing, {
            toValue: -2,
            duration: 175,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(bobbing, {
            toValue: 0,
            duration: 175,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      legRotation.setValue(0);
      armRotation.setValue(0);
      bobbing.setValue(0);
    }
  }, [isWalking]);

  const frontLegRotate = legRotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-25deg', '25deg'],
  });

  const backLegRotate = legRotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['25deg', '-25deg'],
  });

  const frontArmRotate = armRotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-20deg', '20deg'],
  });

  const backArmRotate = armRotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['20deg', '-20deg'],
  });

  return (
    <Animated.View style={{ transform: [{ translateY: bobbing }] }}>
      {/* 侧身视角 - 朝右走 */}
      <View style={{ width: size * 0.6, height: size * 1.5, alignItems: 'center' }}>
        {/* 头部 */}
        <View style={{
          width: size * 0.32,
          height: size * 0.32,
          borderRadius: size * 0.16,
          backgroundColor: Colors.primary,
          marginBottom: 2,
          shadowColor: Colors.primaryGlow,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.8,
          shadowRadius: 10,
        }} />
        
        {/* 身体 - 侧身较窄 */}
        <View style={{
          width: size * 0.2,
          height: size * 0.45,
          backgroundColor: Colors.primary,
          borderRadius: size * 0.08,
          position: 'relative',
        }}>
          {/* 后手臂（在身体后面） */}
          <Animated.View style={{
            position: 'absolute',
            left: size * 0.02,
            top: size * 0.05,
            width: size * 0.1,
            height: size * 0.32,
            backgroundColor: Colors.primaryDark,
            borderRadius: size * 0.05,
            transformOrigin: 'top',
            transform: [{ rotate: backArmRotate }],
            zIndex: -1,
          }} />
          
          {/* 前手臂（在身体前面） */}
          <Animated.View style={{
            position: 'absolute',
            right: size * 0.02,
            top: size * 0.05,
            width: size * 0.1,
            height: size * 0.32,
            backgroundColor: Colors.primaryLight,
            borderRadius: size * 0.05,
            transformOrigin: 'top',
            transform: [{ rotate: frontArmRotate }],
            zIndex: 1,
          }} />
        </View>
        
        {/* 腿部 - 侧身一前一后 */}
        <View style={{ position: 'relative', width: size * 0.3, height: size * 0.4 }}>
          {/* 后腿 */}
          <Animated.View style={{
            position: 'absolute',
            left: size * 0.05,
            top: 0,
            width: size * 0.1,
            height: size * 0.38,
            backgroundColor: Colors.primaryDark,
            borderRadius: size * 0.05,
            transformOrigin: 'top',
            transform: [{ rotate: backLegRotate }],
          }} />
          
          {/* 前腿 */}
          <Animated.View style={{
            position: 'absolute',
            right: size * 0.05,
            top: 0,
            width: size * 0.1,
            height: size * 0.38,
            backgroundColor: Colors.primaryLight,
            borderRadius: size * 0.05,
            transformOrigin: 'top',
            transform: [{ rotate: frontLegRotate }],
          }} />
        </View>
      </View>
    </Animated.View>
  );
}

// 黄昏/星空渐变背景
function GradientBackground() {
  return (
    <View style={StyleSheet.absoluteFillObject}>
      {/* 渐变层 - 黄昏到星空 */}
      <LinearGradient
        colors={['#0B0D1A', '#1a1a3e', '#2d1b4e', '#3a2050']}
        locations={[0, 0.4, 0.7, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* 地平线光晕 */}
      <View style={{
        position: 'absolute',
        bottom: '12%',
        left: 0,
        right: 0,
        height: 120,
      }}>
        <LinearGradient
          colors={['transparent', '#FF7E5F40', '#FEB47B30', 'transparent']}
          locations={[0, 0.3, 0.6, 1]}
          style={StyleSheet.absoluteFillObject}
        />
      </View>
    </View>
  );
}

// 流星动画组件
function ShootingStar() {
  const translateX = useRef(new Animated.Value(-50)).current;
  const translateY = useRef(new Animated.Value(-50)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      const startX = Math.random() * 200 + 50;
      const startY = Math.random() * 100;
      
      translateX.setValue(startX);
      translateY.setValue(startY);
      opacity.setValue(0);

      Animated.sequence([
        Animated.delay(Math.random() * 5000),
        Animated.parallel([
          Animated.timing(translateX, {
            toValue: startX - 150,
            duration: 800,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: startY + 100,
            duration: 800,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.delay(500),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => {
        animate();
      });
    };

    animate();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: 3,
        height: 3,
        backgroundColor: Colors.star.white,
        borderRadius: 1.5,
        opacity,
        transform: [{ translateX }, { translateY }],
        shadowColor: Colors.star.white,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 4,
      }}
    />
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    stats,
    currentSentence,
    isStrolling,
    collections,
    preferences,
    startStroll,
    refreshSentence,
    closeStroll,
    submitTranslation,
    addSentence,
  } = useStore();

  const [userTranslation, setUserTranslation] = useState('');
  const [userImages, setUserImages] = useState<string[]>([]);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);
  const [manualChinese, setManualChinese] = useState('');
  const [manualTranslation, setManualTranslation] = useState('');
  const [manualImages, setManualImages] = useState<string[]>([]);
  const [showManualExitConfirm, setShowManualExitConfirm] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // 按钮按下动画
  const buttonScale = useRef(new Animated.Value(1)).current;
  const buttonGlow = useRef(new Animated.Value(0)).current;

  // 按钮呼吸动画
  useEffect(() => {
    if (!isStrolling && !isManualMode) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(buttonGlow, {
            toValue: 1,
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(buttonGlow, {
            toValue: 0,
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [isStrolling, isManualMode]);

  const triggerHaptic = useCallback((style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(style);
    }
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isStrolling || isManualMode) {
        handleClose();
        return true;
      }
      if (!router.canGoBack()) {
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [isStrolling, isManualMode]);

  const handleStartStroll = useCallback(() => {
    triggerHaptic();
    const sentence = startStroll();
    if (!sentence) {
      router.push('/collections');
    }
  }, [startStroll, router, triggerHaptic]);

  const handleManualMode = useCallback(() => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
    setIsManualMode(true);
    setManualChinese('');
    setManualTranslation('');
  }, [triggerHaptic]);

  const handlePressIn = useCallback(() => {
    Animated.spring(buttonScale, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
    
    const longPressAction = preferences.swapPressMode ? handleStartStroll : handleManualMode;
    longPressTimer.current = setTimeout(longPressAction, 500);
  }, [preferences.swapPressMode, handleStartStroll, handleManualMode]);

  const handlePressOut = useCallback(() => {
    Animated.spring(buttonScale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
    
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const handleShortPress = useCallback(() => {
    handlePressOut();
    const shortPressAction = preferences.swapPressMode ? handleManualMode : handleStartStroll;
    shortPressAction();
  }, [preferences.swapPressMode, handleStartStroll, handleManualMode, handlePressOut]);

  const handleManualSubmit = useCallback(() => {
    if (!manualChinese.trim() || !manualTranslation.trim()) return;
    
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    Keyboard.dismiss();
    
    addSentence(MANUAL_INPUT_COLLECTION_ID, {
      chinese: manualChinese.trim(),
      reference: '',
      tags: ['手动输入'],
    });
    
    const sentences = useStore.getState().sentences;
    const newSentence = sentences[sentences.length - 1];
    if (newSentence) {
      submitTranslation(newSentence.id, manualTranslation.trim(), manualImages.length > 0 ? manualImages : undefined);
      router.push(`/sentence/${newSentence.id}?fromTranslation=true`);
    }
    
    setIsManualMode(false);
    setManualChinese('');
    setManualTranslation('');
    setManualImages([]);
  }, [manualChinese, manualTranslation, manualImages, addSentence, submitTranslation, router, triggerHaptic]);

  const handleRefresh = useCallback(() => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    const sentence = refreshSentence();
    if (!sentence) {
      router.push('/collections');
    }
    setUserTranslation('');
    setUserImages([]);
  }, [refreshSentence, router, triggerHaptic]);

  const handleClose = useCallback(() => {
    if (userTranslation.trim() || userImages.length > 0) {
      setShowExitConfirm(true);
    } else if (manualChinese.trim() || manualTranslation.trim() || manualImages.length > 0) {
      setShowManualExitConfirm(true);
    } else {
      closeStroll();
      setUserTranslation('');
      setUserImages([]);
      setManualChinese('');
      setManualTranslation('');
      setManualImages([]);
      setIsManualMode(false);
    }
  }, [userTranslation, userImages, manualChinese, manualTranslation, manualImages, closeStroll]);

  const handleConfirmClose = useCallback(() => {
    setShowExitConfirm(false);
    closeStroll();
    setUserTranslation('');
    setUserImages([]);
    setManualChinese('');
    setManualTranslation('');
    setManualImages([]);
    setIsManualMode(false);
  }, [closeStroll]);

  const handleSubmit = useCallback(() => {
    if (!userTranslation.trim() || !currentSentence) return;

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    Keyboard.dismiss();
    submitTranslation(currentSentence.id, userTranslation.trim(), userImages.length > 0 ? userImages : undefined);
    router.push(`/sentence/${currentSentence.id}?fromTranslation=true`);
    setUserTranslation('');
    setUserImages([]);
  }, [userTranslation, userImages, currentSentence, submitTranslation, router]);

  // 点击统计数据跳转到漫游日志
  const handleStatsPress = useCallback(() => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    router.push('/log');
  }, [router, triggerHaptic]);

  const hasCollections = collections.length > 0;

  const glowOpacity = buttonGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const glowScale = buttonGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <GradientBackground />
      <StarryBackground starCount={80} />
      
      {/* 流星 */}
      <View style={styles.shootingStarsContainer}>
        <ShootingStar />
        <ShootingStar />
        <ShootingStar />
      </View>
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.keyboardView, { paddingTop: insets.top }]}
      >
        <View style={styles.content}>
          {/* 顶部统计 - 可点击 */}
          <TouchableOpacity 
            style={styles.header}
            onPress={handleStatsPress}
            activeOpacity={0.7}
          >
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Ionicons name="document-text-outline" size={16} color={Colors.textMuted} />
                <Text style={styles.statNumber}>{stats.totalSentencesTranslated}</Text>
                <Text style={styles.statLabel}>句</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Ionicons name="checkmark-done-outline" size={16} color={Colors.textMuted} />
                <Text style={styles.statNumber}>{stats.totalTranslationSubmits}</Text>
                <Text style={styles.statLabel}>次</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* 主内容区域 */}
          <View style={styles.mainContent}>
            {!isStrolling && !isManualMode ? (
              // 开始闲逛按钮 - 行走动画
              <AnimatedRN.View entering={FadeIn.duration(300)} style={styles.startContainer}>
                <View style={styles.buttonWrapper}>
                  {/* 光晕效果 */}
                  <Animated.View style={[
                    styles.buttonGlow,
                    {
                      opacity: glowOpacity,
                      transform: [{ scale: glowScale }],
                    }
                  ]} />
                  
                  <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                    <TouchableOpacity
                      style={styles.startButton}
                      onPress={handleShortPress}
                      onPressIn={handlePressIn}
                      onPressOut={handlePressOut}
                      activeOpacity={0.8}
                    >
                      <ReadingPerson size={60} />
                    </TouchableOpacity>
                  </Animated.View>
                </View>
                
                <Text style={styles.hint}>
                  {preferences.swapPressMode 
                    ? '点击手动输入 · 长按自动闲逛'
                    : '点击自动闲逛 · 长按手动输入'
                  }
                </Text>
                {!hasCollections && (
                  <Text style={styles.hintSecondary}>还没有合集，点击开始会跳转创建</Text>
                )}
              </AnimatedRN.View>
            ) : isManualMode ? (
              // 手动输入模式
              <AnimatedRN.View
                entering={SlideInDown.springify()}
                exiting={SlideOutDown}
                style={styles.strollCard}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>✍️ 手动输入</Text>
                  <TouchableOpacity
                    style={styles.cardActionBtn}
                    onPress={handleClose}
                  >
                    <Ionicons name="exit-outline" size={22} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.manualInputContainer}>
                  <UniversalInput
                    value={manualChinese}
                    onChange={setManualChinese}
                    placeholder="输入需要翻译的句子..."
                    alwaysExpanded
                    hideSubmitButton
                    maxHeight={100}
                  />
                </View>

                <View style={styles.translationInputContainer}>
                  <UniversalInput
                    value={manualTranslation}
                    onChange={setManualTranslation}
                    images={manualImages}
                    onImagesChange={setManualImages}
                    showImagePicker
                    maxImages={3}
                    placeholder="输入你的翻译..."
                    alwaysExpanded
                    onSubmit={(text, images) => {
                      if (manualChinese.trim() && text.trim()) {
                        handleManualSubmit();
                      }
                    }}
                    submitText={<Ionicons name="arrow-forward" size={20} color={Colors.text} />}
                    maxHeight={120}
                  />
                </View>
              </AnimatedRN.View>
            ) : currentSentence ? (
              // 闲逛卡片
              <AnimatedRN.View
                entering={SlideInDown.springify()}
                exiting={SlideOutDown}
                style={styles.strollCard}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <WalkingPerson size={24} isWalking={true} />
                    <Text style={styles.cardTitle}>闲逛中...</Text>
                  </View>
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.cardActionBtn}
                      onPress={handleRefresh}
                    >
                      <Ionicons name="refresh" size={22} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cardActionBtn}
                      onPress={handleClose}
                    >
                      <Ionicons name="exit-outline" size={22} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.sentenceContainer}>
                  <Text style={styles.chineseText} selectable>{currentSentence.chinese}</Text>
                  {currentSentence.tags.length > 0 && (
                    <View style={styles.tagsRow}>
                      {currentSentence.tags.slice(0, 3).map((tag, idx) => (
                        <View key={idx} style={styles.tag}>
                          <Text style={styles.tagText}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                <View style={styles.strollInputContainer}>
                  <UniversalInput
                    value={userTranslation}
                    onChange={setUserTranslation}
                    images={userImages}
                    onImagesChange={setUserImages}
                    showImagePicker
                    maxImages={3}
                    placeholder="输入你的翻译..."
                    alwaysExpanded
                    onSubmit={handleSubmit}
                    submitText={<Ionicons name="arrow-forward" size={20} color={Colors.text} />}
                    maxHeight={120}
                  />
                </View>
              </AnimatedRN.View>
            ) : (
              // 没有句子可用
              <AnimatedRN.View entering={FadeIn} style={styles.emptyContainer}>
                <Text style={styles.emptyEmoji}>📭</Text>
                <Text style={styles.emptyText}>没有可用的句子</Text>
                <Text style={styles.emptyHint}>需要先创建合集并添加句子</Text>
                <TouchableOpacity
                  style={styles.goToCollectionsBtn}
                  onPress={() => router.push('/collections')}
                >
                  <Text style={styles.goToCollectionsBtnText}>前往合集列表</Text>
                </TouchableOpacity>
              </AnimatedRN.View>
            )}
          </View>
        </View>

        <FloatingMenuButton />
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={handleConfirmClose}
        title="退出闲逛"
        message="确定要退出当前闲逛吗？已输入的内容将会丢失。"
        confirmText="退出"
        cancelText="继续闲逛"
        icon="exit-outline"
        iconColor={Colors.accent}
        confirmDestructive
      />

      <ConfirmModal
        visible={showManualExitConfirm}
        onClose={() => setShowManualExitConfirm(false)}
        onConfirm={() => {
          setShowManualExitConfirm(false);
          setIsManualMode(false);
          setManualChinese('');
          setManualTranslation('');
        }}
        title="退出手动输入"
        message="确定要退出吗？已输入的内容将会丢失。"
        confirmText="退出"
        cancelText="继续输入"
        icon="exit-outline"
        iconColor={Colors.accent}
        confirmDestructive
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  shootingStarsContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    paddingTop: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundCard + 'DD',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statNumber: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primary,
  },
  statLabel: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    height: 16,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  statArrow: {
    marginLeft: Spacing.sm,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: Spacing.xl,
  },
  startContainer: {
    alignItems: 'center',
  },
  buttonWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.primaryGlow,
  },
  startButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.backgroundCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary + '60',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  hint: {
    marginTop: Spacing.xl,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  hintSecondary: {
    marginTop: Spacing.xs,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  strollCard: {
    backgroundColor: Colors.backgroundCard + 'F5',
    borderRadius: BorderRadius.xxl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cardTitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  cardActionBtn: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundHover,
  },
  sentenceContainer: {
    marginBottom: Spacing.lg,
  },
  chineseText: {
    fontSize: FontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: FontSize.xl * 1.6,
    textAlign: 'left',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  tag: {
    backgroundColor: Colors.backgroundHover,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  tagText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  strollInputContainer: {
    marginTop: Spacing.sm,
  },
  manualInputContainer: {
    marginBottom: Spacing.md,
  },
  translationInputContainer: {
    marginTop: Spacing.sm,
  },
  submitBtnDisabled: {
    backgroundColor: Colors.backgroundHover,
  },
  emptyContainer: {
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.xl,
  },
  goToCollectionsBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  goToCollectionsBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
});
