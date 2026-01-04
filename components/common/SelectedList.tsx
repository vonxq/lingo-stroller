import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '@/constants/theme';

export interface SelectedItem {
  id: string;
  name: string;
}

export interface SelectedListProps {
  items: SelectedItem[];
  onRemove: (id: string) => void;
  emptyText?: string;
  horizontal?: boolean;
}

export const SelectedList: React.FC<SelectedListProps> = ({
  items,
  onRemove,
  emptyText = '未选择',
  horizontal = true,
}) => {
  const renderItem = useCallback(
    (item: SelectedItem) => (
      <TouchableOpacity
        key={item.id}
        style={styles.tag}
        onPress={() => onRemove(item.id)}
        activeOpacity={0.7}
      >
        <Text style={styles.tagText} numberOfLines={1}>
          {item.name}
        </Text>
        <Ionicons name="close" size={14} color={Colors.background} />
      </TouchableOpacity>
    ),
    [onRemove]
  );

  if (items.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  if (horizontal) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalContainer}
      >
        {items.map(renderItem)}
      </ScrollView>
    );
  }

  return (
    <View style={styles.wrapContainer}>
      {items.map(renderItem)}
    </View>
  );
};

const styles = StyleSheet.create({
  horizontalContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  wrapContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  tagText: {
    fontSize: FontSize.sm,
    color: Colors.background,
    fontWeight: '600',
    maxWidth: 120,
  },
  emptyContainer: {
    paddingVertical: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
});

