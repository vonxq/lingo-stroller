import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createFileSystemStorage } from '@/services/storage/FileSystemStorage';
import { updateCache } from '@/services/storage/CacheService';

// ========== 数据类型 ==========

/** 消息类型 */
export type MessageType = 'dialogue' | 'translation' | 'reference' | 'knowledge';

/** 翻译记录 */
export interface TranslationRecord {
  id: string;
  /** 用户译文 */
  translation: string;
  /** 附带的图片列表（base64格式） */
  images?: string[];
  /** 提交时间 */
  createdAt: Date;
}

/** 内容卡片（用于范文/知识点/翻译历史tab） */
export interface ContentCard {
  id: string;
  /** 内容（支持markdown） */
  content: string;
  /** 附带的图片列表 */
  images?: string[];
  /** 创建时间 */
  createdAt: Date;
  /** 排序值 */
  order: number;
}

/** 句子/收藏品 */
export interface Sentence {
  id: string;
  /** 中文原文 */
  chinese: string;
  /** 参考译文/范文（兼容旧数据） */
  reference: string;
  /** 标签 */
  tags: string[];
  /** 所属合集ID */
  collectionId: string;
  /** 是否已收藏 */
  favorited: boolean;
  /** 收藏时间 */
  favoritedAt?: Date;
  /** 翻译记录列表 */
  translations: TranslationRecord[];
  /** 最后翻译时间 */
  lastTranslatedAt?: Date;
  /** 范文列表 */
  references: ContentCard[];
  /** 知识点列表 */
  knowledgePoints: ContentCard[];
  /** 翻译历史列表（保存到翻译历史tab的内容） */
  translationHistory: ContentCard[];
}

/** 合集 */
export interface Collection {
  id: string;
  /** 合集名称 */
  name: string;
  /** 描述 */
  description: string;
  /** 封面图片URI */
  coverImage?: string;
  /** 是否为系统预设 */
  isSystem: boolean;
  /** 创建时间 */
  createdAt: Date;
}

/** 里程碑成就 */
export interface Milestone {
  id: string;
  /** 成就名称 */
  name: string;
  /** 描述 */
  description: string;
  /** 图标 */
  icon: string;
  /** 是否已解锁 */
  unlocked: boolean;
  /** 解锁时间 */
  unlockedAt?: Date;
  /** 解锁条件 */
  condition: {
    type: 'translationCount' | 'sentenceCount' | 'collectionComplete' | 'consecutiveDays' | 'favoriteCount';
    value: number;
  };
}

/** 闲逛偏好设置 */
export interface StrollPreferences {
  /** 选中的合集IDs */
  selectedCollections: string[];
  /** 选中的标签 */
  selectedTags: string[];
  /** 长按短按功能互换：true = 短按进入手动输入模式，长按进入自动闲逛模式 */
  swapPressMode: boolean;
}

/** 用户统计数据 */
export interface UserStats {
  /** 总翻译句子数（去重） */
  totalSentencesTranslated: number;
  /** 总提交翻译次数 */
  totalTranslationSubmits: number;
  /** 收藏句子数 */
  totalFavorited: number;
  /** 最长连续天数 */
  maxConsecutiveDays: number;
  /** 当前连续天数 */
  currentConsecutiveDays: number;
  /** 最后活跃日期 */
  lastActiveDate?: string;
  /** 首次使用日期 */
  firstUseDate?: string;
}

// ========== Store接口 ==========

interface LingoStore {
  // === 数据 ===
  sentences: Sentence[];
  collections: Collection[];
  milestones: Milestone[];
  preferences: StrollPreferences;
  stats: UserStats;

  // === 当前状态 ===
  currentSentence: Sentence | null;
  isStrolling: boolean;

  // === 闲逛操作 ===
  /** 开始闲逛 - 获取随机句子 */
  startStroll: () => Sentence | null;
  /** 刷新句子 - 换一个 */
  refreshSentence: () => Sentence | null;
  /** 关闭闲逛 */
  closeStroll: () => void;

  // === 句子操作 ===
  /** 提交翻译 */
  submitTranslation: (sentenceId: string, translation: string, images?: string[]) => void;
  /** 切换收藏状态 */
  toggleFavorite: (sentenceId: string) => void;
  /** 获取句子详情 */
  getSentence: (sentenceId: string) => Sentence | undefined;

  // === 合集操作 ===
  /** 创建合集 */
  createCollection: (collection: Omit<Collection, 'id' | 'createdAt' | 'isSystem'>) => string;
  /** 更新合集 */
  updateCollection: (collectionId: string, updates: Partial<Omit<Collection, 'id' | 'createdAt' | 'isSystem'>>) => void;
  /** 删除合集 */
  deleteCollection: (collectionId: string) => void;
  /** 导入句子到合集 */
  importSentences: (collectionId: string, sentences: Omit<Sentence, 'id' | 'collectionId' | 'favorited' | 'translations' | 'favoritedAt' | 'lastTranslatedAt' | 'references' | 'knowledgePoints' | 'translationHistory'>[]) => void;
  /** 新增单个句子 */
  addSentence: (collectionId: string, sentence: { chinese: string; reference: string; tags: string[] }) => void;
  /** 设置句子的参考范文（旧版兼容） */
  setReference: (sentenceId: string, reference: string) => void;
  
  // === 内容卡片操作 ===
  /** 添加内容卡片 */
  addContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', content: string, images?: string[]) => void;
  /** 更新内容卡片 */
  updateContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardId: string, content: string, images?: string[]) => void;
  /** 删除内容卡片 */
  deleteContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardId: string) => void;
  /** 重排序内容卡片 */
  reorderContentCards: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardIds: string[]) => void;
  /** 删除对话消息 */
  deleteDialogueMessage: (sentenceId: string, messageId: string) => void;

  // === 偏好设置 ===
  updatePreferences: (prefs: Partial<StrollPreferences>) => void;

  // === 查询 ===
  /** 获取合集进度 */
  getCollectionProgress: (collectionId: string) => { translated: number; total: number };
  /** 获取已完成的合集 */
  getCompletedCollections: () => Collection[];
  /** 获取收藏的句子列表 */
  getFavoritedSentences: () => Sentence[];
  /** 获取漫游日志（按最近翻译时间排序） */
  getTranslationLog: () => Sentence[];
  /** 检查里程碑 */
  checkMilestones: () => Milestone[];

  // === 数据管理 ===
  exportData: () => string;
  importData: (jsonStr: string) => boolean;
  resetAllData: () => void;
}

// ========== 初始数据 ==========

/** 手动输入合集的固定ID */
export const MANUAL_INPUT_COLLECTION_ID = 'manual-input';

const defaultCollections: Collection[] = [
  {
    id: MANUAL_INPUT_COLLECTION_ID,
    name: '手动输入',
    description: '手动输入的句子',
    isSystem: true,
    createdAt: new Date(),
  },
  {
    id: 'travel',
    name: '旅行风景',
    description: '旅途中常用的表达',
    isSystem: true,
    createdAt: new Date(),
  },
  {
    id: 'city',
    name: '城市漫步',
    description: '城市生活中的日常对话',
    isSystem: true,
    createdAt: new Date(),
  },
  {
    id: 'work',
    name: '办公时光',
    description: '职场沟通必备句式',
    isSystem: true,
    createdAt: new Date(),
  },
  {
    id: 'movie',
    name: '电影时刻',
    description: '经典电影台词赏析',
    isSystem: true,
    createdAt: new Date(),
  },
];

const defaultSentences: Sentence[] = [
  // 旅行风景
  {
    id: 'travel-1',
    chinese: '这附近有什么不错的餐馆推荐吗？',
    reference: 'Could you recommend a good restaurant around here?',
    tags: ['餐饮', '问路'],
    collectionId: 'travel',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'travel-2',
    chinese: '从这里怎么去火车站？',
    reference: 'How do I get to the train station from here?',
    tags: ['交通', '问路'],
    collectionId: 'travel',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'travel-3',
    chinese: '房价包含早餐吗？',
    reference: 'Is breakfast included in the room rate?',
    tags: ['住宿', '餐饮'],
    collectionId: 'travel',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  // 城市漫步
  {
    id: 'city-1',
    chinese: '多么适合在公园散步的好天气啊！',
    reference: 'What a beautiful day for a walk in the park!',
    tags: ['公园', '天气'],
    collectionId: 'city',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'city-2',
    chinese: '街角那家咖啡店的拿铁最好喝。',
    reference: 'The coffee shop on the corner makes the best latte.',
    tags: ['街道', '餐饮'],
    collectionId: 'city',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  // 办公时光
  {
    id: 'work-1',
    chinese: '让我们安排一个会议讨论这个项目。',
    reference: "Let's schedule a meeting to discuss the project.",
    tags: ['会议', '沟通'],
    collectionId: 'work',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'work-2',
    chinese: '我会通过邮件把文件发给你。',
    reference: "I'll send you the document by email.",
    tags: ['邮件', '沟通'],
    collectionId: 'work',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  // 电影时刻
  {
    id: 'movie-1',
    chinese: '愿原力与你同在。',
    reference: 'May the Force be with you.',
    tags: ['电影', '星际大战', '经典'],
    collectionId: 'movie',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'movie-2',
    chinese: '我会回来的。',
    reference: "I'll be back.",
    tags: ['电影', '终结者', '经典'],
    collectionId: 'movie',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
  {
    id: 'movie-3',
    chinese: '人生就像一盒巧克力。',
    reference: 'Life is like a box of chocolates.',
    tags: ['电影', '阿甘正传', '经典'],
    collectionId: 'movie',
    favorited: false,
    translations: [],
    references: [],
    knowledgePoints: [],
    translationHistory: [],
  },
];

const defaultMilestones: Milestone[] = [
  {
    id: 'first-translation',
    name: '初试牛刀',
    description: '提交10次翻译',
    icon: '✏️',
    unlocked: false,
    condition: { type: 'translationCount', value: 10 },
  },
  {
    id: 'explorer',
    name: '探索者',
    description: '翻译过50个不同的句子',
    icon: '🧭',
    unlocked: false,
    condition: { type: 'sentenceCount', value: 50 },
  },
  {
    id: 'collector',
    name: '收藏家',
    description: '收藏20个句子',
    icon: '⭐',
    unlocked: false,
    condition: { type: 'favoriteCount', value: 20 },
  },
  {
    id: 'consistent',
    name: '持续学习者',
    description: '连续7天翻译',
    icon: '🔥',
    unlocked: false,
    condition: { type: 'consecutiveDays', value: 7 },
  },
  {
    id: 'master',
    name: '合集大师',
    description: '完整翻译3个合集',
    icon: '🏆',
    unlocked: false,
    condition: { type: 'collectionComplete', value: 3 },
  },
  {
    id: 'thousand',
    name: '千锤百炼',
    description: '提交1000次翻译',
    icon: '💎',
    unlocked: false,
    condition: { type: 'translationCount', value: 1000 },
  },
];

// ========== Store实现 ==========

export const useStore = create<LingoStore>()(
  persist(
    (set, get) => ({
      // === 初始状态 ===
      sentences: defaultSentences,
      collections: defaultCollections,
      milestones: defaultMilestones,
      preferences: {
        selectedCollections: defaultCollections.map(c => c.id),
        selectedTags: [],
        swapPressMode: false,
      },
      stats: {
        totalSentencesTranslated: 0,
        totalTranslationSubmits: 0,
        totalFavorited: 0,
        maxConsecutiveDays: 0,
        currentConsecutiveDays: 0,
      },
      currentSentence: null,
      isStrolling: false,

      // === 闲逛操作 ===
      startStroll: () => {
        const { sentences, preferences } = get();
        
        // 根据偏好筛选句子
        let available = sentences.filter(s => {
          // 合集筛选
          if (preferences.selectedCollections.length > 0 && !preferences.selectedCollections.includes(s.collectionId)) {
            return false;
          }
          // 标签筛选（或关系）
          if (preferences.selectedTags.length > 0) {
            const hasTag = s.tags.some(t => preferences.selectedTags.includes(t));
            if (!hasTag) return false;
          }
          return true;
        });

        // 优先未翻译过的句子
        available = available.sort((a, b) => {
          const aTranslated = a.translations.length > 0;
          const bTranslated = b.translations.length > 0;
          if (aTranslated === bTranslated) return Math.random() - 0.5;
          return aTranslated ? 1 : -1;
        });

        if (available.length === 0) {
          set({ currentSentence: null, isStrolling: false });
          return null;
        }

        const sentence = available[0];
        set({ currentSentence: sentence, isStrolling: true });
        return sentence;
      },

      refreshSentence: () => {
        const { sentences, preferences, currentSentence } = get();
        
        let available = sentences.filter(s => {
          if (s.id === currentSentence?.id) return false;
          if (preferences.selectedCollections.length > 0 && !preferences.selectedCollections.includes(s.collectionId)) {
            return false;
          }
          if (preferences.selectedTags.length > 0) {
            const hasTag = s.tags.some(t => preferences.selectedTags.includes(t));
            if (!hasTag) return false;
          }
          return true;
        });

        if (available.length === 0) {
          set({ currentSentence: null, isStrolling: false });
          return null;
        }

        const randomIndex = Math.floor(Math.random() * available.length);
        const sentence = available[randomIndex];
        set({ currentSentence: sentence });
        return sentence;
      },

      closeStroll: () => {
        set({ isStrolling: false, currentSentence: null });
      },

      // === 句子操作 ===
      submitTranslation: (sentenceId: string, translation: string, images?: string[]) => {
        const { sentences, stats } = get();
        const sentence = sentences.find(s => s.id === sentenceId);
        if (!sentence) return;

        const isFirstTranslation = sentence.translations.length === 0;
        const newRecord: TranslationRecord = {
          id: `${Date.now()}`,
          translation,
          images: images && images.length > 0 ? images : undefined,
          createdAt: new Date(),
        };

        // 如果是第一次翻译，自动添加到翻译历史
        const newTranslationHistory = isFirstTranslation
          ? [
              ...(sentence.translationHistory || []),
              {
                id: `translationHistory-${Date.now()}`,
                content: translation,
                images: images && images.length > 0 ? images : undefined,
                createdAt: new Date(),
                order: (sentence.translationHistory || []).length,
              } as ContentCard,
            ]
          : sentence.translationHistory || [];

        const updated = sentences.map(s =>
          s.id === sentenceId
            ? {
                ...s,
                translations: [...s.translations, newRecord],
                lastTranslatedAt: new Date(),
                translationHistory: newTranslationHistory,
              }
            : s
        );

        // 更新统计和连续天数
        const today = new Date().toISOString().split('T')[0];
        let newConsecutive = stats.currentConsecutiveDays;
        
        if (stats.lastActiveDate !== today) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = yesterday.toISOString().split('T')[0];
          
          if (stats.lastActiveDate === yesterdayStr) {
            newConsecutive++;
          } else {
            newConsecutive = 1;
          }
        }

        set({
          sentences: updated,
          stats: {
            ...stats,
            totalSentencesTranslated: isFirstTranslation 
              ? stats.totalSentencesTranslated + 1 
              : stats.totalSentencesTranslated,
            totalTranslationSubmits: stats.totalTranslationSubmits + 1,
            currentConsecutiveDays: newConsecutive,
            maxConsecutiveDays: Math.max(stats.maxConsecutiveDays, newConsecutive),
            lastActiveDate: today,
            firstUseDate: stats.firstUseDate || today,
          },
        });

        // 更新 currentSentence
        const updatedSentence = updated.find(s => s.id === sentenceId);
        if (updatedSentence) {
          set({ currentSentence: updatedSentence });
        }

        // 检查里程碑
        get().checkMilestones();
      },

      toggleFavorite: (sentenceId: string) => {
        const { sentences, stats } = get();
        const sentence = sentences.find(s => s.id === sentenceId);
        if (!sentence) return;

        const wasFavorited = sentence.favorited;
        const updated = sentences.map(s =>
          s.id === sentenceId
            ? {
                ...s,
                favorited: !s.favorited,
                favoritedAt: !s.favorited ? new Date() : undefined,
              }
            : s
        );

        set({
          sentences: updated,
          stats: {
            ...stats,
            totalFavorited: wasFavorited 
              ? stats.totalFavorited - 1 
              : stats.totalFavorited + 1,
          },
        });

        // 更新 currentSentence
        const updatedSentence = updated.find(s => s.id === sentenceId);
        if (updatedSentence) {
          set({ currentSentence: updatedSentence });
        }

        get().checkMilestones();
      },

      getSentence: (sentenceId: string) => {
        return get().sentences.find(s => s.id === sentenceId);
      },

      // === 合集操作 ===
      createCollection: (collectionData) => {
        const id = `custom-${Date.now()}`;
        const newCollection: Collection = {
          ...collectionData,
          id,
          isSystem: false,
          createdAt: new Date(),
        };

        set(state => ({
          collections: [...state.collections, newCollection],
          preferences: {
            ...state.preferences,
            selectedCollections: [...state.preferences.selectedCollections, id],
          },
        }));

        return id;
      },

      updateCollection: (collectionId: string, updates) => {
        set(state => ({
          collections: state.collections.map(c =>
            c.id === collectionId ? { ...c, ...updates } : c
          ),
        }));
      },

      deleteCollection: (collectionId: string) => {
        set(state => ({
          collections: state.collections.filter(c => c.id !== collectionId),
          sentences: state.sentences.filter(s => s.collectionId !== collectionId),
          preferences: {
            ...state.preferences,
            selectedCollections: state.preferences.selectedCollections.filter(id => id !== collectionId),
          },
        }));
      },

      importSentences: (collectionId: string, sentencesToImport) => {
        const newSentences: Sentence[] = sentencesToImport.map((s, index) => ({
          ...s,
          id: `${collectionId}-${Date.now()}-${index}`,
          collectionId,
          favorited: false,
          translations: [],
          references: [],
          knowledgePoints: [],
          translationHistory: [],
        }));

        set(state => ({
          sentences: [...state.sentences, ...newSentences],
        }));
      },

      addSentence: (collectionId: string, sentence) => {
        const newSentence: Sentence = {
          ...sentence,
          id: `${collectionId}-${Date.now()}`,
          collectionId,
          favorited: false,
          translations: [],
          references: [],
          knowledgePoints: [],
          translationHistory: [],
        };

        set(state => ({
          sentences: [...state.sentences, newSentence],
        }));
      },

      setReference: (sentenceId: string, reference: string) => {
        set(state => ({
          sentences: state.sentences.map(s =>
            s.id === sentenceId ? { ...s, reference } : s
          ),
        }));
      },

      // === 内容卡片操作 ===
      addContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', content: string, images?: string[]) => {
        const { sentences } = get();
        const sentence = sentences.find(s => s.id === sentenceId);
        if (!sentence) return;

        const existingCards = sentence[type] || [];
        const newCard: ContentCard = {
          id: `${type}-${Date.now()}`,
          content,
          images: images && images.length > 0 ? images : undefined,
          createdAt: new Date(),
          order: existingCards.length,
        };

        set({
          sentences: sentences.map(s =>
            s.id === sentenceId
              ? { ...s, [type]: [...(s[type] || []), newCard] }
              : s
          ),
        });
      },

      updateContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardId: string, content: string, images?: string[]) => {
        const { sentences } = get();
        set({
          sentences: sentences.map(s =>
            s.id === sentenceId
              ? {
                  ...s,
                  [type]: (s[type] || []).map((card: ContentCard) =>
                    card.id === cardId
                      ? { ...card, content, images: images && images.length > 0 ? images : undefined }
                      : card
                  ),
                }
              : s
          ),
        });
      },

      deleteContentCard: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardId: string) => {
        const { sentences } = get();
        set({
          sentences: sentences.map(s =>
            s.id === sentenceId
              ? { ...s, [type]: (s[type] || []).filter((card: ContentCard) => card.id !== cardId) }
              : s
          ),
        });
      },

      reorderContentCards: (sentenceId: string, type: 'references' | 'knowledgePoints' | 'translationHistory', cardIds: string[]) => {
        const { sentences } = get();
        set({
          sentences: sentences.map(s => {
            if (s.id !== sentenceId) return s;
            const cards = s[type] || [];
            const reorderedCards = cardIds
              .map((id, index) => {
                const card = cards.find((c: ContentCard) => c.id === id);
                return card ? { ...card, order: index } : null;
              })
              .filter(Boolean) as ContentCard[];
            return { ...s, [type]: reorderedCards };
          }),
        });
      },

      deleteDialogueMessage: (sentenceId: string, messageId: string) => {
        const { sentences } = get();
        set({
          sentences: sentences.map(s =>
            s.id === sentenceId
              ? { ...s, translations: s.translations.filter(t => t.id !== messageId) }
              : s
          ),
        });
      },

      // === 偏好设置 ===
      updatePreferences: (prefs) => {
        set(state => ({
          preferences: { ...state.preferences, ...prefs },
        }));
      },

      // === 查询 ===
      getCollectionProgress: (collectionId: string) => {
        const { sentences } = get();
        const collectionSentences = sentences.filter(s => s.collectionId === collectionId);
        const translated = collectionSentences.filter(s => s.translations.length > 0).length;
        return { translated, total: collectionSentences.length };
      },

      getCompletedCollections: () => {
        const { collections, sentences } = get();
        return collections.filter(c => {
          const collectionSentences = sentences.filter(s => s.collectionId === c.id);
          if (collectionSentences.length === 0) return false;
          return collectionSentences.every(s => s.translations.length > 0);
        });
      },

      getFavoritedSentences: () => {
        const { sentences } = get();
        return sentences
          .filter(s => s.favorited)
          .sort((a, b) => {
            const dateA = a.favoritedAt ? new Date(a.favoritedAt).getTime() : 0;
            const dateB = b.favoritedAt ? new Date(b.favoritedAt).getTime() : 0;
            return dateB - dateA;
          });
      },

      getTranslationLog: () => {
        const { sentences } = get();
        return sentences
          .filter(s => s.translations.length > 0)
          .sort((a, b) => {
            const dateA = a.lastTranslatedAt ? new Date(a.lastTranslatedAt).getTime() : 0;
            const dateB = b.lastTranslatedAt ? new Date(b.lastTranslatedAt).getTime() : 0;
            return dateB - dateA;
          });
      },

      checkMilestones: () => {
        const { milestones, stats } = get();
        const completedCollections = get().getCompletedCollections();
        const newlyUnlocked: Milestone[] = [];

        const updated = milestones.map(m => {
          if (m.unlocked) return m;

          let shouldUnlock = false;
          switch (m.condition.type) {
            case 'translationCount':
              shouldUnlock = stats.totalTranslationSubmits >= m.condition.value;
              break;
            case 'sentenceCount':
              shouldUnlock = stats.totalSentencesTranslated >= m.condition.value;
              break;
            case 'favoriteCount':
              shouldUnlock = stats.totalFavorited >= m.condition.value;
              break;
            case 'collectionComplete':
              shouldUnlock = completedCollections.length >= m.condition.value;
              break;
            case 'consecutiveDays':
              shouldUnlock = stats.maxConsecutiveDays >= m.condition.value;
              break;
          }

          if (shouldUnlock) {
            const unlockedMilestone = { ...m, unlocked: true, unlockedAt: new Date() };
            newlyUnlocked.push(unlockedMilestone);
            return unlockedMilestone;
          }

          return m;
        });

        set({ milestones: updated });
        return newlyUnlocked;
      },

      // === 数据管理 ===
      exportData: () => {
        const { sentences, collections, milestones, preferences, stats } = get();
        return JSON.stringify({
          sentences,
          collections,
          milestones,
          preferences,
          stats,
          exportedAt: new Date().toISOString(),
          version: '2.0.0',
        }, null, 2);
      },

      importData: (jsonStr: string) => {
        try {
          const data = JSON.parse(jsonStr);
          if (data.sentences && data.collections) {
            set({
              sentences: data.sentences,
              collections: data.collections,
              milestones: data.milestones || defaultMilestones,
              preferences: data.preferences || get().preferences,
              stats: data.stats || get().stats,
            });
            return true;
          }
          return false;
        } catch {
          return false;
        }
      },

      resetAllData: () => {
        set({
          sentences: defaultSentences,
          collections: defaultCollections,
          milestones: defaultMilestones,
          preferences: {
            selectedCollections: defaultCollections.map(c => c.id),
            selectedTags: [],
            swapPressMode: false,
          },
          stats: {
            totalSentencesTranslated: 0,
            totalTranslationSubmits: 0,
            totalFavorited: 0,
            maxConsecutiveDays: 0,
            currentConsecutiveDays: 0,
          },
          currentSentence: null,
          isStrolling: false,
        });
      },
    }),
    {
      name: 'lingo-stroller-storage-v3',
      // 使用文件系统存储，数据保存到 app documents 目录，crash 后不会丢失
      storage: createJSONStorage(() => createFileSystemStorage()),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<LingoStore>;
        // 确保句子数据中的新字段有默认值
        const sentences = (persisted.sentences || currentState.sentences).map(s => ({
          ...s,
          references: s.references || [],
          knowledgePoints: s.knowledgePoints || [],
          translationHistory: s.translationHistory || [],
        }));
        return {
          ...currentState,
          ...persisted,
          sentences,
          // 确保 preferences 中的所有字段都有默认值
          preferences: {
            selectedCollections: persisted.preferences?.selectedCollections ?? currentState.preferences.selectedCollections,
            selectedTags: persisted.preferences?.selectedTags ?? [],
            swapPressMode: persisted.preferences?.swapPressMode ?? false,
          },
        };
      },
      // 状态变化后自动更新缓存（防抖，避免频繁写入）
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.warn('[Store] 状态恢复失败:', error);
          } else {
            console.log('[Store] 状态恢复成功');
            // 恢复后立即更新一次缓存
            updateCache().catch((e) => console.warn('[Store] 初始缓存更新失败:', e));
          }
        };
      },
    }
  )
);

// 订阅状态变化，自动更新缓存（防抖 5 秒）
let cacheUpdateTimer: ReturnType<typeof setTimeout> | null = null;
const CACHE_DEBOUNCE_MS = 5000; // 5秒防抖

useStore.subscribe((state, prevState) => {
  // 检测是否有需要缓存的数据变化
  const hasDataChange = 
    state.sentences !== prevState.sentences ||
    state.collections !== prevState.collections ||
    state.milestones !== prevState.milestones ||
    state.stats !== prevState.stats;
  
  if (hasDataChange) {
    // 清除之前的定时器
    if (cacheUpdateTimer) {
      clearTimeout(cacheUpdateTimer);
    }
    // 设置新的定时器
    cacheUpdateTimer = setTimeout(() => {
      console.log('[Store] 自动更新缓存...');
      updateCache().catch((e) => console.warn('[Store] 自动缓存更新失败:', e));
    }, CACHE_DEBOUNCE_MS);
  }
});
