# LingoStroller 语言闲逛者

> Stroll through sentences, collect your world.  
> 漫步句子间，收集你的世界。

## 产品理念

LingoStroller 将语言学习重新定义为无压力的知识漫游。用户不是在"学习"或"练习"，而是在知识的风景中闲逛、发现、收集。

### 核心体验

- **零压力开始**: 主页只有两个数字和一个按钮
- **无限重试**: 可无限次点击"换一处风景"
- **无时间压力**: 没有计时器、截止日期
- **即时反馈**: 每次收藏都能看到数字增长
- **无惩罚设计**: 没有"错误"概念，只有"参考译文"

## 开始使用

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npx expo start
```

### 运行在设备上

- **iOS**: 按 `i` 打开 iOS 模拟器
- **Android**: 按 `a` 打开 Android 模拟器
- **Web**: 按 `w` 在浏览器中打开

## 功能特性

### MVP 第一版 ✅

- [x] 极简主页（两个数字+开始闲逛）
- [x] 闲逛界面（随机句子+翻译）
- [x] 收藏反馈（数字更新+参考译文）
- [x] 区域完成庆祝
- [x] 探索地图页面
- [x] 我的风景库（自定义区域）
- [x] 闲逛偏好设置
- [x] 成就徽章系统
- [x] 数据导入导出

### 计划中

- [ ] 句子回顾功能
- [ ] CSV批量导入
- [ ] 云同步备份
- [ ] 更多可视化图表

## 项目结构

```
lingo-stroller/
├── app/                    # 页面路由
│   ├── (tabs)/            # Tab页面
│   │   ├── index.tsx      # 首页
│   │   ├── map.tsx        # 探索地图
│   │   ├── library.tsx    # 风景库
│   │   └── settings.tsx   # 设置
│   ├── stroll.tsx         # 闲逛页面
│   └── region/[id].tsx    # 区域详情
├── constants/              # 常量
│   └── theme.ts           # 主题样式
├── store/                  # 状态管理
│   └── useStore.ts        # Zustand store
└── assets/                 # 静态资源
```

## 技术栈

- **框架**: Expo + React Native
- **路由**: Expo Router
- **状态管理**: Zustand + AsyncStorage
- **动画**: React Native Reanimated
- **手势**: React Native Gesture Handler
- **样式**: StyleSheet

## 关键文案

- "开始闲逛" 替代 "开始学习"
- "发现的句子" 替代 "待翻译句子"
- "收藏此句" 替代 "提交"
- "参考译文" 替代 "正确答案"
- "风景区域" 替代 "课程"

## License

MIT

