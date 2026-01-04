// LingoStroller 漫游者主题色彩方案
// 星空主题 - 沉浸式夜空体验

export const Colors = {
  // 背景色 - 深邃星空
  background: '#0B0D1A',
  backgroundLight: '#0F1221',
  backgroundCard: '#141729',
  backgroundHover: '#1C2038',
  
  // 主色 - 星光蓝
  primary: '#60A5FA',
  primaryLight: '#93C5FD',
  primaryDark: '#3B82F6',
  primaryGlow: 'rgba(96, 165, 250, 0.3)',
  
  // 辅助色 - 星云紫
  accent: '#A78BFA',
  accentLight: '#C4B5FD',
  accentDark: '#8B5CF6',
  accentGlow: 'rgba(167, 139, 250, 0.3)',
  
  // 成功色 - 极光绿
  success: '#34D399',
  successLight: '#6EE7B7',
  successDark: '#10B981',
  successGlow: 'rgba(52, 211, 153, 0.4)',
  
  // 警告色 - 流星橙
  warning: '#FB923C',
  warningLight: '#FDBA74',
  warningDark: '#F97316',
  
  // 危险色 - 玫瑰红
  danger: '#FB7185',
  dangerLight: '#FDA4AF',
  dangerDark: '#F43F5E',
  
  // 文字 - 月光白
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  
  // 边框 - 星尘灰
  border: '#2D3148',
  borderLight: '#3D4260',
  
  // 星星颜色
  star: {
    white: '#FFFFFF',
    blue: '#60A5FA',
    purple: '#A78BFA',
    gold: '#FBBF24',
  },
  
  // 区域/风景专用色
  region: {
    travel: '#38BDF8',     // 旅行风景
    city: '#A78BFA',       // 城市漫步
    work: '#FB923C',       // 办公时光
    movie: '#F472B6',      // 电影时刻
    custom: '#34D399',     // 自定义区域
  },
  
  // 状态色
  status: {
    collected: '#60A5FA',   // 已收藏
    exploring: '#FBBF24',   // 探索中
    unexplored: '#64748B',  // 未探索
    complete: '#34D399',    // 完整探索
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

// 轻松阅读，信息适度
export const FontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 26,
  xxl: 36,
  xxxl: 48,
  strollCount: 72,    // 闲逛次数
  statLarge: 56,      // 大统计数字
} as const;

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
} as const;

// 动效配置 - 轻松缓和
export const Animation = {
  fast: 150,
  normal: 300,
  slow: 500,
  celebration: 1200,
  pageTransition: 400,
} as const;

