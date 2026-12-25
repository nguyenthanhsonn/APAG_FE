import type { EvaluationForm } from '../types';

export function getStudentOfficialResult(form: Pick<EvaluationForm, 'status' | 'finalScore' | 'classification'>) {
  const { status, finalScore, classification } = form;
  if (
    status !== 'finalized' ||
    typeof finalScore !== 'number' ||
    !Number.isFinite(finalScore) ||
    !classification?.trim()
  ) {
    return null;
  }

  return { score: finalScore, classification };
}
