import { useLocalSearchParams } from 'expo-router';

import { clampPage, ReaderScreen } from '@/features/reader';

/**
 * Route `/reader/<page>` — opens the mushaf reader at the given page (1–604).
 * An optional `lesson` param (lesson id) opens it in lesson mode with the coach panel.
 */
export default function ReaderRoute() {
  const { page, lesson } = useLocalSearchParams<{ page: string; lesson?: string }>();
  const raw = Array.isArray(page) ? page[0] : page;
  const initialPage = clampPage(Number.parseInt(raw ?? '1', 10));
  const lessonId = Array.isArray(lesson) ? lesson[0] : lesson;

  return <ReaderScreen initialPage={initialPage} lessonId={lessonId} />;
}
