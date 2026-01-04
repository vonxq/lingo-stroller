// 基于文件系统的存储适配器，用于 zustand persist
// 将数据存储到 app 的 documents 目录，类似微信的存储方式
// 这样 crash 后数据不会丢失

import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { StateStorage } from 'zustand/middleware';

// 存储目录和文件
const APP_DATA_FOLDER = 'LingoStrollerData';
const DATA_FILE = 'store.json';

// 获取存储路径
const getStoragePath = () => {
  // 使用 documentDirectory - 这是应用私有目录，不会被系统自动清理
  // Android: /data/data/[package]/files/
  // iOS: Documents/
  return `${FileSystem.documentDirectory}${APP_DATA_FOLDER}`;
};

const getFilePath = (name: string) => {
  return `${getStoragePath()}/${name}_${DATA_FILE}`;
};

// 确保目录存在
const ensureDirectoryExists = async () => {
  const dirPath = getStoragePath();
  try {
    const dirInfo = await FileSystem.getInfoAsync(dirPath);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(dirPath, { intermediates: true });
    }
  } catch (error) {
    console.warn('[FileSystemStorage] 创建目录失败:', error);
  }
};

// 创建文件系统存储适配器
export const createFileSystemStorage = (): StateStorage => {
  // Web 平台使用 localStorage 作为 fallback
  if (Platform.OS === 'web') {
    return {
      getItem: (name: string) => {
        const value = localStorage.getItem(name);
        return value ?? null;
      },
      setItem: (name: string, value: string) => {
        localStorage.setItem(name, value);
      },
      removeItem: (name: string) => {
        localStorage.removeItem(name);
      },
    };
  }

  return {
    getItem: async (name: string): Promise<string | null> => {
      try {
        await ensureDirectoryExists();
        const filePath = getFilePath(name);
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        
        if (!fileInfo.exists) {
          // 尝试从 AsyncStorage 迁移旧数据
          try {
            const AsyncStorage = require('@react-native-async-storage/async-storage').default;
            const oldData = await AsyncStorage.getItem(name);
            if (oldData) {
              console.log('[FileSystemStorage] 迁移旧数据到文件系统');
              await FileSystem.writeAsStringAsync(filePath, oldData, {
                encoding: FileSystem.EncodingType.UTF8,
              });
              // 迁移成功后删除旧数据
              await AsyncStorage.removeItem(name);
              return oldData;
            }
          } catch (migrationError) {
            console.warn('[FileSystemStorage] 数据迁移失败:', migrationError);
          }
          return null;
        }
        
        const content = await FileSystem.readAsStringAsync(filePath, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        
        return content;
      } catch (error) {
        console.error('[FileSystemStorage] 读取失败:', error);
        return null;
      }
    },
    
    setItem: async (name: string, value: string): Promise<void> => {
      try {
        await ensureDirectoryExists();
        const filePath = getFilePath(name);
        
        // 直接写入文件，不再使用临时文件+重命名的方式
        // 因为在某些Android设备上 moveAsync 可能会因权限问题失败
        await FileSystem.writeAsStringAsync(filePath, value, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      } catch (error) {
        // 如果直接写入失败，尝试使用备用方案
        console.warn('[FileSystemStorage] 直接写入失败，尝试备用方案:', error);
        try {
          const filePath = getFilePath(name);
          // 先尝试删除旧文件
          const fileInfo = await FileSystem.getInfoAsync(filePath);
          if (fileInfo.exists) {
            await FileSystem.deleteAsync(filePath, { idempotent: true });
          }
          // 然后写入新文件
          await FileSystem.writeAsStringAsync(filePath, value, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        } catch (fallbackError) {
          console.error('[FileSystemStorage] 备用方案也失败:', fallbackError);
          // 最后尝试使用 AsyncStorage 作为降级方案
          try {
            const AsyncStorage = require('@react-native-async-storage/async-storage').default;
            await AsyncStorage.setItem(name, value);
            console.log('[FileSystemStorage] 降级到 AsyncStorage 成功');
          } catch (asyncStorageError) {
            console.error('[FileSystemStorage] 所有写入方案都失败:', asyncStorageError);
          }
        }
      }
    },
    
    removeItem: async (name: string): Promise<void> => {
      try {
        const filePath = getFilePath(name);
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      } catch (error) {
        console.error('[FileSystemStorage] 删除失败:', error);
      }
    },
  };
};

// 获取数据存储目录路径（用于备份功能）
export const getDataStoragePath = () => getStoragePath();

// 导出用于备份的函数
export const getStorageFilePath = (name: string) => getFilePath(name);

