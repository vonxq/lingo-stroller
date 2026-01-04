import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';

export interface SelectOption {
  id: string;
  name: string;
  description?: string;
}

export interface CommonSelectProps {
  options: SelectOption[];
  selectedIds: string[];
  onSelect: (id: string) => void;
  placeholder?: string;
  emptyText?: string;
  maxHeight?: number;
}

export const CommonSelect: React.FC<CommonSelectProps> = ({
  options,
  selectedIds,
  onSelect,
  placeholder = '搜索...',
  emptyText = '无匹配项',
  maxHeight = 200,
}) => {
  const [searchText, setSearchText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // 获取已选中的选项
  const selectedOptions = useMemo(() => {
    return options.filter(opt => selectedIds.includes(opt.id));
  }, [options, selectedIds]);

  // 模糊匹配过滤（只显示未选中的选项）
  const filteredOptions = useMemo(() => {
    if (!searchText.trim()) {
      return options.filter(opt => !selectedIds.includes(opt.id));
    }
    const lowerSearch = searchText.toLowerCase();
    return options.filter(
      opt =>
        !selectedIds.includes(opt.id) && (
        opt.name.toLowerCase().includes(lowerSearch) ||
        (opt.description && opt.description.toLowerCase().includes(lowerSearch))
        )
    );
  }, [options, searchText, selectedIds]);

  const handleSelect = useCallback(
    (id: string) => {
      onSelect(id);
      setSearchText('');
      Keyboard.dismiss();
    },
    [onSelect]
  );

  const handleRemoveSelected = useCallback(
    (id: string) => {
      onSelect(id); // 再次点击已选中的选项，移除它
    },
    [onSelect]
  );

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setTimeout(() => {
      setIsFocused(false);
    }, 150);
  }, []);

  const showDropdown = isFocused && filteredOptions.length > 0;

  const renderOption = useCallback(
    ({ item }: { item: SelectOption }) => {
      return (
        <TouchableOpacity
          style={styles.optionItem}
          onPress={() => handleSelect(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.optionContent}>
            <Text style={styles.optionName} numberOfLines={1}>
              {item.name}
            </Text>
            {item.description && (
              <Text style={styles.optionDesc} numberOfLines={1}>
                {item.description}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [handleSelect]
  );

  const renderSelectedItem = useCallback(
    (item: SelectOption) => {
      return (
        <TouchableOpacity
          key={item.id}
          style={styles.selectedItem}
          onPress={() => handleRemoveSelected(item.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.selectedItemText}>{item.name}</Text>
          <Ionicons name="close" size={14} color={Colors.text} style={styles.selectedItemIcon} />
        </TouchableOpacity>
      );
    },
    [handleRemoveSelected]
  );

  return (
    <View style={styles.container}>

      {/* 搜索输入框 */}
      <View style={[styles.inputWrapper, isFocused && styles.inputWrapperFocused]}>
        <Ionicons name="search" size={18} color={Colors.textMuted} />
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={searchText}
          onChangeText={setSearchText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={selectedIds?.length === options.length ? '已全选' : placeholder}
          placeholderTextColor={Colors.textMuted}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* 下拉选项列表 - 使用 ScrollView 替代 FlatList 避免嵌套警告 */}
      <View style={styles.dropdownContainer}>
        {showDropdown && (
          <View style={[styles.dropdown, { maxHeight }]}>
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filteredOptions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.optionItem}
                  onPress={() => handleSelect(item.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionContent}>
                    <Text style={styles.optionName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {item.description && (
                      <Text style={styles.optionDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        {isFocused && searchText.length > 0 && filteredOptions.length === 0 && (
          <View style={styles.emptyDropdown}>
            <Text style={styles.emptyText}>{
            selectedIds?.length === options.length ? '已全选' : emptyText
            }</Text>
          </View>
        )}
      </View>
      {/* 已选中的选项 - 横向滚动 */}
      {selectedOptions.length > 0 ? (
        <View style={styles.selectedContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.selectedScrollView}
            contentContainerStyle={styles.selectedContentContainer}
          >
            {selectedOptions.map(renderSelectedItem)}
          </ScrollView>
        </View>
      ) : <View style={styles.selectedContainer}>
        <Text style={styles.emptyText}>未选择默认所有</Text>
      </View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 10,
  },
  dropdownContainer: {
    position: 'relative',
    zIndex: 999999,
  },
  // 已选中选项的样式
  selectedContainer: {
    marginTop: Spacing.sm,
  },
  selectedScrollView: {
    flexGrow: 0,
  },
  selectedContentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  selectedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.primary + '40',
  },
  selectedItemText: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: '500',
  },
  selectedItemIcon: {
    marginLeft: Spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.backgroundHover,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputWrapperFocused: {
    borderColor: Colors.primary,
  },
  input: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
    paddingVertical: Spacing.xs,
    zIndex: 2,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: Spacing.xs,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  optionContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  optionName: {
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  optionDesc: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  emptyDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: Spacing.xs,
    backgroundColor: Colors.backgroundCard,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
});