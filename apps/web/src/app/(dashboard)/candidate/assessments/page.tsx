'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle2, Lock, Play, BarChart3, Zap, X, ArrowRight, ChevronRight } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

type AssessmentStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'LOCKED';

interface Question {
  q: string;
  options: string[];
  answer: number;
}

interface Assessment {
  id: string;
  title: string;
  category: keyof typeof QUESTION_BANK;
  duration: number;
  questions: number;
  status: AssessmentStatus;
  score: number | null;
  maxScore: number;
  completedOn: string | null;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
}

type AssessmentRecommendation = {
  id: string;
  title: string;
  category: keyof typeof QUESTION_BANK;
  duration: number;
  questions: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  matchedSkills?: string[];
  reason?: string;
};

type AssessmentRecord = {
  status: AssessmentStatus;
  score: number | null;
  completedOn: string | null;
};

const ASSESSMENT_STORAGE_KEY_PREFIX = 'ia_assessment_records_v2';

const QUESTION_BANK = {
  Technical: [
    { q: 'What is the time complexity of binary search?', options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(1)'], answer: 1 },
    { q: 'Which data structure uses LIFO order?', options: ['Queue', 'Stack', 'Heap', 'Graph'], answer: 1 },
    { q: 'Which traversal visits root, left, then right?', options: ['Inorder', 'Postorder', 'Preorder', 'Level order'], answer: 2 },
    { q: 'Which sorting algorithm has average O(n log n)?', options: ['Bubble sort', 'Merge sort', 'Selection sort', 'Insertion sort'], answer: 1 },
    { q: 'What does a hash table optimize best?', options: ['Sequential search', 'Random lookup', 'Tree traversal', 'Graph coloring'], answer: 1 },
    { q: 'Which concept prevents duplicate code blocks?', options: ['Recursion', 'DRY', 'Memoization', 'Coupling'], answer: 1 },
    { q: 'Which graph algorithm finds shortest path with non-negative weights?', options: ['DFS', 'Prim', 'Dijkstra', 'Kruskal'], answer: 2 },
    { q: 'What is the worst-case time of quicksort?', options: ['O(n log n)', 'O(n)', 'O(log n)', 'O(n^2)'], answer: 3 },
    { q: 'Which DS is ideal for BFS?', options: ['Stack', 'Queue', 'TreeMap', 'Trie'], answer: 1 },
    { q: 'What does immutability improve most?', options: ['Side-effect control', 'Disk space', 'Compilation speed', 'HTML rendering'], answer: 0 },
    { q: 'Which technique stores solved subproblems?', options: ['Greedy', 'Backtracking', 'Memoization', 'Parsing'], answer: 2 },
    { q: 'Which notation describes upper bound?', options: ['Theta', 'Omega', 'Big O', 'Lambda'], answer: 2 },
    { q: 'In recursion, what is mandatory?', options: ['Queue', 'Base case', 'Pointer', 'Hash map'], answer: 1 },
    { q: 'Which structure is best for prefix search?', options: ['Heap', 'Trie', 'Queue', 'Stack'], answer: 1 },
    { q: 'Which algorithm detects a cycle in linked list efficiently?', options: ['Binary search', 'Floyd cycle detection', 'Merge sort', 'KMP'], answer: 1 },
    { q: 'Which paradigm divides a problem into subproblems then combines?', options: ['Greedy', 'Divide and conquer', 'Brute force', 'BFS'], answer: 1 },
    { q: 'Which memory segment stores function call frames?', options: ['Heap', 'Stack', 'Cache', 'Register'], answer: 1 },
    { q: 'Which concept ensures one module changes without affecting another?', options: ['High coupling', 'Loose coupling', 'Global state', 'Shadowing'], answer: 1 },
    { q: 'What is an idempotent operation?', options: ['Runs once only', 'Gives same result on repeated calls', 'Uses recursion', 'Locks memory'], answer: 1 },
    { q: 'What is the best-case complexity of hash map lookup?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0 },
  ],
  Frontend: [
    { q: 'What does JSX stand for?', options: ['Java Syntax Extension', 'JavaScript XML', 'JSON XML', 'JavaScript Extra'], answer: 1 },
    { q: 'Which hook handles side effects?', options: ['useMemo', 'useEffect', 'useRef', 'useId'], answer: 1 },
    { q: 'What is the virtual DOM?', options: ['A browser engine', 'A lightweight UI tree copy', 'A CSS library', 'A Node module'], answer: 1 },
    { q: 'Which prop helps render lists efficiently in React?', options: ['id', 'name', 'key', 'ref'], answer: 2 },
    { q: 'What does hydration mean in Next.js?', options: ['Compiling CSS', 'Attaching client logic to server HTML', 'Uploading assets', 'Minifying bundles'], answer: 1 },
    { q: 'Which CSS layout is best for one-dimensional alignment?', options: ['Grid', 'Flexbox', 'Float', 'Table'], answer: 1 },
    { q: 'What is a controlled input?', options: ['Browser-managed state', 'State-driven input value', 'Readonly field', 'SSR field'], answer: 1 },
    { q: 'Which attribute improves image loading performance?', options: ['async', 'loading=\"lazy\"', 'priority', 'defer'], answer: 1 },
    { q: 'What problem do debounced inputs reduce?', options: ['Memory leaks', 'Excessive rapid requests', 'Bundle size', 'Hydration mismatch'], answer: 1 },
    { q: 'Which API is used for shared state without prop drilling?', options: ['Context', 'Portal', 'Fragment', 'StrictMode'], answer: 0 },
    { q: 'What does ARIA improve?', options: ['SEO only', 'Accessibility semantics', 'Database indexing', 'Build speed'], answer: 1 },
    { q: 'Which event occurs after a component renders?', options: ['constructor', 'useEffect', 'reduce', 'hydrateRoot'], answer: 1 },
    { q: 'Which React feature helps split large bundles?', options: ['Suspense/lazy', 'Portal', 'cloneElement', 'Children.only'], answer: 0 },
    { q: 'What is SSR?', options: ['Server-side rendering', 'Static state routing', 'Secure source registry', 'Server sync request'], answer: 0 },
    { q: 'What does preventDefault do?', options: ['Stops bubbling', 'Stops default browser action', 'Closes component', 'Disables state'], answer: 1 },
    { q: 'Which CSS unit scales with root font size?', options: ['px', 'em', 'rem', 'vh'], answer: 2 },
    { q: 'What causes hydration mismatch often?', options: ['Using arrays', 'Different server/client output', 'Small bundle size', 'Strict typing'], answer: 1 },
    { q: 'Which API helps manage form libraries most?', options: ['Refs only', 'Controlled values + validation', 'setTimeout', 'MutationObserver'], answer: 1 },
    { q: 'What is semantic HTML?', options: ['HTML with inline styles', 'Meaningful tags for structure', 'HTML templates only', 'Server HTML'], answer: 1 },
    { q: 'Which rendering issue is reduced by memoized expensive calculations?', options: ['Hydration', 'Unnecessary recomputation', '404 pages', 'CORS'], answer: 1 },
  ],
  'Data Science': [
    { q: 'What does NaN represent?', options: ['New array node', 'Not a Number', 'Null and None', 'Numeric and Null'], answer: 1 },
    { q: 'Which library is used for plotting in Python?', options: ['NumPy', 'Matplotlib', 'FastAPI', 'PyTest'], answer: 1 },
    { q: 'What is overfitting?', options: ['Model too simple', 'Model memorizes training data', 'Too little data', 'Slow inference'], answer: 1 },
    { q: 'Which metric is suitable for imbalanced classification?', options: ['Accuracy only', 'F1-score', 'Variance', 'MSE'], answer: 1 },
    { q: 'What does a confusion matrix summarize?', options: ['Network traffic', 'Prediction outcomes', 'Feature importance only', 'Cluster size'], answer: 1 },
    { q: 'Which method splits labeled data for validation?', options: ['Train-test split', 'Normalization', 'One-hot encoding', 'Tokenization'], answer: 0 },
    { q: 'What is feature scaling used for?', options: ['Deleting nulls', 'Normalizing value ranges', 'Generating labels', 'Reducing columns to zero'], answer: 1 },
    { q: 'Which algorithm is unsupervised?', options: ['Linear regression', 'K-means', 'Random forest', 'Logistic regression'], answer: 1 },
    { q: 'What is a p-value used for?', options: ['Database joins', 'Hypothesis testing significance', 'Image classification', 'Sorting records'], answer: 1 },
    { q: 'Which library is popular for tabular manipulation?', options: ['Pandas', 'SocketIO', 'Flask', 'Pillow'], answer: 0 },
    { q: 'What is regularization used for?', options: ['Increase overfitting', 'Control model complexity', 'Speed up I/O only', 'Replace labels'], answer: 1 },
    { q: 'What does ROC-AUC measure?', options: ['Clustering quality', 'Ranking ability of classifier', 'Regression slope', 'Data variance'], answer: 1 },
    { q: 'What is cross-validation?', options: ['Repeated train/validation evaluation', 'SQL indexing', 'Feature deletion', 'Type conversion'], answer: 0 },
    { q: 'What does bias in ML indicate?', options: ['High sensitivity to training noise', 'Systematic error', 'Only class imbalance', 'GPU issue'], answer: 1 },
    { q: 'Which chart compares distributions best?', options: ['Pie chart', 'Histogram', 'Flowchart', 'Gantt chart'], answer: 1 },
    { q: 'What is gradient descent?', options: ['Sorting method', 'Optimization algorithm', 'Visualization tool', 'DB engine'], answer: 1 },
    { q: 'What does precision measure?', options: ['All positives found', 'Correct predicted positives', 'Average error', 'Cluster variance'], answer: 1 },
    { q: 'Which scenario suggests data leakage?', options: ['Using test information during training', 'Using GPU', 'Shuffling rows', 'Standardizing features'], answer: 0 },
    { q: 'What is dimensionality reduction?', options: ['Adding more columns', 'Reducing features while keeping signal', 'Deleting labels', 'Increasing epochs'], answer: 1 },
    { q: 'Which model is best known for interpretability?', options: ['Deep CNN', 'Linear regression', 'Large ensemble only', 'GAN'], answer: 1 },
  ],
  Aptitude: [
    { q: 'What is 15% of 200?', options: ['25', '30', '35', '40'], answer: 1 },
    { q: 'If A is faster than B and B faster than C, who is slowest?', options: ['A', 'B', 'C', 'Cannot say'], answer: 2 },
    { q: 'Odd one out: Apple, Mango, Potato, Banana', options: ['Apple', 'Mango', 'Potato', 'Banana'], answer: 2 },
    { q: 'A train doubles speed. Travel time becomes?', options: ['Half', 'Double', 'Same', 'Quarter'], answer: 0 },
    { q: 'What comes next: 2, 4, 8, 16, ?', options: ['18', '24', '32', '30'], answer: 2 },
    { q: 'If a+b=10 and a-b=2, what is a?', options: ['4', '5', '6', '8'], answer: 2 },
    { q: 'Which fraction is largest?', options: ['1/2', '2/3', '3/5', '4/7'], answer: 1 },
    { q: 'What is the average of 10, 20, 30?', options: ['15', '20', '25', '30'], answer: 1 },
    { q: 'Clock shows 3:15, angle between hands?', options: ['0', '7.5', '15', '30'], answer: 1 },
    { q: 'A shop offers 10% off on 500. Final price?', options: ['450', '460', '490', '400'], answer: 0 },
    { q: 'Complete analogy: Book : Read :: Song : ?', options: ['Dance', 'Listen', 'Write', 'Speak'], answer: 1 },
    { q: 'Which number is prime?', options: ['21', '27', '29', '33'], answer: 2 },
    { q: 'What is simple interest on 1000 at 10% for 1 year?', options: ['10', '50', '100', '200'], answer: 2 },
    { q: 'If 5 workers finish in 10 days, 10 workers finish in?', options: ['2 days', '5 days', '10 days', '20 days'], answer: 1 },
    { q: 'What is 9 squared?', options: ['18', '72', '81', '99'], answer: 2 },
    { q: 'Find missing: B, D, F, ?', options: ['G', 'H', 'I', 'J'], answer: 1 },
    { q: 'What is the ratio 20:5 in simplest form?', options: ['2:1', '3:1', '4:1', '5:1'], answer: 2 },
    { q: 'If a product costs 80 after 20% discount, original price?', options: ['90', '95', '100', '110'], answer: 2 },
    { q: 'Which is not a multiple of 3?', options: ['12', '21', '25', '33'], answer: 2 },
    { q: 'What is 0.25 as a percentage?', options: ['2.5%', '25%', '250%', '0.25%'], answer: 1 },
  ],
  Backend: [
    { q: 'What does SQL stand for?', options: ['Structured Query Language', 'Simple Query Logic', 'Sequential Queue Logic', 'Standard Queue Language'], answer: 0 },
    { q: 'Which SQL clause filters grouped results?', options: ['WHERE', 'HAVING', 'GROUP BY', 'ORDER BY'], answer: 1 },
    { q: 'What is a primary key?', options: ['Foreign link', 'Unique row identifier', 'Random index', 'Cache id'], answer: 1 },
    { q: 'Which status code means resource not found?', options: ['200', '201', '404', '500'], answer: 2 },
    { q: 'What does REST emphasize?', options: ['Stateful sessions', 'Resource-based endpoints', 'SOAP envelopes', 'Tight coupling'], answer: 1 },
    { q: 'Which DB relation supports one-to-many?', options: ['Join table only', 'Foreign key', 'Primary key only', 'Hash map'], answer: 1 },
    { q: 'What is indexing used for?', options: ['Encrypt rows', 'Speed up queries', 'Resize tables', 'Backup schema'], answer: 1 },
    { q: 'What does idempotent mean in APIs?', options: ['Always async', 'Same effect on repeated calls', 'Uses JWT', 'Deletes resource'], answer: 1 },
    { q: 'Which method is typically idempotent?', options: ['POST', 'PATCH', 'PUT', 'CONNECT'], answer: 2 },
    { q: 'What is middleware?', options: ['A DB table', 'Code in request pipeline', 'An HTML parser', 'A queue driver'], answer: 1 },
    { q: 'Which header commonly carries JWT?', options: ['Content-Length', 'Authorization', 'Accept', 'Origin'], answer: 1 },
    { q: 'What is normalization in databases?', options: ['Query caching', 'Reducing data redundancy', 'Encrypting values', 'Generating indexes'], answer: 1 },
    { q: 'What does ACID ensure?', options: ['Frontend animation', 'Reliable transactions', 'Static routing', 'HTTP caching only'], answer: 1 },
    { q: 'What is a foreign key?', options: ['A primary identifier', 'Reference to another table key', 'Backup token', 'Cache key'], answer: 1 },
    { q: 'Which layer should validate request input?', options: ['Only DB', 'API/service boundary', 'Only UI', 'Scheduler only'], answer: 1 },
    { q: 'What does pagination reduce?', options: ['Need for auth', 'Large payload size', 'SQL syntax', 'HTML rendering'], answer: 1 },
    { q: 'Which status code means unauthorized?', options: ['301', '400', '401', '403'], answer: 2 },
    { q: 'What is connection pooling?', options: ['Sharing CSS', 'Reusing DB connections', 'Caching images', 'Sharding tables'], answer: 1 },
    { q: 'Why use background jobs?', options: ['To increase bundle size', 'To handle async heavy work', 'To replace routes', 'To avoid validation'], answer: 1 },
    { q: 'What is rate limiting?', options: ['Reducing image size', 'Controlling request frequency', 'Encrypting JWT', 'Sorting records'], answer: 1 },
  ],
  'Interview Prep': [
    { q: 'What does SOLID refer to?', options: ['5 OOP principles', '5 design patterns', '5 DB rules', '5 API specs'], answer: 0 },
    { q: 'What is a REST API?', options: ['Database schema', 'Web service architecture', 'Compiler plugin', 'Testing suite'], answer: 1 },
    { q: 'What does CI/CD stand for?', options: ['Code isolation/compile deploy', 'Continuous Integration/Continuous Delivery', 'Create/inspect/code/debug', 'None'], answer: 1 },
    { q: 'What is STAR method used for?', options: ['Behavioral answers', 'SQL tuning', 'Resume parsing', 'CSS layout'], answer: 0 },
    { q: 'What should you do before answering an unclear interview question?', options: ['Guess immediately', 'Clarify assumptions', 'Stay silent', 'Change topic'], answer: 1 },
    { q: 'What does ownership in interviews usually mean?', options: ['Having company shares', 'Taking responsibility end-to-end', 'Only coding fast', 'Avoiding teamwork'], answer: 1 },
    { q: 'What is a good way to explain tradeoffs?', options: ['List one option only', 'Compare benefits and risks', 'Ignore constraints', 'Use jargon only'], answer: 1 },
    { q: 'When asked about a failure, best approach is?', options: ['Blame others', 'Share learning and recovery', 'Avoid answering', 'Only mention success'], answer: 1 },
    { q: 'What makes a strong system design answer?', options: ['Random buzzwords', 'Clear requirements, scale, tradeoffs', 'Only diagrams', 'Only database choice'], answer: 1 },
    { q: 'What does active listening improve?', options: ['Only speed', 'Understanding and collaboration', 'Code minification', 'API latency'], answer: 1 },
    { q: 'What should you do if you get stuck in coding round?', options: ['Quit silently', 'Explain thought process and ask clarifying question', 'Delete all code', 'Switch language'], answer: 1 },
    { q: 'Why discuss edge cases aloud?', options: ['Waste time', 'Show completeness of thinking', 'Reduce score', 'Avoid tests'], answer: 1 },
    { q: 'What does prioritization mean in product discussions?', options: ['Doing everything first', 'Ranking by impact and effort', 'Ignoring users', 'Choosing hardest task'], answer: 1 },
    { q: 'Which answer is best for “Why this role?”', options: ['Generic salary reasons only', 'Specific fit with company and role', 'No answer', 'Only location'], answer: 1 },
    { q: 'How should you handle disagreement in teams?', options: ['Escalate instantly', 'Use evidence and respectful discussion', 'Avoid all feedback', 'Block others'], answer: 1 },
    { q: 'What does stakeholder communication require?', options: ['Only technical terms', 'Audience-appropriate clarity', 'No timelines', 'Skipping context'], answer: 1 },
    { q: 'Which habit improves coding interview quality?', options: ['Typing before thinking', 'Planning approach briefly first', 'Skipping examples', 'Ignoring constraints'], answer: 1 },
    { q: 'What is a retrospective answer expected to include?', options: ['Only final score', 'What happened, what changed, what learned', 'Private details only', 'Nothing specific'], answer: 1 },
    { q: 'What does prioritizing user impact mean?', options: ['Feature count only', 'Focus on meaningful outcomes for users', 'Ignoring metrics', 'Adding more meetings'], answer: 1 },
    { q: 'How should you wrap up an interview answer?', options: ['Trail off', 'Summarize recommendation briefly', 'Restart answer', 'Read notes only'], answer: 1 },
  ],
} as const;

const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: 'bg-green-50 text-green-700',
  MEDIUM: 'bg-amber-50 text-amber-600',
  HARD: 'bg-red-50 text-red-600',
};

type QuizState = {
  questionIdx: number;
  selected: (number | null)[];
  submitted: boolean;
  score: number;
};

function loadAssessmentRecords(storageKey: string): Record<string, AssessmentRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function AssessmentsPage() {
  const userEmail = useAuthStore((state) => state.user?.email ?? '');
  const storageKey = `${ASSESSMENT_STORAGE_KEY_PREFIX}:${String(userEmail || 'anonymous').toLowerCase()}`;
  const [tab, setTab] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [assessmentRecords, setAssessmentRecords] = useState<Record<string, AssessmentRecord>>(() => loadAssessmentRecords(storageKey));
  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quiz, setQuiz] = useState<QuizState>({ questionIdx: 0, selected: [], submitted: false, score: 0 });
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { data: recommendationResponse, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['candidate-assessment-recommendations'],
    queryFn: () => apiClient.get('/users/me/recommendations'),
    staleTime: 5 * 60 * 1000,
  });

  const recommendedAssessments: AssessmentRecommendation[] = recommendationResponse?.data?.assessments ?? recommendationResponse?.assessments ?? [];
  const assessments = useMemo<Assessment[]>(() => {
    return recommendedAssessments.map((assessment) => {
      const record = assessmentRecords[assessment.id];
      return {
        id: assessment.id,
        title: assessment.title,
        category: assessment.category,
        duration: assessment.duration,
        questions: assessment.questions,
        difficulty: assessment.difficulty,
        maxScore: 100,
        status: record?.status ?? 'PENDING',
        score: record?.score ?? null,
        completedOn: record?.completedOn ?? null,
      };
    });
  }, [assessmentRecords, recommendedAssessments]);
  const recommendationMeta = useMemo(
    () => new Map(recommendedAssessments.map((assessment) => [assessment.id, assessment])),
    [recommendedAssessments],
  );

  useEffect(() => {
    setAssessmentRecords(loadAssessmentRecords(storageKey));
  }, [storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(assessmentRecords));
  }, [assessmentRecords, storageKey]);

  useEffect(() => {
    if (!quizStarted || quiz.submitted) return;
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          clearInterval(timerRef.current!);
          submitQuiz();
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quizStarted, quiz.submitted]);

  const filtered = assessments.filter((assessment) => {
    if (tab === 'ALL') return true;
    if (tab === 'PENDING') return ['PENDING', 'IN_PROGRESS'].includes(assessment.status);
    return assessment.status === 'COMPLETED';
  });

  const completed = assessments.filter((assessment) => assessment.status === 'COMPLETED');
  const avgScore = completed.length ? Math.round(completed.reduce((sum, assessment) => sum + (assessment.score ?? 0), 0) / completed.length) : 0;

  const questionSet = useMemo(() => {
    if (!activeAssessment) return [];
    return QUESTION_BANK[activeAssessment.category].slice(0, activeAssessment.questions);
  }, [activeAssessment]);

  const updateAssessment = (id: string, data: Partial<Assessment>) => {
    setAssessmentRecords((current) => ({
      ...current,
      [id]: {
        status: (data.status as AssessmentStatus | undefined) ?? current[id]?.status ?? 'PENDING',
        score: data.score ?? current[id]?.score ?? null,
        completedOn: data.completedOn ?? current[id]?.completedOn ?? null,
      },
    }));
  };

  const startAssessment = (assessment: Assessment) => {
    setActiveAssessment(assessment);
    setQuizStarted(false);
    if (assessment.status !== 'LOCKED') {
      updateAssessment(assessment.id, { status: 'IN_PROGRESS' });
    }
  };

  const beginQuiz = () => {
    if (!activeAssessment) return;
    setQuiz({
      questionIdx: 0,
      selected: new Array(questionSet.length).fill(null),
      submitted: false,
      score: 0,
    });
    setTimeLeft(activeAssessment.duration * 60);
    setQuizStarted(true);
  };

  const selectAnswer = (optionIndex: number) => {
    if (quiz.submitted) return;
    setQuiz((current) => {
      const nextSelected = [...current.selected];
      nextSelected[current.questionIdx] = optionIndex;
      return { ...current, selected: nextSelected };
    });
  };

  const nextQuestion = () => {
    if (quiz.questionIdx < questionSet.length - 1) {
      setQuiz((current) => ({ ...current, questionIdx: current.questionIdx + 1 }));
      return;
    }
    submitQuiz();
  };

  const submitQuiz = () => {
    if (!activeAssessment) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const correct = quiz.selected.filter((selected, index) => selected === questionSet[index]?.answer).length;
    const score = Math.round((correct / questionSet.length) * 100);

    setQuiz((current) => ({ ...current, submitted: true, score }));
    updateAssessment(activeAssessment.id, {
      status: 'COMPLETED',
      score,
      completedOn: new Date().toISOString().slice(0, 10),
    });
  };

  const closeQuiz = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveAssessment(null);
    setQuizStarted(false);
  };

  const cancelActiveQuiz = () => {
    if (!activeAssessment) return;
    if (timerRef.current) clearInterval(timerRef.current);

    updateAssessment(activeAssessment.id, {
      status: activeAssessment.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
    });
    setQuiz({ questionIdx: 0, selected: [], submitted: false, score: 0 });
    setTimeLeft(0);
    setActiveAssessment(null);
    setQuizStarted(false);
  };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  return (
    <>
      <AnimatePresence>
        {activeAssessment && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              {!quizStarted ? (
                <div className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-bold text-navy-900">{activeAssessment.title}</h3>
                    <button onClick={closeQuiz} className="rounded-lg p-1.5 hover:bg-surface-100">
                      <X className="w-4 h-4 text-surface-400" />
                    </button>
                  </div>
                  <div className="mb-4 flex items-center gap-4 rounded-xl bg-surface-50 p-4 text-xs text-surface-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {activeAssessment.duration} min</span>
                    <span>{questionSet.length} questions</span>
                    <span className={cn('rounded-full px-2 py-0.5 font-medium', DIFFICULTY_COLORS[activeAssessment.difficulty])}>{activeAssessment.difficulty}</span>
                  </div>
                  <ul className="mb-6 space-y-1.5 text-xs text-surface-500">
                    <li>• Total 20 questions per assessment</li>
                    <li>• Timer starts when you click Begin</li>
                    <li>• Assessment auto-submits when time is over</li>
                  </ul>
                  <button onClick={beginQuiz} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
                    <ArrowRight className="w-4 h-4" /> Begin Assessment
                  </button>
                </div>
              ) : quiz.submitted ? (
                <div className="p-6 text-center">
                  <div className={cn('mb-2 text-5xl font-extrabold', quiz.score >= 80 ? 'text-green-600' : quiz.score >= 60 ? 'text-amber-500' : 'text-red-500')}>
                    {quiz.score}%
                  </div>
                  <p className="mb-1 text-sm text-surface-500">
                    {quiz.selected.filter((selected, index) => selected === questionSet[index]?.answer).length} / {questionSet.length} correct
                  </p>
                  <p className="mb-6 text-base font-semibold text-navy-800">
                    {quiz.score >= 80 ? 'Excellent work!' : quiz.score >= 60 ? 'Good effort!' : 'Keep practising!'}
                  </p>
                  <button onClick={closeQuiz} className="btn-primary w-full text-sm">Close</button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between px-6 pt-5 pb-3">
                    <span className="text-xs font-semibold text-surface-500">Q {quiz.questionIdx + 1} / {questionSet.length}</span>
                    <span className={cn('flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold', timeLeft < 60 ? 'bg-red-50 text-red-600' : 'bg-surface-100 text-navy-700')}>
                      <Clock className="w-3 h-3" /> {mins}:{secs.toString().padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mx-6 mb-4 h-1 overflow-hidden rounded-full bg-surface-100">
                    <div className="h-full rounded-full bg-navy-700 transition-all" style={{ width: `${((quiz.questionIdx + 1) / questionSet.length) * 100}%` }} />
                  </div>

                  <div className="px-6 pb-6">
                    <p className="mb-4 text-sm font-semibold text-navy-800">{questionSet[quiz.questionIdx]?.q}</p>
                    <div className="mb-6 space-y-2.5">
                      {questionSet[quiz.questionIdx]?.options.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => selectAnswer(index)}
                          className={cn(
                            'w-full rounded-xl border-2 px-4 py-2.5 text-left text-sm transition-all',
                            quiz.selected[quiz.questionIdx] === index
                              ? 'border-navy-700 bg-navy-50 font-semibold text-navy-800'
                              : 'border-surface-200 text-surface-700 hover:border-surface-300'
                          )}
                        >
                          <span className="mr-2 font-semibold">{String.fromCharCode(65 + index)}.</span> {option}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-3">
                      <button onClick={cancelActiveQuiz} type="button" className="btn-secondary w-full text-sm">
                        Cancel Assessment
                      </button>
                      <button onClick={nextQuestion} disabled={quiz.selected[quiz.questionIdx] === null} className="btn-primary flex w-full items-center justify-center gap-2 text-sm disabled:opacity-40">
                        {quiz.questionIdx < questionSet.length - 1 ? 'Next Question' : 'Submit'}
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-6">
        <h1 className="text-xl font-bold text-navy-900">Assessments</h1>
        <p className="mt-0.5 text-sm text-surface-500">Skill tests matched from your profile, resume, and academic background</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Completed', value: completed.length.toString(), icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending', value: assessments.filter((assessment) => ['PENDING', 'IN_PROGRESS'].includes(assessment.status)).length.toString(), icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50' },
          { label: 'Avg Score', value: `${avgScore}%`, icon: BarChart3, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Profile Boost', value: '+34%', icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="ia-stat-card">
            <div className="flex items-start justify-between">
              <div>
                <div className="ia-stat-value">{stat.value}</div>
                <div className="ia-stat-label mt-1">{stat.label}</div>
              </div>
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', stat.bg)}>
                <stat.icon className={cn('w-5 h-5', stat.color)} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mb-4 flex items-center gap-2">
        {(['ALL', 'PENDING', 'COMPLETED'] as const).map((currentTab) => (
          <button
            key={currentTab}
            onClick={() => setTab(currentTab)}
            className={cn('rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors', tab === currentTab ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200')}
          >
            {currentTab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {recommendationsLoading && assessments.length === 0 && (
          <div className="ia-card p-5 text-sm text-surface-500">Loading recommended assessments...</div>
        )}
        {!recommendationsLoading && assessments.length === 0 && (
          <div className="ia-card p-5 text-sm text-surface-500">
            No matched assessments yet. Upload your resume or add profile, skills, education, or department details to get backend-matched assessments.
          </div>
        )}
        {filtered.map((assessment, index) => (
          <motion.div
            key={assessment.id}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className={cn('ia-card p-5', assessment.status === 'LOCKED' && 'opacity-60')}
          >
            {(() => {
              const recommendation = recommendationMeta.get(assessment.id);
              return (
                <>
            <div className="mb-3 flex items-start justify-between">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full bg-surface-100 px-2 py-0.5 text-xs text-surface-500">{assessment.category}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', DIFFICULTY_COLORS[assessment.difficulty])}>{assessment.difficulty}</span>
                </div>
                <h3 className="text-sm font-bold text-navy-800">{assessment.title}</h3>
                {recommendation?.reason && (
                  <p className="mt-1 text-xs text-surface-500">{recommendation.reason}</p>
                )}
                {recommendation?.matchedSkills && recommendation.matchedSkills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {recommendation.matchedSkills.slice(0, 4).map((skill) => (
                      <span key={skill} className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {assessment.status === 'COMPLETED' && assessment.score !== null ? (
                <div className={cn('text-lg font-bold', assessment.score >= 85 ? 'text-green-600' : assessment.score >= 70 ? 'text-amber-500' : 'text-red-500')}>
                  {assessment.score}%
                </div>
              ) : assessment.status === 'LOCKED' ? (
                <Lock className="w-4 h-4 text-surface-400" />
              ) : null}
            </div>

            <div className="mb-4 flex items-center gap-4 text-xs text-surface-500">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {assessment.duration} min</span>
              <span>{assessment.questions} questions</span>
              {assessment.completedOn && <span>Done {assessment.completedOn}</span>}
            </div>

            {assessment.status === 'COMPLETED' && assessment.score !== null && (
              <div className="mb-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-surface-500">Score</span>
                  <span className="font-semibold text-navy-800">{assessment.score}/{assessment.maxScore}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-100">
                  <div className={cn('h-full rounded-full', assessment.score >= 85 ? 'bg-green-500' : assessment.score >= 70 ? 'bg-amber-400' : 'bg-red-400')} style={{ width: `${assessment.score}%` }} />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              {assessment.status === 'COMPLETED' ? (
                <>
                  <div className="flex items-center gap-1 text-xs font-semibold text-green-600">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </div>
                  <button onClick={() => startAssessment(assessment)} className="btn-secondary py-1.5 text-xs">Retake</button>
                </>
              ) : assessment.status === 'LOCKED' ? (
                <span className="flex items-center gap-1 text-xs text-surface-400"><Lock className="w-3 h-3" /> Complete previous tests to unlock</span>
              ) : assessment.status === 'IN_PROGRESS' ? (
                <button onClick={() => startAssessment(assessment)} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
                  <ArrowRight className="w-3.5 h-3.5" /> Continue Assessment
                </button>
              ) : (
                <button onClick={() => startAssessment(assessment)} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
                  <Play className="w-3.5 h-3.5" /> Start Assessment
                </button>
              )}
            </div>
                </>
              );
            })()}
          </motion.div>
        ))}
      </div>
    </>
  );
}
