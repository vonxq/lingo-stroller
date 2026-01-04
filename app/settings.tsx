import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Switch,
  StatusBar,
  ToastAndroid,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import { StarryBackground, Modal } from '@/components/common';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getDataStoragePath, getStorageFilePath } from '@/services/storage/FileSystemStorage';
import {
  updateCache,
  restoreFromCache,
  getCacheMeta,
  formatFileSize,
  getCacheDir,
} from '@/services/storage/CacheService';

// 存储键名
const STORAGE_KEY = 'lingo-stroller-storage-v3';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const preferences = useStore(state => state.preferences);
  const updatePreferences = useStore(state => state.updatePreferences);

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [pendingRestoreData, setPendingRestoreData] = useState<string | null>(null);
  
  // 缓存相关状态
  const [cacheLastTime, setCacheLastTime] = useState<string | null>(null);
  const [cacheTotalSize, setCacheTotalSize] = useState<number>(0);
  const [isCaching, setIsCaching] = useState(false);
  const [isRestoringFromCache, setIsRestoringFromCache] = useState(false);
  const [showCacheRestoreConfirm, setShowCacheRestoreConfirm] = useState(false);

  // 加载缓存元数据
  const loadCacheMeta = useCallback(async () => {
    const meta = await getCacheMeta();
    if (meta) {
      setCacheLastTime(meta.lastCacheTime);
      setCacheTotalSize(meta.totalSize);
    }
  }, []);

  // 加载缓存信息
  useEffect(() => {
    loadCacheMeta();
  }, [loadCacheMeta]);

  // 订阅 store 变化，自动缓存后刷新缓存信息
  useEffect(() => {
    // 自动缓存延时 5 秒，所以这里延时 6 秒后刷新
    const CACHE_REFRESH_DELAY = 6000;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    
    const unsubscribe = useStore.subscribe((state, prevState) => {
      // 检测数据变化
      const hasDataChange = 
        state.sentences !== prevState.sentences ||
        state.collections !== prevState.collections ||
        state.milestones !== prevState.milestones ||
        state.stats !== prevState.stats;
      
      if (hasDataChange) {
        // 清除之前的定时器
        if (refreshTimer) {
          clearTimeout(refreshTimer);
        }
        // 设置新的定时器，等待自动缓存完成后刷新
        refreshTimer = setTimeout(() => {
          loadCacheMeta();
        }, CACHE_REFRESH_DELAY);
      }
    });
    
    return () => {
      unsubscribe();
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }
    };
  }, [loadCacheMeta]);

  // 手动更新缓存
  const handleManualCache = useCallback(async () => {
    if (isCaching) return;
    
    setIsCaching(true);
    try {
      const result = await updateCache();
      if (result.success && result.meta) {
        setCacheLastTime(result.meta.lastCacheTime);
        setCacheTotalSize(result.meta.totalSize);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        Alert.alert('缓存成功', `已缓存 ${formatFileSize(result.meta.totalSize)}，包含 ${result.meta.imageCount} 张图片`);
      } else {
        Alert.alert('缓存失败', result.error || '未知错误');
      }
    } catch (error) {
      Alert.alert('缓存失败', (error as Error).message);
    } finally {
      setIsCaching(false);
    }
  }, [isCaching]);

  // 从缓存恢复（确认后执行）
  const handleConfirmRestoreFromCache = useCallback(async () => {
    setIsRestoringFromCache(true);
    setShowCacheRestoreConfirm(false);
    
    try {
      const result = await restoreFromCache();
      if (result.success) {
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        Alert.alert('恢复成功', '请重启应用以加载缓存数据');
      } else {
        Alert.alert('恢复失败', result.error || '未知错误');
      }
    } catch (error) {
      Alert.alert('恢复失败', (error as Error).message);
    } finally {
      setIsRestoringFromCache(false);
    }
  }, []);

  const handleBack = () => {
    router.back();
  };

  // 本地备份 - 导出到文件
  const handleLocalBackup = async () => {
    if (isBackingUp) return;
    
    setIsBackingUp(true);
    
    try {
      // 获取所有数据 - 从文件系统读取
      const storageFilePath = getStorageFilePath(STORAGE_KEY);
      let data: string | null = null;
      
      try {
        const fileInfo = await FileSystem.getInfoAsync(storageFilePath);
        if (fileInfo.exists) {
          data = await FileSystem.readAsStringAsync(storageFilePath, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }
      } catch (e) {
        console.warn('从文件系统读取失败，尝试 AsyncStorage');
      }
      
      // 回退到 AsyncStorage（兼容旧数据）
      if (!data) {
        data = await AsyncStorage.getItem(STORAGE_KEY);
      }
      if (!data) {
        Alert.alert('提示', '没有可备份的数据');
        return;
      }
      
      // 解析数据，提取图片并创建备份包
      const parsed = JSON.parse(data);
      const backupData = {
        version: 1,
        exportTime: new Date().toISOString(),
        appName: 'LingoStroller',
        data: parsed,
        images: [] as { path: string; base64: string }[],
      };
      
      // 收集所有图片路径
      const imagePaths = new Set<string>();
      const collectImages = (obj: unknown) => {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) {
          obj.forEach(item => {
            if (typeof item === 'string' && (item.startsWith('file://') || item.includes('/Documents/'))) {
              imagePaths.add(item);
            } else {
              collectImages(item);
            }
          });
        } else {
          Object.values(obj).forEach(value => collectImages(value));
        }
      };
      collectImages(parsed);
      
      // 将图片转为 base64
      if (Platform.OS !== 'web') {
        for (const imagePath of imagePaths) {
          try {
            const base64 = await FileSystem.readAsStringAsync(imagePath, {
              encoding: FileSystem.EncodingType.Base64,
            });
            backupData.images.push({ path: imagePath, base64 });
          } catch (err) {
            console.warn('无法读取图片:', imagePath, err);
          }
        }
      }
      
      // 生成备份文件
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `lingo-stroller-backup-${timestamp}.json`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(backupData), {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      // 分享文件
      if (Platform.OS !== 'web' && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath, {
          mimeType: 'application/json',
          dialogTitle: '保存备份文件',
        });
      } else {
        // Web fallback: 下载文件
        const link = document.createElement('a');
        link.href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(backupData))}`;
        link.download = fileName;
        link.click();
      }
      
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error('备份失败:', error);
      Alert.alert('备份失败', (error as Error).message);
    } finally {
      setIsBackingUp(false);
    }
  };

  // 本地恢复 - 从文件选择
  const handleLocalRestore = async () => {
    if (isRestoring) return;
    
    try {
      // 打开文件选择器
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', '*/*'],
        copyToCacheDirectory: true,
      });
      
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      
      const fileUri = result.assets[0].uri;
      
      // 检查文件是否可访问
      let fileInfo;
      try {
        fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (!fileInfo.exists) {
          Alert.alert('恢复失败', '无法访问选中的文件，请确保已授予文件访问权限');
          return;
        }
      } catch {
        Alert.alert('恢复失败', '无法访问选中的文件，请尝试将文件移动到下载目录后重试');
        return;
      }
      
      const content = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      if (!content) {
        Alert.alert('恢复失败', '文件内容为空');
        return;
      }
      
      // 验证数据格式
      try {
        const parsed = JSON.parse(content);
        // 支持新格式（带version）和旧格式（直接state）
        if (!parsed.state && !parsed.data?.state) {
          throw new Error('无效的备份数据格式');
        }
        // 保存待恢复的数据，等待用户确认
        setPendingRestoreData(content);
        setShowRestoreConfirm(true);
      } catch {
        Alert.alert('恢复失败', '无效的备份数据格式，请确保选择了正确的备份文件');
        return;
      }
    } catch (error) {
      console.error('选择文件失败:', error);
      Alert.alert('选择文件失败', '请尝试将备份文件移动到「下载」或「文档」目录后重试');
    }
  };
  
  // 确认恢复
  const handleConfirmRestore = async () => {
    if (!pendingRestoreData) return;
    
    setIsRestoring(true);
    setShowRestoreConfirm(false);
    
    try {
      const parsed = JSON.parse(pendingRestoreData);
      
      // 判断是新格式还是旧格式
      let dataToRestore: string;
      let imagesToRestore: { path: string; base64: string }[] = [];
      
      if (parsed.version && parsed.data) {
        // 新格式
        dataToRestore = JSON.stringify(parsed.data);
        imagesToRestore = parsed.images || [];
      } else {
        // 旧格式
        dataToRestore = pendingRestoreData;
      }
      
      // 恢复图片
      if (Platform.OS !== 'web' && imagesToRestore.length > 0) {
        for (const img of imagesToRestore) {
          try {
            // 确保目录存在
            const dir = img.path.substring(0, img.path.lastIndexOf('/'));
            await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
            
            // 写入图片
            await FileSystem.writeAsStringAsync(img.path, img.base64, {
              encoding: FileSystem.EncodingType.Base64,
            });
          } catch (err) {
            console.warn('恢复图片失败:', img.path, err);
          }
        }
      }
      
      // 恢复数据 - 写入到文件系统
      const storageFilePath = getStorageFilePath(STORAGE_KEY);
      
      // 确保目录存在
      const dataDir = getDataStoragePath();
      const dirInfo = await FileSystem.getInfoAsync(dataDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(dataDir, { intermediates: true });
      }
      
      // 写入文件
      await FileSystem.writeAsStringAsync(storageFilePath, dataToRestore, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      // 同时写入 AsyncStorage 以保持兼容性
      await AsyncStorage.setItem(STORAGE_KEY, dataToRestore);
      
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      Alert.alert('恢复成功', '请重启应用以加载新数据');
    } catch (error) {
      console.error('恢复失败:', error);
      Alert.alert('恢复失败', (error as Error).message);
    } finally {
      setIsRestoring(false);
      setPendingRestoreData(null);
    }
  };

  // 跳转到闲逛偏好设置页面
  const handleGoToPreferences = () => {
    router.push('/stroll-preferences');
  };


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <StarryBackground starCount={40} />
      
      {/* 顶部导航 */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设置</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 开始闲逛交互设置 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="hand-left" size={22} color={Colors.accent} />
              <Text style={styles.sectionTitle}>交互设置</Text>
            </View>
          </View>
          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchLabel}>长按/短按功能互换</Text>
              <Text style={styles.switchHint}>
                {preferences.swapPressMode 
                  ? '当前：短按=手动输入，长按=自动闲逛' 
                  : '当前：短按=自动闲逛，长按=手动输入'
                }
              </Text>
            </View>
            <Switch
              value={preferences.swapPressMode}
              onValueChange={(value) => updatePreferences({ swapPressMode: value })}
              trackColor={{ false: Colors.backgroundHover, true: Colors.primary }}
              thumbColor={Colors.text}
            />
          </View>
        </View>

        {/* 闲逛偏好 - 点击跳转新页面 */}
        <TouchableOpacity
          style={styles.section}
          onPress={handleGoToPreferences}
          activeOpacity={0.7}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="options" size={22} color={Colors.primary} />
              <Text style={styles.sectionTitle}>闲逛偏好</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </View>
          <Text style={styles.sectionDesc}>
            设置闲逛时展示的句子范围（或关系，满足任一条件即可出现）
          </Text>
        </TouchableOpacity>

        {/* 本地缓存 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="server" size={22} color={Colors.accent} />
              <Text style={styles.sectionTitle}>本地缓存</Text>
            </View>
          </View>
          <Text style={styles.sectionDesc}>
            数据自动缓存，可用于数据恢复
          </Text>

          {/* 缓存信息 */}
          <View style={styles.cacheInfo}>
            <View style={styles.cacheInfoRow}>
              <Text style={styles.cacheInfoLabel}>上次缓存：</Text>
              <Text style={styles.cacheInfoValue}>
                {cacheLastTime 
                  ? format(new Date(cacheLastTime), 'MM/dd HH:mm', { locale: zhCN })
                  : '未缓存'}
              </Text>
            </View>
            <View style={styles.cacheInfoRow}>
              <Text style={styles.cacheInfoLabel}>缓存大小：</Text>
              <Text style={styles.cacheInfoValue}>
                {cacheTotalSize > 0 ? formatFileSize(cacheTotalSize) : '0 B'}
              </Text>
            </View>
            <View style={styles.cacheInfoRow}>
              <Text style={styles.cacheInfoLabel}>缓存路径：</Text>
              <TouchableOpacity 
                style={styles.cacheDirBtn}
                onPress={async () => {
                  const cacheDir = getCacheDir();
                  if (cacheDir) {
                    await Clipboard.setStringAsync(cacheDir);
                    if (Platform.OS === 'android') {
                      ToastAndroid.show('缓存路径已复制', ToastAndroid.SHORT);
                    } else {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                  }
                }}
              >
                <Text style={styles.cacheDirText} numberOfLines={1}>
                  {getCacheDir() || '不可用'}
                </Text>
                <Ionicons name="copy-outline" size={14} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.backupActions}>
            <TouchableOpacity 
              style={[styles.backupBtn, isCaching && styles.backupBtnDisabled]}
              onPress={handleManualCache}
              disabled={isCaching}
            >
              <Ionicons name="save-outline" size={20} color={Colors.text} />
              <Text style={styles.backupBtnText}>
                {isCaching ? '缓存中...' : '手动缓存'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.restoreBtn, isRestoringFromCache && styles.backupBtnDisabled]}
              onPress={() => setShowCacheRestoreConfirm(true)}
              disabled={isRestoringFromCache || !cacheLastTime}
            >
              <Ionicons name="refresh-outline" size={20} color={Colors.primary} />
              <Text style={styles.restoreBtnText}>
                {isRestoringFromCache ? '恢复中...' : '从缓存恢复'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.syncTips}>
            <Text style={styles.syncTipsTitle}>💡 缓存说明：</Text>
            <Text style={styles.syncTipsText}>
              • 数据变化后 5 秒自动缓存{'\n'}
              • 从缓存恢复会覆盖当前所有数据{'\n'}
              • 恢复后需重启应用生效
            </Text>
          </View>
        </View>

        {/* 本地备份恢复 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="save" size={22} color={Colors.success} />
              <Text style={styles.sectionTitle}>本地备份</Text>
            </View>
          </View>
          <Text style={styles.sectionDesc}>
            将数据导出为文件，可保存到本地或分享到其他应用
          </Text>

          <View style={styles.backupActions}>
            <TouchableOpacity 
              style={[styles.backupBtn, isBackingUp && styles.backupBtnDisabled]}
              onPress={handleLocalBackup}
              disabled={isBackingUp}
            >
              <Ionicons name="download-outline" size={20} color={Colors.text} />
              <Text style={styles.backupBtnText}>
                {isBackingUp ? '导出中...' : '导出备份'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.restoreBtn, isRestoring && styles.backupBtnDisabled]}
              onPress={handleLocalRestore}
              disabled={isRestoring}
            >
              <Ionicons name="cloud-upload-outline" size={20} color={Colors.primary} />
              <Text style={styles.restoreBtnText}>
                {isRestoring ? '恢复中...' : '从文件恢复'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.syncTips}>
            <Text style={styles.syncTipsTitle}>💡 备份说明：</Text>
            <Text style={styles.syncTipsText}>
              • 导出的 JSON 文件可保存到任意位置{'\n'}
              • 恢复数据会覆盖当前所有数据{'\n'}
              • 建议定期备份重要数据
            </Text>
          </View>
          
          {/* 数据存储路径提示 */}
          <View style={styles.storagePathTips}>
            <Text style={styles.storagePathTitle}>📁 数据存储路径：</Text>
            <Text style={styles.storagePathText} selectable>
              {getDataStoragePath()}
            </Text>
          </View>
        </View>

        {/* 隐私保护 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="shield-checkmark" size={22} color={Colors.accent} />
              <Text style={styles.sectionTitle}>隐私保护</Text>
            </View>
          </View>

          <View style={styles.privacyCard}>
            <View style={styles.privacyItem}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={styles.privacyText}>所有数据存储在本地</Text>
            </View>
            <View style={styles.privacyItem}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={styles.privacyText}>无账号系统，无需登录</Text>
            </View>
            <View style={styles.privacyItem}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={styles.privacyText}>无数据上传，无分析收集</Text>
            </View>
            <View style={styles.privacyItem}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={styles.privacyText}>完全离线可用</Text>
            </View>
          </View>
        </View>

        {/* 关于 */}
        <View style={styles.about}>
          <Text style={styles.aboutTitle}>LingoStroller</Text>
          <Text style={styles.aboutSubtitle}>语言闲逛者</Text>
          <Text style={styles.aboutSlogan}>
            Stroll, don't struggle.{'\n'}
            Collect, don't complete.{'\n'}
            Discover, don't drill.
          </Text>
          <Text style={styles.version}>Version 2.0.0</Text>
        </View>
      </ScrollView>

      {/* 恢复确认弹窗 */}
      <Modal visible={showRestoreConfirm} onClose={() => { setShowRestoreConfirm(false); setPendingRestoreData(null); }}>
        <View style={styles.restoreConfirmContent}>
          <Text style={styles.restoreConfirmEmoji}>⚠️</Text>
          <Text style={styles.restoreConfirmTitle}>确认恢复数据？</Text>
          <Text style={styles.restoreConfirmMessage}>
            恢复操作将覆盖当前所有数据，此操作无法撤销。请确保已备份重要数据。
          </Text>
          <View style={styles.restoreConfirmButtons}>
            <TouchableOpacity 
              style={styles.restoreConfirmCancelBtn} 
              onPress={() => { setShowRestoreConfirm(false); setPendingRestoreData(null); }}
            >
              <Text style={styles.restoreConfirmCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.restoreConfirmBtn} 
              onPress={handleConfirmRestore}
            >
              <Ionicons name="refresh" size={18} color={Colors.text} />
              <Text style={styles.restoreConfirmBtnText}>确认恢复</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 缓存恢复确认弹窗 */}
      <Modal visible={showCacheRestoreConfirm} onClose={() => setShowCacheRestoreConfirm(false)}>
        <View style={styles.restoreConfirmContent}>
          <Text style={styles.restoreConfirmEmoji}>🔄</Text>
          <Text style={styles.restoreConfirmTitle}>从缓存恢复？</Text>
          <Text style={styles.restoreConfirmMessage}>
            将从本地缓存恢复数据，当前所有数据将被覆盖。{'\n'}
            恢复后需要重启应用生效。
          </Text>
          {cacheLastTime && (
            <Text style={styles.cacheRestoreInfo}>
              缓存时间：{format(new Date(cacheLastTime), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
            </Text>
          )}
          <View style={styles.restoreConfirmButtons}>
            <TouchableOpacity 
              style={styles.restoreConfirmCancelBtn} 
              onPress={() => setShowCacheRestoreConfirm(false)}
            >
              <Text style={styles.restoreConfirmCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.restoreConfirmBtn} 
              onPress={handleConfirmRestoreFromCache}
            >
              <Ionicons name="refresh" size={18} color={Colors.text} />
              <Text style={styles.restoreConfirmBtnText}>确认恢复</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  section: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  sectionDesc: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  switchLabel: {
    fontSize: FontSize.md,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  switchHint: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  backupActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  backupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  backupBtnDisabled: {
    opacity: 0.5,
  },
  backupBtnText: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  restoreBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.backgroundCard,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  restoreBtnText: {
    color: Colors.primary,
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  syncTips: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primaryGlow,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  syncTipsTitle: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  syncTipsText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
  privacyCard: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  privacyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  about: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  aboutTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  aboutSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  aboutSlogan: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: Spacing.lg,
    lineHeight: FontSize.sm * 1.8,
  },
  version: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.lg,
  },
  // 恢复确认弹窗样式
  restoreConfirmContent: {
    alignItems: 'center',
  },
  restoreConfirmEmoji: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  restoreConfirmTitle: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  restoreConfirmMessage: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  restoreConfirmButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  restoreConfirmCancelBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  restoreConfirmCancelText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  restoreConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  restoreConfirmBtnText: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  // 缓存相关样式
  cacheInfo: {
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cacheInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  cacheInfoLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  cacheInfoValue: {
    color: Colors.text,
    fontSize: FontSize.sm,
  },
  cacheDirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginLeft: Spacing.sm,
  },
  cacheDirText: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: Platform.OS === 'ios' ? 'SF Mono' : 'monospace',
    maxWidth: 180,
    fontWeight: '600',
  },
  cacheRestoreInfo: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  storagePathTips: {
    marginTop: Spacing.md,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  storagePathTitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  storagePathText: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontFamily: Platform.OS === 'ios' ? 'SF Mono' : 'monospace',
  },
});
