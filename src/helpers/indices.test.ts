import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
	armasStripped,
	armasWithZeros,
} from '@Fixtures/indices/armas/valid/armas';
import { cabezasStripped } from '@Fixtures/indices/cabezas/valid/cabezas';
import { describe, it, expect } from 'vitest';
import {
	findDuplicateIds,
	parseIndiceFile,
	scanFieldNames,
	stripZeroSentinels,
} from './indices';

const readFixture = (fixturePath: string): string => {
	return readFileSync(
		resolve(__dirname, '../../fixtures/indices', fixturePath),
		'utf8',
	);
};

describe('stripZeroSentinels', () => {
	it('removes literal 0 placeholders and returns only object entries', () => {
		expect(stripZeroSentinels(armasWithZeros)).toEqual(armasStripped);
	});

	it('returns an empty array when all entries are zero sentinels', () => {
		expect(stripZeroSentinels([0, 0, 0])).toEqual([]);
	});

	it('returns the same entries when there are no zero sentinels', () => {
		expect(stripZeroSentinels(armasStripped)).toEqual(armasStripped);
	});

	it('returns an empty array for an empty input', () => {
		expect(stripZeroSentinels([])).toEqual([]);
	});
});

describe('scanFieldNames', () => {
	it('returns no errors when keys only repeat across different entries', () => {
		expect(
			scanFieldNames(readFixture('cabezas/valid/cabezas.json')),
		).toEqual({ duplicateFields: [], escapedFields: [] });
	});

	it('reports the line and key of every entry with a repeated field', () => {
		expect(
			scanFieldNames(readFixture('fxs/duplicate-fields/fxs.json'))
				.duplicateFields,
		).toEqual([
			{ line: 8, keys: ['offY'] },
			{ line: 15, keys: ['id'] },
		]);
	});

	it('lists a key repeated three times only once', () => {
		expect(
			scanFieldNames('[{"id":1,"up":60,"up":61,"up":62}]')
				.duplicateFields,
		).toEqual([{ line: 1, keys: ['up'] }]);
	});

	it('treats an escaped spelling of a key as the same key', () => {
		expect(
			scanFieldNames('[{"id":1,"up":60,"\\u0075p":61}]')
				.duplicateFields,
		).toEqual([{ line: 1, keys: ['up'] }]);
	});

	it('reports the line and spelling of a key written with an escape', () => {
		expect(
			scanFieldNames('[\n{"id":3,"\\u0075p":4725}\n]').escapedFields,
		).toEqual([{ line: 2, key: '\\u0075p' }]);
	});

	it('does not report an escape inside a value', () => {
		expect(
			scanFieldNames(
				'[{"id":1,"grafico":"a\\u0031","offX":0,"offY":0,"width":32,"height":32}]',
			),
		).toEqual({ duplicateFields: [], escapedFields: [] });
	});

	it('ignores a string value that matches a key name', () => {
		expect(
			scanFieldNames(
				'[{"id":1,"grafico":"id","offX":0,"offY":0,"width":32,"height":32}]',
			),
		).toEqual({ duplicateFields: [], escapedFields: [] });
	});

	it('does not end a string at an escaped quote', () => {
		expect(
			scanFieldNames('[{"id":1,"grafico":"a\\", \\"id","offX":0}]'),
		).toEqual({ duplicateFields: [], escapedFields: [] });
	});
});

describe('findDuplicateIds', () => {
	it('returns an empty array when every id is unique', () => {
		expect(findDuplicateIds(cabezasStripped)).toEqual([]);
	});

	it('returns each repeated id once in the order its first repeat appears', () => {
		expect(
			findDuplicateIds([
				{ id: 1 },
				{ id: 3 },
				{ id: 2 },
				{ id: 3 },
				{ id: 2 },
				{ id: 3 },
			]),
		).toEqual([3, 2]);
	});
});

describe('parseIndiceFile', () => {
	it('parses a valid índice', () => {
		const result = parseIndiceFile(
			'cabezas.json',
			readFixture('cabezas/valid/cabezas.json'),
		);
		expect(result).toEqual({
			success: true,
			parsed: { name: 'cabezas', entries: cabezasStripped },
		});
	});

	it('rejects an índice with duplicate ids', () => {
		const result = parseIndiceFile(
			'cabezas.json',
			readFixture('cabezas/duplicate-ids/cabezas.json'),
		);
		expect(result).toEqual({
			success: false,
			reason: 'duplicate-ids',
			detail: '2, 3',
		});
	});

	it('rejects a repeated field even when its last value passes the schema', () => {
		const result = parseIndiceFile(
			'fxs.json',
			readFixture('fxs/duplicate-fields/fxs.json'),
		);
		expect(result).toEqual({
			success: false,
			reason: 'duplicate-fields',
			detail: 'line 8: offY | line 15: id',
		});
	});

	it('rejects a key written with an escape even when it decodes to a schema field', () => {
		const result = parseIndiceFile(
			'armas.json',
			'[{"id":3,"\\u0075p":4725,"down":4723,"left":4722,"right":4724}]',
		);
		expect(result).toEqual({
			success: false,
			reason: 'schema-mismatch',
			detail: 'line 1: \\u0075p',
		});
	});

	it('accepts an escape inside a value', () => {
		const result = parseIndiceFile(
			'graficos.json',
			'[{"id":1,"grafico":"a\\u0031","offX":0,"offY":0,"width":32,"height":32}]',
		);
		expect(result.success).toBe(true);
	});

	it('rejects an entry with fields the schema does not define', () => {
		const result = parseIndiceFile(
			'armas.json',
			readFixture('armas/unknown-field/armas.json'),
		);
		expect(result.success).toBe(false);
		if (result.success) return;
		expect(result.reason).toBe('schema-mismatch');
		expect(result.detail).toContain('"offHeadX"');
		expect(result.detail).toContain('"offHeadY"');
	});
});
