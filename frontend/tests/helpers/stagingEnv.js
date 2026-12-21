import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND_DIR = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    '..'
);

function parseEnv(contents) {
    const values = {};

    for (const rawLine of contents.split(/\r?\n/)) {
        const line = rawLine.trim();

        if (!line || line.startsWith('#')) continue;

        const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
            line
        );

        if (!match) continue;

        let value = match[2].trim();

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        values[match[1]] = value;
    }

    return values;
}

let loaded = false;

/**
 * Загружает переменные окружения staging из .env.staging и .env.
 * Уже заданные переменные процесса не перезаписываются.
 */
export function loadStagingEnv() {
    if (loaded) return;

    loaded = true;

    for (const filename of ['.env.staging', '.env']) {
        const filePath = path.join(FRONTEND_DIR, filename);

        if (!fs.existsSync(filePath)) continue;

        const values = parseEnv(fs.readFileSync(filePath, 'utf8'));

        for (const [key, value] of Object.entries(values)) {
            if (process.env[key] === undefined) {
                process.env[key] = value;
            }
        }
    }
}

export function getStagingBaseUrl() {
    loadStagingEnv();

    return (
        process.env.STAGING_BASE_URL ||
        process.env.STAGING_URL ||
        'https://voltpu.ru'
    ).replace(/\/+$/, '');
}

export function getStagingApiUrl() {
    loadStagingEnv();

    return (process.env.STAGING_API_URL || getStagingBaseUrl()).replace(
        /\/+$/,
        ''
    );
}
