
const PRELOADER_SELECTOR = '#preloader';
const LOGO_SELECTOR = '.preloader-logo';
const SLICE_SELECTOR = '.preloader-slice';

// TEMP: экран загрузки временно отключён. Вернуть true, чтобы включить снова.
const PRELOADER_ENABLED = false;

const FINISH_DELAY = 120;
const REMOVE_DELAY = 350;
const MIN_DISPLAY_TIME = 200;
const IMAGE_WAIT_TIMEOUT = 1500;
// Должен совпадать с animation-duration у .preloader-slice в style.css
const ANIMATION_CYCLE_DURATION = 2370;
const FULL_CYCLE_STORAGE_KEY = 'preloader-full-cycle-shown';

let initialized = false;
let preloader = null;
let logo = null;

let isHidden = false;
let baseReady = false;
let cycleFinished = false;
let waitForFullCycle = false;
let finishRequested = false;
let preloaderStartedAt = 0;
let pendingTasks = 0;
let finishTimer = null;
let cycleTimer = null;

/**
 * Ожидает завершения Promise начальной загрузки.
 * Ошибка запроса тоже считается завершением задачи.
 */
export function registerPreloaderTask(task) {
    if (!task || typeof task.then !== 'function') {
        return task;
    }

    if (!initialized || isHidden) {
        return task;
    }

    pendingTasks += 1;
    clearTimeout(finishTimer);

    Promise.resolve(task)
        .catch(error => {
            console.error('Ошибка начальной загрузки:', error);
        })
        .finally(() => {
            pendingTasks = Math.max(0, pendingTasks - 1);
            tryFinishPreloader();
        });

    return task;
}

/**
 * Ожидает загрузки изображений страницы.
 * Дальние lazy-изображения не задерживают прелоадер.
 */
export function waitForPageImages() {
    const images = Array.from(document.images).filter(image => {
        if (image.loading !== 'lazy') {
            return true;
        }

        const rect = image.getBoundingClientRect();

        return (
            rect.top < window.innerHeight * 1.5 &&
            rect.bottom > -window.innerHeight * 0.5 &&
            rect.left < window.innerWidth * 1.5 &&
            rect.right > -window.innerWidth * 0.5
        );
    });

    return Promise.all(
        images.map(image => waitForImage(image))
    );
}

/**
 * Ожидает загрузки одного изображения.
 * Не ждёт бесконечно, если изображение зависло.
 */
function waitForImage(image) {
    return new Promise(resolve => {
        let settled = false;
        let timer;

        const finish = () => {
            if (settled) return;

            settled = true;

            clearTimeout(timer);
            image.removeEventListener('load', finish);
            image.removeEventListener('error', finish);

            resolve();
        };

        timer = window.setTimeout(
            finish,
            IMAGE_WAIT_TIMEOUT
        );

        if (image.complete) {
            if (typeof image.decode === 'function') {
                image.decode().then(finish).catch(finish);
            } else {
                finish();
            }

            return;
        }

        image.addEventListener('load', finish, { once: true });
        image.addEventListener('error', finish, { once: true });
    });
}

/**
 * Ожидает загрузки изображений логотипа.
 */
function waitForPreloaderImages() {
    if (!preloader) {
        return Promise.resolve();
    }

    const images = Array.from(
        preloader.querySelectorAll(SLICE_SELECTOR)
    );

    return Promise.all(
        images.map(image => waitForImage(image))
    );
}

/**
 * Прячет заставку, когда загрузка и анимация логотипа завершены.
 */
function maybeHidePreloader() {
    if (
        !initialized ||
        isHidden ||
        !baseReady ||
        (waitForFullCycle && !cycleFinished) ||
        !finishRequested ||
        pendingTasks > 0
    ) {
        return;
    }

    hidePreloader();
}

/**
 * Проверяет, можно ли завершать заставку.
 */
function tryFinishPreloader() {
    if (!initialized || isHidden || !baseReady) {
        return;
    }

    if (pendingTasks > 0) {
        clearTimeout(finishTimer);
        return;
    }

    clearTimeout(finishTimer);

    const elapsed = performance.now() - preloaderStartedAt;
    const remainingTime = Math.max(
        0,
        MIN_DISPLAY_TIME - elapsed
    );

    finishTimer = window.setTimeout(() => {
        if (
            !isHidden &&
            baseReady &&
            pendingTasks === 0
        ) {
            finishRequested = true;
            maybeHidePreloader();
        }
    }, Math.max(FINISH_DELAY, remainingTime));
}

/**
 * Скрывает заставку.
 */
function hidePreloader() {
    if (isHidden || !preloader) {
        return;
    }

    isHidden = true;

    clearTimeout(finishTimer);
    clearTimeout(cycleTimer);

    preloader.classList.add('preloader-hidden');

    window.dispatchEvent(
        new Event('preloader:hidden')
    );

    window.setTimeout(() => {
        preloader?.remove();
        preloader = null;
        logo = null;
    }, REMOVE_DELAY);
}

/**
 * Перезапускает анимацию логотипа с начала.
 */
function restartPreloaderCycle() {
    if (!preloader || isHidden) {
        return;
    }

    preloader.classList.remove('preloader-animate');
    void preloader.offsetWidth;
    preloader.classList.add('preloader-animate');
}

/**
 * Полный цикл показываем только при первом открытии главной
 * в текущей сессии браузера.
 */
function shouldWaitForFullCycle(page) {
    if (page !== 'home') {
        return false;
    }

    try {
        if (sessionStorage.getItem(FULL_CYCLE_STORAGE_KEY)) {
            return false;
        }

        sessionStorage.setItem(FULL_CYCLE_STORAGE_KEY, '1');
        return true;
    } catch {
        return false;
    }
}

/**
 * Планирует завершение текущего цикла анимации.
 * На главной первый цикл доигрывается полностью, на остальных
 * страницах прелоадер может скрыться сразу после загрузки.
 */
function scheduleNextCycle() {
    clearTimeout(cycleTimer);

    cycleTimer = window.setTimeout(() => {
        if (isHidden) return;

        cycleFinished = true;
        waitForFullCycle = false;

        if (
            baseReady &&
            finishRequested &&
            pendingTasks === 0
        ) {
            maybeHidePreloader();
            return;
        }

        cycleFinished = false;
        restartPreloaderCycle();
        scheduleNextCycle();
    }, ANIMATION_CYCLE_DURATION);
}

/**
 * Запускает первый цикл анимации логотипа.
 */
function startPreloaderCycle() {
    if (!preloader || isHidden) {
        return;
    }

    const reducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reducedMotion) {
        waitForFullCycle = false;
        cycleFinished = true;
        maybeHidePreloader();
        return;
    }

    cycleFinished = false;
    restartPreloaderCycle();
    scheduleNextCycle();
}

/**
 * Сообщает о завершении базовой загрузки страницы.
 */
function markBaseReady() {
    baseReady = true;
    tryFinishPreloader();
}

/**
 * Запускает общий прелоадер.
 * Вызывать один раз из main.jsx до монтирования React.
 */
export function initPreloader({ page = 'home' } = {}) {
    if (initialized) {
        return;
    }

    if (!PRELOADER_ENABLED) {
        document.querySelector(PRELOADER_SELECTOR)?.remove();
        initialized = true;
        isHidden = true;
        return;
    }

    preloader = document.querySelector(PRELOADER_SELECTOR);

    if (!preloader) {
        return;
    }

    waitForFullCycle = shouldWaitForFullCycle(page);
    preloaderStartedAt = performance.now();
    initialized = true;

    logo = preloader.querySelector(LOGO_SELECTOR);

    if (!logo) {
        console.warn('Не найден элемент .preloader-logo');
        preloader.remove();
        isHidden = true;
        return;
    }

    // Запускаем анимацию после подготовки изображений логотипа.
    waitForPreloaderImages().then(() => {
        startPreloaderCycle();
    });

    // Ожидаем загрузку шрифтов.
    const fontsReady = document.fonts?.ready
        ? document.fonts.ready.catch(() => {})
        : Promise.resolve();

    // Ожидаем полной загрузки окна.
    const pageLoaded = document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise(resolve => {
            window.addEventListener('load', resolve, {
                once: true
            });
        });

    Promise.all([fontsReady, pageLoaded]).then(() => {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                markBaseReady();
            });
        });
    });
}
