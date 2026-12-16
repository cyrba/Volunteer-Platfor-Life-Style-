const DESIGN_WIDTH = 1440;

export function initResponsiveScale() {
    function updateScale() {
        const viewportWidth =
            document.documentElement.clientWidth || window.innerWidth;
        const ratio = viewportWidth / DESIGN_WIDTH;

        document.documentElement.style.setProperty(
            '--page-scale',
            String(ratio)
        );
        document.documentElement.style.setProperty(
            '--header-scale',
            String(Math.min(1, ratio))
        );
    }

    updateScale();
    window.addEventListener('resize', updateScale);
}
