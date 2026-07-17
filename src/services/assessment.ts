import { TranscriptEntry, formatTranscript } from '../interview/transcript';

export interface AssessmentResult {
  scores: { dimension: string; score: number; weight: number; notes: string; }[];
  strengths: string[];
  improvements: string[];
  recommendedDrill: string;
  overallScore: number;
}

export interface SessionSummary {
  id: string;
  date: string;
  modeId: string;
  modeLabel: string;
  overallScore: number;
}

export async function assessSession(transcript: TranscriptEntry[], modeId: string): Promise<AssessmentResult> {
  if (transcript.length === 0) {
    return {
      scores: [
        { dimension: 'Executive Presence', score: 0, weight: 0.20, notes: 'No responses recorded to evaluate.' },
        { dimension: 'Relevance', score: 0, weight: 0.20, notes: 'No responses recorded to evaluate.' },
        { dimension: 'Structure', score: 0, weight: 0.15, notes: 'No responses recorded to evaluate.' },
        { dimension: 'Evidence', score: 0, weight: 0.15, notes: 'No responses recorded to evaluate.' },
        { dimension: 'SAP/PMO Judgment', score: 0, weight: 0.20, notes: 'No responses recorded to evaluate.' },
        { dimension: 'Conciseness', score: 0, weight: 0.10, notes: 'No responses recorded to evaluate.' },
      ],
      strengths: [],
      improvements: ['Complete a full interview session to receive a detailed assessment.'],
      recommendedDrill: 'Start with a Behavioral Leadership or Final Interview session.',
      overallScore: 0,
    };
  }

  const formattedTranscript = formatTranscript(transcript);

  const response = await fetch('/.netlify/functions/assess-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript: formattedTranscript, modeId }),
  });

  if (!response.ok) {
    let errorDetail = 'Assessment service returned an error.';
    try {
      const errData = await response.json();
      errorDetail = errData.error || errData.details || errorDetail;
    } catch {
      // response wasn't JSON
    }
    throw new Error(errorDetail);
  }

  const raw = await response.json();

  // Transform the server response into our AssessmentResult interface.
  const scoreMap: Record<string, { score: number; justification: string }> = raw.scores || {};
  const dimensionConfig = [
    { key: 'executivePresence', label: 'Executive Presence', weight: 0.20 },
    { key: 'relevance', label: 'Relevance', weight: 0.20 },
    { key: 'structure', label: 'Structure', weight: 0.15 },
    { key: 'evidence', label: 'Evidence', weight: 0.15 },
    { key: 'sapPmoJudgment', label: 'SAP/PMO Judgment', weight: 0.20 },
    { key: 'conciseness', label: 'Conciseness', weight: 0.10 },
  ];

  const scores = dimensionConfig.map((dim) => {
    const rawScore = scoreMap[dim.key] || { score: 0, justification: 'Not evaluated.' };
    const scaledScore = Math.round(rawScore.score * 10);
    return {
      dimension: dim.label,
      score: scaledScore,
      weight: dim.weight,
      notes: rawScore.justification || 'No notes available.',
    };
  });

  const strengths: string[] = (raw.strengths || []).map((s: any) => {
    if (typeof s === 'string') return s;
    if (s.title && s.description) return `${s.title}: ${s.description}`;
    return s.description || s.title || String(s);
  });

  const improvements: string[] = (raw.improvements || []).map((i: any) => {
    if (typeof i === 'string') return i;
    if (i.title && i.description) return `${i.title}: ${i.description}`;
    return i.description || i.title || String(i);
  });

  let recommendedDrill = 'No drill recommendation available.';
  if (typeof raw.recommendedDrill === 'string') {
    recommendedDrill = raw.recommendedDrill;
  } else if (raw.recommendedDrill) {
    recommendedDrill = `${raw.recommendedDrill.mode || 'Practice Drill'}: ${raw.recommendedDrill.reasoning || ''}`;
  }

  const overallScore = raw.overallScore ? Math.round(raw.overallScore * 10) : 0;

  return {
    scores,
    strengths,
    improvements,
    recommendedDrill,
    overallScore,
  };
}

export function saveSessionSummary(summary: SessionSummary): void {
  try {
    const existing = getSessionHistory();
    const updated = [summary, ...existing].slice(0, 20);
    localStorage.setItem('interview-history', JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save session summary', err);
  }
}

export function getSessionHistory(): SessionSummary[] {
  try {
    const stored = localStorage.getItem('interview-history');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (err) {
    console.error('Failed to read session history', err);
  }
  return [];
}

export function clearSessionHistory(): void {
  try {
    localStorage.removeItem('interview-history');
  } catch (err) {
    console.error('Failed to clear session history', err);
  }
}
