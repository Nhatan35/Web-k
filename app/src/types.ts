export type NodeKind =
  | 'browser'
  | 'server'
  | 'router'
  | 'dns'
  | 'db'
  | 'cdn'
  | 'lb'
  | 'queue'
  | 'cache'
  | 'phone'
  | 'isp'
  | 'terminal'
  | 'docker'
  | 'attacker';

export interface DiagramNode {
  id: string;
  kind: NodeKind;
  label: string;
  sublabel?: string;
  /** Position in 0..1000 coordinate space */
  x: number;
  /** Position in 0..520 coordinate space */
  y: number;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export type PacketType = 'request' | 'response' | 'event' | 'error' | 'lost' | 'dns' | 'syn';

export interface Packet {
  from: string;
  to: string;
  type: PacketType;
  label?: string;
}

export type StepPhase = 'problem' | 'setup' | 'solution' | 'recap';

export interface Callout {
  kind: 'key' | 'good' | 'changed' | 'myth';
  title?: string;
  text: string;
}

export interface Step {
  title: string;
  shortTitle: string;
  phase: StepPhase;
  body: string;
  callouts?: Callout[];
  visibleNodes: string[];
  highlight?: string[];
  packets: Packet[];
  metrics?: Record<string, string>;
}

export interface TheorySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  code?: {
    language: string;
    caption?: string;
    content: string;
  };
}

export interface MythItem {
  myth: string;
  truth: string;
}

export interface BeginnerAnalogy {
  headline: string;
  story: string;
  mapping: {
    realLife: string;
    techConcept: string;
    meaning: string;
  }[];
}

export interface ReferenceLink {
  label: string;
  url: string;
}

export interface EdgeCaseItem {
  title: string;
  scenario: string;
  impact: string;
  mitigation: string;
}

export interface JuniorVsSeniorItem {
  topic: string;
  junior: string;
  senior: string;
}

export interface DeliverableTask {
  title: string;
  brief: string;
  rubric: string[];
  sampleSolution: string;
}

export interface VivaQuestion {
  role: 'Tech Lead' | 'Security Lead' | 'SRE / Vận hành';
  question: string;
  expectedPoints: string;
}

export interface RealWorldStory {
  app: string;
  tag: string;
  title: string;
  story: string;
  takeaway: string;
}

export interface LabStep {
  title: string;
  instruction: string;
  command?: string;
  expectedOutput?: string;
  tip?: string;
}

export interface LabGuide {
  summary: string;
  tools: string[];
  folderPath?: string;
  steps: LabStep[];
  reflectionQuestions: string[];
}

export type QuestionKind = 'single' | 'incident';

export interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  context?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface InterviewQA {
  question: string;
  answer: string;
}

export type SimulatorId =
  | 'packet-journey'
  | 'tcp-handshake'
  | 'dns-resolver'
  | 'nat-cidr'
  | 'http-builder'
  | 'status-detective'
  | 'cookie-inspector'
  | 'tls-handshake'
  | 'cors-playground'
  | 'cache-sim'
  | 'realtime-compare'
  | 'jwt-decoder'
  | 'lb-sim'
  | 'retry-idempotency'
  | 'rate-limiter'
  | 'websocket-heartbeat'
  | 'oauth-pkce'
  | 'saga-compensation'
  | 'circuit-breaker'
  | 'xss-demo'
  | 'sqli-demo'
  | 'render-strategy'
  | 'queue-dlq'
  | 'waterfall-latency'
  | 'webhook-hmac'
  | 'security-headers'
  | 'range-abr';

export type LessonLevel = 'beginner' | 'intermediate' | 'advanced';

export interface PracticalApplication {
  situation: string;
  howYouUseIt: string;
}

export interface PracticalGoal {
  /** Mục tiêu cốt lõi học xong bài này làm được gì */
  goal: string;
  /** 3-4 tình huống ứng dụng thực tế ngoài đời / đi làm */
  applications: PracticalApplication[];
  /** Ai dùng kiến thức này hằng ngày */
  usedBy: string[];
}

export interface Lesson {
  slug: string;
  module: number;
  order: number;
  code: string;
  title: string;
  subtitle: string;
  minutes: number;
  level: LessonLevel;
  practicalGoal?: PracticalGoal;
  outcomes: string[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  steps: Step[];
  theory: {
    intro: string;
    beginnerAnalogy?: BeginnerAnalogy;
    sections: TheorySection[];
    edgeCases?: EdgeCaseItem[];
    juniorVsSenior?: JuniorVsSeniorItem[];
    myths: MythItem[];
    references: ReferenceLink[];
  };
  realWorld: RealWorldStory[];
  lab: LabGuide;
  simulator?: SimulatorId;
  quiz: QuizQuestion[];
  interview: InterviewQA[];
  deliverable?: DeliverableTask;
  viva?: VivaQuestion[];
}

export interface PlannedLessonMeta {
  slug: string;
  code: string;
  title: string;
  level: LessonLevel;
  available: boolean;
}

export interface ModuleMeta {
  id: number;
  code: string;
  title: string;
  description: string;
  phase: number;
  lessons: PlannedLessonMeta[];
}

export interface GlossaryTerm {
  term: string;
  aliases?: string[];
  viTitle: string;
  definition: string;
  category: string;
  lessonSlug?: string;
}

export interface LessonProgress {
  maxStepReached: number;
  diagramCompleted: boolean;
  quizBestScore?: number;
  quizTotal?: number;
  wrongQuestionIds: string[];
  feynmanNote: string;
  deliverableNote?: string;
  labCheckedSteps?: number[];
  completedAt?: string;
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>;
  completedTerminalTags?: string[];
  solvedSpotIds?: string[];
  lastVisitedSlug?: string;
  theme: 'light' | 'dark';
}
