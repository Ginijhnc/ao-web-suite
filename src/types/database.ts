import type { DB_STORE_NAMES } from '@Constants/database';
import type { ParsedDat } from '@Helpers/dats';
import type { ParsedIndice } from '@Helpers/indices';
import type { Brand, ValueOf } from '@Types/utility-types';

export type StoreName = ValueOf<typeof DB_STORE_NAMES>;

export type FileMeta = {
	name: string;
	size: number;
	type: string;
};

/** IDB key of a stored graphic ("a0.png"), never a bare basename. */
export type GraphicFileName = Brand<string, 'GraphicFileName'>;

/** IDB record for an uploaded graphics file and its binary data. */
export type StoredGraphic = FileMeta & {
	lastModified: number;
	data: ArrayBuffer;
};

export type IndiceRecord = {
	name: string;
	entries: ParsedIndice['entries'];
	uploadedAt: number;
	/**
	 * File text as uploaded, or as last exported. Kept so an export
	 * only changes the lines of edited entries.
	 */
	rawText: string;
	/** Set by an Indexador edit, removed by an export or a re-upload. */
	editedAt?: number;
};

export type DatRecord = {
	name: string;
	data: ParsedDat['data'];
	uploadedAt: number;
};

/**
 * Union of everything that can be written to IDB. Writes accept only
 * these shapes.
 */
export type DbRecord = StoredGraphic | IndiceRecord | DatRecord;

export type MagicByteCheck = {
	extension: string;
	offset: number;
	bytes: ReadonlyArray<number>;
};

export type GetResult<T> =
	| { success: true; value: T }
	| { success: false; error: Error };

export type DeleteResult =
	| { success: true }
	| { success: false; error: Error };

/**
 * Files already parsed and validated, carried through the upload
 * pipeline so persistence never parses them a second time. Each file
 * type fills only the field it owns.
 */
export type ParsedUploads = {
	parsedIndices?: ReadonlyArray<ParsedIndice>;
	/** Text of each uploaded índice file, keyed by índice name. */
	indiceTexts?: ReadonlyMap<string, string>;
	parsedDats?: ReadonlyArray<ParsedDat>;
};

export type ValidationResult =
	| ({
			valid: true;
			/** File names already in IDB. Avoids a second query on persist. */
			existingKeys?: ReadonlyArray<string>;
	  } & ParsedUploads)
	| { valid: false; message: string };

export type ValidationFn = (
	files: ReadonlyArray<File>,
) => Promise<ValidationResult>;
