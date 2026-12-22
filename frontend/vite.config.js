import { copyFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import Footer from './src/components/layout/Footer.jsx';
import Header from './src/components/layout/Header.jsx';

const PAGE_BY_FILE = {
    'admin.html': 'admin',
    'events.html': 'events',
    'index.html': 'home',
    'lk.html': 'lk',
};

function getPageName(filename = '') {
    const file = filename.split(/[\\/]/).pop();
    return PAGE_BY_FILE[file] ?? 'home';
}

function prerenderLayout() {
    return {
        name: 'prerender-layout',
        transformIndexHtml: {
            order: 'post',
            handler(html, context) {
                const page = getPageName(context.filename || context.path);
                const header = renderToStaticMarkup(
                    React.createElement(Header, { page })
                );
                const footer = renderToStaticMarkup(
                    React.createElement(Footer)
                );

                return html
                    .replace(
                        '<div id="header-root"></div>',
                        `<div id="header-root">${header}</div>`
                    )
                    .replace(
                        '<div id="footer-root"></div>',
                        `<div id="footer-root">${footer}</div>`
                    );
            },
        },
    };
}

const CLEAN_PAGES = ['admin', 'events', 'lk'];

function cleanUrls() {
    const getPageMatch = url => {
        const [pathname, query] = (url || '').split('?');
        const match = /^\/?(admin|events|lk)\/?$/.exec(pathname || '');
        return { match, query };
    };

    return {
        name: 'clean-urls',
        configureServer(server) {
            server.middlewares.use((req, _res, next) => {
                const { match, query } = getPageMatch(req.url);
                if (match) {
                    req.url = `/${match[1]}.html${query ? `?${query}` : ''}`;
                }
                next();
            });
        },
        configurePreviewServer(server) {
            server.middlewares.use((req, _res, next) => {
                const { match, query } = getPageMatch(req.url);
                if (match) {
                    req.url = `/${match[1]}/index.html${query ? `?${query}` : ''}`;
                }
                next();
            });
        },
        closeBundle() {
            const distDir = resolve(import.meta.dirname, 'dist');

            for (const page of CLEAN_PAGES) {
                const pageDir = join(distDir, page);
                mkdirSync(pageDir, { recursive: true });
                copyFileSync(
                    join(distDir, `${page}.html`),
                    join(pageDir, 'index.html')
                );
            }
        },
    };
}

export default defineConfig({
    plugins: [
        react(),
        prerenderLayout(),
        cleanUrls(),
        viteStaticCopy({
            targets: [
                {
                    src: 'images',
                    dest: '.',
                },
                {
                    src: 'fonts',
                    dest: '.',
                },
                {
                    src: 'sw.js',
                    dest: '.',
                },
            ],
        }),
        
    ],

    base: './',

    build: {
        rollupOptions: {
            input: {
                home: resolve(import.meta.dirname, 'index.html'),
                profile: resolve(import.meta.dirname, 'lk.html'),
                events: resolve(import.meta.dirname, 'events.html'),
                admin: resolve(import.meta.dirname, 'admin.html'),
            },
        },
    },
    server: {
        proxy: {
            '/uploads': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
        },
    },
});
