const DESIGN_WIDTH = 1440;
const MOBILE_BREAKPOINT = 600;

export function initResponsiveScale() {
    function updateScale() {
        const viewportWidth =
            document.documentElement.clientWidth || window.innerWidth;

        // На широких экранах и при сильном отдалении не увеличиваем шапку и подвал:
        // они должны оставаться в пределах дизайнерской ширины 1440px.
        const scale = Math.min(1, viewportWidth / DESIGN_WIDTH);

        // На мобильной версии шапка и подвал не масштабируются (transform: none).
        const headerScale = viewportWidth <= MOBILE_BREAKPOINT ? 1 : scale;

        document.documentElement.style.setProperty(
            '--page-scale',
            String(scale)
        );
        document.documentElement.style.setProperty(
            '--header-scale',
            String(headerScale)
        );
    }

    updateScale();
    window.addEventListener('resize', updateScale);
}
