// lib/uiDict.ts
//
// Typed shape of the localization dictionaries (app/[lang]/dictionaries/*).
// The parity test (lib/__tests__/i18n.parity.test.ts) keeps es/en in sync.

export type AppDict = Record<string, string>;

export type AnalyzerDict = {
  purposeLabel: string;
  providerPlaceholder: string;
  modelHelper: string;
  modelLabel: string;
  modelPlaceholderDisabled: string;
  modelPlaceholderEnabled: string;
  words_one: string;
  words_other: string;
  tokensApprox: string;
  tryExample: string;
  confirmReplaceExample: string;
  attachButton: string;
  attachHintNoPurpose: string;
  attachHintImage: string;
  attachHint: string;
  attachCount: string;
  attachRemove: string;
  attachTooMany: string;
  attachTooLarge: string;
  attachTotalTooLarge: string;
  attachReadError: string;
  formatLabel: string;
  formatChecklist: string;
  formatJson: string;
  analyzingSteps: string[];
  promptLoaded: string;
  genericError: string;
  /** v1.8.3: shown when /api/analyze answers 429. */
  rateLimited: string;
  editorLabel: string;
};

export type ResultsDict = Record<string, string>;

// ── v1.3.0 sections ─────────────────────────────────────────────────────────

/** Two-mode switcher (Improve Prompt / Find the Best AI). */
export type ModeDict = {
  improveLabel: string;
  bestAiLabel: string;
  improveHint: string;
  bestAiHint: string;
  /** v1.8.9: third mode, Prompt flow. */
  flowLabel: string;
  flowHint: string;
  switcherAria: string;
};

/** v1.8.9 — Prompt flow (/[lang]/flow). */
export type FlowDict = {
  title: string;
  subtitle: string;
  editorLabel: string;
  placeholder: string;
  submitCta: string;
  planning: string;
  examplesLabel: string;
  examples: string[];
  tooShort: string;
  genericError: string;
  rateLimited: string;
  rootLabel: string;
  sourceAi: string;
  sourceBasic: string;
  stepsCount: string;
  parallelCount: string;
  stepLabel: string;
  parallelTag: string;
  usesLabel: string;
  and: string;
  bestAi: string;
  showPrompt: string;
  outputLabel: string;
  copyPrompt: string;
  copied: string;
  improveStep: string;
  markDone: string;
  doneAria: string;
  progress: string;
  copyAll: string;
  editTask: string;
  newTask: string;
  treeAria: string;
  notices: Record<"no_ai" | "budget" | "quota" | "busy" | "error", string>;
  howTitle: string;
  how: string[];
  guideLink: string;
  copyAllTitle: string;
};

/** Find the Best AI experience. */
export type MatcherDict = {
  title: string;
  subtitle: string;
  editorLabel: string;
  submitCta: string;
  analyzing: string;
  bestFit: string;
  matchScore: string;
  confidenceLabel: string;
  confidenceHigh: string;
  confidenceMedium: string;
  confidenceLow: string;
  tieNote: string;
  reasonsTitle: string;
  signalsTitle: string;
  alternativesTitle: string;
  bestAtLabel: string;
  tradeoffLabel: string;
  adaptationTitle: string;
  switchingTitle: string;
  improveCta: string;
  lowConfidenceHint: string;
  emptyPrompt: string;
  genericError: string;
  recommendedModel: string;
};

/** Voice input (both modes). */
export type VoiceDict = {
  /** Idle-state explainer shown next to the mic button. */
  hint: string;
  start: string;
  stop: string;
  cancel: string;
  retry: string;
  recording: string;
  processing: string;
  reviewTitle: string;
  reviewHint: string;
  insert: string;
  append: string;
  discard: string;
  limitsHint: string;
  errorPermissionDenied: string;
  errorNoMicrophone: string;
  errorUnsupported: string;
  errorInsecureContext: string;
  errorEmptyAudio: string;
  errorNoSpeech: string;
  errorTooLarge: string;
  errorTooLong: string;
  errorUnsupportedMedia: string;
  errorTimeout: string;
  errorRateLimited: string;
  errorProvider: string;
  errorNetwork: string;
  errorGeneric: string;
};

/** General app feedback modal (stored in Firestore). */
export type AppFeedbackDict = {
  open: string;
  title: string;
  subtitle: string;
  messageLabel: string;
  messagePlaceholder: string;
  categoryLabel: string;
  categoryBug: string;
  categorySuggestion: string;
  categoryDesign: string;
  categoryResultQuality: string;
  categoryOther: string;
  submit: string;
  cancel: string;
  submitting: string;
  success: string;
  errorTooShort: string;
  errorTooLong: string;
  errorCooldown: string;
  errorGeneric: string;
  close: string;
};

export type UiDict = {
  app: AppDict;
  analyzer: AnalyzerDict;
  results: ResultsDict;
  mode: ModeDict;
  matcher: MatcherDict;
  voice: VoiceDict;
  appFeedback: AppFeedbackDict;
  /** v1.8.0: share button strings (the share page has its own, richer, copy). */
  share: { button: string; copied: string; shareText: string; shareTextSingle: string };
};

/** v1.9.0 — Agent-Ready (/[lang]/agent-ready). The JSON is the source of the shape. */
export type AgentReadyDict = (typeof import("@/app/[lang]/dictionaries/en.json"))["agentReady"];

/** v2.0.0 — the footer sitemap's labels (dict.footer). */
export type FooterDict = (typeof import("@/app/[lang]/dictionaries/en.json"))["footer"];

/** v2.0.0 — the UI around the home hub's dots (dict.hub.dots); titles and bodies live in lib/functions.ts. */
export type HubDotsDict = (typeof import("@/app/[lang]/dictionaries/en.json"))["hub"]["dots"];
