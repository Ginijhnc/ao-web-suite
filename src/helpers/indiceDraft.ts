import type { IndiceName } from '@Constants/indices';
import { FORM_MESSAGES, INDEXADOR_MESSAGES } from '@Constants/messages';
import type { IndiceEntry, IndiceEntryField } from '@Helpers/indices';
import { INDICE_ENTRY_SCHEMAS } from '@Types/indices';

const INTEGER_PATTERN = /^-?\d+$/;

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

/* a decimal written with a comma ("555,66"), as a Spanish keypad offers.
   Índice files only use a dot, so it gets its own message */
const DECIMAL_COMMA_PATTERN = /^-?\d+,\d+$/;

// finds the zeros in front of a number ("012"), so dropLeadingZeros can remove them
const LEADING_ZEROS_PATTERN = /(^|[^\d.])0+(?=\d)/g;

/** What the user typed in each input of the edit dialog. */
export type EntryDraft = Partial<Record<IndiceEntryField, string>>;

export type FieldErrors = Partial<Record<IndiceEntryField, string>>;

type DraftValue = number | string | ReadonlyArray<number>;

/** The draft fields that could be read as their real type. */
type DraftValues = Partial<Record<IndiceEntryField, DraftValue>>;

type FieldParse =
	| { ok: true; value: DraftValue }
	| { ok: false; error: string };

type DraftCheck = {
	values: DraftValues;
	errors: FieldErrors;
	/** The validated entry, or null while any field has an error. */
	entry: IndiceEntry | null;
};

type DraftCheckInput = {
	name: IndiceName;
	draft: EntryDraft;
};

/**
 * Turns an entry into the strings shown in the edit dialog. Frames
 * become a comma-separated list.
 */
export const entryToDraft = (entry: IndiceEntry): EntryDraft => {
	const draft: EntryDraft = {};
	for (const [field, value] of Object.entries(entry)) {
		draft[field as IndiceEntryField] = Array.isArray(value)
			? value.join(', ')
			: String(value);
	}
	return draft;
};

/**
 * Drops the zeros in front of every number in an input as the user
 * types, so typing 12 into a field holding 0 ("no graphic") gives 12,
 * not 012. A lone 0 and decimals like 0.5 stay as they are. The
 * grafico is an image name, so it is kept as typed.
 */
export const dropLeadingZeros = (
	field: IndiceEntryField,
	text: string,
): string => {
	if (field === 'grafico') {
		return text;
	}
	return text.replace(LEADING_ZEROS_PATTERN, '$1');
};

const parseInteger = (text: string): FieldParse => {
	return INTEGER_PATTERN.test(text)
		? { ok: true, value: Number(text) }
		: { ok: false, error: FORM_MESSAGES.NOT_INTEGER };
};

const parseNumber = (text: string): FieldParse => {
	if (NUMBER_PATTERN.test(text)) {
		return { ok: true, value: Number(text) };
	}
	if (DECIMAL_COMMA_PATTERN.test(text)) {
		return { ok: false, error: FORM_MESSAGES.DECIMAL_COMMA };
	}
	return { ok: false, error: FORM_MESSAGES.NOT_NUMBER };
};

const parseFrames = (text: string): FieldParse => {
	const parts = text.split(',').map((part) => {
		return part.trim();
	});
	const valid = parts.every((part) => {
		return INTEGER_PATTERN.test(part);
	});
	return valid
		? { ok: true, value: parts.map(Number) }
		: {
				ok: false,
				error: INDEXADOR_MESSAGES.EDIT_FIELD_ERRORS.INVALID_FRAMES,
			};
};

// fields that are not whole numbers, every other field is one
const VALUE_PARSERS: Partial<
	Record<IndiceEntryField, (text: string) => FieldParse>
> = {
	frames: parseFrames,
	velocidad: parseNumber,
};

/**
 * Reads one input as the type its field holds. Every input shown is
 * required: css only shows up for entries that already have one.
 */
const parseField = (field: IndiceEntryField, raw: string): FieldParse => {
	const text = raw.trim();
	if (text === '') {
		return { ok: false, error: FORM_MESSAGES.REQUIRED };
	}
	/* a grafico made of digits names a standalone image ("14034.png") and
	   is saved as a number. Anything else names an atlas ("a1", "x22")
	   and is saved as a string, like the spritesheet tool writes them */
	if (field === 'grafico') {
		return {
			ok: true,
			value: INTEGER_PATTERN.test(text) ? Number(text) : text,
		};
	}
	const parse = VALUE_PARSERS[field] ?? parseInteger;
	return parse(text);
};

type ParsedDraft = {
	values: DraftValues;
	inputErrors: FieldErrors;
};

const parseDraft = (draft: EntryDraft): ParsedDraft => {
	const values: DraftValues = {};
	const inputErrors: FieldErrors = {};
	for (const [key, raw] of Object.entries(draft)) {
		const field = key as IndiceEntryField;
		const parsed = parseField(field, raw);
		if (parsed.ok) {
			values[field] = parsed.value;
		} else {
			inputErrors[field] = parsed.error;
		}
	}
	return { values, inputErrors };
};

const hasErrors = (errors: FieldErrors): boolean => {
	return Object.keys(errors).length > 0;
};

/**
 * Puts each schema issue on the field it is about. The checks before
 * the schema cover every known case, so this is only a safety net.
 */
const getSchemaErrors = (
	issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey> }>,
): FieldErrors => {
	const errors: FieldErrors = {};
	for (const issue of issues) {
		const [field] = issue.path;
		if (typeof field === 'string') {
			errors[field as IndiceEntryField] = FORM_MESSAGES.INVALID;
		}
	}
	return errors;
};

/**
 * Validates the edit dialog's inputs and returns the índice entry
 * they describe. Input errors (from parseDraft)
 * are about what was typed, e.g. "12a".
 */
export const checkDraft = ({
	name,
	draft,
}: DraftCheckInput): DraftCheck => {
	const { values, inputErrors } = parseDraft(draft);
	const errors: FieldErrors = {
		...inputErrors,
	};
	if (hasErrors(errors)) {
		return { values, errors, entry: null };
	}

	const result = INDICE_ENTRY_SCHEMAS[name].safeParse(values);
	if (result.success) {
		return { values, errors, entry: result.data };
	}
	return {
		values,
		errors: getSchemaErrors(result.error.issues),
		entry: null,
	};
};

/**
 * The entry as the preview should draw it: the original with every
 * field that could be read from the draft. Fields with an error keep
 * their saved value, so the preview never goes blank while typing.
 */
export const getDraftPreviewEntry = (
	original: IndiceEntry,
	values: DraftValues,
): IndiceEntry => {
	return { ...original, ...values } as IndiceEntry;
};
