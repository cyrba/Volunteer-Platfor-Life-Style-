const PLAQUE_SELECTOR = '.hero-plaque';
const PULSE_DURATION = 500;
const PULSE_STAGGER = 420;
const START_DELAY = 350;

let started = false;

function pulsePlaques(plaques) {
    plaques.forEach((plaque, index) => {
        window.setTimeout(() => {
            plaque.classList.add('hero-plaque-pulse');

            window.setTimeout(() => {
                plaque.classList.remove('hero-plaque-pulse');
            }, PULSE_DURATION);
        }, index * PULSE_STAGGER);
    });
}

/**
 * Запускает поочерёдное увеличение и уменьшение плашек
 * на главной странице после скрытия заставки.
 */
export function initHeroPlaques() {
    const plaques = Array.from(document.querySelectorAll(PLAQUE_SELECTOR));

    if (started || plaques.length === 0) {
        return;
    }

    started = true;

    const start = () => {
        window.setTimeout(() => {
            pulsePlaques(plaques);
        }, START_DELAY);
    };

    if (document.getElementById('preloader')) {
        window.addEventListener('preloader:hidden', start, { once: true });
        return;
    }

    start();
}
