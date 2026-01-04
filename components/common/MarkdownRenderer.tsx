import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Colors, FontSize, Spacing, BorderRadius } from '@/constants/theme';
import { ImageViewer } from './ImageViewer';

interface MarkdownRendererProps {
  content: string;
  images?: string[];
  /** 文字是否可选择 */
  selectable?: boolean;
  /** 紧凑模式：减少间距 */
  compact?: boolean;
}

interface ParsedBlock {
  type: 'heading1' | 'heading2' | 'heading3' | 'paragraph' | 'bold' | 'italic' | 'code' | 'codeBlock' | 'list' | 'quote' | 'hr';
  content: string;
  items?: string[];
}

export function MarkdownRenderer({ 
  content, 
  images, 
  selectable = true,
  compact = false,
}: MarkdownRendererProps) {
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);
  // 简单的markdown解析
  const parsedBlocks = useMemo(() => {
    const lines = content.split('\n');
    const blocks: ParsedBlock[] = [];
    let inCodeBlock = false;
    let codeBlockContent = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // 代码块
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          blocks.push({ type: 'codeBlock', content: codeBlockContent.trim() });
          codeBlockContent = '';
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockContent += line + '\n';
        continue;
      }

      // 空行
      if (!line.trim()) continue;

      // 标题
      if (line.startsWith('### ')) {
        blocks.push({ type: 'heading3', content: line.slice(4) });
      } else if (line.startsWith('## ')) {
        blocks.push({ type: 'heading2', content: line.slice(3) });
      } else if (line.startsWith('# ')) {
        blocks.push({ type: 'heading1', content: line.slice(2) });
      }
      // 分割线
      else if (line.match(/^[-*_]{3,}$/)) {
        blocks.push({ type: 'hr', content: '' });
      }
      // 引用
      else if (line.startsWith('> ')) {
        blocks.push({ type: 'quote', content: line.slice(2) });
      }
      // 列表
      else if (line.match(/^[-*+]\s/) || line.match(/^\d+\.\s/)) {
        const listContent = line.replace(/^[-*+]\s/, '').replace(/^\d+\.\s/, '');
        blocks.push({ type: 'list', content: listContent });
      }
      // 普通段落
      else {
        blocks.push({ type: 'paragraph', content: line });
      }
    }

    return blocks;
  }, [content]);

  // 渲染行内样式（粗体、斜体、行内代码）
  const renderInlineStyles = (text: string) => {
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let key = 0;

    while (remaining.length > 0) {
      // 行内代码 `code`
      const codeMatch = remaining.match(/^`([^`]+)`/);
      if (codeMatch) {
        parts.push(
          <Text key={key++} style={styles.inlineCode}>{codeMatch[1]}</Text>
        );
        remaining = remaining.slice(codeMatch[0].length);
        continue;
      }

      // 粗体 **bold** 或 __bold__
      const boldMatch = remaining.match(/^(\*\*|__)([^*_]+)\1/);
      if (boldMatch) {
        parts.push(
          <Text key={key++} style={styles.bold}>{boldMatch[2]}</Text>
        );
        remaining = remaining.slice(boldMatch[0].length);
        continue;
      }

      // 斜体 *italic* 或 _italic_
      const italicMatch = remaining.match(/^([*_])([^*_]+)\1/);
      if (italicMatch) {
        parts.push(
          <Text key={key++} style={styles.italic}>{italicMatch[2]}</Text>
        );
        remaining = remaining.slice(italicMatch[0].length);
        continue;
      }

      // 普通文本（找到下一个特殊字符或到末尾）
      const nextSpecial = remaining.search(/[`*_]/);
      if (nextSpecial === -1) {
        parts.push(<Text key={key++}>{remaining}</Text>);
        break;
      } else if (nextSpecial === 0) {
        // 不是格式化标记，作为普通字符处理
        parts.push(<Text key={key++}>{remaining[0]}</Text>);
        remaining = remaining.slice(1);
      } else {
        parts.push(<Text key={key++}>{remaining.slice(0, nextSpecial)}</Text>);
        remaining = remaining.slice(nextSpecial);
      }
    }

    return parts;
  };

  // 紧凑模式的样式覆盖
  const compactStyles = compact ? {
    heading1: { marginBottom: Spacing.xs, marginTop: Spacing.xs },
    heading2: { marginBottom: Spacing.xs, marginTop: Spacing.xs },
    heading3: { marginBottom: 2, marginTop: 2 },
    paragraph: { marginBottom: Spacing.xs, lineHeight: FontSize.md * 1.4 },
    codeBlock: { marginBottom: Spacing.xs, padding: Spacing.sm },
    listItem: { marginBottom: 2 },
    quote: { marginVertical: Spacing.xs, paddingVertical: Spacing.xs },
    hr: { marginVertical: Spacing.xs },
  } : {};

  const handleViewImage = (images: string[], index: number) => {
    setViewerImages(images);
    setViewerInitialIndex(index);
    setShowImageViewer(true);
  };
  
  return (
    <View style={styles.container}>
      <ImageViewer
        visible={showImageViewer}
        images={viewerImages}
        initialIndex={viewerInitialIndex}
        onClose={() => setShowImageViewer(false)}
      />
      {parsedBlocks.map((block, index) => {
        switch (block.type) {
          case 'heading1':
            return (
              <Text key={index} style={[styles.heading1, compactStyles.heading1]} selectable={selectable}>
                {renderInlineStyles(block.content)}
              </Text>
            );
          case 'heading2':
            return (
              <Text key={index} style={[styles.heading2, compactStyles.heading2]} selectable={selectable}>
                {renderInlineStyles(block.content)}
              </Text>
            );
          case 'heading3':
            return (
              <Text key={index} style={[styles.heading3, compactStyles.heading3]} selectable={selectable}>
                {renderInlineStyles(block.content)}
              </Text>
            );
          case 'paragraph':
            return (
              <Text key={index} style={[styles.paragraph, compactStyles.paragraph]} selectable={selectable}>
                {renderInlineStyles(block.content)}
              </Text>
            );
          case 'codeBlock':
            return (
              <View key={index} style={[styles.codeBlock, compactStyles.codeBlock]}>
                <Text style={styles.codeBlockText} selectable={selectable}>
                  {block.content}
                </Text>
              </View>
            );
          case 'list':
            return (
              <View key={index} style={[styles.listItem, compactStyles.listItem]}>
                <Text style={styles.listBullet}>•</Text>
                <Text style={styles.listText} selectable={selectable}>
                  {renderInlineStyles(block.content)}
                </Text>
              </View>
            );
          case 'quote':
            return (
              <View key={index} style={[styles.quote, compactStyles.quote]}>
                <Text style={styles.quoteText} selectable={selectable}>
                  {renderInlineStyles(block.content)}
                </Text>
              </View>
            );
          case 'hr':
            return <View key={index} style={[styles.hr, compactStyles.hr]} />;
          default:
            return null;
        }
      })}

      {/* 图片展示 */}
      {images && images.length > 0 && (
        <View style={styles.imagesContainer}>
          {images.map((img, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => handleViewImage?.(images, idx)}
              activeOpacity={0.9}
            >
              <Image source={{ uri: img }} style={styles.image} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexShrink: 0,
  },
  heading1: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  heading2: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  heading3: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.xs,
    marginTop: Spacing.xs,
  },
  paragraph: {
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: FontSize.md * 1.6,
    marginBottom: Spacing.sm,
  },
  bold: {
    fontWeight: '700',
  },
  italic: {
    fontStyle: 'italic',
  },
  inlineCode: {
    fontFamily: 'monospace',
    backgroundColor: Colors.backgroundHover,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
  codeBlock: {
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  codeBlockText: {
    fontFamily: 'monospace',
    fontSize: FontSize.sm,
    color: Colors.text,
    lineHeight: FontSize.sm * 1.5,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: Spacing.xs,
    paddingLeft: Spacing.sm,
  },
  listBullet: {
    fontSize: FontSize.md,
    color: Colors.primary,
    marginRight: Spacing.sm,
  },
  listText: {
    flexShrink: 1,
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: FontSize.md * 1.5,
  },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    paddingLeft: Spacing.md,
    marginVertical: Spacing.sm,
    backgroundColor: Colors.backgroundHover,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  quoteText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: FontSize.md * 1.5,
  },
  hr: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.sm,
  },
});

export default MarkdownRenderer;

