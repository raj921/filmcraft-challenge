// ponytail: hand-copied from worker/src/plan.ts (Step); ceiling: two copies to keep in sync — extract a shared package when a third consumer appears. The worker validates every plan, so this is shape-only.
export type Step = { id: string; tool: string; label: string; start: number; end: number; cost: number; value?: number };

export const totalCost = (steps: Step[]) => steps.reduce((sum, s) => sum + s.cost, 0);
