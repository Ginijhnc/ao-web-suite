import type { IndiceName } from '@Constants/indices';
import type { IndiceRecord } from '@Types/database';
import { INDICE_SCHEMAS, type IndiceEntriesByName } from '@Types/indices';
import type { ValueOf } from '@Types/utility-types';

/**
 * Extracts the lowercase basename (filename without extension) so it
 * can be matched against the IndiceName union. Used before every schema
 * lookup and IDB write so casing in the file name never matters.
 */
export const getIndiceBasename = (fileName: string): IndiceName => {
	const dot = fileName.lastIndexOf('.');
	const base = dot === -1 ? fileName : fileName.slice(0, dot);
	return base.toLowerCase() as IndiceName;
};

/**
 * Removes the literal 0 placeholders that fill empty slots in each
 * índice array. The legacy data converter at
 * https://github.com/horacioMartinez/dakara-client/blob/master/tools/misc/traductor%20de%20indices%20y%20mapas/indices/traductor_indices.py
 * preallocates each result array sized to (max id + buffer) and
 * overwrites only the slots whose ID appears in the source file,
 * leaving an unused 0 in every other position. Consumers want a dense
 * object array with those gaps removed.
 */
export const stripZeroSentinels = (
	raw: ReadonlyArray<unknown>,
): ReadonlyArray<unknown> => {
	return raw.filter((entry) => {
		return entry !== 0;
	});
};

/**
 * Builds the IDB records of freshly uploaded índices. They start
 * without `editedAt`, so an upload clears any edit still pending.
 */
export const buildIndiceRecords = (
	parsedIndices: ReadonlyArray<ParsedIndice>,
	indiceTexts: ReadonlyMap<string, string> | undefined,
): ReadonlyArray<IndiceRecord> => {
	const uploadedAt = Date.now();
	return parsedIndices.map((indice): IndiceRecord => {
		const rawText = indiceTexts?.get(indice.name);
		if (rawText === undefined) {
			throw new Error(`Missing the uploaded text of ${indice.name}`);
		}
		return {
			name: `${indice.name}.json`,
			entries: indice.entries,
			uploadedAt,
			rawText,
		};
	});
};

/** A single entry of any índice. */
export type IndiceEntry = ParsedIndice['entries'][number];

/* Every field name that any índice entry can have. Lets the field
   labels and form rows be checked by the compiler, so a typo or a
   renamed field fails to build. */
export type IndiceEntryField = IndiceEntry extends infer E
	? E extends unknown
		? keyof E
		: never
	: never;

/** Parsed and zero-stripped content of a single índice file. */
export type ParsedIndice = ValueOf<{
	[K in IndiceName]: { name: K; entries: IndiceEntriesByName[K] };
}>;

export type IndiceParseFailureReason =
	| 'invalid-json'
	| 'schema-mismatch'
	| 'duplicate-ids'
	| 'duplicate-fields';

type IndiceParseResult =
	| { success: true; parsed: ParsedIndice }
	| { success: false; reason: IndiceParseFailureReason; detail: string };

export type DuplicateFieldError = {
	line: number;
	keys: ReadonlyArray<string>;
};

type EscapedFieldError = {
	line: number;
	key: string;
};

type FieldNameScan = {
	duplicateFields: ReadonlyArray<DuplicateFieldError>;
	escapedFields: ReadonlyArray<EscapedFieldError>;
};

type ObjectFrame = {
	kind: 'object';
	line: number;
	expectingKey: boolean;
	seen: Set<string>;
	duplicates: Array<string>;
};

type ScanFrame = ObjectFrame | { kind: 'array' };

type ScanState = {
	line: number;
	stack: Array<ScanFrame>;
	duplicateFields: Array<DuplicateFieldError>;
	escapedFields: Array<EscapedFieldError>;
};

/**
 * Returns the innermost object or array the scan is currently inside,
 * or undefined at the top level.
 */
const getTopFrame = (state: ScanState): ScanFrame | undefined => {
	return state.stack[state.stack.length - 1];
};

/**
 * Returns the index of the closing quote of the JSON string that
 * opens at `start`. Skips escaped characters so `\"` never ends it.
 */
const findStringEnd = (text: string, start: number): number => {
	let i = start + 1;
	while (i < text.length && text[i] !== '"') {
		i += text[i] === '\\' ? 2 : 1;
	}
	return i;
};

/**
 * Adds a key to the object being scanned and records it once in
 * `duplicates` when it was already seen in that same object.
 */
const recordKey = (frame: ObjectFrame, key: string): void => {
	if (!frame.seen.has(key)) {
		frame.seen.add(key);
		return;
	}
	if (!frame.duplicates.includes(key)) {
		frame.duplicates.push(key);
	}
};

/**
 * Reads the JSON string that opens at `start` and records it as a key
 * when the enclosing object expects one. A key containing a backslash
 * is also recorded as escaped, since its spelling in the file differs
 * from the name it decodes to. Returns the index right after the
 * closing quote.
 */
const scanString = (
	rawText: string,
	start: number,
	state: ScanState,
): number => {
	const end = findStringEnd(rawText, start);
	const top = getTopFrame(state);
	if (top?.kind !== 'object' || !top.expectingKey) {
		return end + 1;
	}
	const rawKey = rawText.slice(start + 1, end);
	if (rawKey.includes('\\')) {
		state.escapedFields.push({ line: state.line, key: rawKey });
	}
	const key: unknown = JSON.parse(rawText.slice(start, end + 1));
	recordKey(top, String(key));
	return end + 1;
};

/**
 * Leaves the innermost object or array. When it was an object with
 * repeated keys, reports them with the line where the object opened.
 */
const closeFrame = (state: ScanState): void => {
	const closed = state.stack.pop();
	if (closed?.kind !== 'object' || closed.duplicates.length === 0) {
		return;
	}
	state.duplicateFields.push({
		line: closed.line,
		keys: closed.duplicates,
	});
};

/**
 * Marks whether the next string in the innermost object is a key.
 * Does nothing inside an array, where strings are always values.
 */
const setExpectingKey = (
	state: ScanState,
	expectingKey: boolean,
): void => {
	const top = getTopFrame(state);
	if (top?.kind !== 'object') {
		return;
	}
	top.expectingKey = expectingKey;
};

/**
 * Maps each structural JSON character to how it changes the scan
 * state. Characters not listed here (whitespace, digits, literals)
 * never affect which strings are keys.
 */
const SCAN_HANDLERS: Partial<Record<string, (state: ScanState) => void>> =
	{
		'\n': (state) => {
			state.line += 1;
		},
		'{': (state) => {
			state.stack.push({
				kind: 'object',
				line: state.line,
				expectingKey: true,
				seen: new Set(),
				duplicates: [],
			});
		},
		'[': (state) => {
			state.stack.push({ kind: 'array' });
		},
		'}': closeFrame,
		']': closeFrame,
		':': (state) => {
			setExpectingKey(state, false);
		},
		',': (state) => {
			setExpectingKey(state, true);
		},
	};

/**
 * Scans the raw text for field names that JSON.parse would hide:
 * keys repeated inside the same object (JSON.parse keeps only the
 * last value) and keys written with escapes (JSON.parse decodes them,
 * so the schema never sees their spelling). Expects text that
 * JSON.parse already accepted. Duplicates are compared after decoding
 * so an escaped spelling counts as the same key.
 */
export const scanFieldNames = (rawText: string): FieldNameScan => {
	const state: ScanState = {
		line: 1,
		stack: [],
		duplicateFields: [],
		escapedFields: [],
	};
	let i = 0;

	while (i < rawText.length) {
		const char = rawText.charAt(i);
		if (char === '"') {
			i = scanString(rawText, i, state);
			continue;
		}
		SCAN_HANDLERS[char]?.(state);
		i += 1;
	}

	return {
		duplicateFields: state.duplicateFields.sort((a, b) => {
			return a.line - b.line;
		}),
		escapedFields: state.escapedFields,
	};
};

/**
 * Returns every id that appears more than once, each listed once in
 * the order its first repeat was found.
 */
export const findDuplicateIds = (
	entries: ReadonlyArray<{ id: number }>,
): ReadonlyArray<number> => {
	const seen = new Set<number>();
	const duplicates = new Set<number>();

	for (const { id } of entries) {
		if (seen.has(id)) {
			duplicates.add(id);
			continue;
		}
		seen.add(id);
	}

	return [...duplicates];
};

type IndiceParseFailure = Extract<IndiceParseResult, { success: false }>;

/**
 * Runs the raw-text field name checks and returns the first failure,
 * or null when every key is written literally and appears once per
 * entry. Escaped keys are reported first, since a duplicate they
 * cause is only visible after decoding.
 */
const checkFieldNames = (rawText: string): IndiceParseFailure | null => {
	const { duplicateFields, escapedFields } = scanFieldNames(rawText);

	if (escapedFields.length > 0) {
		const detail = escapedFields
			.map((field) => {
				return `line ${field.line}: ${field.key}`;
			})
			.join(' | ');
		return { success: false, reason: 'schema-mismatch', detail };
	}

	if (duplicateFields.length > 0) {
		const detail = duplicateFields
			.map((error) => {
				return `line ${error.line}: ${error.keys.join(', ')}`;
			})
			.join(' | ');
		return { success: false, reason: 'duplicate-fields', detail };
	}

	return null;
};

/**
 * Parses an índice file's raw text: JSON-parses it, strips zero
 * sentinels, then validates against the per-índice Zod schema.
 * Returns a tagged result so callers can pick the right toast
 * message and forward the technical detail to the logger without
 * having to re-parse.
 */
export const parseIndiceFile = (
	fileName: string,
	rawText: string,
): IndiceParseResult => {
	const name = getIndiceBasename(fileName);

	let json: unknown;
	try {
		json = JSON.parse(rawText);
	} catch (error) {
		const detail =
			error instanceof Error ? error.message : String(error);
		return { success: false, reason: 'invalid-json', detail };
	}

	if (!Array.isArray(json)) {
		return {
			success: false,
			reason: 'schema-mismatch',
			detail: 'el archivo debe ser un array JSON',
		};
	}

	const fieldNameFailure = checkFieldNames(rawText);
	if (fieldNameFailure) {
		return fieldNameFailure;
	}

	const result = INDICE_SCHEMAS[name].safeParse(
		stripZeroSentinels(json),
	);

	if (!result.success) {
		return {
			success: false,
			reason: 'schema-mismatch',
			detail: JSON.stringify(result.error.issues, null, 2),
		};
	}

	const duplicateIds = findDuplicateIds(result.data);
	if (duplicateIds.length > 0) {
		return {
			success: false,
			reason: 'duplicate-ids',
			detail: duplicateIds.join(', '),
		};
	}

	return {
		success: true,
		parsed: { name, entries: result.data } as ParsedIndice,
	};
};
