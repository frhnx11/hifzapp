/* eslint-disable react-hooks/immutability -- Reanimated SharedValue writes (`.value = …`) in
   event handlers/effects are the library's intended API, not React state mutation. */
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND } from '@/theme/brand';

import { CoachButton } from './coach-button';
import type { DrillStatus } from './use-listen-drill';

/** Controls for the listen drill — only meaningful on `listen` slides. */
export type DrillControls = {
  count: number;
  status: DrillStatus;
  onToggle: () => void;
  onRestart: () => void;
};

/** A slide with its template variables already resolved for display. */
export type CoachSlide = {
  kind: 'listen' | 'read';
  title: string;
  instruction: string;
  /** Listen slides: how many listens complete the drill. */
  reps?: number | undefined;
};

type LessonCoachProps = {
  slide: CoachSlide;
  /** Step position within the per-ayah cycle (0-based). */
  slideIndex: number;
  slideCount: number;
  /** Which screen edge the panel pins to. Top when the active ayah is low on
   * the page (so the panel never covers it). Defaults to bottom. */
  anchor?: 'top' | 'bottom' | undefined;
  /** Which chapter the lesson is in, e.g. "Chapter 1" (top-left of the panel). */
  chapterLabel?: string | undefined;
  /** Which ayah this cycle is on, e.g. "Ayah 2:5". */
  ayahLabel?: string | undefined;
  drill?: DrillControls | undefined;
  /** Absent on the very first step — the back button is hidden. */
  onBack?: (() => void) | undefined;
  /** Absent at the end of the mushaf — the next button is disabled. */
  onSkip?: (() => void) | undefined;
};

/** Height of the slim header strip that stays visible when collapsed. */
const HEADER_HEIGHT = 56;

/** Approx height of the reader's top bar (back + page number) below the status
 * bar. A top-anchored panel collapses to just under it, so its handle stays
 * visible instead of hiding behind the page number. */
const TOP_BAR_HEIGHT = 52;

/** Smooth, non-bouncy open/close. */
const SLIDE_TIMING = { duration: 260 };

const noop = () => {};

/**
 * The workout-style coach panel pinned over the bottom of the mushaf. Shows the
 * current slide's instruction and controls (per slide kind), and collapses
 * (chevron / drag) down to a slim header so the page stays readable.
 */
export function LessonCoach({
  slide,
  slideIndex,
  slideCount,
  anchor = 'bottom',
  chapterLabel,
  ayahLabel,
  drill,
  onBack,
  onSkip,
}: LessonCoachProps) {
  const insets = useSafeAreaInsets();
  const [collapsed, setCollapsed] = useState(false);

  const isTop = anchor === 'top';
  // Collapse direction: bottom panel slides down (+), top panel slides up (−).
  const dir = isTop ? -1 : 1;
  const edgeInset = isTop ? insets.top : insets.bottom;

  const translateY = useSharedValue(0);
  const startY = useSharedValue(0);
  /** How far the panel slides toward its edge when collapsed (magnitude). */
  const collapsedOffset = useSharedValue(0);

  useEffect(() => {
    translateY.value = withTiming(collapsed ? dir * collapsedOffset.value : 0, SLIDE_TIMING);
  }, [collapsed, dir, translateY, collapsedOffset]);

  const pan = Gesture.Pan()
    .onStart(() => {
      startY.value = translateY.value;
    })
    .onUpdate((event) => {
      const next = startY.value + event.translationY;
      const lo = dir === 1 ? 0 : -collapsedOffset.value;
      const hi = dir === 1 ? collapsedOffset.value : 0;
      translateY.value = Math.min(Math.max(next, lo), hi);
    })
    .onEnd((event) => {
      const towardCollapse = dir === 1 ? event.velocityY > 500 : event.velocityY < -500;
      const towardExpand = dir === 1 ? event.velocityY < -500 : event.velocityY > 500;
      const pastHalfway =
        dir === 1
          ? translateY.value > collapsedOffset.value / 2
          : translateY.value < -collapsedOffset.value / 2;
      const shouldCollapse = towardCollapse || (!towardExpand && pastHalfway);
      translateY.value = withTiming(shouldCollapse ? dir * collapsedOffset.value : 0, SLIDE_TIMING);
      runOnJS(setCollapsed)(shouldCollapse);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Show the rep currently in progress (1-based): 1/5 during the first listen,
  // flipping the moment the next rep starts, and 5/5 through the entire last
  // rep (drill.count itself counts *completed* reps).
  const reps = slide.reps ?? 1;
  const displayCount = drill?.status === 'done' ? reps : Math.min((drill?.count ?? 0) + 1, reps);

  const counterBump = useSharedValue(1);
  useEffect(() => {
    if (displayCount > 1) {
      counterBump.value = 1.3;
      counterBump.value = withSpring(1, { damping: 10, stiffness: 200 });
    }
  }, [displayCount, counterBump]);
  const counterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterBump.value }],
  }));

  const isListen = slide.kind === 'listen';
  const playIcon: keyof typeof Ionicons.glyphMap = drill?.status === 'playing' ? 'pause' : 'play';

  // Chevron points toward the collapse direction (toward the anchored edge).
  const chevronName: keyof typeof Ionicons.glyphMap = isTop
    ? collapsed
      ? 'chevron-down'
      : 'chevron-up'
    : collapsed
      ? 'chevron-up'
      : 'chevron-down';

  const header = (
    // Slim header — the only part visible while collapsed.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={collapsed ? 'Show coach' : 'Coach header'}
      onPress={() => collapsed && setCollapsed(false)}
      style={styles.header}
    >
      <View style={styles.grabber} />
      <View style={styles.headerRow}>
        <Text style={styles.chapterLabel} numberOfLines={1}>
          {chapterLabel ?? ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Expand coach' : 'Hide coach'}
          hitSlop={12}
          onPress={() => setCollapsed(!collapsed)}
        >
          <Ionicons name={chevronName} size={22} color={BRAND.gold} />
        </Pressable>
      </View>
    </Pressable>
  );

  const body = (
    <View
      style={[
        styles.body,
        isTop
          ? { paddingTop: insets.top + 64, paddingBottom: 16 }
          : { paddingBottom: insets.bottom + 16 },
      ]}
    >
      <Text style={styles.overline}>
        {ayahLabel ? `${ayahLabel} · ` : ''}Step {slideIndex + 1} of {slideCount}
      </Text>
      <Text style={styles.title}>{slide.title}</Text>
      <Text style={styles.instruction}>{slide.instruction}</Text>

      {isListen && drill && (
        <Animated.View style={[styles.counterRow, counterStyle]}>
          <Text style={styles.counterCurrent}>{displayCount}</Text>
          <Text style={styles.counterTotal}>/{slide.reps}</Text>
        </Animated.View>
      )}

      {isListen && drill ? (
        <View style={styles.buttons}>
          {onBack && <CoachButton icon="play-skip-back" label="Previous slide" onPress={onBack} />}
          <CoachButton icon="refresh" label="Replay slide" onPress={drill.onRestart} />
          <CoachButton
            icon={playIcon}
            label={drill.status === 'playing' ? 'Pause' : 'Play'}
            onPress={drill.onToggle}
            variant="primary"
          />
          <CoachButton
            icon="play-skip-forward"
            label="Next slide"
            onPress={onSkip ?? noop}
            disabled={!onSkip}
          />
        </View>
      ) : (
        <View style={[styles.buttons, styles.buttonsSpaced]}>
          {onBack && <CoachButton icon="play-skip-back" label="Previous slide" onPress={onBack} />}
          <CoachButton
            icon="arrow-forward"
            label="Next slide"
            onPress={onSkip ?? noop}
            disabled={!onSkip}
            variant="primary"
          />
        </View>
      )}
    </View>
  );

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.panel, isTop ? styles.panelTop : styles.panelBottom, animatedStyle]}
        onLayout={(event) => {
          // Top-anchored: stop short of the top bar so the collapsed handle
          // peeks out just below the page number instead of behind it.
          const offset = Math.max(
            0,
            event.nativeEvent.layout.height -
              HEADER_HEIGHT -
              edgeInset -
              (isTop ? TOP_BAR_HEIGHT : 0),
          );
          collapsedOffset.value = offset;
          if (collapsed) translateY.value = dir * offset;
        }}
      >
        {isTop ? (
          <>
            {body}
            {header}
          </>
        ) : (
          <>
            {header}
            {body}
          </>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    backgroundColor: 'rgba(10, 10, 12, 0.94)',
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
  },
  panelBottom: {
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomWidth: 0,
  },
  panelTop: {
    top: 0,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderTopWidth: 0,
  },
  header: {
    height: HEADER_HEIGHT,
    paddingTop: 8,
    paddingHorizontal: 20,
  },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: BRAND.goldHairline,
  },
  headerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chapterLabel: {
    flexShrink: 1,
    color: BRAND.goldSoft,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  body: {
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 6,
  },
  overline: {
    color: BRAND.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
    opacity: 0.85,
  },
  title: {
    color: BRAND.ivory,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  instruction: {
    color: BRAND.ivory,
    opacity: 0.75,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 10,
    marginBottom: 14,
  },
  counterCurrent: {
    color: BRAND.gold,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
  },
  counterTotal: {
    color: BRAND.goldSoft,
    opacity: 0.7,
    fontSize: 26,
    fontWeight: '700',
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginBottom: 4,
  },
  buttonsSpaced: {
    marginTop: 16,
    gap: 24,
  },
});
