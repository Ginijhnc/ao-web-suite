import { INDICES_NAMES } from '@Constants/indices';
import { FORM_MESSAGES, INDEXADOR_MESSAGES } from '@Constants/messages';
import type { IndiceEntry } from '@Helpers/indices';
import type { GraficosIndice } from '@Types/indices';
import { describe, expect, it } from 'vitest';
import {
	checkDraft,
	dropLeadingZeros,
	entryToDraft,
	getDraftPreviewEntry,
	type EntryDraft,
} from './indiceDraft';

// entries taken from the demo graficos.json
const graficos = [
	{
		id: 1,
		offX: 1273,
		offY: 1664,
		grafico: 'a1',
		height: 32,
		width: 32,
		css: 1,
	},
	{ id: 9, offX: 0, offY: 0, grafico: 14034, height: 188, width: 256 },
	{
		id: 15,
		offX: 411,
		offY: 1131,
		grafico: 'a1',
		height: 30,
		width: 11,
		css: 15158,
	},
	{
		id: 16,
		offX: 422,
		offY: 1131,
		grafico: 'a1',
		height: 30,
		width: 11,
		css: 15158,
	},
	{ id: 25, frames: [15, 16], velocidad: 555.5555 },
] as GraficosIndice;

const [grh1, grh9, , , grh25] = graficos as ReadonlyArray<IndiceEntry>;

// weapons point to walk animations
const arma1 = {
	down: 25,
	left: 25,
	right: 25,
	id: 1,
	up: 25,
} as IndiceEntry;

const fx1 = { offY: 32, offX: 0, id: 1, animacion: 25 } as IndiceEntry;

const cuerpo1 = {
	right: 15,
	up: 16,
	down: 15,
	offHeadY: -4,
	offHeadX: 0,
	id: 1,
	left: 16,
} as IndiceEntry;

type CheckOptions = {
	name: Parameters<typeof checkDraft>[0]['name'];
	original: IndiceEntry | undefined;
	changes?: EntryDraft;
};

/** Checks the draft of `original` with `changes` typed over it. */
const check = ({ name, original, changes = {} }: CheckOptions) => {
	if (!original) {
		throw new Error('Missing test entry');
	}
	return checkDraft({
		name,
		draft: { ...entryToDraft(original), ...changes },
	});
};

describe('checkDraft', () => {
	describe('reading the draft back', () => {
		it('gives back the same static Grh when nothing changed', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh1,
			});
			expect(result.errors).toEqual({});
			expect(result.entry).toEqual(grh1);
		});

		it('keeps a numeric grafico a number', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh9,
				changes: { offX: '2' },
			});
			expect(result.entry).toMatchObject({
				grafico: 14034,
				offX: 2,
			});
		});

		it('saves a grafico made of digits as a number, even over an atlas name', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh1,
				changes: { grafico: '14034' },
			});
			expect(result.entry).toMatchObject({ grafico: 14034 });
		});

		it('requires css on an entry that has one', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh1,
				changes: { css: '' },
			});
			expect(result.errors).toEqual({ css: FORM_MESSAGES.REQUIRED });
			expect(result.entry).toBeNull();
		});

		it('reads frames written as a comma-separated list', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh25,
				changes: { frames: '16, 15,16' },
			});
			expect(result.entry).toMatchObject({ frames: [16, 15, 16] });
		});

		it('accepts a negative head offset on a cuerpo', () => {
			const result = check({
				name: INDICES_NAMES.CUERPOS,
				original: cuerpo1,
				changes: { offHeadY: '-12' },
			});
			expect(result.errors).toEqual({});
			expect(result.entry).toMatchObject({ offHeadY: -12 });
		});

		it('accepts a negative offset on an fx', () => {
			const result = check({
				name: INDICES_NAMES.FXS,
				original: fx1,
				changes: { offX: '-10' },
			});
			expect(result.errors).toEqual({});
		});
	});

	describe('input errors', () => {
		it('requires every field', () => {
			const result = check({
				name: INDICES_NAMES.ARMAS,
				original: arma1,
				changes: { up: '  ' },
			});
			expect(result.errors).toEqual({
				up: FORM_MESSAGES.REQUIRED,
			});
			expect(result.entry).toBeNull();
		});

		it('rejects a decimal in a whole number field', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh1,
				changes: { offX: '1.5' },
			});
			expect(result.errors).toEqual({
				offX: FORM_MESSAGES.NOT_INTEGER,
			});
		});

		it('accepts a decimal velocidad but not text', () => {
			const decimal = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh25,
				changes: { velocidad: '300.5' },
			});
			const text = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh25,
				changes: { velocidad: 'rápido' },
			});
			expect(decimal.errors).toEqual({});
			expect(text.errors).toEqual({
				velocidad: FORM_MESSAGES.NOT_NUMBER,
			});
		});

		it('asks for a dot when a decimal velocidad is typed with a comma', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh25,
				changes: { velocidad: '555,66' },
			});
			expect(result.errors).toEqual({
				velocidad: FORM_MESSAGES.DECIMAL_COMMA,
			});
		});

		it('rejects frames with an empty item', () => {
			const result = check({
				name: INDICES_NAMES.GRAFICOS,
				original: grh25,
				changes: { frames: '15,,16' },
			});
			expect(result.errors).toEqual({
				frames: INDEXADOR_MESSAGES.EDIT_FIELD_ERRORS
					.INVALID_FRAMES,
			});
		});
	});
});

describe('dropLeadingZeros', () => {
	it('drops the 0 a field already had when a number is typed after it', () => {
		// casco 2 of the demo data has 0 ("no graphic") in every direction
		expect(dropLeadingZeros('up', '012')).toBe('12');
		expect(dropLeadingZeros('offHeadY', '-04')).toBe('-4');
	});

	it('keeps a lone 0 and zeros inside a number', () => {
		expect(dropLeadingZeros('up', '0')).toBe('0');
		expect(dropLeadingZeros('up', '00')).toBe('0');
		expect(dropLeadingZeros('up', '4700')).toBe('4700');
	});

	it('keeps the 0 of a decimal velocidad', () => {
		expect(dropLeadingZeros('velocidad', '0.5')).toBe('0.5');
		expect(dropLeadingZeros('velocidad', '00.5')).toBe('0.5');
		expect(dropLeadingZeros('velocidad', '555.05')).toBe('555.05');
	});

	it('keeps a grafico as typed, since it is an image name', () => {
		expect(dropLeadingZeros('grafico', '014034')).toBe('014034');
	});
});

describe('getDraftPreviewEntry', () => {
	it('keeps the saved value of a field that cannot be read yet', () => {
		if (!grh1) {
			throw new Error('Missing test entry');
		}
		const { values } = checkDraft({
			name: INDICES_NAMES.GRAFICOS,
			draft: { ...entryToDraft(grh1), offX: '12', width: '-' },
		});
		expect(getDraftPreviewEntry(grh1, values)).toMatchObject({
			offX: 12,
			width: 32,
		});
	});
});
