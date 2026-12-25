// @ts-check
/** The order in which the questions are asked, a few words at a time. What they are and their rules: shared/form.js. */
import { SECTIONS } from '../../../shared/form.js';

/** @typedef {import('../../../shared/form.js').Field} Field */
/** @typedef {import('../../../shared/form.js').Answers} Answers */

export const STEPS = /** @type {const} */ ([
  { id: 'name', fields: ['name'] },
  { id: 'gender', fields: ['gender'] },
  { id: 'reach', fields: ['phone', 'email'] },
  { id: 'university', fields: ['university'] },
  { id: 'year', fields: ['year'] },
  { id: 'faculty', fields: ['faculty'] },
  { id: 'newbie', fields: ['newbie'] },
  { id: 'front', fields: ['foFunction', 'foRole'] },
  { id: 'back', fields: ['boFunctions', 'boRole'] },
  { id: 'merch', fields: ['merch'] },
  { id: 'excitement', fields: ['excitement'] },
  { id: 'expectations', fields: ['expectations'] },
  { id: 'clarify', fields: ['clarify'] },
]);
/** @typedef {typeof STEPS[number]['id']} StepId */

/** The steps this visitor goes through; nobody is asked about a role they do not have. @param {Answers} answers */
export const stepsFor = (answers) => STEPS.filter((step) => !SECTIONS.some((s) => s.skip?.(answers) && step.fields.some((f) => s.fields.includes(f))));

/**
 * Where to open the form: the step it was left at, but never past a question that still needs an answer.
 * @param {Answers} answers @param {Partial<Record<Field, string>>} errors @param {unknown} left
 * @returns {StepId}
 */
export function openAt(answers, errors, left) {
  const steps = stepsFor(answers);
  const first = steps.findIndex((s) => s.fields.some((f) => errors[f]));
  const at = steps.findIndex((s) => s.id === left);
  return steps[Math.max(0, first < 0 ? at : Math.min(at, first))].id;
}
