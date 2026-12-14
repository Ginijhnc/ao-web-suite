import { z } from 'zod';

export const metricKindSchema = z.enum(['noisy', 'exact']);

export type MetricKind = z.infer<typeof metricKindSchema>;

export const summaryRowSchema = z.object({
	scenario: z.string(),
	target: z.string(),
	metric: z.string(),
	kind: metricKindSchema,
	round: z.string(),
	n: z.coerce.number(),
	median: z.coerce.number(),
	p90: z.coerce.number(),
	min: z.coerce.number(),
	max: z.coerce.number(),
	mad: z.coerce.number(),
	mean: z.coerce.number(),
});

export type SummaryRow = z.infer<typeof summaryRowSchema>;

export const ALL_ROUNDS = 'all';

export const runMetaSchema = z.object({
	benchmark: z.string().optional(),
	headlineMetric: z.string().optional(),
	date: z.string(),
	rounds: z.number(),
	calibrationMs: z.number().nullable(),
	durationSeconds: z.number(),
	pageErrors: z.number(),
	consoleErrors: z.number(),
	consoleWarnings: z.number(),
});

export type RunMeta = z.infer<typeof runMetaSchema>;
