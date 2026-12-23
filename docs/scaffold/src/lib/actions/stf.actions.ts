/**
 * FILE: stf.actions.ts (Next.js Server Actions Layer — Placeholder Logic Flow)
 *
 * LOGIC FLOW:
 * 1. Verify authenticated user session via Supabase Server Client (`getUser()`).
 * 2. Validate payload with `stf.schema.ts`.
 * 3. Delegate to `services/*.ts` and call `revalidatePath('/dashboard/...')`.
 * 4. Return structured `{ ok, data?, error? }` for toast notifications (never raw DB errors).
 */

import { validateGeGrade } from '../validations/stf.schema';
import { submitGeGrade } from '../services/geGrading.service';
import type { GeGradeInput } from '../../types/stf';

export async function gradeStudentAction(input: GeGradeInput) {
  if (!validateGeGrade(input)) {
    return { ok: false, error: 'Score must be between 0 and 100.' };
  }
  return submitGeGrade(input);
}
