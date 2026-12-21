import fs from 'fs';
import path from 'path';
import { STORE_NAMES } from '@Constants/storage';
import { expect, type Locator, type Page } from '@playwright/test';
import type { LogEntry, LogLevel } from '@Stores/logStore';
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

const getLogsByLevel = async (
	page: Page,
	level: LogLevel,
): Promise<ReadonlyArray<LogEntry>> => {
	const stored = await getLocalStorageItem<{
		state: { entries: ReadonlyArray<LogEntry> };
	}>(page, STORE_NAMES.LOGS);
	const entries = stored?.state.entries ?? [];
	return entries.filter((log) => {
		return log.level === level;
	});
};

const getLastLogMessage = async (
	page: Page,
	level: LogLevel,
): Promise<string | undefined> => {
	const logs = await getLogsByLevel(page, level);
	expect(logs.length).toBeGreaterThan(0);
	return logs[logs.length - 1]?.message;
};

const assertNoLogs = async (
	page: Page,
	level: LogLevel,
): Promise<void> => {
	expect(await getLogsByLevel(page, level)).toHaveLength(0);
};

const assertLastLogEquals = async (
	page: Page,
	level: LogLevel,
	message: string,
): Promise<void> => {
	expect(await getLastLogMessage(page, level)).toBe(message);
};

const assertLastLogContains = async (
	page: Page,
	level: LogLevel,
	text: string,
): Promise<void> => {
	expect(await getLastLogMessage(page, level)).toContain(text);
};

const getBox = async (
	locator: Locator,
): Promise<{
	top: number;
	bottom: number;
	left: number;
	right: number;
}> => {
	const box = await locator.boundingBox();
	if (!box) {
		throw new Error('Element has no bounding box, it is not visible');
	}
	return {
		top: box.y,
		bottom: box.y + box.height,
		left: box.x,
		right: box.x + box.width,
	};
};

export const GeneralTestHelpers = {
	getFilePathsFromDirectory,
	getBox,
	getIdbEntry,
	assertIdbStoreHasKeys,
	assertIdbStoreHasEntry,
	assertIdbStoreIsEmpty,
	getLocalStorageItem,
	assertNoLogs,
	assertLastLogEquals,
	assertLastLogContains,
};
