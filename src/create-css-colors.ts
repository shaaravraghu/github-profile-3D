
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
    // NEW YORK NIGHT CITY
    // -----------------------------------------------------

    cssColors.push(
        '.contribution-city {',
        'isolation: isolate;',
        'shape-rendering: geometricPrecision;',
        '}',

        '.city-night-sky {',
        'fill: url(#city-night-sky-gradient);',
        'stroke: #20394e;',
        'stroke-width: 0.8px;',
        '}',

        '.city-star {',
        'fill: #d7edff;',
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

        '.city-structure {',
        'isolation: isolate;',
        '}',

        // -------------------------------------------------
        // CLASSIC GLASS BUILDINGS
        // -------------------------------------------------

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

        // -------------------------------------------------
        // MODERN REFLECTIVE GLASS
        // -------------------------------------------------

        '.city-category-modern-glass .city-glass-left {',
        'fill: url(#city-modern-left-gradient);',
        'stroke: #173c50;',
        'stroke-width: 0.5px;',
        '}',

        '.city-category-modern-glass .city-glass-right {',
        'fill: url(#city-modern-right-gradient);',
        'stroke: #071d30;',
        'stroke-width: 0.5px;',
        '}',

        '.city-glass-reflection {',
        'fill: rgba(131, 211, 238, 0.11);',
        'stroke: none;',
        '}',

        '.city-category-modern-glass .city-glass-reflection {',
        'fill: rgba(174, 235, 255, 0.16);',
        '}',

        // -------------------------------------------------
        // WINDOWS
        // -------------------------------------------------

        '.city-window {',
        'stroke-linejoin: round;',
        '}',

        '.city-window-lit {',
        'fill: url(#city-window-lit-gradient);',
        'stroke: rgba(255, 229, 179, 0.38);',
        '}',

        '.city-window-dark {',
        'fill: url(#city-window-dark-gradient);',
        'stroke: #183c53;',
        '}',

        '.city-category-modern-glass .city-window-lit {',
        'fill: url(#city-window-modern-gradient);',
        '}',

        '.city-category-modern-glass .city-window-dark {',
        'fill: url(#city-window-dark-gradient);',
        '}',

        // -------------------------------------------------
        // OLD GLASS STRUCTURAL LINES
        // -------------------------------------------------

        '.city-old-mullion {',
        'stroke: #020913;',
        'stroke-linecap: square;',
        '}',

        '.city-category-classic-glass .city-old-mullion {',
        'stroke: #020913;',
        '}',

        // -------------------------------------------------
        // HISTORIC BRICK
        // -------------------------------------------------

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

        '.city-category-brick .city-window-lit {',
        'fill: url(#city-window-brick-gradient);',
        '}',

        '.city-category-brick .city-window-dark {',
        'fill: #351b23;',
        '}',

        '.city-brick-course {',
        'stroke: rgba(235, 166, 135, 0.45);',
        'stroke-width: 0.35px;',
        '}',

        '.city-brick-roof {',
        'fill: #9b454b;',
        'stroke: #351b23;',
        '}',

        // -------------------------------------------------
        // ROOFS AND ROOFTOPS
        // -------------------------------------------------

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

        '.city-water-tank-wall {',
        'fill: #634c43;',
        'stroke: #d1a17c;',
        '}',

        '.city-water-tank-roof {',
        'fill: #986b54;',
        'stroke: #e0b18b;',
        '}',

        '.city-mansard-left {',
        'fill: #5c2a33;',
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

        '.city-skybridge {',
        'stroke: #a5d5e8;',
        'stroke-width: 1.1px;',
        '}',

        '.city-lightning-conductor {',
        'stroke: #bfeaff;',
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
