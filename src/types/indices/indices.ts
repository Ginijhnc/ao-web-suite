import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import { z } from 'zod';

const grhIdSchema = z.number().int().brand<'GrhId'>();

const directionalEntrySchema = z.strictObject({
	id: z.number().int(),
	up: grhIdSchema,
	down: grhIdSchema,
	left: grhIdSchema,
	right: grhIdSchema,
});

const cuerposEntrySchema = directionalEntrySchema.extend({
	offHeadX: z.number().int(),
	offHeadY: z.number().int(),
});

const fxsEntrySchema = z.strictObject({
	id: z.number().int(),
	animacion: grhIdSchema,
	offX: z.number().int(),
	offY: z.number().int(),
});

const graficosStaticEntrySchema = z.strictObject({
	id: grhIdSchema,
	grafico: z.union([z.string(), z.number()]),
	offX: z.number().int(),
	offY: z.number().int(),
	width: z.number().int(),
	height: z.number().int(),
	css: z.number().int().optional(),
});

const graficosAnimationEntrySchema = z.strictObject({
	id: grhIdSchema,
	frames: z.array(grhIdSchema).min(1),
	velocidad: z.number(),
});

const graficosEntrySchema = z.union([
	graficosAnimationEntrySchema,
	graficosStaticEntrySchema,
]);

export const armasIndiceSchema = z.array(directionalEntrySchema).min(1);
export const cabezasIndiceSchema = z.array(directionalEntrySchema).min(1);
export const cascosIndiceSchema = z.array(directionalEntrySchema).min(1);
export const escudosIndiceSchema = z.array(directionalEntrySchema).min(1);
export const cuerposIndiceSchema = z.array(cuerposEntrySchema).min(1);
export const fxsIndiceSchema = z.array(fxsEntrySchema).min(1);
export const graficosIndiceSchema = z.array(graficosEntrySchema).min(1);

/*
 * Maps each indice name to its Zod schema for runtime validation.
 * Centralizing here avoids a switch in parseIndiceFile and ensures
 * every indice type is covered at compile time via the satisfies check.
 */
export const INDICE_SCHEMAS = {
	[INDICES_NAMES.ARMAS]: armasIndiceSchema,
	[INDICES_NAMES.CABEZAS]: cabezasIndiceSchema,
	[INDICES_NAMES.CASCOS]: cascosIndiceSchema,
	[INDICES_NAMES.CUERPOS]: cuerposIndiceSchema,
	[INDICES_NAMES.ESCUDOS]: escudosIndiceSchema,
	[INDICES_NAMES.FXS]: fxsIndiceSchema,
	[INDICES_NAMES.GRAFICOS]: graficosIndiceSchema,
} as const satisfies Record<IndiceName, z.ZodType>;

/**
 * Maps each índice name to the schema of a single entry, so an entry
 * edited in the Indexador is checked with the same rules as an upload.
 */
export const INDICE_ENTRY_SCHEMAS = {
	[INDICES_NAMES.ARMAS]: directionalEntrySchema,
	[INDICES_NAMES.CABEZAS]: directionalEntrySchema,
	[INDICES_NAMES.CASCOS]: directionalEntrySchema,
	[INDICES_NAMES.CUERPOS]: cuerposEntrySchema,
	[INDICES_NAMES.ESCUDOS]: directionalEntrySchema,
	[INDICES_NAMES.FXS]: fxsEntrySchema,
	[INDICES_NAMES.GRAFICOS]: graficosEntrySchema,
} as const satisfies Record<IndiceName, z.ZodType>;

export type IndiceEntriesByName = {
	[K in IndiceName]: z.infer<(typeof INDICE_SCHEMAS)[K]>;
};

/** A Grh id after upload validation. Only graficos entry ids are Grh ids. */
export type GrhId = z.infer<typeof grhIdSchema>;

/**
 * A directional entry after upload validation. Its Grh ids are `GrhId`,
 * because only data that passed the schema gets the brand.
 */
export type DirectionalEntry = z.infer<typeof directionalEntrySchema>;

/**
 * A directional entry before validation, as raw JSON. Zod brands only
 * its output, so here the Grh ids are plain numbers.
 */
export type DirectionalEntryInput = z.input<typeof directionalEntrySchema>;

export type Direction = Exclude<keyof DirectionalEntry, 'id'>;

export type ArmasIndice = z.infer<typeof armasIndiceSchema>;
export type CabezasIndice = z.infer<typeof cabezasIndiceSchema>;
export type CascosIndice = z.infer<typeof cascosIndiceSchema>;
export type CuerposIndice = z.infer<typeof cuerposIndiceSchema>;
export type EscudosIndice = z.infer<typeof escudosIndiceSchema>;
export type FxsIndice = z.infer<typeof fxsIndiceSchema>;
export type GraficosIndice = z.infer<typeof graficosIndiceSchema>;

export type GraficosStaticEntry = z.infer<
	typeof graficosStaticEntrySchema
>;
export type GraficosAnimationEntry = z.infer<
	typeof graficosAnimationEntrySchema
>;
export type GraficosEntry = GraficosIndice[number];
export type FxsEntry = FxsIndice[number];
