import { useRef, useState } from 'react';
import type { FileType } from '@Constants/database';
import {
	DB_BATCH_SIZE,
	DB_STORE_NAMES,
	FILE_TYPES,
} from '@Constants/database';
import { DATS_ACCEPTED_EXTENSIONS } from '@Constants/dats';
import { GRAPHICS_ACCEPTED_EXTENSIONS } from '@Constants/graphics';
import {
	INDICES_ACCEPTED_EXTENSIONS,
	type IndiceName,
} from '@Constants/indices';
import {
	DATS_MESSAGES,
	GRAPHICS_MESSAGES,
	INDICES_MESSAGES,
	RESOURCES_MESSAGES,
} from '@Constants/messages';
import { useUploadStatus } from '@Contexts/UploadStatusContext';
import { buildIndiceRecords, getIndiceBasename } from '@Helpers/indices';
import { getDatsActions } from '@Stores/datsStore';
import { getGraphicsActions } from '@Stores/graphicsStore';
import {
	getEditedIndiceNames,
	getIndicesActions,
} from '@Stores/indicesStore';
import type {
	DatRecord,
	FileMeta,
	ParsedUploads,
	StoreName,
	StoredGraphic,
	ValidationResult,
} from '@Types/database';
import type { FileTypeConfig } from '@Types/fileUploader';
import { clearStore, writeFiles } from '@Utils/database';
import { truncateNameList } from '@Utils/file';
import { log } from '@Utils/logger';
import { clearTextureCache } from '@Utils/textureCache';
import { Toast } from '@Utils/toast';
import { validateDatsFiles } from '@Validators/dats';
import { validateGraphicsFiles } from '@Validators/graphics';
import { validateIndicesFiles } from '@Validators/indices';

type UseFileUploaderOptions = {
	onError: (message: string) => void;
};

type CaseRename = {
	from: string;
	to: string;
};

export type PendingUpload = {
	fileType: FileType;
	fileArray: ReadonlyArray<File>;
	existingKeys: ReadonlyArray<string>;
	confirmMessage: string;
	parsed: ParsedUploads;
};

const graphicsConfig: FileTypeConfig = {
	accept: GRAPHICS_ACCEPTED_EXTENSIONS,
	store: DB_STORE_NAMES.GRAPHICS,
	validate: validateGraphicsFiles,
	postProcess: (files) => {
		const meta: Array<FileMeta> = files.map((f) => {
			return { name: f.name, size: f.size, type: f.type };
		});
		clearTextureCache();
		getGraphicsActions().addFiles(meta);
	},
	onClear: () => {
		clearTextureCache();
		getGraphicsActions().clear();
	},
	successMessages: {
		uploadSuccess: GRAPHICS_MESSAGES.UPLOAD_SUCCESS,
		uploadReplaced: GRAPHICS_MESSAGES.UPLOAD_REPLACED,
	},
};

const indicesConfig: FileTypeConfig = {
	accept: INDICES_ACCEPTED_EXTENSIONS,
	store: DB_STORE_NAMES.INDICES,
	validate: validateIndicesFiles,
	postProcess: (_files, { parsedIndices }) => {
		getIndicesActions().upsertIndices(parsedIndices ?? []);
	},
	onClear: () => {
		getIndicesActions().clear();
	},
	successMessages: {
		uploadSuccess: INDICES_MESSAGES.UPLOAD_SUCCESS,
		uploadReplaced: INDICES_MESSAGES.UPLOAD_REPLACED,
	},
	buildRecordsFromValidation: ({ parsedIndices, indiceTexts }) => {
		return buildIndiceRecords(parsedIndices ?? [], indiceTexts);
	},
};

const datsConfig: FileTypeConfig = {
	accept: DATS_ACCEPTED_EXTENSIONS,
	store: DB_STORE_NAMES.DATS,
	validate: validateDatsFiles,
	postProcess: (_files, { parsedDats }) => {
		getDatsActions().upsertDats(parsedDats ?? []);
	},
	onClear: () => {
		getDatsActions().clear();
	},
	successMessages: {
		uploadSuccess: DATS_MESSAGES.UPLOAD_SUCCESS,
		uploadReplaced: DATS_MESSAGES.UPLOAD_REPLACED,
	},
	buildRecordsFromValidation: ({ parsedDats }) => {
		const uploadedAt = Date.now();
		return (parsedDats ?? []).map((dat): DatRecord => {
			return {
				name: `${dat.name}.dat`,
				data: dat.data,
				uploadedAt,
			};
		});
	},
};

const FILE_TYPE_CONFIG: Record<FileType, FileTypeConfig> = {
	[FILE_TYPES.GRAPHICS]: graphicsConfig,
	[FILE_TYPES.INDICES]: indicesConfig,
	[FILE_TYPES.DATS]: datsConfig,
};

/**
 * Converts a raw File into a StoredGraphic by reading its binary contents.
 * Needed because IndexedDB stores ArrayBuffers, not File objects directly.
 */
const readFileAsStoredGraphic = (file: File): Promise<StoredGraphic> => {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const data = reader.result;
			if (!(data instanceof ArrayBuffer)) {
				reject(new Error(`Error al leer ${file.name}`));
				return;
			}
			resolve({
				name: file.name,
				size: file.size,
				type: file.type,
				lastModified: file.lastModified,
				data,
			});
		};
		reader.onerror = () => {
			reject(new Error(`Error al leer ${file.name}`));
		};
		reader.readAsArrayBuffer(file);
	});
};

/**
 * Writes one slice of the file array to IDB within a single
 * transaction. Batching prevents holding one massive transaction open
 * for the full upload.
 */
const processGraphicsBatch = async (
	batch: ReadonlyArray<File>,
	storeName: StoreName,
	existingKeys: ReadonlyArray<string>,
): Promise<void> => {
	const records = await Promise.all(batch.map(readFileAsStoredGraphic));
	/* old keys to delete, e.g. a0.png when A0.png is uploaded. IDB keys
	   are case-sensitive, so the put alone would keep both files */
	const staleKeys = getCaseRenames(batch, existingKeys).map((rename) => {
		return rename.from;
	});
	await writeFiles(storeName, records, staleKeys);
};

/**
 * Processes each batch in sequence, waiting for one IDB transaction
 * to complete before starting the next. Terminates when all batches
 * have been written.
 */
const runBatchesSequentially = (
	batches: ReadonlyArray<ReadonlyArray<File>>,
	config: FileTypeConfig,
	existingKeys: ReadonlyArray<string>,
	index: number,
): Promise<void> => {
	const batch = batches[index];
	if (!batch) {
		return Promise.resolve();
	}
	return processGraphicsBatch(batch, config.store, existingKeys).then(
		() => {
			return runBatchesSequentially(
				batches,
				config,
				existingKeys,
				index + 1,
			);
		},
	);
};

/**
 * Splits the file array into DB_BATCH_SIZE slices and runs them
 * sequentially to avoid overwhelming IDB with parallel transactions.
 */
const processGraphics = async (
	fileArray: ReadonlyArray<File>,
	config: FileTypeConfig,
	existingKeys: ReadonlyArray<string>,
): Promise<void> => {
	const batches: Array<ReadonlyArray<File>> = [];
	for (let i = 0; i < fileArray.length; i += DB_BATCH_SIZE) {
		batches.push(fileArray.slice(i, i + DB_BATCH_SIZE));
	}
	await runBatchesSequentially(batches, config, existingKeys, 0);
	warnCaseRenames(getCaseRenames(fileArray, existingKeys));
};

/**
 * Runs the validator for the given file type and calls onError on
 * failure. Returns the ValidationResult.
 */
const runValidation = async (
	fileType: FileType,
	files: ReadonlyArray<File>,
	onError: (message: string) => void,
): Promise<ValidationResult> => {
	const result = await FILE_TYPE_CONFIG[fileType].validate(files);
	if (!result.valid) {
		onError(result.message);
	}
	return result;
};

/**
 * Returns the names of the existing IDB records that a newly selected
 * file would overwrite, matched case-insensitively. Returns the
 * stored key's casing, not the new upload's, since it's the already-
 * persisted file that the user is being warned about replacing.
 */
export const getReplacedNames = (
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
): ReadonlyArray<string> => {
	const existingByLowerCase = new Map(
		existingKeys.map((k) => {
			return [k.toLowerCase(), k];
		}),
	);
	const replaced = new Set<string>();
	for (const f of files) {
		const existingKey = existingByLowerCase.get(f.name.toLowerCase());
		if (existingKey !== undefined) {
			replaced.add(existingKey);
		}
	}
	return Array.from(replaced);
};

/**
 * Returns the file names of the selected índices that have edits not
 * exported yet. Replacing them would throw those edits away, so the
 * confirmation says so. Matched case-insensitively, like the keys.
 */
export const getEditedReplacements = (
	files: ReadonlyArray<File>,
	editedNames: ReadonlySet<IndiceName>,
): ReadonlyArray<string> => {
	const replaced = new Set(
		files.flatMap((f) => {
			const name = getIndiceBasename(f.name);
			return editedNames.has(name) ? [`${name}.json`] : [];
		}),
	);
	return Array.from(replaced);
};

/**
 * Returns the stored keys that an upload matches only when casing is
 * ignored, paired with the new name. IDB keys are case-sensitive, so
 * the stored key has to be deleted or it survives the replacement.
 */
export const getCaseRenames = (
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
): ReadonlyArray<CaseRename> => {
	const existingByLowerCase = new Map(
		existingKeys.map((k) => {
			return [k.toLowerCase(), k];
		}),
	);
	return files.flatMap((f) => {
		const existingKey = existingByLowerCase.get(f.name.toLowerCase());
		if (existingKey === undefined || existingKey === f.name) {
			return [];
		}
		return [{ from: existingKey, to: f.name }];
	});
};

/**
 * Returns a truncated, comma-joined list of file names that overwrite
 * an existing IDB record, or null when no replacements occurred. Used
 * by persistAndNotify to pick between the success and replaced toasts.
 */
const formatReplacedList = (
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
	truncateAt: number,
): string | null => {
	const replaced = getReplacedNames(files, existingKeys);
	if (replaced.length === 0) {
		return null;
	}
	return truncateNameList(replaced, truncateAt);
};

/**
 * Logs every graphic whose stored name changed casing. The replace
 * dialog truncates its list, so the log is the only full record.
 */
const warnCaseRenames = (renames: ReadonlyArray<CaseRename>): void => {
	if (renames.length === 0) {
		return;
	}
	const pairs = renames
		.map((rename) => {
			return `${rename.from} -> ${rename.to}`;
		})
		.join(', ');
	log.warn(
		`Graphics upload: replaced names that differ only in casing: ${pairs}`,
	);
};

/**
 * Builds the replace dialog text. Graphics get their own message when a
 * stored name changes casing, since indices and dats store lowercased
 * keys.
 */
const buildReplaceMessage = (
	fileType: FileType,
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
	replacedNames: ReadonlyArray<string>,
): string => {
	const list = truncateNameList(replacedNames);
	const caseRenames =
		fileType === FILE_TYPES.GRAPHICS
			? getCaseRenames(files, existingKeys)
			: [];
	const newNames = truncateNameList(
		caseRenames.map(({ to }) => {
			return to;
		}),
	);
	// one file replaced, and it keeps its casing
	if (caseRenames.length === 0 && replacedNames.length === 1) {
		return RESOURCES_MESSAGES.UPLOAD_REPLACE_CONFIRM_SINGLE(list);
	}
	// several files replaced, and all of them keep their casing
	if (caseRenames.length === 0) {
		return RESOURCES_MESSAGES.UPLOAD_REPLACE_CONFIRM_MULTIPLE(
			list,
			replacedNames.length,
		);
	}
	// one file replaced, and its casing changes
	if (replacedNames.length === 1) {
		return GRAPHICS_MESSAGES.REPLACE_CASE_CONFIRM_SINGLE(
			list,
			newNames,
		);
	}
	// several files replaced, and at least one of them changes casing
	return GRAPHICS_MESSAGES.REPLACE_CASE_CONFIRM_MULTIPLE(
		list,
		replacedNames.length,
		newNames,
		caseRenames.length,
	);
};

/**
 * Builds the "Borrar" dialog text. Clearing índices with edits not
 * exported yet gets a stronger warning, since those edits are lost.
 */
export const buildClearMessage = (
	fileType: FileType,
	editedNames: ReadonlySet<IndiceName>,
): string => {
	if (fileType !== FILE_TYPES.INDICES || editedNames.size === 0) {
		return RESOURCES_MESSAGES.CLEAR_CONFIRM(fileType);
	}
	const fileNames = [...editedNames].sort().map((name) => {
		return `${name}.json`;
	});
	return INDICES_MESSAGES.CLEAR_UNEXPORTED_CHANGES_CONFIRM(
		truncateNameList(fileNames),
	);
};

/**
 * Builds the replace dialog text. Replacing an índice with edits not
 * exported yet gets a stronger warning, since those edits are lost.
 */
const buildConfirmMessage = (
	fileType: FileType,
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
	replacedNames: ReadonlyArray<string>,
): string => {
	const editedNames =
		fileType === FILE_TYPES.INDICES
			? getEditedReplacements(files, getEditedIndiceNames())
			: [];
	if (editedNames.length > 0) {
		return INDICES_MESSAGES.UPLOAD_REPLACE_EDITED_CONFIRM(
			truncateNameList(editedNames),
		);
	}
	return buildReplaceMessage(
		fileType,
		files,
		existingKeys,
		replacedNames,
	);
};

/**
 * Separated from the file-input change handler so the handler only
 * owns the input lifecycle (reading files, resetting the value) and
 * not the validate-persist-notify flow.
 */
const runUpload = async (
	fileType: FileType,
	fileArray: ReadonlyArray<File>,
	setIsUploading: (isUploading: boolean) => void,
	setPendingUpload: (pending: PendingUpload | null) => void,
	onError: (message: string) => void,
): Promise<void> => {
	const result = await runValidation(fileType, fileArray, onError);
	if (!result.valid) {
		return;
	}

	const parsed: ParsedUploads = {
		parsedIndices: result.parsedIndices,
		indiceTexts: result.indiceTexts,
		parsedDats: result.parsedDats,
	};
	const replacedNames = getReplacedNames(
		fileArray,
		result.existingKeys ?? [],
	);

	if (replacedNames.length > 0) {
		setPendingUpload({
			fileType,
			fileArray,
			existingKeys: result.existingKeys ?? [],
			confirmMessage: buildConfirmMessage(
				fileType,
				fileArray,
				result.existingKeys ?? [],
				replacedNames,
			),
			parsed,
		});
		return;
	}

	setIsUploading(true);
	await persistAndNotify(
		fileType,
		fileArray,
		result.existingKeys ?? [],
		parsed,
		onError,
	);
	setIsUploading(false);
};

/**
 * Persists the validated batch and runs the file type's post-process
 * step, then surfaces a success toast.
 */
const persistAndNotify = async (
	fileType: FileType,
	files: ReadonlyArray<File>,
	existingKeys: ReadonlyArray<string>,
	parsed: ParsedUploads,
	onError: (message: string) => void,
): Promise<void> => {
	const config = FILE_TYPE_CONFIG[fileType];
	try {
		// is it a dat/indice file?
		if (config.buildRecordsFromValidation) {
			const records = config.buildRecordsFromValidation(parsed);
			await writeFiles(config.store, records);
		} else {
			await processGraphics(files, config, existingKeys);
		}
	} catch (error) {
		const message =
			error instanceof Error ? error.message : String(error);
		log.error(message);
		onError(
			'Error al guardar los archivos. No se guardó ningún archivo.',
		);
		return;
	}
	config.postProcess(files, parsed);

	const replacedList = formatReplacedList(files, existingKeys, 3);
	if (!replacedList) {
		Toast.success(config.successMessages.uploadSuccess);
		return;
	}
	Toast.success(config.successMessages.uploadReplaced(replacedList));
};

export const useFileUploader = ({ onError }: UseFileUploaderOptions) => {
	const inputRef = useRef<HTMLInputElement | null>(null);
	const { isUploading, setIsUploading } = useUploadStatus();
	const [pendingUpload, setPendingUpload] =
		useState<PendingUpload | null>(null);

	/**
	 * Returns an async handler for the file input's change event, closed over
	 * the current fileType config so each picker invocation gets its own handler.
	 */
	const createFileChangeHandler = (
		fileType: FileType,
	): (() => Promise<void>) => {
		return async (): Promise<void> => {
			const currentInput = inputRef.current;
			if (!currentInput?.files || currentInput.files.length === 0) {
				return;
			}
			const fileArray = Array.from(currentInput.files);
			await runUpload(
				fileType,
				fileArray,
				setIsUploading,
				setPendingUpload,
				onError,
			);
			currentInput.value = '';
		};
	};

	/**
	 * Opens a native file picker scoped to the given FileType, then processes
	 * and persists the selected files to the corresponding IDB store.
	 */
	const openFilePicker = (fileType: FileType): void => {
		if (isUploading) {
			return;
		}

		let input = inputRef.current;
		if (!input) {
			input = document.createElement('input');
			input.type = 'file';
			input.multiple = true;
			input.style.display = 'none';
			document.body.appendChild(input);
			inputRef.current = input;
		}

		input.accept = FILE_TYPE_CONFIG[fileType].accept;
		input.onchange = createFileChangeHandler(fileType);

		input.click();
	};

	const confirmPendingUpload = async (): Promise<void> => {
		if (!pendingUpload) {
			return;
		}
		setPendingUpload(null);
		setIsUploading(true);
		await persistAndNotify(
			pendingUpload.fileType,
			pendingUpload.fileArray,
			pendingUpload.existingKeys,
			pendingUpload.parsed,
			onError,
		);
		setIsUploading(false);
	};

	const cancelPendingUpload = (): void => {
		setPendingUpload(null);
	};

	const clearFiles = async (fileType: FileType) => {
		const config = FILE_TYPE_CONFIG[fileType];
		const result = await clearStore(config.store);
		if (result.success) {
			config.onClear();
			Toast.success(RESOURCES_MESSAGES.CLEAR_SUCCESS(fileType));
		} else {
			const message = `Error al limpiar ${fileType}: ${result.error.message}`;
			log.error(message);
			onError(message);
		}
		return result;
	};

	return {
		openFilePicker,
		clearFiles,
		isUploading,
		pendingUpload,
		confirmPendingUpload,
		cancelPendingUpload,
	};
};
