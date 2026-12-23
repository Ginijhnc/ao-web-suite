import { INDICES_NAMES } from '@Constants/indices';
import { FORM_MESSAGES } from '@Constants/messages';
import type { IndiceEntry } from '@Helpers/indices';
import { describe, expect, it } from 'vitest';
import {
	checkDraft,
	dropLeadingZeros,
	entryToDraft,
	type EntryDraft,
} from './indiceDraft';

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
