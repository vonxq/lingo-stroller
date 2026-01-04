/**
 * 标签选择器组件
 * 支持输入搜索、创建新标签、删除已选标签
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';

interface TagSelectorProps {
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  allTags: string[];
}

export function TagSelector({
  selectedTags,
  onTagsChange,
  allTags,
}: TagSelectorProps) {
  const [inputValue, setInputValue] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // 过滤匹配的标签
  const filteredTags = useMemo(() => {
    if (!inputValue.trim()) return allTags.filter(t => !selectedTags.includes(t));
    return allTags.filter(
      t => t.toLowerCase().includes(inputValue.toLowerCase()) && !selectedTags.includes(t)
    );
  }, [inputValue, allTags, selectedTags]);

  const handleAddTag = useCallback((tag: string) => {
    if (tag.trim() && !selectedTags.includes(tag.trim())) {
      onTagsChange([...selectedTags, tag.trim()]);
    }
    setInputValue('');
    setShowDropdown(false);
  }, [selectedTags, onTagsChange]);

  const handleRemoveTag = useCallback((tag: string) => {
    onTagsChange(selectedTags.filter(t => t !== tag));
  }, [selectedTags, onTagsChange]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>标签</Text>
      
      {/* 已选标签 */}
      <View style={styles.selectedTags}>
        {selectedTags.map((tag, idx) => (
          <View key={idx} style={styles.selectedTag}>
            <Text style={styles.selectedTagText}>{tag}</Text>
            <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
              <Ionicons name="close" size={14} color={Colors.text} />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* 输入框和下拉容器 */}
      <View style={styles.inputWrapper}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputValue}
            onChangeText={(text) => {
              setInputValue(text);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => {
              // 延迟关闭，以便点击选项生效
              setTimeout(() => setShowDropdown(false), 200);
            }}
            placeholder="输入标签名..."
            placeholderTextColor={Colors.textMuted}
            onSubmitEditing={() => {
              if (inputValue.trim()) {
                handleAddTag(inputValue.trim());
              }
            }}
          />
          {inputValue.trim() && (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => handleAddTag(inputValue.trim())}
            >
              <Ionicons name="add" size={18} color={Colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* 下拉选项 - 绝对定位 */}
        {showDropdown && (filteredTags.length > 0 || inputValue.trim()) && (
          <View style={styles.dropdown}>
            <ScrollView 
              style={styles.dropdownScroll}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              {inputValue.trim() && !allTags.includes(inputValue.trim()) && (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleAddTag(inputValue.trim())}
                >
                  <Ionicons name="add" size={16} color={Colors.primary} />
                  <Text style={styles.dropdownNewText}>创建 "{inputValue}"</Text>
                </TouchableOpacity>
              )}
              {filteredTags.slice(0, 5).map((tag, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.dropdownItem}
                  onPress={() => handleAddTag(tag)}
                >
                  <Text style={styles.dropdownText}>{tag}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
    zIndex: 10,
  },
  label: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  selectedTagText: {
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  inputWrapper: {
    position: 'relative',
    zIndex: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addBtn: {
    padding: Spacing.sm,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 100,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  dropdownScroll: {
    maxHeight: 150,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dropdownText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  dropdownNewText: {
    fontSize: FontSize.md,
    color: Colors.primary,
  },
});

