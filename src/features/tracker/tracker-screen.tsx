import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/app-background';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BRAND } from '@/theme/brand';

import { MonthCalendar } from './components/month-calendar';
import { useDailyCounts } from './tracker-data';

/** Tracker: a month calendar of ayahs completed per day, across all lessons. */
export function TrackerScreen() {
  const insets = useSafeAreaInsets();
  const [{ year, month }, setYearMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });
  const counts = useDailyCounts(year, month);

  const goMonth = (delta: number) => {
    setYearMonth(({ year: y, month: m }) => {
      const next = m + delta;
      if (next < 1) return { year: y - 1, month: 12 };
      if (next > 12) return { year: y + 1, month: 1 };
      return { year: y, month: next };
    });
  };

  return (
    <AppBackground scrimColors={BRAND.scrim}>
      <StatusBar style="light" />
      <ScreenHeader title="Tracker" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 72 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.panel}>
          <MonthCalendar
            year={year}
            month={month}
            counts={counts}
            onPrev={() => goMonth(-1)}
            onNext={() => goMonth(1)}
          />
        </View>
      </ScrollView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 24,
    // Center the calendar vertically in the available space (still scrolls on
    // very small screens thanks to flexGrow); extra bottom padding biases it
    // slightly upward to optically balance the header.
    flexGrow: 1,
    justifyContent: 'center',
  },
  panel: {
    // Glassy backdrop so the month title and weekday labels read clearly
    // over the background photo.
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    padding: 16,
  },
});
