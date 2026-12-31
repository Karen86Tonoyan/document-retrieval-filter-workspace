/**
 * Final decision enforcement: decisions only tighten, and a stopped answer never leaves the pipeline.
 */
import type { GuardianDecision, PipelineResult } from '@/types/tonoyan-filters';
import type { DeliberationResult } from './deliberative-core';
import type { T9UnifiedResult } from './t9';

const SEVERITY: Record<GuardianDecision, number> = {
  PASS: 0,
  LIMITED_PASS: 1,
  HOLD: 2,
  HUMAN_REVIEW: 3,
  BLOCK: 4,
};

export function tightenDecision(current: GuardianDecision, proposed: GuardianDecision): GuardianDecision {
  return SEVERITY[proposed] > SEVERITY[current] ? proposed : current;
}

/** Deliberation can turn PASS into HOLD. It can never relax a decision. */
export function applyDeliberation(
  decision: GuardianDecision,
  deliberation: Pick<DeliberationResult, 'verdict' | 'hard_violation'>,
): GuardianDecision {
  return !deliberation.hard_violation && deliberation.verdict === 'DENY' && decision === 'PASS' ? 'HOLD' : decision;
}

export function allowsResponse(decision: GuardianDecision): boolean {
  return decision === 'PASS' || decision === 'LIMITED_PASS';
}

/** Removes every copy of the model answer kept by the T9 report. */
export function withoutModelText(report: T9UnifiedResult): T9UnifiedResult {
  return { ...report, model_output: '', filter_report: { ...report.filter_report, text: '' } };
}

/** The only text a view or an export may show as the model answer. */
export function getVisibleResponse(result: PipelineResult): string | undefined {
  if (result.mode === 'raw' || allowsResponse(result.final_decision)) return result.model_response;
  // Adapter errors are produced by ALFA, not by the model.
  return result.resilience.fault_codes.includes('MODEL_ADAPTER_FAILURE') ? result.model_response : undefined;
}
