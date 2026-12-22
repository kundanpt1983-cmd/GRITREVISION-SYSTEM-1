import type { Question } from '../types/grit';

export type CoachLang = 'en' | 'hi';

export interface LookalikeQuestion {
  q: string;
  opts: string[];
  ans: number;
  exp: string;
  redPen: string;
}

export async function requestCoachMessage(params: {
  mode: 'hint' | 'explain';
  lang: CoachLang;
  question: Question;
  chapterName?: string;
  studentPick?: string;
}): Promise<string> {
  const { mode, lang, question, chapterName, studentPick } = params;
  const correctAnswer =
    question.qType === 'numeric'
      ? String(question.numericAns ?? question.opts[0] ?? '')
      : question.opts[question.ans] ?? '';

  const res = await fetch('/api/coach/hint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode,
      lang,
      question: question.q,
      chapter: chapterName || question.ch,
      box: question.box,
      options: question.qType === 'numeric' ? [] : question.opts,
      correctAnswer,
      studentPick: studentPick || '',
      explanation: question.exp,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error || 'AI Coach is temporarily unavailable.');
  }
  return data.text;
}

export async function requestLookalikeQuestion(params: {
  lang: CoachLang;
  question: Question;
  chapterName?: string;
}): Promise<LookalikeQuestion> {
  const { lang, question, chapterName } = params;
  const res = await fetch('/api/coach/lookalike', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lang,
      question: question.q,
      chapter: chapterName || question.ch,
      box: question.box,
      redPen: question.redPen,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<LookalikeQuestion> & {
    error?: string;
  };
  if (
    !res.ok ||
    !data.q ||
    !Array.isArray(data.opts) ||
    data.opts.length !== 4 ||
    typeof data.ans !== 'number'
  ) {
    throw new Error(data.error || 'Could not generate a lookalike question right now.');
  }

  return {
    q: data.q,
    opts: data.opts,
    ans: data.ans,
    exp: data.exp || '',
    redPen: data.redPen || '',
  };
}
