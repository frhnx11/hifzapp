import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BRAND } from '@/theme/brand';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

/** Dark translucent search input matching the gold tab styling. */
export function SearchBar({ value, onChangeText, placeholder = 'Search' }: SearchBarProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>⌕</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(245, 239, 224, 0.4)"
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        accessibilityLabel={placeholder}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Text style={styles.clear}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    backgroundColor: BRAND.tabFill,
  },
  icon: {
    color: BRAND.gold,
    fontSize: 20,
    lineHeight: 22,
  },
  input: {
    flex: 1,
    color: BRAND.ivory,
    fontSize: 16,
    padding: 0,
  },
  clear: {
    color: BRAND.goldSoft,
    fontSize: 16,
  },
});
