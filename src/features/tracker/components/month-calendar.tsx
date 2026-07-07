import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/theme/brand';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type MonthCalendarProps = {
  year: number;
  /** 1-based month. */
  month: number;
  /** 'YYYY-MM-DD' → ayahs completed that day. */
  counts: ReadonlyMap<string, number>;
  onPrev: () => void;
  onNext: () => void;
  /** Overridable for tests; defaults to the device's local day. */
  todayKey?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');

function defaultTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Month grid of glassy day squares showing ayahs completed per day. */
export function MonthCalendar({
  year,
  month,
  counts,
  onPrev,
  onNext,
  todayKey = defaultTodayKey(),
}: MonthCalendarProps) {
  const firstWeekday = new Date(year, month - 1, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month, 0).getDate();

  // Cells: leading blanks for alignment, then the days, padded to full weeks.
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <View>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={12}
          onPress={onPrev}
        >
          <Ionicons name="chevron-back" size={22} color={BRAND.gold} />
        </Pressable>
        <Text style={styles.title}>
          {MONTH_NAMES[month - 1]} {year}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={12}
          onPress={onNext}
        >
          <Ionicons name="chevron-forward" size={22} color={BRAND.gold} />
        </Pressable>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_INITIALS.map((initial, i) => (
          <Text key={i} style={styles.weekday}>
            {initial}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {weeks.map((week, w) => (
          <View key={w} style={styles.weekRow}>
            {week.map((day, i) => {
              if (day === null) return <View key={i} style={styles.cellEmpty} />;
              const dayKey = `${year}-${pad(month)}-${pad(day)}`;
              const count = counts.get(dayKey) ?? 0;
              const isToday = dayKey === todayKey;
              return (
                <View
                  key={i}
                  style={[styles.cell, isToday && styles.cellToday]}
                  accessibilityLabel={`${MONTH_NAMES[month - 1]} ${day}: ${count} ayahs`}
                >
                  <Text style={styles.dayNumber}>{day}</Text>
                  {count > 0 && <Text style={styles.count}>{count}</Text>}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 14,
  },
  title: {
    color: BRAND.goldSoft,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: BRAND.gold,
    opacity: 0.7,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  grid: {
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cellEmpty: {
    flex: 1,
    aspectRatio: 1,
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    backgroundColor: BRAND.tabFill,
    padding: 4,
  },
  cellToday: {
    borderColor: BRAND.gold,
    borderWidth: 1.5,
  },
  dayNumber: {
    color: BRAND.ivory,
    opacity: 0.55,
    fontSize: 10,
    fontWeight: '600',
  },
  count: {
    flex: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    color: BRAND.gold,
    fontSize: 16,
    fontWeight: '800',
  },
});
