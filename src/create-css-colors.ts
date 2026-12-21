
import * as d3 from 'd3';
import * as type from './type';

const DARKER_RIGHT = 1;
const DARKER_LEFT = 0.5;
const DARKER_TOP = 0;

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
    // CITY BASE
    // -----------------------------------------------------

    cssColors.push(
        '.contribution-city {',
        'shape-rendering: geometricPrecision;',
        'isolation: isolate;',
        '}',

        '.city-day {',
        'stroke-linejoin: round;',
        'stroke-linecap: round;',
        '}',

        '.city-structure {',
        'transform-box: fill-box;',
        'transform-origin: center bottom;',
        '}',

        // -------------------------------------------------
        // NIGHT-TIME STREET AND GROUND
        // -------------------------------------------------

        '.city-ground-tile {',
        'fill: #101d2b;',
        'stroke: #53697d;',
        'stroke-width: 0.65px;',
        '}',

        '.city-foundation {',
        'fill: #203346;',
        'stroke: #8da3b4;',
        'stroke-width: 0.65px;',
        '}',

        // -------------------------------------------------
        // CLASSIC GLASS BUILDINGS
        // -------------------------------------------------

        '.city-glass-left {',
        'fill: #17445b;',
        'stroke: #071522;',
        'stroke-width: 0.65px;',
        '}',

        '.city-glass-right {',
        'fill: #0b2b40;',
        'stroke: #030e19;',
        'stroke-width: 0.65px;',
        '}',

        '.city-category-classic-glass .city-glass-left {',
        'fill: #17445b;',
        '}',

        '.city-category-classic-glass .city-glass-right {',
        'fill: #0b2b40;',
        '}',

        // -------------------------------------------------
        // MODERN REFLECTIVE GLASS
        // -------------------------------------------------

        '.city-category-modern-glass .city-glass-left {',
        'fill: #164d6b;',
        'stroke: #173c50;',
        'stroke-width: 0.5px;',
        '}',

        '.city-category-modern-glass .city-glass-right {',
        'fill: #0a344f;',
        'stroke: #071d30;',
        'stroke-width: 0.5px;',
        '}',

        '.city-category-modern-glass .city-roof {',
        'fill: #3985a5;',
        'stroke: #a2d6eb;',
        'stroke-width: 0.8px;',
        '}',

        // Subtle reflections on modern glass.
        '.city-category-modern-glass .city-window {',
        'stroke: #477e98;',
        'stroke-width: 0.3px;',
        '}',

        '.city-category-modern-glass .city-window-lit {',
        'filter: brightness(1.15);',
        '}',

        // -------------------------------------------------
        // WINDOW LIGHTING
        // -------------------------------------------------

        '.city-window {',
        'stroke-linejoin: round;',
        '}',

        '.city-window-lit {',
        'opacity: 1;',
        '}',

        '.city-window-dark {',
        'opacity: 0.97;',
        '}',

        '.city-category-classic-glass .city-window-lit {',
        'fill: #ffe5a8;',
        '}',

        '.city-category-classic-glass .city-window-dark {',
        'fill: #102c40;',
        '}',

        '.city-category-modern-glass .city-window-lit {',
        'fill: #fff0c4;',
        '}',

        '.city-category-modern-glass .city-window-dark {',
        'fill: #09263b;',
        '}',

        // -------------------------------------------------
        // HISTORIC RED BRICK
        // -------------------------------------------------

        '.city-brick-left {',
        'fill: #79353c;',
        'stroke: #26151c;',
        'stroke-width: 0.65px;',
        '}',

        '.city-brick-right {',
        'fill: #51232d;',
        'stroke: #1b1017;',
        'stroke-width: 0.65px;',
        '}',

        '.city-category-brick .city-brick-left {',
        'fill: #79353c;',
        '}',

        '.city-category-brick .city-brick-right {',
        'fill: #51232d;',
        '}',

        '.city-category-brick .city-window-lit {',
        'fill: #ffd28c;',
        '}',

        '.city-category-brick .city-window-dark {',
        'fill: #351b22;',
        '}',

        '.city-category-brick .city-roof {',
        'fill: #a44f50;',
        'stroke: #351b23;',
        '}',

        // Brick roof and water tank.
        '.city-mansard-left {',
        'fill: #49242b;',
        'stroke: #b46b60;',
        'stroke-width: 0.65px;',
        '}',

        '.city-mansard-right {',
        'fill: #612d34;',
        'stroke: #9b514c;',
        'stroke-width: 0.65px;',
        '}',

        '.city-water-tank {',
        'stroke: #bd8970;',
        'stroke-width: 0.6px;',
        '}',

        // -------------------------------------------------
        // ROOFS AND ARCHITECTURAL DETAILS
        // -------------------------------------------------

        '.city-roof {',
        'stroke-linejoin: round;',
        '}',

        '.city-skybridge {',
        'stroke: #8bc3d9;',
        'stroke-width: 0.7px;',
        '}',

        // -------------------------------------------------
        // INTERACTION
        // -------------------------------------------------

        '.city-day:hover {',
        'filter: brightness(1.08);',
        '}',
    );

    // -----------------------------------------------------
    // NORMAL CONTRIBUTION COLOURS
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
    // SEASONAL CONTRIBUTION COLOURS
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
    // BITMAP CONTRIBUTION COLOURS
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
    // RAINBOW CONTRIBUTION COLOURS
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
                            i / (hues.length - 1) * 100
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
