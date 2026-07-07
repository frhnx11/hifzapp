import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  type GestureResponderEvent,
  type ListRenderItemInfo,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { computeChapters } from '@/features/lessons/coach/chapters';
import { LessonCoach } from '@/features/lessons/coach/lesson-coach';
import {
  chapterCompletionStages,
  type ChapterMeta,
  stagesFor,
} from '@/features/lessons/coach/program';
import { slideContent } from '@/features/lessons/coach/slides';
import { useListenDrill } from '@/features/lessons/coach/use-listen-drill';
import { nextJuzStartKey } from '@/features/lessons/lesson-totals';
import { useRepSettings } from '@/features/settings/settings-data';
import { getLesson, updateLessonProgress } from '@/services/lessons-db';
import { BRAND } from '@/theme/brand';

import { segmentAudioWindow } from './audio';
import {
  type AyahBounds,
  nextAyah,
  pageAyahs,
  REFERENCE_HEIGHT,
  REFERENCE_WIDTH,
  segmentCount,
} from './ayah-data';
import { AyahHighlightOverlay } from './components/ayah-highlight-overlay';
import { AyahPlayerBar } from './components/ayah-player-bar';
import { MushafPage } from './components/mushaf-page';
import { clampPage, TOTAL_PAGES } from './constants';
import { computeImageLayout, hitTestAyah, lineBoxToScreen } from './geometry';
import { useAyahAudio } from './use-ayah-audio';

type ReaderScreenProps = {
  initialPage: number;
  /** When set, the reader is in lesson mode and shows the coach panel. */
  lessonId?: string | undefined;
};

type Selection = {
  page: number;
  ayah: AyahBounds;
};

/** Who started the playback currently in the player. */
type PlaybackOwner = 'manual' | 'drill';

// Pages laid out right-to-left: rightmost item is page 1, so swiping right (toward
// lower index) advances the page — like turning a real mushaf. Keeping the list
// un-inverted (just reversed data) means tap coordinates need no mirroring.
const DATA: readonly number[] = Array.from({ length: TOTAL_PAGES }, (_, i) => TOTAL_PAGES - i);
const indexForPage = (page: number) => TOTAL_PAGES - page;
const pageForIndex = (index: number) => TOTAL_PAGES - index;

export function ReaderScreen({ initialPage, lessonId }: ReaderScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<number>>(null);

  const startPage = clampPage(initialPage);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [selection, setSelection] = useState<Selection | null>(null);

  const audio = useAyahAudio();

  // ---- Lesson mode ----------------------------------------------------------

  const lesson = useMemo(() => (lessonId ? getLesson(lessonId) : null), [lessonId]);

  /** The ayah slide 1 drills: surah lessons → its first ayah; juz lessons → the
   * first ayah on the juz's start page. */
  const targetAyah = useMemo(() => {
    if (!lesson) return null;
    const ayahs = pageAyahs(lesson.startPage);
    if (lesson.type === 'surah') {
      return ayahs.find((a) => a.sura === lesson.number && a.ayah === 1) ?? ayahs[0] ?? null;
    }
    return ayahs[0] ?? null;
  }, [lesson]);

  const playbackOwner = useRef<PlaybackOwner>('manual');
  const ownsPlayback = useCallback(() => playbackOwner.current === 'drill', []);

  const goToPage = useCallback((page: number) => {
    listRef.current?.scrollToIndex({ index: indexForPage(page), animated: true });
  }, []);

  /** The lesson's ayahs, precomputed as line-based chapters (3-line windows,
   * hard-cut at page and surah ends; see coach/chapters.ts). */
  const chapters = useMemo(
    () =>
      lesson && targetAyah
        ? computeChapters(
            lesson.startPage,
            targetAyah.sura,
            targetAyah.ayah,
            Number.MAX_SAFE_INTEGER,
            {
              // Surah lessons end at the surah's last ayah; juz lessons end at
              // the juz's last ayah (i.e. just before the next juz's first).
              stopSura: lesson.type === 'surah' ? lesson.number : undefined,
              stopBeforeKey: lesson.type === 'juz' ? nextJuzStartKey(lesson.number) : undefined,
            },
          )
        : [],
    [lesson, targetAyah],
  );
  const flatAyahs = useMemo(() => chapters.flat(), [chapters]);

  /** Each chapter's position span + page (chapters never cross pages). */
  const chapterMeta = useMemo<ChapterMeta[]>(() => {
    const meta: ChapterMeta[] = [];
    let pos = 1;
    for (const chapter of chapters) {
      meta.push({ startPos: pos, endPos: pos + chapter.length - 1, page: chapter[0]!.page });
      pos += chapter.length;
    }
    return meta;
  }, [chapters]);

  const chapterIndexOf = useCallback(
    (pos: number) => chapterMeta.findIndex((m) => pos >= m.startPos && pos <= m.endPos),
    [chapterMeta],
  );

  // User-configurable listen repetitions — stage lists below pick changes up
  // instantly (stage count/order never changes, only rep targets).
  const repSettings = useRepSettings();

  /** Stage list for a position: the ayah's own stages, plus — on a chapter's
   * last ayah — the chapter's join ladder / page bridge. */
  const stagesAt = useCallback(
    (pos: number) => {
      const idx = chapterIndexOf(pos);
      const meta = chapterMeta[idx];
      if (!meta) return [];
      const entry = flatAyahs[pos - 1];
      const own = stagesFor(pos, meta.startPos, repSettings, entry ? segmentCount(entry.ayah) : 1);
      return pos === meta.endPos
        ? [...own, ...chapterCompletionStages(idx, chapterMeta, repSettings)]
        : own;
    },
    [chapterIndexOf, chapterMeta, repSettings, flatAyahs],
  );

  /** Lesson progress: 1-based position + stage index, restored from the saved
   * lesson (clamped in case the underlying data shifted between versions). */
  const [lessonProgress, setLessonProgress] = useState(() => {
    const maxPosition = Math.max(flatAyahs.length, 1);
    const position = Math.min(Math.max(lesson?.progressPosition ?? 1, 1), maxPosition);
    const stageCount = stagesAt(position).length;
    const stage = Math.min(Math.max(lesson?.progressStage ?? 0, 0), Math.max(stageCount - 1, 0));
    return { position, stage };
  });
  const { position, stage: stageIndex } = lessonProgress;
  const chapterIndex = chapterIndexOf(position);

  const stages = useMemo(() => stagesAt(position), [stagesAt, position]);
  const stage = stages[stageIndex] ?? null;

  /** The ayahs covered by the current stage's range. */
  const rangeItems = useMemo(
    () => (stage ? flatAyahs.slice(stage.from - 1, stage.to) : []),
    [flatAyahs, stage],
  );

  /** Where the reader should open: the resumed stage's range start in lesson
   * mode, else the requested page. Captured once for the list's initial index. */
  const resumePage = rangeItems[0]?.page ?? startPage;
  const [initialListPage] = useState(resumePage);
  const [currentPage, setCurrentPage] = useState(resumePage);

  const playAt = useCallback(
    (index: number) => {
      const item = rangeItems[index];
      if (!item) return;
      playbackOwner.current = 'drill';
      goToPage(item.page);
      // Segment stages play only that part's window of the ayah's audio.
      const window = stage?.segment
        ? segmentAudioWindow(item.ayah.sura, item.ayah.ayah, stage.segment.from, stage.segment.to)
        : null;
      audio.play(item.ayah.sura, item.ayah.ayah, window);
    },
    [rangeItems, goToPage, audio, stage],
  );

  const drill = useListenDrill({
    reps: stage?.kind === 'listen' ? (stage.reps ?? repSettings.listen) : 1,
    sequenceLength: Math.max(rangeItems.length, 1),
    didJustFinish: audio.didJustFinish,
    ownsPlayback,
    playAt,
    pauseAudio: audio.pause,
    resumeAudio: audio.resume,
  });

  const drillRef = useRef(drill);
  useEffect(() => {
    drillRef.current = drill;
  }, [drill]);

  /** Move to another stage/ayah: stop any playback, start the drill fresh, and
   * bring the stage's range into view (highlight + page flip when needed). */
  const transitionTo = useCallback(
    (nextPosition: number, nextStage: number) => {
      audio.pause();
      drillRef.current.reset();
      setSelection(null);
      const target = stagesAt(nextPosition)[nextStage];
      const first = target ? flatAyahs[target.from - 1] : flatAyahs[nextPosition - 1];
      if (first) goToPage(first.page);
      setLessonProgress({ position: nextPosition, stage: nextStage });
      // Persist the place so back/app-close resumes on this exact slide.
      if (lesson) updateLessonProgress(lesson.id, nextPosition, nextStage);
    },
    [audio, goToPage, stagesAt, flatAyahs, lesson],
  );

  const goNext = useCallback(() => {
    if (stageIndex < stages.length - 1) {
      transitionTo(position, stageIndex + 1);
      return;
    }
    if (position < flatAyahs.length) {
      transitionTo(position + 1, 0);
    }
  }, [position, stageIndex, stages.length, flatAyahs.length, transitionTo]);

  const goBack = useCallback(() => {
    if (stageIndex > 0) {
      transitionTo(position, stageIndex - 1);
      return;
    }
    if (position > 1) {
      transitionTo(position - 1, stagesAt(position - 1).length - 1);
    }
  }, [position, stageIndex, transitionTo, stagesAt]);

  const canGoBack = stageIndex > 0 || position > 1;
  const canGoNext = stageIndex < stages.length - 1 || position < flatAyahs.length;

  /** "Ayah 36:1" / "Ayahs 36:1–5" (sura-qualified on both ends across suras). */
  const rangeLabel = useMemo(() => {
    const first = rangeItems[0]?.ayah;
    const last = rangeItems[rangeItems.length - 1]?.ayah;
    if (!first || !last) return null;
    if (first === last) return `${first.sura}:${first.ayah}`;
    return first.sura === last.sura
      ? `${first.sura}:${first.ayah}–${last.ayah}`
      : `${first.sura}:${first.ayah}–${last.sura}:${last.ayah}`;
  }, [rangeItems]);

  /** Coach overline label — kept to just the ayah reference; every segment/
   * merge stage is its own "Step", and the instruction text explains it. */
  const coachAyahLabel = useMemo(() => {
    if (!rangeLabel) return undefined;
    return rangeItems.length > 1 ? `Ayahs ${rangeLabel}` : `Ayah ${rangeLabel}`;
  }, [rangeLabel, rangeItems.length]);

  // ---- Shared page/audio behaviour -------------------------------------------

  const layout = useMemo(
    () => computeImageLayout(width, height, REFERENCE_WIDTH, REFERENCE_HEIGHT),
    [width, height],
  );

  const selectAndPlay = useCallback(
    (page: number, ayah: AyahBounds) => {
      playbackOwner.current = 'manual';
      drill.interrupt();
      setSelection({ page, ayah });
      audio.play(ayah.sura, ayah.ayah);
    },
    [audio, drill],
  );

  // Advance to the next ayah in reading order (flipping the page when needed).
  const selectionRef = useRef<Selection | null>(null);
  useEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  const advance = useCallback(() => {
    const current = selectionRef.current;
    if (!current) return;
    const next = nextAyah(current.page, current.ayah.sura, current.ayah.ayah);
    if (!next) return;
    playbackOwner.current = 'manual';
    if (next.page !== current.page) goToPage(next.page);
    setSelection({ page: next.page, ayah: next.ayah });
    audio.play(next.ayah.sura, next.ayah.ayah);
  }, [audio, goToPage]);

  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  // Auto-advance when a manually played ayah finishes. Drill-owned playback is
  // handled by the drill itself (it repeats the same ayah instead of advancing).
  useEffect(() => {
    if (audio.didJustFinish && playbackOwner.current !== 'drill') advanceRef.current();
  }, [audio.didJustFinish]);

  const handlePagePress = useCallback(
    (page: number, event: GestureResponderEvent) => {
      const { locationX, locationY } = event.nativeEvent;
      const hit = hitTestAyah(pageAyahs(page), locationX, locationY, layout);
      // In a lesson, taps never change the slide — only the nav buttons do; any
      // tap just toggles the chrome. Free reading still plays the tapped ayah.
      if (!hit || lesson) {
        setChromeVisible((v) => !v);
        return;
      }
      selectAndPlay(page, hit);
    },
    [layout, selectAndPlay, lesson],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<number>) => (
      <Pressable onPress={(event) => handlePagePress(item, event)} style={{ width, height }}>
        <MushafPage page={item} width={width} height={height} />
      </Pressable>
    ),
    [handlePagePress, width, height],
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<number> | null | undefined, index: number) => ({
      length: width,
      offset: width * index,
      index,
    }),
    [width],
  );

  const onViewableItemsChanged = useCallback((info: { viewableItems: ViewToken[] }) => {
    const index = info.viewableItems[0]?.index;
    if (index != null) setCurrentPage(pageForIndex(index));
  }, []);

  const togglePlay = useCallback(() => {
    if (audio.playing) audio.pause();
    else audio.resume();
  }, [audio]);

  const closeSelection = useCallback(() => {
    audio.pause();
    setSelection(null);
  }, [audio]);

  const lessonMode = Boolean(lesson && targetAyah);

  /** What to highlight on the visible page: a manual tap wins; otherwise the
   * current lesson stage's range — narrowed to just the active segment's
   * boxes on segment stages. */
  const highlightedAyahs = useMemo(() => {
    if (selection) return selection.page === currentPage ? [selection.ayah] : [];
    const seg = stage?.segment;
    return rangeItems
      .filter((item) => item.page === currentPage)
      .map((item) => {
        if (!seg || !item.ayah.segments) return item.ayah;
        const lines = item.ayah.segments
          .slice(seg.from - 1, seg.to)
          .flatMap((segment) => segment.lines);
        return { ...item.ayah, lines };
      });
  }, [selection, currentPage, rangeItems, stage]);

  /** Keep the coach at the bottom for the first 10 of the mushaf's 15 lines
   * (no overlap there); only snap it to the top once the highlight reaches into
   * the last 5 lines, where the bottom panel would cover it. */
  const coachAnchor: 'top' | 'bottom' = useMemo(() => {
    if (highlightedAyahs.length === 0 || layout.scale === 0) return 'bottom';
    let maxBottom = -Infinity;
    for (const ayah of highlightedAyahs) {
      for (const box of ayah.lines) {
        const rect = lineBoxToScreen(box, layout);
        maxBottom = Math.max(maxBottom, rect.top + rect.height);
      }
    }
    // Boundary between line 10 and line 11 of the 15-line page.
    const lastFiveBoundary = layout.offsetY + (layout.renderedHeight * 10) / 15;
    return maxBottom > lastFiveBoundary ? 'top' : 'bottom';
  }, [highlightedAyahs, layout]);

  return (
    <View style={styles.root}>
      <StatusBar hidden />

      <FlatList
        ref={listRef}
        data={DATA}
        keyExtractor={(page) => String(page)}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        initialScrollIndex={indexForPage(initialListPage)}
        onScrollToIndexFailed={() => {}}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews
      />

      {highlightedAyahs.length > 0 && (
        <AyahHighlightOverlay ayahs={highlightedAyahs} layout={layout} />
      )}

      {chromeVisible && (
        <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.side}
          >
            <Text style={styles.backChevron}>‹</Text>
          </Pressable>
          <Text style={styles.pageIndicator}>
            {currentPage} / {TOTAL_PAGES}
          </Text>
          <View style={styles.side} />
        </View>
      )}

      {/* In lesson mode the coach panel is the audio controller; the ad-hoc
          player bar is reserved for free reading. */}
      {!lessonMode && selection && (
        <AyahPlayerBar
          sura={selection.ayah.sura}
          ayah={selection.ayah.ayah}
          playing={audio.playing}
          onToggle={togglePlay}
          onNext={advance}
          onClose={closeSelection}
        />
      )}

      {lessonMode && stage && rangeLabel && (
        <LessonCoach
          slide={{ kind: stage.kind, ...slideContent(stage, rangeLabel), reps: stage.reps }}
          slideIndex={stageIndex}
          slideCount={stages.length}
          anchor={coachAnchor}
          chapterLabel={`CH${chapterIndex + 1}`}
          ayahLabel={coachAyahLabel}
          drill={{
            count: drill.count,
            status: drill.status,
            onToggle: drill.toggle,
            onRestart: drill.restart,
          }}
          onBack={canGoBack ? goBack : undefined}
          onSkip={canGoNext ? goNext : undefined}
        />
      )}

      {/* Recitation audio needs the network; if it fails to load, stop and ask
          the user to reconnect rather than letting the drill hang silently. */}
      <Modal
        visible={audio.error}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={audio.retry}
      >
        <View style={styles.audioErrorScrim}>
          <View style={styles.audioErrorCard}>
            <Text style={styles.audioErrorTitle}>No internet connection</Text>
            <Text style={styles.audioErrorMessage}>
              Turn on your internet to play the recitation, then try again.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry"
              onPress={audio.retry}
              style={({ pressed }) => [
                styles.audioErrorButton,
                pressed && styles.audioErrorButtonPressed,
              ]}
            >
              <Text style={styles.audioErrorButtonText}>Retry</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
    // Same color as the coach panel so, when the panel snaps to the top, the
    // bar blends into it seamlessly instead of showing as a darker band.
    backgroundColor: 'rgba(10, 10, 12, 0.94)',
    // Stay above the coach panel (which is a later sibling) so Back/page
    // number remain visible and tappable when the panel snaps to the top.
    zIndex: 10,
    elevation: 10,
  },
  side: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    color: BRAND.gold,
    fontSize: 34,
    lineHeight: 34,
    marginTop: -2,
  },
  pageIndicator: {
    flex: 1,
    textAlign: 'center',
    color: BRAND.goldSoft,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 1,
  },
  audioErrorScrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  audioErrorCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(12, 12, 14, 0.98)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BRAND.goldHairline,
    paddingTop: 24,
    paddingBottom: 18,
    paddingHorizontal: 24,
    gap: 10,
    alignItems: 'center',
  },
  audioErrorTitle: {
    color: BRAND.ivory,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  audioErrorMessage: {
    color: BRAND.ivory,
    opacity: 0.75,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  audioErrorButton: {
    marginTop: 12,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BRAND.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.10)',
  },
  audioErrorButtonPressed: {
    backgroundColor: BRAND.tabFillPressed,
  },
  audioErrorButtonText: {
    color: BRAND.gold,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
