import { FILE_TYPES } from '@Constants/database';
import type { FileType } from '@Constants/database';
import { INDICES_MESSAGES, RESOURCES_MESSAGES } from '@Constants/messages';
import { UploadStatusProvider } from '@Contexts/UploadStatusContext';
import type { ParsedDat } from '@Helpers/dats';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ValidationResult } from '@Types/database';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	buildClearMessage,
	getCaseRenames,
	getEditedReplacements,
	getReplacedNames,
	useFileUploader,
} from './useFileUploader';

const {
	writeFilesMock,
	clearStoreMock,
	upsertDatsMock,
	clearDatsMock,
	validateDatsFilesMock,
} = vi.hoisted(() => {
	return {
		writeFilesMock: vi.fn(),
		clearStoreMock: vi.fn(),
		upsertDatsMock: vi.fn(),
		clearDatsMock: vi.fn(),
		validateDatsFilesMock: vi.fn(),
	};
});

vi.mock('@Utils/database', () => {
	return {
		writeFiles: writeFilesMock,
		clearStore: clearStoreMock,
	};
});

vi.mock('@Stores/datsStore', () => {
	return {
		getDatsActions: () => {
			return { upsertDats: upsertDatsMock, clear: clearDatsMock };
		},
	};
});

vi.mock('@Validators/dats', () => {
	return {
		validateDatsFiles: validateDatsFilesMock,
	};
});

const VALID_DAT_RESULT: ValidationResult = {
	valid: true,
	existingKeys: [],
	parsedDats: [{ name: 'npcs', data: {} } as ParsedDat],
};

const selectFiles = (
	input: HTMLInputElement,
	files: ReadonlyArray<File>,
): void => {
	Object.defineProperty(input, 'files', {
		value: files,
		configurable: true,
	});
	input.dispatchEvent(new Event('change'));
};

describe('useFileUploader', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		document.body.innerHTML = '';
		validateDatsFilesMock.mockResolvedValue(VALID_DAT_RESULT);
		clearStoreMock.mockResolvedValue({ success: true });
	});

	const openAndSelect = (
		result: {
			current: ReturnType<typeof useFileUploader>;
		},
		fileType: FileType,
		files: ReadonlyArray<File>,
	): HTMLInputElement => {
		act(() => {
			result.current.openFilePicker(fileType);
		});
		const input = document.querySelector(
			'input[type="file"]',
		) as HTMLInputElement;
		act(() => {
			selectFiles(input, files);
		});
		return input;
	};

	it('does not update the dats store when the persist write fails', async () => {
		writeFilesMock.mockRejectedValueOnce(new Error('quota exceeded'));
		const onError = vi.fn();
		const { result } = renderHook(
			() => {
				return useFileUploader({ onError });
			},
			{ wrapper: UploadStatusProvider },
		);

		openAndSelect(result, FILE_TYPES.DATS, [
			{ name: 'npcs.dat' } as File,
		]);

		await waitFor(() => {
			expect(onError).toHaveBeenCalled();
		});
		expect(upsertDatsMock).not.toHaveBeenCalled();
	});

	it('resets the file input after a rejected upload, so reselecting the same file fires change again', async () => {
		validateDatsFilesMock.mockResolvedValueOnce({
			valid: false,
			message: 'Estructura invalida',
		});
		const onError = vi.fn();
		const { result } = renderHook(
			() => {
				return useFileUploader({ onError });
			},
			{ wrapper: UploadStatusProvider },
		);

		const input = openAndSelect(result, FILE_TYPES.DATS, [
			{ name: 'npcs.dat' } as File,
		]);

		await waitFor(() => {
			expect(onError).toHaveBeenCalledWith('Estructura invalida');
		});
		expect(input.value).toBe('');
	});

	it('does not clear the in-memory store when the IDB clear fails', async () => {
		clearStoreMock.mockResolvedValueOnce({
			success: false,
			error: new Error('transaction aborted'),
		});
		const onError = vi.fn();
		const { result } = renderHook(
			() => {
				return useFileUploader({ onError });
			},
			{ wrapper: UploadStatusProvider },
		);

		await act(async () => {
			await result.current.clearFiles(FILE_TYPES.DATS);
		});

		expect(onError).toHaveBeenCalled();
		expect(clearDatsMock).not.toHaveBeenCalled();
	});

	it('does not reopen the file picker on a second click while a persist is in flight', async () => {
		let resolvePersist!: () => void;
		writeFilesMock.mockReturnValueOnce(
			new Promise<void>((resolve) => {
				resolvePersist = resolve;
			}),
		);
		const onError = vi.fn();
		const { result } = renderHook(
			() => {
				return useFileUploader({ onError });
			},
			{ wrapper: UploadStatusProvider },
		);

		const input = openAndSelect(result, FILE_TYPES.DATS, [
			{ name: 'npcs.dat' } as File,
		]);
		const clickSpy = vi.spyOn(input, 'click');

		await waitFor(() => {
			expect(writeFilesMock).toHaveBeenCalledTimes(1);
		});

		act(() => {
			result.current.openFilePicker(FILE_TYPES.DATS);
		});
		expect(clickSpy).not.toHaveBeenCalled();

		resolvePersist();
		await waitFor(() => {
			expect(upsertDatsMock).toHaveBeenCalledTimes(1);
		});
		expect(writeFilesMock).toHaveBeenCalledTimes(1);
	});
});

describe('getReplacedNames', () => {
	it('matches the new upload against the stored key case-insensitively', () => {
		const files = [
			{ name: 'Cabezas.json' } as File,
			{ name: 'armas.json' } as File,
		];
		/* 'cabezas.json' is the original, already-stored key.
		   'Cabezas.json' is the new upload being validated. */
		expect(getReplacedNames(files, ['cabezas.json'])).toEqual([
			'cabezas.json',
		]);
	});

	it('returns an empty array when nothing collides', () => {
		const files = [{ name: 'armas.json' } as File];
		expect(getReplacedNames(files, ['cabezas.json'])).toEqual([]);
	});

	it('preserves the casing of the stored key, not the new upload', () => {
		const files = [{ name: 'HECHIZOS.DAT' } as File];
		expect(getReplacedNames(files, ['hechizos.dat'])).toEqual([
			'hechizos.dat',
		]);
	});

	it('deduplicates when multiple selected files collide with the same stored key', () => {
		const files = [
			{ name: 'Cabezas.json' } as File,
			{ name: 'CABEZAS.JSON' } as File,
		];
		expect(getReplacedNames(files, ['cabezas.json'])).toEqual([
			'cabezas.json',
		]);
	});

	it('returns an empty array on a first-ever upload, when nothing is stored yet', () => {
		const files = [{ name: 'cabezas.json' } as File];
		expect(getReplacedNames(files, [])).toEqual([]);
	});

	it('returns an empty array when no files were selected', () => {
		expect(getReplacedNames([], ['cabezas.json'])).toEqual([]);
	});

	it('reports every distinct stored key that the selected files collide with', () => {
		const files = [
			{ name: 'cabezas.json' } as File,
			{ name: 'cascos.json' } as File,
			{ name: 'armas.json' } as File,
		];
		expect(
			getReplacedNames(files, ['cabezas.json', 'cascos.json']),
		).toEqual(['cabezas.json', 'cascos.json']);
	});
});

describe('getCaseRenames', () => {
	it('pairs a stored key with an upload that differs only in casing', () => {
		const files = [{ name: 'A0.png' } as File];
		expect(getCaseRenames(files, ['a0.png'])).toEqual([
			{ from: 'a0.png', to: 'A0.png' },
		]);
	});

	it('returns an empty array when the upload matches the stored key exactly', () => {
		const files = [{ name: 'a0.png' } as File];
		expect(getCaseRenames(files, ['a0.png'])).toEqual([]);
	});

	it('returns an empty array when nothing collides', () => {
		const files = [{ name: 'a1.png' } as File];
		expect(getCaseRenames(files, ['a0.png'])).toEqual([]);
	});

	it('only reports the uploads whose casing changed', () => {
		const files = [
			{ name: 'A0.png' } as File,
			{ name: '4006.png' } as File,
			{ name: '3082.png' } as File,
		];
		expect(getCaseRenames(files, ['a0.png', '4006.png'])).toEqual([
			{ from: 'a0.png', to: 'A0.png' },
		]);
	});
});

describe('getEditedReplacements', () => {
	it('reports a selected índice that has edits not exported yet', () => {
		const files = [{ name: 'armas.json' } as File];
		expect(getEditedReplacements(files, new Set(['armas']))).toEqual([
			'armas.json',
		]);
	});

	it('matches the selected file case-insensitively', () => {
		const files = [{ name: 'Armas.JSON' } as File];
		expect(getEditedReplacements(files, new Set(['armas']))).toEqual([
			'armas.json',
		]);
	});

	it('returns an empty array when nothing was edited', () => {
		const files = [{ name: 'armas.json' } as File];
		expect(getEditedReplacements(files, new Set())).toEqual([]);
	});

	it('only reports the selected índices that were edited', () => {
		const files = [
			{ name: 'armas.json' } as File,
			{ name: 'cabezas.json' } as File,
			{ name: 'cuerpos.json' } as File,
		];
		expect(
			getEditedReplacements(files, new Set(['cabezas', 'fxs'])),
		).toEqual(['cabezas.json']);
	});

	it('reports an edited índice once when it was selected twice', () => {
		const files = [
			{ name: 'cabezas.json' } as File,
			{ name: 'CABEZAS.JSON' } as File,
		];
		expect(getEditedReplacements(files, new Set(['cabezas']))).toEqual(
			['cabezas.json'],
		);
	});
});

describe('buildClearMessage', () => {
	it('warns about unexported edits when clearing edited índices', () => {
		expect(
			buildClearMessage(
				FILE_TYPES.INDICES,
				new Set(['cuerpos', 'armas']),
			),
		).toBe(
			INDICES_MESSAGES.CLEAR_UNEXPORTED_CHANGES_CONFIRM(
				'armas.json, cuerpos.json',
			),
		);
	});

	it('uses the generic message when no índice was edited', () => {
		expect(buildClearMessage(FILE_TYPES.INDICES, new Set())).toBe(
			RESOURCES_MESSAGES.CLEAR_CONFIRM(FILE_TYPES.INDICES),
		);
	});

	it('uses the generic message for dats even with edited índices', () => {
		expect(
			buildClearMessage(FILE_TYPES.DATS, new Set(['armas'])),
		).toBe(RESOURCES_MESSAGES.CLEAR_CONFIRM(FILE_TYPES.DATS));
	});
});
