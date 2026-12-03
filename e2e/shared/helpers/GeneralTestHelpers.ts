import fs from 'fs';
import path from 'path';
import { STORE_NAMES } from '@Constants/storage';
import { expect, type Page } from '@playwright/test';
import type { LogEntry } from '@Stores/logStore';
import type { StoreName } from '@Types/database';

const getFilePathsFromDirectory = (dir: string): Array<string> => {
	return fs
		.readdirSync(dir)
		.filter((f) => {
			return fs.statSync(path.join(dir, f)).isFile();
		})
		.map((f) => {
			return path.join(dir, f);
		});
};

const assertIdbStoreHasKeys = async (
	page: Page,
	dbName: string,
	storeName: StoreName,
	expectedKeys: Array<string>,
): Promise<void> => {
	const keys = await page.evaluate(
		({
			db,
			store,
		}: {
			db: string;
			store: string;
		}): Promise<Array<string>> => {
			return new Promise((resolve) => {
				const request = indexedDB.open(db);
				request.onsuccess = () => {
					const tx = request.result.transaction(
						store,
						'readonly',
					);
					const keysRequest = tx.objectStore(store).getAllKeys();
					keysRequest.onsuccess = () => {
						resolve(keysRequest.result as Array<string>);
					};
				};
			});
		},
		{ db: dbName, store: storeName },
	);
	expect(keys).toEqual(expect.arrayContaining(expectedKeys));
	expect(keys).toHaveLength(expectedKeys.length);
};

const getIdbEntry = async (
	page: Page,
	dbName: string,
	storeName: StoreName,
	key: string,
): Promise<unknown> => {
	return page.evaluate(
		({
			db,
			store,
			k,
		}: {
			db: string;
			store: string;
			k: string;
		}): Promise<unknown> => {
			return new Promise((resolve) => {
				const request = indexedDB.open(db);
				request.onsuccess = () => {
					const tx = request.result.transaction(
						store,
						'readonly',
					);
					const getRequest = tx.objectStore(store).get(k);
					getRequest.onsuccess = () => {
						resolve(getRequest.result);
					};
				};
			});
		},
		{ db: dbName, store: storeName, k: key },
	);
};

/**
 * Asserts that an IDB store entry matches `expectedValue`. `Map` values
 * are converted to plain objects via `deepSerialize` before the value
 * crosses the browser/Node boundary, since `page.evaluate` serializes
 * its return value as JSON and `Map`s would otherwise become `{}`.
 */
const assertIdbStoreHasEntry = async (
	page: Page,
	dbName: string,
	storeName: StoreName,
	key: string,
	expectedValue: unknown,
): Promise<void> => {
	const value = await page.evaluate(
		({
			db,
			store,
			k,
		}: {
			db: string;
			store: string;
			k: string;
		}): Promise<unknown> => {
			const deepSerialize = (source: unknown): unknown => {
				if (source instanceof Map) {
					return Object.fromEntries(
						Array.from(source, ([mapKey, mapValue]) => {
							return [
								String(mapKey),
								deepSerialize(mapValue),
							];
						}),
					);
				}

				if (Array.isArray(source)) {
					return source.map(deepSerialize);
				}

				if (source === null || typeof source !== 'object') {
					return source;
				}

				return Object.fromEntries(
					Object.entries(source as Record<string, unknown>).map(
						([objectKey, objectValue]) => {
							return [objectKey, deepSerialize(objectValue)];
						},
					),
				);
			};

			return new Promise((resolve) => {
				const request = indexedDB.open(db);
				request.onsuccess = () => {
					const tx = request.result.transaction(
						store,
						'readonly',
					);
					const getRequest = tx.objectStore(store).get(k);
					getRequest.onsuccess = () => {
						resolve(deepSerialize(getRequest.result));
					};
				};
			});
		},
		{ db: dbName, store: storeName, k: key },
	);
	expect(value).toEqual(expectedValue);
};

const assertIdbStoreIsEmpty = async (
	page: Page,
	dbName: string,
	storeName: StoreName,
): Promise<void> => {
	const keys = await page.evaluate(
		({
			db,
			store,
		}: {
			db: string;
			store: string;
		}): Promise<Array<string>> => {
			return new Promise((resolve) => {
				const request = indexedDB.open(db);
				request.onsuccess = () => {
					const tx = request.result.transaction(
						store,
						'readonly',
					);
					const keysRequest = tx.objectStore(store).getAllKeys();
					keysRequest.onsuccess = () => {
						resolve(keysRequest.result as Array<string>);
					};
				};
			});
		},
		{ db: dbName, store: storeName },
	);
	expect(keys).toHaveLength(0);
};

const getLocalStorageItem = async <T>(
	page: Page,
	key: string,
): Promise<T | null> => {
	const raw = await page.evaluate((k: string) => {
		return localStorage.getItem(k);
	}, key);
	if (!raw) return null;
	return JSON.parse(raw) as T;
};

const assertNoWarnLogs = async (page: Page): Promise<void> => {
	const stored = await getLocalStorageItem<{
		state: { entries: ReadonlyArray<LogEntry> };
	}>(page, STORE_NAMES.LOGS);
	const entries = stored?.state.entries ?? [];
	const warnLogs = entries.filter((log) => {
		return log.level === 'warn';
	});
	expect(warnLogs).toHaveLength(0);
};

// TO DO - Pendiente: refactorizar para no repetir tanto codigo con assertNoWarnLogs
const assertNoErrorLogs = async (page: Page): Promise<void> => {
	const stored = await getLocalStorageItem<{
		state: { entries: ReadonlyArray<LogEntry> };
	}>(page, STORE_NAMES.LOGS);
	const entries = stored?.state.entries ?? [];
	const errorLogs = entries.filter((log) => {
		return log.level === 'error';
	});
	expect(errorLogs).toHaveLength(0);
};

const assertLastWarnLogEquals = async (
	page: Page,
	message: string,
): Promise<void> => {
	const stored = await getLocalStorageItem<{
		state: { entries: ReadonlyArray<LogEntry> };
	}>(page, STORE_NAMES.LOGS);
	const entries = stored?.state.entries ?? [];
	const warnLogs = entries.filter((log) => {
		return log.level === 'warn';
	});
	expect(warnLogs.length).toBeGreaterThan(0);
	expect(warnLogs[warnLogs.length - 1]?.message).toBe(message);
};

// TO DO - Pendiente: refactorizar para no repetir tanto codigo con assertLastWarnLogEquals
const assertLastErrorLogContains = async (
	page: Page,
	text: string,
): Promise<void> => {
	const stored = await getLocalStorageItem<{
		state: { entries: ReadonlyArray<LogEntry> };
	}>(page, STORE_NAMES.LOGS);
	const entries = stored?.state.entries ?? [];
	const errorLogs = entries.filter((log) => {
		return log.level === 'error';
	});
	expect(errorLogs.length).toBeGreaterThan(0);
	expect(errorLogs[errorLogs.length - 1]?.message).toContain(text);
};

export const GeneralTestHelpers = {
	getFilePathsFromDirectory,
	getIdbEntry,
	assertIdbStoreHasKeys,
	assertIdbStoreHasEntry,
	assertIdbStoreIsEmpty,
	getLocalStorageItem,
	assertNoWarnLogs,
	assertLastWarnLogEquals,
	assertNoErrorLogs,
	assertLastErrorLogContains,
};
