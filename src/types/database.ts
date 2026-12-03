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
	{ success: true; value: T } | { success: false; error: Error };

export type DeleteResult =
	{ success: true } | { success: false; error: Error };

export type ValidationResult =
	| {
			valid: true;
			/** File names already in IDB; avoids a second query on persist. */
			existingKeys?: ReadonlyArray<string>;
			/** Already-validated records; forwarded to skip re-parsing. */
			parsedIndices?: ReadonlyArray<ParsedIndice>;
			/** Already-validated dats; forwarded to skip re-parsing. */
			parsedDats?: ReadonlyArray<ParsedDat>;
	  }
	| { valid: false; message: string };

export type ValidationFn = (
	files: ReadonlyArray<File>,
) => Promise<ValidationResult>;
