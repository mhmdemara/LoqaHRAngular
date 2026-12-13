/** AI recruitment assistant models (LoqaHRAPI LoqaHR.Dtos.Ai). */

export interface AiStatus {
  ready: boolean; enabled: boolean; provider: string; model: string; problems: string[]; maskContacts: boolean;
  monthlyLimit: number; usedThisMonth: number; canManage: boolean;
}

export type AiRecommendation = 'StrongMatch' | 'Match' | 'Partial' | 'NoMatch';
export interface AiRequirement { requirement: string; met: 'Yes' | 'Partly' | 'No' | 'Unknown'; evidence?: string; }
export interface AiProfile { currentTitle?: string; totalYears?: number; education?: string; skills: string[]; languages: string[]; certifications: string[]; }
export interface AiScreeningDetails { strengths: string[]; gaps: string[]; requirements: AiRequirement[]; profile: AiProfile; toVerify: string[]; }
export interface AiScreening {
  id: number; applicationId: number; applicationNumber?: string; candidateId: number; candidateName: string; currentTitle?: string; stage: string;
  appliedAt: string; status: 'None' | 'Done' | 'Failed'; score: number; recommendation?: AiRecommendation; summary?: string; details?: AiScreeningDetails;
  usedCv: boolean; language?: string; model?: string; error?: string; screenedAt?: string; screenedByName?: string; humanScore?: number;
}
export interface AiOpeningScreenings { openingId: number; openingTitle: string; applications: number; screened: number; canManage: boolean; items: AiScreening[]; }

export interface AiJobDescription {
  title: string; summary: string; responsibilities: string[]; requirements: string[]; preferred: string[]; benefits: string[];
  descriptionText: string; requirementsText: string;
}
export interface AiQuestion { category: string; question: string; purpose?: string; goodAnswer?: string; followUp?: string; }
export interface AiManagerSummary { headline: string; fit: string; strengths: string[]; concerns: string[]; interviewInsights: string[]; suggestedNextStep?: string; }
export interface AiOutput<T = any> {
  id: number; feature: 'JobDescription' | 'InterviewQuestions' | 'ManagerSummary'; applicationId?: number; openingId?: number; language: string;
  content: T; model?: string; createdAt: string; createdByName?: string;
}

export interface AiUsageRow {
  at: string; feature: string; provider: string; model: string; inputTokens: number; outputTokens: number; durationMs: number; succeeded: boolean;
  error?: string; userName?: string;
}
export interface AiUsage { month: string; requests: number; failed: number; inputTokens: number; outputTokens: number; byFeature: Record<string, number>; recent: AiUsageRow[]; }

export const FOCUSES = ['Technical', 'Behavioral', 'Situational', 'Culture', 'Gaps'];

export const recTone = (r?: string | null): string =>
  r === 'StrongMatch' ? 'ok' : r === 'Match' ? 'info' : r === 'Partial' ? 'warn' : r === 'NoMatch' ? 'bad' : '';

export const scoreTone = (s: number): string => (s >= 85 ? 'ok' : s >= 65 ? 'info' : s >= 45 ? 'warn' : 'bad');

/** The error code of a failed AI call (ResponseDTO.data.code). */
export const aiErrorCode = (res: any): string | null => res?.error?.code ?? res?.data?.code ?? null;
