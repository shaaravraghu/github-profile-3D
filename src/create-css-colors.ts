
import * as d3 from 'd3';
import * as type from './type';

const DARKER_RIGHT = 1;
const DARKER_LEFT = 0.5;
const DARKER_TOP = 0;

// ---------------------------------------------------------
// MAIN CSS GENERATOR
// ---------------------------------------------------------

const createColors = (settings: type.Settings): string => {
    const cssColors: string[] = [];

    cssColors.push(
        `.fill-fg { fill: ${settings.foregroundColor}; }`,
        `.stroke-fg { stroke: ${settings.foregroundColor}; }`,
        `.fill-bg { fill: ${settings.backgroundColor}; }`,
        `.stroke-bg { stroke: ${settings.backgroundColor}; }`,
    );

    if (
        settings.type === 'normal' ||
        settings.type === 'season' ||
        settings.type === 'rainbow' ||
        settings.type === 'bitmap'
    ) {
        cssColors.push(
            `.fill-strong { fill: ${settings.strongColor}; }`,
        );
    }

    cssColors.push(
        `.fill-weak { fill: ${settings.weakColor}; }`,
        `.stroke-weak { stroke: ${settings.weakColor}; }`,
        '.radar {',
        'stroke-width: 4px;',
        `stroke: ${settings.radarColor};`,
        `fill: ${settings.radarColor};`,
        'fill-opacity: 0.5;',
        '}',
    );

    // -----------------------------------------------------
    // 1. CITY FOUNDATION AND NIGHT ATMOSPHERE
    // -----------------------------------------------------

    cssColors.push(
        '.contribution-city {',
        'isolation: isolate;',
        'shape-rendering: geometricPrecision;',
        '}',

        '.city-night-sky {',
        'fill: url(#city-night-sky-gradient);',
        'stroke: #223e55;',
        'stroke-width: 0.8px;',
        '}',

        '.city-star {',
        'fill: #c9e9ff;',
        '}',

        '.city-ground-tile {',
        'fill: #101d2b;',
        'stroke: #52697d;',
        'stroke-width: 0.65px;',
        '}',

        '.city-foundation {',
        'fill: #203346;',
        'stroke: #879daf;',
        'stroke-width: 0.6px;',
        '}',

        '.city-day {',
        'stroke-linejoin: round;',
        'stroke-linecap: round;',
        '}',

        '.city-day:hover {',
        'filter: brightness(1.12);',
        '}',
    );

    // -----------------------------------------------------
    // 2. GLASS BUILDINGS
    // -----------------------------------------------------

    cssColors.push(
        '.city-glass-left {',
        'fill: url(#city-classic-left-gradient);',
        'stroke: #071522;',
        'stroke-width: 0.65px;',
        '}',

        '.city-glass-right {',
        'fill: url(#city-classic-right-gradient);',
        'stroke: #030e19;',
        'stroke-width: 0.65px;',
        '}',

        '.city-category-classic-glass .city-glass-left {',
        'fill: url(#city-classic-left-gradient);',
        '}',

        '.city-category-classic-glass .city-glass-right {',
        'fill: url(#city-classic-right-gradient);',
        '}',

        // Modern glass has a richer blue and cyan reflection.
        '.city-category-modern-glass .city-glass-left {',
        'fill: url(#city-modern-left-gradient);',
        'stroke: #173c50;',
        'stroke-width: 0.45px;',
        '}',

        '.city-category-modern-glass .city-glass-right {',
        'fill: url(#city-modern-right-gradient);',
        'stroke: #071d30;',
        'stroke-width: 0.45px;',
        '}',

        '.city-glass-reflection {',
        'fill: rgba(131, 211, 238, 0.12);',
        'stroke: none;',
        '}',

        '.city-category-modern-glass .city-glass-reflection {',
        'fill: rgba(174, 235, 255, 0.17);',
        '}',
    );

    // -----------------------------------------------------
    // 3. ARCHITECTURAL VARIATIONS: CLASSIC GLASS
    // -----------------------------------------------------

    // Regular grid buildings: cool blue corporate glass.
    cssColors.push(
        '.city-style-grid .city-glass-left {',
        'fill: #235d78;',
        '}',

        '.city-style-grid .city-glass-right {',
        'fill: #10394f;',
        '}',

        '.city-style-grid .city-roof {',
        'fill: #36758f;',
        '}',

        // Setback towers: darker steel-blue surfaces.
        '.city-style-setback .city-glass-left {',
        'fill: #19445f;',
        '}',

        '.city-style-setback .city-glass-right {',
        'fill: #0a263b;',
        '}',

        '.city-style-setback .city-roof {',
        'fill: #2b5d76;',
        '}',

        // Twin towers: slightly lighter, metallic surfaces.
        '.city-style-twin .city-glass-left {',
        'fill: #28647d;',
        '}',

        '.city-style-twin .city-glass-right {',
        'fill: #123d53;',
        '}',

        '.city-style-twin .city-roof {',
        'fill: #47849b;',
        '}',
    );

    // -----------------------------------------------------
    // 4. ARCHITECTURAL VARIATIONS: MODERN GLASS
    // -----------------------------------------------------

    // Needle tower: deep blue with cool cyan highlights.
    cssColors.push(
        '.city-style-needle .city-glass-left {',
        'fill: #27718e;',
        '}',

        '.city-style-needle .city-glass-right {',
        'fill: #103b55;',
        '}',

        '.city-style-needle .city-roof {',
        'fill: #5798b5;',
        'stroke: #b7ecff;',
        '}',

        // Tapered tower: darker architectural steel.
        '.city-style-tapered .city-glass-left {',
        'fill: #1c5673;',
        '}',

        '.city-style-tapered .city-glass-right {',
        'fill: #0a3048;',
        '}',

        '.city-style-tapered .city-roof {',
        'fill: #35738e;',
        '}',

        // Cantilever: contrasting teal glass.
        '.city-style-cantilever .city-glass-left {',
        'fill: #28768a;',
        '}',

        '.city-style-cantilever .city-glass-right {',
        'fill: #103b4c;',
        '}',

        '.city-style-cantilever .city-roof {',
        'fill: #438ca1;',
        '}',
    );

    // -----------------------------------------------------
    // 5. DETERMINISTIC BUILDING-TO-BUILDING VARIATION
    // -----------------------------------------------------

    // Alternate treatments based on the calendar sequence.
    // These selectors do not change between workflow runs.

    cssColors.push(
        '.city-day:nth-of-type(4n+1).city-category-classic-glass .city-glass-left {',
        'fill: #20546d;',
        '}',

        '.city-day:nth-of-type(4n+2).city-category-classic-glass .city-glass-left {',
        'fill: #1b4965;',
        '}',

        '.city-day:nth-of-type(4n+3).city-category-classic-glass .city-glass-left {',
        'fill: #28647a;',
        '}',

        '.city-day:nth-of-type(5n+1).city-category-modern-glass .city-glass-left {',
        'fill: #347f98;',
        '}',

        '.city-day:nth-of-type(5n+2).city-category-modern-glass .city-glass-left {',
        'fill: #226c8e;',
        '}',

        '.city-day:nth-of-type(5n+3).city-category-modern-glass .city-glass-left {',
        'fill: #2b7891;',
        '}',
    );

    // -----------------------------------------------------
    // 6. WINDOWS AND INTERIOR LIGHTING
    // -----------------------------------------------------

    cssColors.push(
        '.city-window {',
        'stroke-linejoin: round;',
        '}',

        '.city-window-lit {',
        'fill: url(#city-window-lit-gradient);',
        'stroke: rgba(255, 230, 180, 0.35);',
        '}',

        '.city-window-dark {',
        'fill: url(#city-window-dark-gradient);',
        'stroke: #183c53;',
        'opacity: 0.98;',
        '}',

        '.city-category-brick .city-window-lit {',
        'fill: url(#city-window-brick-gradient);',
        '}',

        '.city-category-classic-glass .city-window-lit {',
        'fill: #ffe5a8;',
        '}',

        '.city-category-modern-glass .city-window-lit {',
        'fill: url(#city-window-modern-gradient);',
        '}',

        // Different colour temperatures across modern styles.
        '.city-style-needle .city-window-lit {',
        'fill: #fff1cf;',
        '}',

        '.city-style-tapered .city-window-lit {',
        'fill: #e6f4ff;',
        '}',

        '.city-style-cantilever .city-window-lit {',
        'fill: #ffdfa1;',
        '}',

        // Classic glass lighting differences.
        '.city-style-grid .city-window-lit {',
        'fill: #ffdf9b;',
        '}',

        '.city-style-setback .city-window-lit {',
        'fill: #ffe9bd;',
        '}',

        '.city-style-twin .city-window-lit {',
        'fill: #d8eeff;',
        '}',
    );

    // -----------------------------------------------------
    // 7. HISTORIC RED-BRICK ARCHITECTURE
    // -----------------------------------------------------

    cssColors.push(
        '.city-brick-left {',
        'fill: url(#city-brick-left-gradient);',
        'stroke: #301923;',
        'stroke-width: 0.65px;',
        '}',

        '.city-brick-right {',
        'fill: url(#city-brick-right-gradient);',
        'stroke: #21131d;',
        'stroke-width: 0.65px;',
        '}',

        '.city-category-brick .city-brick-left {',
        'fill: url(#city-brick-left-gradient);',
        '}',

        '.city-category-brick .city-brick-right {',
        'fill: url(#city-brick-right-gradient);',
        '}',

        // Warehouse: traditional dark red brick.
        '.city-style-warehouse .city-brick-left {',
        'fill: #873c40;',
        '}',

        '.city-style-warehouse .city-brick-right {',
        'fill: #582830;',
        '}',

        // Stepped building: warm rust brick.
        '.city-style-stepped .city-brick-left {',
        'fill: #9a4844;',
        '}',

        '.city-style-stepped .city-brick-right {',
        'fill: #652a32;',
        '}',

        // Mansard: dark burgundy masonry.
        '.city-style-mansard .city-brick-left {',
        'fill: #74313b;',
        '}',

        '.city-style-mansard .city-brick-right {',
        'fill: #45212c;',
        '}',

        '.city-category-brick .city-window-lit {',
        'fill: #ffd18b;',
        '}',

        '.city-category-brick .city-window-dark {',
        'fill: #341a22;',
        '}',

        '.city-brick-course {',
        'stroke: rgba(235, 166, 135, 0.45);',
        'stroke-width: 0.35px;',
        '}',
    );

    // -----------------------------------------------------
    // 8. BRICK ROOFS AND HISTORIC DETAILS
    // -----------------------------------------------------

    cssColors.push(
        '.city-brick-roof {',
        'fill: #963f49;',
        'stroke: #351b23;',
        '}',

        '.city-style-warehouse .city-brick-roof {',
        'fill: #8e4846;',
        '}',

        '.city-style-stepped .city-brick-roof {',
        'fill: #b25751;',
        '}',

        '.city-style-mansard .city-brick-roof {',
        'fill: #642d38;',
        '}',

        '.city-mansard-left {',
        'fill: #5d2a34;',
        'stroke: #bd7966;',
        '}',

        '.city-mansard-right {',
        'fill: #42212b;',
        'stroke: #9d514a;',
        '}',

        '.city-mansard-top {',
        'fill: #743742;',
        'stroke: #c18169;',
        '}',

        '.city-water-tank-wall {',
        'fill: #634c43;',
        'stroke: #d1a17c;',
        '}',

        '.city-water-tank-roof {',
        'fill: #986b54;',
        'stroke: #e0b18b;',
        '}',
    );

    // -----------------------------------------------------
    // 9. GLASS ROOFS
    // -----------------------------------------------------

    cssColors.push(
        '.city-roof {',
        'stroke-linejoin: round;',
        'stroke-width: 0.75px;',
        '}',

        '.city-classic-roof {',
        'fill: #285b73;',
        'stroke: #07111d;',
        '}',

        '.city-modern-roof {',
        'fill: url(#city-roof-gradient);',
        'stroke: #a2d6eb;',
        '}',

        '.city-style-grid .city-classic-roof {',
        'fill: #316f87;',
        '}',

        '.city-style-setback .city-classic-roof {',
        'fill: #244f6b;',
        '}',

        '.city-style-twin .city-classic-roof {',
        'fill: #427b91;',
        '}',

        '.city-style-needle .city-modern-roof {',
        'fill: #65a6c0;',
        '}',

        '.city-style-tapered .city-modern-roof {',
        'fill: #347b99;',
        '}',

        '.city-style-cantilever .city-modern-roof {',
        'fill: #468c9e;',
        '}',
    );

    // -----------------------------------------------------
    // 10. SKYBRIDGES, ANTENNAS AND STRUCTURAL DETAILS
    // -----------------------------------------------------

    cssColors.push(
        '.city-skybridge {',
        'stroke: #a5d5e8;',
        'stroke-width: 1.1px;',
        '}',

        '.city-lightning-conductor {',
        'stroke: #c5edff;',
        'stroke-width: 0.8px;',
        '}',

        '.city-antenna-beacon {',
        'fill: #fff1be;',
        '}',

        '.city-day:hover {',
        'filter: brightness(1.08);',
        '}',
    );

    // -----------------------------------------------------
    // EXISTING NORMAL CONTRIBUTION PALETTE
    // -----------------------------------------------------

    if (settings.type === 'normal') {
        settings.contribColors.forEach((color, i) => {
            const topColor = d3
                .rgb(color)
                .darker(DARKER_TOP)
                .toString();

            const leftColor = d3
                .rgb(color)
                .darker(DARKER_LEFT)
                .toString();

            const rightColor = d3
                .rgb(color)
                .darker(DARKER_RIGHT)
                .toString();

            cssColors.push(
                `.cont-top-${i} { fill: ${topColor}; }`,
                `.cont-left-${i} { fill: ${leftColor}; }`,
                `.cont-right-${i} { fill: ${rightColor}; }`,
            );
        });
    }

    // -----------------------------------------------------
    // EXISTING SEASONAL CONTRIBUTION PALETTE
    // -----------------------------------------------------

    if (settings.type === 'season') {
        let n = 0;

        const interpolator1 = d3.interpolate(
            settings.contribColors1,
            settings.contribColors2,
        );

        const interpolator2 = d3.interpolate(
            settings.contribColors2,
            settings.contribColors3,
        );

        const interpolator3 = d3.interpolate(
            settings.contribColors3,
            settings.contribColors4,
        );

        const interpolator4 = d3.interpolate(
            settings.contribColors4,
            settings.contribColors1,
        );

        [
            interpolator2,
            interpolator3,
            interpolator4,
            interpolator1,
        ].forEach((interpolator) => {
            [
                interpolator(0.2),
                interpolator(0.4),
                interpolator(0.6),
                interpolator(0.8),
                interpolator(1),
            ].forEach((colors) => {
                colors.forEach((color, i) => {
                    const topColor = d3
                        .rgb(color)
                        .darker(DARKER_TOP)
                        .toString();

                    const leftColor = d3
                        .rgb(color)
                        .darker(DARKER_LEFT)
                        .toString();

                    const rightColor = d3
                        .rgb(color)
                        .darker(DARKER_RIGHT)
                        .toString();

                    cssColors.push(
                        `.cont-top-p${n}-${i} { fill: ${topColor}; }`,
                        `.cont-left-p${n}-${i} { fill: ${leftColor}; }`,
                        `.cont-right-p${n}-${i} { fill: ${rightColor}; }`,
                    );
                });

                n++;
            });
        });
    }

    // -----------------------------------------------------
    // EXISTING BITMAP CONTRIBUTION PALETTE
    // -----------------------------------------------------

    if (settings.type === 'bitmap') {
        settings.contribPatterns.forEach((pattern, i) => {
            const topBack = pattern.top.backgroundColor;
            const topFore = pattern.top.foregroundColor;

            const rightBack = pattern.right.backgroundColor
                ? pattern.right.backgroundColor
                : d3.rgb(topBack).darker(DARKER_RIGHT).toString();

            const rightFore = pattern.right.foregroundColor
                ? pattern.right.foregroundColor
                : d3.rgb(topFore).darker(DARKER_RIGHT).toString();

            const leftBack = pattern.left.backgroundColor
                ? pattern.left.backgroundColor
                : d3.rgb(topBack).darker(DARKER_LEFT).toString();

            const leftFore = pattern.left.foregroundColor
                ? pattern.left.foregroundColor
                : d3.rgb(topFore).darker(DARKER_LEFT).toString();

            cssColors.push(
                `.cont-top-bg-${i} { fill: ${topBack}; }`,
                `.cont-top-fg-${i} { fill: ${topFore}; }`,
                `.cont-right-bg-${i} { fill: ${rightBack}; }`,
                `.cont-right-fg-${i} { fill: ${rightFore}; }`,
                `.cont-left-bg-${i} { fill: ${leftBack}; }`,
                `.cont-left-fg-${i} { fill: ${leftFore}; }`,
            );
        });
    }

    // -----------------------------------------------------
    // EXISTING RAINBOW CONTRIBUTION PALETTE
    // -----------------------------------------------------

    if (settings.type === 'rainbow') {
        const hues = [0, 60, 120, 180, 240, 300, 360];

        const darkerList: ReadonlyArray<[string, number]> = [
            ['top', DARKER_TOP],
            ['left', DARKER_LEFT],
            ['right', DARKER_RIGHT],
        ];

        for (
            let level = 0;
            level < settings.contribLightness.length;
            level++
        ) {
            const lightness = settings.contribLightness[level];

            for (const [faceName, darker] of darkerList) {
                const className = `rb-l${level}-${faceName}`;

                cssColors.push(
                    `.${className}{animation:${className} ${settings.duration} linear infinite;}`,
                );

                const stops = hues
                    .map((hue, i) => {
                        const pct = (
                            (i / (hues.length - 1)) * 100
                        ).toFixed(2);

                        const fill = d3
                            .rgb(
                                `hsl(${hue},${settings.saturation},${lightness})`,
                            )
                            .darker(darker)
                            .toString();

                        return `${pct}%{fill:${fill}}`;
                    })
                    .join('');

                cssColors.push(
                    `@keyframes ${className}{${stops}}`,
                );
            }
        }
    }

    return cssColors.join('\n');
};

// ---------------------------------------------------------
// LIGHT / DARK MODE
// ---------------------------------------------------------

export const createCssColors = (
    settings: type.Settings,
): string => {
    const cssColors: string[] = [];

    cssColors.push(createColors(settings));

    if ('darkMode' in settings && settings.darkMode) {
        cssColors.push(
            '@media (prefers-color-scheme: dark) {',
            createColors(settings.darkMode),
            '}',
        );
    }

    return cssColors.join('\n');
};
