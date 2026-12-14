import fs from 'node:fs';
import { chromium } from '@playwright/test';
import type { BrowserContext, CDPSession, Page } from '@playwright/test';
import { startProcessMonitor } from './processMonitor';
import type { ProcessMonitor } from './processMonitor';

export type Logger = (message: string) => void;

export type SessionEvents = {
	pageErrors: number;
	consoleErrors: number;
	consoleWarnings: number;
};

export type BenchSession = {
	context: BrowserContext;
	page: Page;
	cdp: CDPSession;
	monitor: ProcessMonitor;
	events: SessionEvents;
};

export type SessionOptions = {
	profileDir: string;
	baseUrl: string;
	viewport: { width: number; height: number };
	initScript: () => void;
};

export const createLogger = (logFile: string): Logger => {
	const startedAt = Date.now();
	return (message) => {
		const seconds = Math.round((Date.now() - startedAt) / 1000);
		process.stdout.write(`[bench] ${seconds}s ${message}\n`);
		fs.appendFileSync(
			logFile,
			`${new Date().toISOString()} ${message}\n`,
		);
	};
};

const getChromeArgs = (
	viewport: SessionOptions['viewport'],
): Array<string> => {
	return [
		'--disable-background-timer-throttling',
		'--disable-backgrounding-occluded-windows',
		'--disable-renderer-backgrounding',
		'--disable-features=CalculateNativeWinOcclusion',
		`--window-size=${viewport.width + 16},${viewport.height + 140}`,
	];
};

const watchPage = (page: Page, log: Logger): SessionEvents => {
	const events: SessionEvents = {
		pageErrors: 0,
		consoleErrors: 0,
		consoleWarnings: 0,
	};
	page.on('pageerror', (error) => {
		events.pageErrors += 1;
		log(`page error: ${error.message}`);
	});
	page.on('console', (message) => {
		if (message.type() === 'error') {
			events.consoleErrors += 1;
			log(`console error: ${message.text()}`);
		}
		if (message.type() === 'warning') {
			events.consoleWarnings += 1;
			log(`console warning: ${message.text()}`);
		}
	});
	page.on('crash', () => {
		log('page crashed');
	});
	return events;
};

export const launchSession = async (
	options: SessionOptions,
	log: Logger,
): Promise<BenchSession> => {
	const monitorPromise = startProcessMonitor(options.profileDir);
	const context = await chromium
		.launchPersistentContext(options.profileDir, {
			channel: 'chrome',
			headless: false,
			viewport: options.viewport,
			deviceScaleFactor: 1,
			baseURL: options.baseUrl,
			args: getChromeArgs(options.viewport),
			serviceWorkers: 'block',
		})
		.catch(async (error: unknown) => {
			(await monitorPromise).stop();
			throw error;
		});
	await context.addInitScript(options.initScript);
	const page = context.pages()[0] ?? (await context.newPage());
	const events = watchPage(page, log);
	const cdp = await context.newCDPSession(page);
	await cdp.send('Network.clearBrowserCache');
	await cdp.send('Storage.clearDataForOrigin', {
		origin: new URL(options.baseUrl).origin,
		storageTypes: 'service_workers,cache_storage',
	});
	await cdp.send('Performance.enable');
	const monitor = await monitorPromise;
	return { context, page, cdp, monitor, events };
};

export const closeSession = async (
	session: BenchSession,
): Promise<void> => {
	session.monitor.stop();
	await session.context.close();
};
