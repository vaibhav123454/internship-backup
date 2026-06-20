'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Play,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient, extractApiErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

type Lesson = {
  title: string;
  duration: string;
  videoQuery: string;
  videoUrl?: string;
};

type Course = {
  id: string;
  title: string;
  provider: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  rating: number;
  duration: string;
  progress?: number;
  enrolled?: boolean;
  completed?: boolean;
  matchedSkills?: string[];
  reason?: string;
  lessons: Lesson[];
};

type StoredCourseProgress = {
  watchedLessons: string[];
  lastLessonIndex: number;
};

type LearningProgressMap = Record<string, StoredCourseProgress>;

type CourseWithProgress = Course & {
  watchedLessons: string[];
  watchedCount: number;
  progress: number;
  enrolled: boolean;
  completed: boolean;
  nextLessonIndex: number;
  lessons: Array<Lesson & { done: boolean }>;
};

type CandidateCertification = {
  id: string;
  name?: string | null;
  issuingOrg?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
  issueDate?: string | null;
};

const LEARNING_PROGRESS_STORAGE_KEY_PREFIX = 'ia_learning_progress_v1';

const LEVEL_COLORS: Record<Course['level'], string> = {
  Beginner: 'bg-green-50 text-green-700',
  Intermediate: 'bg-blue-50 text-blue-700',
  Advanced: 'bg-purple-50 text-purple-700',
};

function buildEmbedUrl(query: string) {
  return `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(query)}&autoplay=1&rel=0&modestbranding=1&playsinline=1`;
}

function buildSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function sanitizeVideoUrl(rawUrl: string) {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return '';

  if (/^https?:\/\/www\.youtube\.com\/results\?search_query=/i.test(trimmed)) {
    const extractedQuery = extractYouTubeSearchQuery(trimmed);
    return extractedQuery ? buildSearchUrl(extractedQuery) : trimmed;
  }

  return trimmed;
}

function normalizeLearningSearchUrl(lesson?: Lesson | null, courseTitle?: string) {
  const rawUrl = sanitizeVideoUrl(String(lesson?.videoUrl ?? '').trim());
  if (rawUrl) return rawUrl;

  const query = String(lesson?.videoQuery ?? courseTitle ?? '').trim();
  return query ? buildSearchUrl(query) : '#';
}

function extractYouTubeSearchQuery(rawUrl: string) {
  const normalizedRawUrl = String(rawUrl ?? '').replace(/&amp;/gi, '&').trim();
  const directMatch = normalizedRawUrl.match(/[?&]search_query=([^#]+)/i);
  if (directMatch?.[1]) {
    return decodeURIComponent(directMatch[1].replace(/\+/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  }

  try {
    const parsed = new URL(normalizedRawUrl);
    const query = parsed.searchParams.get('search_query');
    return query ? query.replace(/\+/g, ' ').trim() : '';
  } catch {
    return '';
  }
}

function formatTotalLearningTime(minutes: number) {
  if (minutes <= 0) return '0h';
  const hours = Math.floor(minutes / 60);
  const extraMinutes = minutes % 60;
  if (!hours) return `${extraMinutes}m`;
  if (!extraMinutes) return `${hours}h`;
  return `${hours}h ${extraMinutes}m`;
}

function parseDurationToMinutes(value: string) {
  const text = String(value ?? '').trim().toLowerCase();
  const numeric = Number.parseInt(text, 10);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  if (text.includes('hour') || text.endsWith('h')) return numeric * 60;
  return numeric;
}

function getPlayableVideoSource(lesson?: Lesson | null) {
  const rawUrl = sanitizeVideoUrl(String(lesson?.videoUrl ?? '').trim());
  if (rawUrl) {
    const normalized = rawUrl.toLowerCase();
    if (normalized.endsWith('.mp4') || normalized.includes('.mp4?')) {
      return { kind: 'video' as const, src: rawUrl };
    }

    const youtubeMatch = rawUrl.match(
      /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/shorts\/)([^?&/]+)/i,
    );
    if (youtubeMatch?.[1]) {
      return {
        kind: 'iframe' as const,
        src: `https://www.youtube-nocookie.com/embed/${youtubeMatch[1]}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
      };
    }

    if (normalized.includes('youtube.com/results')) {
      const searchQuery = extractYouTubeSearchQuery(rawUrl);
      if (searchQuery) {
        return { kind: 'iframe' as const, src: buildEmbedUrl(searchQuery) };
      }
    }

    return { kind: 'iframe' as const, src: rawUrl };
  }

  const query = String(lesson?.videoQuery ?? '').trim();
  if (!query) return null;

  return { kind: 'iframe' as const, src: buildEmbedUrl(query) };
}

function loadLearningProgress(storageKey: string): LearningProgressMap {
  if (typeof window === 'undefined') return {};

  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function normalizeWatchedLessons(lessons: Lesson[], watchedLessons: string[] | undefined) {
  const allowedLessonTitles = new Set(lessons.map((lesson) => lesson.title));
  return Array.from(new Set((watchedLessons ?? []).filter((lessonTitle) => allowedLessonTitles.has(lessonTitle))));
}

function hasIssuedCertificate(course: Course, certifications: CandidateCertification[]) {
  return certifications.some((certificate) => {
    const credentialUrl = String(certificate.credentialUrl ?? '');
    const certificateName = String(certificate.name ?? '').toLowerCase();
    const issuingOrg = String(certificate.issuingOrg ?? '').toLowerCase();

    return (
      credentialUrl.includes(`courseId=${encodeURIComponent(course.id)}`) ||
      (certificateName.includes(course.title.toLowerCase()) && issuingOrg === course.provider.toLowerCase())
    );
  });
}

function getCourseCertificate(course: Course, certifications: CandidateCertification[]) {
  return (
    certifications.find((certificate) => {
      const credentialUrl = String(certificate.credentialUrl ?? '');
      const certificateName = String(certificate.name ?? '').toLowerCase();
      const issuingOrg = String(certificate.issuingOrg ?? '').toLowerCase();

      return (
        credentialUrl.includes(`courseId=${encodeURIComponent(course.id)}`) ||
        (certificateName.includes(course.title.toLowerCase()) && issuingOrg === course.provider.toLowerCase())
      );
    }) ?? null
  );
}

function formatCertificateDate(value?: string | null) {
  const parsed = value ? new Date(value) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  }
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function LearningPage() {
  const userEmail = useAuthStore((state) => state.user?.email ?? '');
  const authUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const storageKey = `${LEARNING_PROGRESS_STORAGE_KEY_PREFIX}:${String(userEmail || 'anonymous').toLowerCase()}`;
  const [tab, setTab] = useState<'ALL' | 'MY' | 'COMPLETED'>('ALL');
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [learningProgress, setLearningProgress] = useState<LearningProgressMap>(() => loadLearningProgress(storageKey));
  const [activeCertificateCourseId, setActiveCertificateCourseId] = useState<string | null>(null);
  const autoIssuingCourseIdsRef = useRef<Set<string>>(new Set());

  const { data: recommendationResponse, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['candidate-learning-recommendations'],
    queryFn: () => apiClient.get('/users/me/recommendations'),
    staleTime: 5 * 60 * 1000,
  });
  const { data: meResponse } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiClient.get('/users/me'),
    staleTime: 60 * 1000,
  });

  const issueCertificate = useMutation({
    mutationFn: (course: Course) =>
      apiClient.post('/users/me/learning-certificates', {
        courseId: course.id,
        courseTitle: course.title,
        provider: course.provider,
        category: course.category,
      }),
    onSuccess: (response: any, course) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      setActiveCertificateCourseId(course.id);
      toast.success(
        response?.alreadyIssued
          ? `Certificate already issued for "${course.title}".`
          : `Certificate issued for "${course.title}" and emailed to you.`,
      );
    },
    onError: (error: any) => {
      toast.error(extractApiErrorMessage(error) || 'Failed to issue certificate');
    },
  });

  const recommendedCourses: Course[] = recommendationResponse?.data?.learning ?? recommendationResponse?.learning ?? [];
  const issuedCertifications: CandidateCertification[] = meResponse?.candidateProfile?.certifications ?? [];
  const candidateProfile = meResponse?.candidateProfile;
  const candidateName =
    [String(candidateProfile?.firstName ?? '').trim(), String(candidateProfile?.lastName ?? '').trim()]
      .filter(Boolean)
      .join(' ') ||
    [String(meResponse?.firstName ?? '').trim(), String(meResponse?.lastName ?? '').trim()].filter(Boolean).join(' ') ||
    [String(authUser?.firstName ?? '').trim(), String(authUser?.lastName ?? '').trim()].filter(Boolean).join(' ') ||
    'Interview Axis Candidate';

  useEffect(() => {
    setLearningProgress(loadLearningProgress(storageKey));
  }, [storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(learningProgress));
  }, [learningProgress, storageKey]);

  const courses = useMemo<CourseWithProgress[]>(() => {
    return recommendedCourses.map((course) => {
      const progressRecord = learningProgress[course.id];
      const watchedLessons = normalizeWatchedLessons(course.lessons, progressRecord?.watchedLessons);
      const watchedSet = new Set(watchedLessons);
      const watchedCount = watchedLessons.length;
      const totalLessons = course.lessons.length || 1;
      const progress = Math.round((watchedCount / totalLessons) * 100);
      const completed = watchedCount > 0 && watchedCount === course.lessons.length;
      const enrolled = watchedCount > 0;
      const nextLessonIndex = course.lessons.findIndex((lesson) => !watchedSet.has(lesson.title));

      return {
        ...course,
        watchedLessons,
        watchedCount,
        progress,
        enrolled,
        completed,
        nextLessonIndex: nextLessonIndex >= 0 ? nextLessonIndex : 0,
        lessons: course.lessons.map((lesson) => ({
          ...lesson,
          done: watchedSet.has(lesson.title),
        })),
      };
    });
  }, [learningProgress, recommendedCourses]);

  const activeCourse = useMemo(
    () => courses.find((course) => course.id === activeCourseId) ?? null,
    [activeCourseId, courses],
  );
  const activeCertificateCourse = useMemo(
    () => courses.find((course) => course.id === activeCertificateCourseId) ?? null,
    [activeCertificateCourseId, courses],
  );
  const activeCertificate = useMemo(
    () => (activeCertificateCourse ? getCourseCertificate(activeCertificateCourse, issuedCertifications) : null),
    [activeCertificateCourse, issuedCertifications],
  );

  useEffect(() => {
    courses.forEach((course) => {
      const certificateIssued = hasIssuedCertificate(course, issuedCertifications);
      if (certificateIssued) {
        autoIssuingCourseIdsRef.current.delete(course.id);
        return;
      }
      if (!course.completed || issueCertificate.isPending) return;
      if (autoIssuingCourseIdsRef.current.has(course.id)) return;

      autoIssuingCourseIdsRef.current.add(course.id);
      issueCertificate.mutate(course, {
        onError: () => {
          autoIssuingCourseIdsRef.current.delete(course.id);
        },
      });
    });
  }, [courses, issueCertificate, issuedCertifications]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      if (tab === 'MY') return course.enrolled && !course.completed;
      if (tab === 'COMPLETED') return course.completed;
      return true;
    });
  }, [courses, tab]);

  const completedCount = courses.filter((course) => course.completed).length;
  const issuedCertificateCount = courses.filter((course) => hasIssuedCertificate(course, issuedCertifications)).length;
  const enrolledCount = courses.filter((course) => course.enrolled).length;
  const totalLearningMinutes = courses
    .filter((course) => course.enrolled)
    .reduce((sum, course) => sum + parseDurationToMinutes(course.duration), 0);

  const lessons = activeCourse?.lessons ?? [];
  const currentLesson = lessons[activeLessonIndex] ?? lessons[0];
  const watchedCount = activeCourse?.watchedCount ?? 0;
  const currentLessonSource = getPlayableVideoSource(currentLesson);

  const updateCourseProgress = (courseId: string, updater: (current: StoredCourseProgress) => StoredCourseProgress) => {
    setLearningProgress((current) => {
      const existing = current[courseId] ?? { watchedLessons: [], lastLessonIndex: 0 };
      return {
        ...current,
        [courseId]: updater(existing),
      };
    });
  };

  const openCourse = (course: CourseWithProgress) => {
    setActiveCourseId(course.id);
    const savedIndex = learningProgress[course.id]?.lastLessonIndex ?? course.nextLessonIndex;
    const safeIndex = Math.min(Math.max(savedIndex, 0), Math.max(course.lessons.length - 1, 0));
    setActiveLessonIndex(safeIndex);

    if (!course.enrolled) {
      toast.success(`Started "${course.title}".`);
    }
  };

  const setLessonIndex = (courseId: string, index: number) => {
    setActiveLessonIndex(index);
    updateCourseProgress(courseId, (current) => ({
      ...current,
      lastLessonIndex: index,
    }));
  };

  const markLessonWatched = () => {
    if (!activeCourse || !currentLesson) return;

    const isAlreadyWatched = activeCourse.watchedLessons.includes(currentLesson.title);
    updateCourseProgress(activeCourse.id, (current) => ({
      watchedLessons: Array.from(new Set([...current.watchedLessons, currentLesson.title])),
      lastLessonIndex: activeLessonIndex,
    }));

    if (!isAlreadyWatched) {
      toast.success(`Marked "${currentLesson.title}" as watched.`);
    }
  };

  const handleDownloadCertificate = () => {
    if (typeof window === 'undefined') return;
    window.print();
  };

  return (
    <>
      <AnimatePresence>
        {activeCertificateCourse && activeCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 print:bg-white"
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 16 }}
              className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl print:max-w-none print:rounded-none print:shadow-none"
            >
              <div className="flex items-center justify-between border-b border-surface-100 px-5 py-4 print:hidden">
                <div>
                  <div className="text-base font-bold text-navy-900">Completion Certificate</div>
                  <div className="text-xs text-surface-500">{activeCertificateCourse.title}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={handleDownloadCertificate} className="btn-secondary px-3 py-2 text-xs">
                    Download / Print
                  </button>
                  <button onClick={() => setActiveCertificateCourseId(null)} className="rounded-lg p-1.5 transition-colors hover:bg-surface-100">
                    <X className="h-4 w-4 text-surface-400" />
                  </button>
                </div>
              </div>

              <div className="bg-[radial-gradient(circle_at_top,_rgba(196,30,58,0.12),_transparent_40%),linear-gradient(135deg,_#fff7ed,_#ffffff_45%,_#eff6ff)] p-5 sm:p-10">
                <div className="rounded-[28px] border-[10px] border-amber-200/80 bg-white px-6 py-8 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:px-12 sm:py-12">
                  <div className="text-center">
                    <div className="text-xs font-bold uppercase tracking-[0.45em] text-amber-700">Interview Axis</div>
                    <h2 className="mt-4 text-3xl font-black tracking-tight text-navy-900 sm:text-5xl">Certificate of Completion</h2>
                    <p className="mt-4 text-sm text-surface-500">This certificate is proudly presented to</p>
                    <div className="mt-5 text-3xl font-semibold text-crimson-600 sm:text-4xl">{candidateName}</div>
                    <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-surface-600 sm:text-base">
                      for successfully completing the learning program <span className="font-bold text-navy-900">{activeCertificateCourse.title}</span> on the Interview Axis portal.
                    </p>
                  </div>

                  <div className="mt-10 grid gap-6 border-t border-dashed border-amber-200 pt-8 sm:grid-cols-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.25em] text-surface-400">Issued By</div>
                      <div className="mt-2 text-lg font-bold text-navy-900">{activeCertificateCourse.provider}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.25em] text-surface-400">Issue Date</div>
                      <div className="mt-2 text-lg font-bold text-navy-900">{formatCertificateDate(activeCertificate.issueDate)}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.25em] text-surface-400">Credential ID</div>
                      <div className="mt-2 break-words text-lg font-bold text-navy-900">{activeCertificate.credentialId || 'IA-LEARNING'}</div>
                    </div>
                  </div>

                  <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-surface-100 pt-8 text-center sm:flex-row sm:text-left">
                    <div>
                      <div className="text-sm font-semibold text-navy-900">Verified Learning Achievement</div>
                      <div className="mt-1 text-xs text-surface-500">Issued after all lessons in this course were completed.</div>
                    </div>
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                      Status: Completed and Certified
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
        {activeCourse && currentLesson && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 16 }}
              className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-surface-100 px-5 py-4">
                <div>
                  <div className="text-sm font-bold text-navy-800">{activeCourse.title}</div>
                  <div className="mt-0.5 text-xs text-surface-500">
                    {activeCourse.provider} | {activeCourse.category}
                  </div>
                </div>
                <button onClick={() => setActiveCourseId(null)} className="rounded-lg p-1.5 transition-colors hover:bg-surface-100">
                  <X className="h-4 w-4 text-surface-400" />
                </button>
              </div>

              <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="bg-black">
                  <div className="aspect-video w-full bg-black">
                    {currentLessonSource?.kind === 'video' ? (
                      <video
                        key={`${activeCourse.id}-${activeLessonIndex}`}
                        src={currentLessonSource.src}
                        className="h-full w-full"
                        controls
                        autoPlay
                        playsInline
                        preload="metadata"
                        onEnded={markLessonWatched}
                      />
                    ) : currentLessonSource?.kind === 'iframe' ? (
                      <iframe
                        key={`${activeCourse.id}-${activeLessonIndex}`}
                        src={currentLessonSource.src}
                        title={currentLesson.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-white/80">
                        Video source is not available for this lesson right now.
                      </div>
                    )}
                  </div>
                  <div className="border-t border-surface-100 bg-white px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold text-navy-900">{currentLesson.title}</h2>
                        <p className="mt-1 text-xs text-surface-500">{currentLesson.duration} lesson</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <a
                          href={normalizeLearningSearchUrl(currentLesson, activeCourse.title)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-crimson-600 hover:text-crimson-700"
                        >
                          Open on YouTube
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button onClick={markLessonWatched} className="btn-primary px-3 py-2 text-xs">
                          {currentLesson.done ? 'Watched' : 'Mark Watched'}
                        </button>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-surface-500">
                          {watchedCount}/{lessons.length} lessons watched
                        </span>
                        <span className="font-semibold text-navy-800">{activeCourse.progress}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-100">
                        <div className="h-full rounded-full bg-crimson-500" style={{ width: `${activeCourse.progress}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-h-0 overflow-y-auto border-l border-surface-100 bg-white">
                  <div className="border-b border-surface-100 px-5 py-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-surface-500">Course Lessons</div>
                  </div>
                  <div className="divide-y divide-surface-50">
                    {lessons.map((lesson, index) => {
                      const isActive = index === activeLessonIndex;
                      return (
                        <button
                          key={`${activeCourse.id}-${lesson.title}`}
                          onClick={() => setLessonIndex(activeCourse.id, index)}
                          className={cn(
                            'flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-50',
                            isActive && 'bg-crimson-50/60',
                          )}
                        >
                          <div
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                              lesson.done
                                ? 'bg-green-50 text-green-600'
                                : isActive
                                  ? 'bg-crimson-100 text-crimson-600'
                                  : 'bg-surface-100 text-surface-500',
                            )}
                          >
                            {lesson.done ? <CheckCircle2 className="h-4 w-4" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={cn('truncate text-sm font-medium', isActive ? 'text-navy-900' : 'text-navy-800')}>
                              {lesson.title}
                            </div>
                            <div className="mt-0.5 text-xs text-surface-400">{lesson.duration}</div>
                          </div>
                          <ChevronRight className={cn('h-4 w-4 shrink-0', isActive ? 'text-crimson-500' : 'text-surface-300')} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Learning</h1>
        <p className="mt-0.5 text-sm text-surface-500">Skill-matched learning videos from your resume, profile, and department details</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Started', value: enrolledCount.toString(), icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed', value: completedCount.toString(), icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Learning Time', value: formatTotalLearningTime(totalLearningMinutes), icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Certificates', value: issuedCertificateCount.toString(), icon: Award, color: 'text-amber-500', bg: 'bg-amber-50' },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            className="ia-stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{stat.value}</div>
                <div className="ia-stat-label mt-1">{stat.label}</div>
              </div>
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
                <stat.icon className={cn('h-5 w-5', stat.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mb-4 flex items-center gap-2">
        {[
          { key: 'ALL', label: 'Matched Courses' },
          { key: 'MY', label: 'In Progress' },
          { key: 'COMPLETED', label: 'Completed' },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key as 'ALL' | 'MY' | 'COMPLETED')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
              tab === item.key ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {recommendationsLoading && filteredCourses.length === 0 && (
          <div className="ia-card p-5 text-sm text-surface-500">Loading matched learning videos...</div>
        )}
        {!recommendationsLoading && filteredCourses.length === 0 && (
          <div className="ia-card p-5 text-sm text-surface-500">
            No matched learning content found yet. Upload your resume or add profile, skills, education, or department details to get backend-matched videos.
          </div>
        )}
        {filteredCourses.map((course, index) => {
          const certificateIssued = hasIssuedCertificate(course, issuedCertifications);
          const courseCertificate = getCourseCertificate(course, issuedCertifications);

          return (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              className="ia-card overflow-hidden transition-shadow hover:shadow-md"
            >
              <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-navy-800 to-navy-600">
                <Play className="h-10 w-10 fill-white/30 text-white/30" />
                <span className={cn('absolute left-3 top-3 rounded-full px-2 py-0.5 text-xs font-medium', LEVEL_COLORS[course.level])}>
                {course.level}
              </span>
              {course.completed && (
                <div className="absolute inset-0 flex items-center justify-center bg-green-600/20">
                  <CheckCircle2 className="h-10 w-10 text-green-300" />
                </div>
              )}
            </div>

            <div className="p-4">
              <div className="mb-1 text-xs text-surface-500">{course.category}</div>
              <h3 className="mb-1 line-clamp-2 text-sm font-bold text-navy-800">{course.title}</h3>
              {course.reason && <p className="mb-2 line-clamp-2 text-xs text-surface-500">{course.reason}</p>}
              {course.matchedSkills && course.matchedSkills.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {course.matchedSkills.slice(0, 4).map((skill) => (
                    <span key={`${course.id}-${skill}`} className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
              <div className="mb-2 flex items-center gap-1 text-xs text-amber-500">
                <Star className="h-3 w-3 fill-current" />
                <span className="font-semibold">{course.rating}</span>
                <span className="ml-1 text-surface-400">
                  {course.lessons.length} lessons | {course.duration}
                </span>
              </div>

              <div className="mb-3">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-surface-500">{course.watchedCount} watched</span>
                  <span className="font-semibold text-navy-800">{course.progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-100">
                  <div className="h-full rounded-full bg-crimson-500" style={{ width: `${course.progress}%` }} />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => openCourse(course)}
                  className={cn(
                    'flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors',
                    course.completed
                      ? 'bg-green-50 text-green-700 hover:bg-green-100'
                      : course.enrolled
                        ? 'btn-primary'
                        : 'btn-secondary',
                  )}
                >
                  {course.completed ? (
                    <>
                      <Award className="h-3.5 w-3.5" />
                      Review Course
                    </>
                  ) : course.enrolled ? (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Continue
                    </>
                  ) : (
                    'Start Watching'
                  )}
                </button>
                {course.completed && (
                  <button
                    onClick={() => {
                      if (certificateIssued) {
                        setActiveCertificateCourseId(course.id);
                        return;
                      }
                      issueCertificate.mutate(course);
                    }}
                    disabled={issueCertificate.isPending}
                    className={cn(
                      'inline-flex items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors',
                      certificateIssued
                        ? 'border-green-200 bg-green-50 text-green-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100',
                    )}
                    aria-label={certificateIssued ? `View certificate for ${course.title}` : `Issue certificate for ${course.title}`}
                    title={certificateIssued ? 'View certificate' : 'Issue certificate'}
                  >
                    <Award className="h-4 w-4" />
                  </button>
                )}
                <a
                  href={normalizeLearningSearchUrl(course.lessons[0], `${course.title} ${course.category}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-lg border border-surface-200 px-3 text-surface-500 transition-colors hover:bg-surface-50 hover:text-navy-800"
                  aria-label={`Open ${course.title} on YouTube`}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              {courseCertificate && (
                <button
                  onClick={() => setActiveCertificateCourseId(course.id)}
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  View certificate
                </button>
              )}
            </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}
