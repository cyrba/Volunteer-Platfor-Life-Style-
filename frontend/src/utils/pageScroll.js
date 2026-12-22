const HASH_TARGET_TIMEOUT = 4000;
const HASH_SETTLE_TIMEOUT = 3000;
const PRELOADER_TIMEOUT = 2500;

function getTargetForHash(hash) {
    if (!hash) return null;

    try {
        return document.querySelector(hash);
    } catch {
        return null;
    }
}

function hideHashFromAddressBar() {
    if (!window.location.hash) return;

    history.replaceState(
        history.state,
        '',
        window.location.pathname + window.location.search
    );
}

function getTargetTop(target) {
    return target.getBoundingClientRect().top + window.scrollY;
}

function waitForPreloader() {
    if (!document.getElementById('preloader')) return Promise.resolve();

    return new Promise(resolve => {
        let finished = false;

        function finish() {
            if (finished) return;
            finished = true;
            window.removeEventListener('preloader:hidden', finish);
            clearTimeout(timer);
            resolve();
        }

        const timer = setTimeout(finish, PRELOADER_TIMEOUT);
        window.addEventListener('preloader:hidden', finish);
    });
}

function scrollToHash(hash, behavior = 'smooth') {
    const target = getTargetForHash(hash);

    if (!target) return false;

    target.scrollIntoView({
        behavior,
        block: 'start',
    });

    return true;
}

function waitForHashTarget(token, getToken, hash) {
    if (getTargetForHash(hash)) return Promise.resolve(true);

    return new Promise(resolve => {
        let finished = false;

        function finish(found) {
            if (finished) return;
            finished = true;
            observer.disconnect();
            clearTimeout(timer);
            resolve(found);
        }

        function tryFindTarget() {
            if (getToken() !== token) {
                finish(false);
                return;
            }

            if (getTargetForHash(hash)) finish(true);
        }

        const observer = new MutationObserver(tryFindTarget);
        const timer = setTimeout(() => finish(false), HASH_TARGET_TIMEOUT);

        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
    });
}

export function initPageScroll() {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }

    const navEntries = performance.getEntriesByType('navigation');
    const isReload = navEntries.length > 0 && navEntries[0].type === 'reload';

    if (isReload && window.location.hash) {
        history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search
        );

        window.scrollTo(0, 0);
    }

    window.addEventListener('pageshow', () => {
        const navigation = performance.getEntriesByType('navigation')[0];

        if (navigation?.type === 'reload' && !window.location.hash) {
            window.scrollTo(0, 0);
        }
    });

    let scrollToken = 0;
    let stopLayoutWatch = null;

    function stopWatching() {
        stopLayoutWatch?.();
        stopLayoutWatch = null;
    }

    function watchLayout(token, hash) {
        stopWatching();

        const target = getTargetForHash(hash);

        if (!target) return;

        let frame = 0;
        let stopped = false;
        let knownTop = getTargetTop(target);

        function stop() {
            if (stopped) return;
            stopped = true;
            observer.disconnect();
            cancelAnimationFrame(frame);
            clearTimeout(timer);

            if (stopLayoutWatch === stop) {
                stopLayoutWatch = null;
            }
        }

        function realign() {
            if (stopped || scrollToken !== token) return;

            const currentTarget = getTargetForHash(hash);

            if (!currentTarget) return;

            const currentTop = getTargetTop(currentTarget);

            if (Math.abs(currentTop - knownTop) < 1) return;

            knownTop = currentTop;
            currentTarget.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }

        const observer = new ResizeObserver(() => {
            if (stopped) return;

            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(realign);
        });

        observer.observe(document.body);
        observer.observe(target);

        const timer = setTimeout(stop, HASH_SETTLE_TIMEOUT);
        stopLayoutWatch = stop;
    }

    function alignToHash() {
        stopWatching();

        const hash = window.location.hash;
        if (!hash) return;

        const token = ++scrollToken;

        waitForHashTarget(token, () => scrollToken, hash).then(found => {
            if (!found || scrollToken !== token) return;

            scrollToHash(hash, 'smooth');
            hideHashFromAddressBar();
            watchLayout(token, hash);
        });
    }

    const startInitialScroll = () => {
        alignToHash();
    };

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const preloaderHidden = waitForPreloader();

    Promise.all([fontsReady, preloaderHidden]).then(() => {
        requestAnimationFrame(() => {
            requestAnimationFrame(startInitialScroll);
        });
    });

    window.addEventListener('hashchange', () => {
        alignToHash();
    });
}

export function initHeaderScroll(
    header = document.querySelector('header')
) {
    if (!header) return undefined;

    const onScroll = () => {
        header.classList.toggle('scrolled', window.scrollY > 50);
    };

    onScroll();
    window.addEventListener('scroll', onScroll);

    return () => window.removeEventListener('scroll', onScroll);
}
