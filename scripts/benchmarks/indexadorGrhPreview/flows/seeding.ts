import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DB_NAME, DB_STORE_NAMES } from '@Constants/database';
import { ROUTES } from '@Constants/routes';
import type { Page } from '@playwright/test';
import { uploadAllAssetsAndNavigate } from '../../../../e2e/overview/flows/overviewSetup';
import { OverviewTestHelpers } from '../../../../e2e/overview/helpers/OverviewTestHelpers';
import { closeSession, launchSession } from '../../shared/chromeSession';
import type { BenchSession, Logger } from '../../shared/chromeSession';
import { GAME_ASSETS_DIR } from '../analysis/targets';
import {
	ASSETS_HASH_FILE,
	BASE_URL,
	PROFILE_DIR,
	VIEWPORT,
} from '../config';
import { installRecorder } from '../page/recorder';

const hashGameAssets = (): string => {
	const hash = crypto.createHash('sha256');
	fs.readdirSync(GAME_ASSETS_DIR, { recursive: true, encoding: 'utf8' })
		.filter((relativePath) => {
			return fs
				.statSync(path.join(GAME_ASSETS_DIR, relativePath))
				.isFile();
		})
		.sort((first, second) => {
			return first.localeCompare(second);
		})
		.forEach((relativePath) => {
			hash.update(relativePath);
			hash.update(
				fs.readFileSync(path.join(GAME_ASSETS_DIR, relativePath)),
			);
		});
	return hash.digest('hex');
};

const readStoredHash = (): string | null => {
	if (!fs.existsSync(ASSETS_HASH_FILE)) {
		return null;
	}
	return fs.readFileSync(ASSETS_HASH_FILE, 'utf8').trim();
};

const countStoredGraphics = (page: Page): Promise<number> => {
	return page.evaluate(
		async ({ dbName, storeName }) => {
			const databases = await indexedDB.databases();
			const exists = databases.some((database) => {
				return database.name === dbName;
			});
			if (!exists) {
				return 0;
			}
			return new Promise<number>((resolve, reject) => {
				const request = indexedDB.open(dbName);
				request.onerror = () => {
					reject(new Error(`Could not open ${dbName}`));
				};
				request.onsuccess = () => {
					const db = request.result;
					if (!db.objectStoreNames.contains(storeName)) {
						db.close();
						resolve(0);
						return;
					}
					const count = db
						.transaction(storeName, 'readonly')
						.objectStore(storeName)
						.count();
					count.onerror = () => {
						db.close();
						reject(new Error(`Could not count ${storeName}`));
					};
					count.onsuccess = () => {
						db.close();
						resolve(count.result);
					};
				};
			});
		},
		{ dbName: DB_NAME, storeName: DB_STORE_NAMES.GRAPHICS },
	);
};

const launchIndexadorSession = (log: Logger): Promise<BenchSession> => {
	return launchSession(
		{
			profileDir: PROFILE_DIR,
			baseUrl: BASE_URL,
			viewport: VIEWPORT,
			initScript: installRecorder,
		},
		log,
	);
};

export const openSeededSession = async (
	log: Logger,
	graphicsFileCount: number,
	canReseed = true,
): Promise<BenchSession> => {
	const hash = hashGameAssets();
	const seeded = readStoredHash() === hash;
	if (!seeded) {
		log('the profile has no copy of the current assets, seeding it');
		fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
	}
	const session = await launchIndexadorSession(log);
	if (!seeded) {
		await uploadAllAssetsAndNavigate(session.page);
		fs.writeFileSync(ASSETS_HASH_FILE, hash);
		return session;
	}
	await session.page.goto(ROUTES.OVERVIEW);
	const stored = await countStoredGraphics(session.page);
	if (stored === graphicsFileCount) {
		await OverviewTestHelpers.waitForOverviewElements(session.page);
		return session;
	}
	await closeSession(session);
	if (!canReseed) {
		throw new Error(
			`The profile has ${stored} graphics after seeding, expected ${graphicsFileCount}`,
		);
	}
	log(
		`the profile has ${stored} graphics instead of ${graphicsFileCount}, seeding it again`,
	);
	fs.rmSync(ASSETS_HASH_FILE, { force: true });
	return openSeededSession(log, graphicsFileCount, false);
};
