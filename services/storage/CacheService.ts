/**
 * 缓存服务 - 用于管理应用数据的本地缓存
 * 包括自动缓存、手动缓存、缓存恢复等功能
 */

import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getDataStoragePath } from './FileSystemStorage';

// 缓存目录
const CACHE_DIR_NAME = 'lingo-stroller-cache';
const CACHE_DATA_FILE = 'data.json';
const CACHE_IMAGES_DIR = 'images';
const CACHE_META_FILE = 'meta.json';
const CACHE_META_KEY = 'lingo-stroller-cache-meta';

interface CacheMeta {
  lastCacheTime: string; // ISO 日期字符串
  totalSize: number; // 字节
  imageCount: number;
  dataVersion: string;
}

/**
 * 获取缓存目录路径
 */
export function getCacheDir(): string {
  if (Platform.OS === 'web') {
    return '';
  }
  return `${FileSystem.documentDirectory}${CACHE_DIR_NAME}/`;
}

/**
 * 获取缓存元数据
 */
export async function getCacheMeta(): Promise<CacheMeta | null> {
  try {
    if (Platform.OS === 'web') {
      const metaStr = await AsyncStorage.getItem(CACHE_META_KEY);
      return metaStr ? JSON.parse(metaStr) : null;
    }
    
    const metaPath = `${getCacheDir()}${CACHE_META_FILE}`;
    const info = await FileSystem.getInfoAsync(metaPath);
    if (!info.exists) return null;
    
    const metaStr = await FileSystem.readAsStringAsync(metaPath, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return JSON.parse(metaStr);
  } catch (error) {
    console.warn('[CacheService] 获取缓存元数据失败:', error);
    return null;
  }
}

/**
 * 保存缓存元数据
 */
async function saveCacheMeta(meta: CacheMeta): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(CACHE_META_KEY, JSON.stringify(meta));
      return;
    }
    
    const metaPath = `${getCacheDir()}${CACHE_META_FILE}`;
    await FileSystem.writeAsStringAsync(metaPath, JSON.stringify(meta), {
      encoding: FileSystem.EncodingType.UTF8,
    });
  } catch (error) {
    console.warn('[CacheService] 保存缓存元数据失败:', error);
  }
}

/**
 * 确保缓存目录存在
 */
async function ensureCacheDir(): Promise<void> {
  if (Platform.OS === 'web') return;
  
  const cacheDir = getCacheDir();
  const info = await FileSystem.getInfoAsync(cacheDir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(cacheDir, { intermediates: true });
  }
  
  const imagesDir = `${cacheDir}${CACHE_IMAGES_DIR}/`;
  const imagesInfo = await FileSystem.getInfoAsync(imagesDir);
  if (!imagesInfo.exists) {
    await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
  }
}

/**
 * 判断字符串是否为图片URI
 */
function isImageUri(str: string): boolean {
  if (!str || typeof str !== 'string') return false;
  // base64 data URI
  if (str.startsWith('data:image/')) return true;
  // 文件路径
  if (str.startsWith('file://')) return true;
  // Android content provider
  if (str.startsWith('content://')) return true;
  // 包含常见文档路径
  if (str.includes('/Documents/') || str.includes('/Cache/') || str.includes('/tmp/')) return true;
  // 包含图片扩展名
  const lowerStr = str.toLowerCase();
  if (lowerStr.endsWith('.jpg') || lowerStr.endsWith('.jpeg') || 
      lowerStr.endsWith('.png') || lowerStr.endsWith('.gif') || 
      lowerStr.endsWith('.webp') || lowerStr.endsWith('.heic')) return true;
  // ph:// (iOS Photos) 或 assets-library://
  if (str.startsWith('ph://') || str.startsWith('assets-library://')) return true;
  return false;
}

/**
 * 递归收集所有图片URI
 */
function collectImageUris(obj: unknown, result: Set<string>): void {
  if (!obj || typeof obj !== 'object') return;
  
  if (Array.isArray(obj)) {
    obj.forEach((item) => {
      if (typeof item === 'string' && isImageUri(item)) {
        result.add(item);
      } else if (typeof item === 'object') {
        collectImageUris(item, result);
      }
    });
  } else {
    Object.values(obj as Record<string, unknown>).forEach((value) => {
      if (typeof value === 'string' && isImageUri(value)) {
        result.add(value);
      } else if (typeof value === 'object') {
        collectImageUris(value, result);
      }
    });
  }
}

/**
 * 生成图片的缓存文件名
 */
function getImageCacheFileName(uri: string, index: number): string {
  // 从URI中提取扩展名
  let ext = '.jpg';
  const lowerUri = uri.toLowerCase();
  if (lowerUri.endsWith('.png') || lowerUri.includes('png')) ext = '.png';
  else if (lowerUri.endsWith('.gif') || lowerUri.includes('gif')) ext = '.gif';
  else if (lowerUri.endsWith('.webp') || lowerUri.includes('webp')) ext = '.webp';
  else if (lowerUri.startsWith('data:image/png')) ext = '.png';
  else if (lowerUri.startsWith('data:image/gif')) ext = '.gif';
  else if (lowerUri.startsWith('data:image/webp')) ext = '.webp';
  
  return `img_${index}${ext}`;
}

/**
 * 更新缓存 - 保存当前数据和图片到缓存目录
 */
export async function updateCache(): Promise<{ success: boolean; meta?: CacheMeta; error?: string }> {
  try {
    console.log('[CacheService] 开始更新缓存...');
    
    if (Platform.OS === 'web') {
      // Web 平台仅保存元数据
      const meta: CacheMeta = {
        lastCacheTime: new Date().toISOString(),
        totalSize: 0,
        imageCount: 0,
        dataVersion: 'v3',
      };
      await saveCacheMeta(meta);
      return { success: true, meta };
    }
    
    await ensureCacheDir();
    const cacheDir = getCacheDir();
    
    // 1. 获取当前数据
    const storageFilePath = `${getDataStoragePath()}/lingo-stroller-storage-v3_store.json`;
    let data: string | null = null;
    
    try {
      const fileInfo = await FileSystem.getInfoAsync(storageFilePath);
      if (fileInfo.exists) {
        data = await FileSystem.readAsStringAsync(storageFilePath, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      }
    } catch (e) {
      console.warn('[CacheService] 从文件系统读取失败，尝试 AsyncStorage');
    }
    
    if (!data) {
      data = await AsyncStorage.getItem('lingo-stroller-storage-v3');
    }
    
    if (!data) {
      return { success: false, error: '没有可缓存的数据' };
    }
    
    // 2. 保存数据文件
    const dataPath = `${cacheDir}${CACHE_DATA_FILE}`;
    await FileSystem.writeAsStringAsync(dataPath, data, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    let totalSize = data.length;
    
    // 3. 收集并缓存图片
    const parsed = JSON.parse(data);
    const imageUris = new Set<string>();
    collectImageUris(parsed, imageUris);
    
    console.log(`[CacheService] 发现 ${imageUris.size} 个图片`);
    
    // 创建图片映射表（原始URI -> 缓存文件名）
    const imageMapping: Record<string, string> = {};
    let imageIndex = 0;
    let imageCount = 0;
    
    for (const uri of imageUris) {
      try {
        const fileName = getImageCacheFileName(uri, imageIndex++);
        const imageCachePath = `${cacheDir}${CACHE_IMAGES_DIR}/${fileName}`;
        
        if (uri.startsWith('data:image/')) {
          // Base64 data URI - 提取并保存
          const base64Data = uri.split(',')[1];
          if (base64Data) {
            await FileSystem.writeAsStringAsync(imageCachePath, base64Data, {
              encoding: FileSystem.EncodingType.Base64,
            });
            imageMapping[uri] = fileName;
            totalSize += base64Data.length * 0.75; // base64 转换后的实际大小
            imageCount++;
          }
        } else {
          // 文件路径 - 复制文件
          try {
            const fileInfo = await FileSystem.getInfoAsync(uri);
            if (fileInfo.exists) {
              await FileSystem.copyAsync({ from: uri, to: imageCachePath });
              imageMapping[uri] = fileName;
              if ('size' in fileInfo && typeof fileInfo.size === 'number') {
                totalSize += fileInfo.size;
              }
              imageCount++;
            }
          } catch (e) {
            console.warn(`[CacheService] 无法缓存图片: ${uri.substring(0, 50)}`);
          }
        }
      } catch (e) {
        console.warn(`[CacheService] 处理图片失败: ${uri.substring(0, 50)}`, e);
      }
    }
    
    // 4. 保存图片映射表
    const mappingPath = `${cacheDir}image-mapping.json`;
    await FileSystem.writeAsStringAsync(mappingPath, JSON.stringify(imageMapping), {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    // 5. 保存元数据
    const meta: CacheMeta = {
      lastCacheTime: new Date().toISOString(),
      totalSize,
      imageCount,
      dataVersion: 'v3',
    };
    await saveCacheMeta(meta);
    
    console.log(`[CacheService] 缓存更新完成，大小: ${(totalSize / 1024).toFixed(1)} KB，图片: ${imageCount} 个`);
    
    return { success: true, meta };
  } catch (error) {
    console.error('[CacheService] 更新缓存失败:', error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * 从缓存恢复数据
 */
export async function restoreFromCache(): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('[CacheService] 开始从缓存恢复...');
    
    if (Platform.OS === 'web') {
      return { success: false, error: 'Web 平台不支持缓存恢复' };
    }
    
    const cacheDir = getCacheDir();
    const dataPath = `${cacheDir}${CACHE_DATA_FILE}`;
    
    // 1. 检查缓存数据是否存在
    const dataInfo = await FileSystem.getInfoAsync(dataPath);
    if (!dataInfo.exists) {
      return { success: false, error: '没有可恢复的缓存数据' };
    }
    
    // 2. 读取缓存数据
    const data = await FileSystem.readAsStringAsync(dataPath, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    // 3. 验证数据格式
    const parsed = JSON.parse(data);
    if (!parsed.state) {
      return { success: false, error: '缓存数据格式无效' };
    }
    
    // 4. 恢复图片
    const mappingPath = `${cacheDir}image-mapping.json`;
    const mappingInfo = await FileSystem.getInfoAsync(mappingPath);
    
    if (mappingInfo.exists) {
      const mappingStr = await FileSystem.readAsStringAsync(mappingPath, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const imageMapping: Record<string, string> = JSON.parse(mappingStr);
      
      // 恢复每个图片到原始位置
      for (const [originalUri, cachedFileName] of Object.entries(imageMapping)) {
        try {
          const cachedPath = `${cacheDir}${CACHE_IMAGES_DIR}/${cachedFileName}`;
          const cachedInfo = await FileSystem.getInfoAsync(cachedPath);
          
          if (cachedInfo.exists && !originalUri.startsWith('data:image/')) {
            // 只恢复文件路径类型的图片
            const dir = originalUri.substring(0, originalUri.lastIndexOf('/'));
            await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
            await FileSystem.copyAsync({ from: cachedPath, to: originalUri });
          }
        } catch (e) {
          console.warn(`[CacheService] 恢复图片失败: ${originalUri.substring(0, 50)}`);
        }
      }
    }
    
    // 5. 恢复数据到存储
    const storageFilePath = `${getDataStoragePath()}/lingo-stroller-storage-v3_store.json`;
    const dataDir = getDataStoragePath();
    
    // 确保目录存在
    const dirInfo = await FileSystem.getInfoAsync(dataDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(dataDir, { intermediates: true });
    }
    
    // 写入文件
    await FileSystem.writeAsStringAsync(storageFilePath, data, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    // 同时写入 AsyncStorage 保持兼容性
    await AsyncStorage.setItem('lingo-stroller-storage-v3', data);
    
    console.log('[CacheService] 从缓存恢复完成');
    
    return { success: true };
  } catch (error) {
    console.error('[CacheService] 从缓存恢复失败:', error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * 计算缓存大小
 */
export async function getCacheSize(): Promise<number> {
  try {
    if (Platform.OS === 'web') return 0;
    
    const cacheDir = getCacheDir();
    const info = await FileSystem.getInfoAsync(cacheDir);
    if (!info.exists) return 0;
    
    let totalSize = 0;
    
    // 获取数据文件大小
    const dataPath = `${cacheDir}${CACHE_DATA_FILE}`;
    const dataInfo = await FileSystem.getInfoAsync(dataPath);
    if (dataInfo.exists && 'size' in dataInfo && typeof dataInfo.size === 'number') {
      totalSize += dataInfo.size;
    }
    
    // 获取图片目录大小（遍历）
    const imagesDir = `${cacheDir}${CACHE_IMAGES_DIR}/`;
    const imagesDirInfo = await FileSystem.getInfoAsync(imagesDir);
    if (imagesDirInfo.exists) {
      const files = await FileSystem.readDirectoryAsync(imagesDir);
      for (const file of files) {
        const fileInfo = await FileSystem.getInfoAsync(`${imagesDir}${file}`);
        if (fileInfo.exists && 'size' in fileInfo && typeof fileInfo.size === 'number') {
          totalSize += fileInfo.size;
        }
      }
    }
    
    return totalSize;
  } catch (error) {
    console.warn('[CacheService] 计算缓存大小失败:', error);
    return 0;
  }
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

