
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

        '.city-ground-tile {',
        'stroke: #53677a;',
        'stroke-width: 0.65px;',
        '}',

        '.city-foundation {',
        'stroke: #91a5b6;',
        'stroke-width: 0.7px;',
        '}',

        // -------------------------------------------------
        // NIGHT GLASS
        // -------------------------------------------------

        '.city-wall-left {',
        'fill: #17445b;',
        'stroke: #071522;',
        'stroke-width: 0.65px;',
        '}',

        '.city-wall-right {',
        'fill: #0b2c40;',
        'stroke: #030e19;',
        'stroke-width: 0.65px;',
        '}',

        '.city-window {',
        'stroke-linejoin: round;',
        '}',

        '.city-window-lit {',
        'filter: brightness(1.08);',
        '}',

        '.city-window-dark {',
        'opacity: 0.96;',
        '}',

        '.city-roof {',
        'stroke-width: 0.75px;',
        'stroke-linejoin: round;',
        '}',

        '.city-glass-roof {',
        'fill: #3981a0;',
        'stroke: #a5d8ec;',
        '}',

        // Reflective blue glass.
        '.city-category-old-glass .city-wall-left {',
        'fill: #17445b;',
        '}',

        '.city-category-old-glass .city-wall-right {',
        'fill: #0b2c40;',
        '}',

        '.city-category-modern-glass .city-wall-left {',
        'fill: #164d6a;',
        '}',

        '.city-category-modern-glass .city-wall-right {',
        'fill: #0b344e;',
        '}',

        '.city-category-modern-glass .city-window-lit {',
        'filter: brightness(1.18);',
        '}',

        // -------------------------------------------------
        // HISTORIC RED BRICK
        // -------------------------------------------------

        '.city-brick-left {',
        'fill: #78343c;',
        'stroke: #26151c;',
        '}',

        '.city-brick-right {',
        'fill: #51232d;',
        'stroke: #1b1017;',
        '}',

        '.city-brick-roof {',
        'fill: #a34e50;',
        'stroke: #351b23;',
        '}',

        '.city-category-brick .city-wall-left {',
        'fill: #78343c;',
        '}',

        '.city-category-brick .city-wall-right {',
        'fill: #51232d;',
        '}',

        '.city-category-brick .city-window-lit {',
        'fill: #ffcf83;',
        '}',

        '.city-category-brick .city-window-dark {',
        'fill: #351b23;',
        '}',

        '.city-mansard {',
        'stroke: #c17a67;',
        'stroke-width: 0.65px;',
        '}',

        '.city-water-tank {',
        'stroke: #d29b77;',
        'stroke-width: 0.65px;',
        '}',

        // -------------------------------------------------
        // ARCHITECTURAL DETAILS
        // -------------------------------------------------

        '.city-skybridge {',
        'stroke: #a8d9ed;',
        'stroke-width: 0.5px;',
        '}',

        '.city-art-deco-crown {',
        'fill: #b28a4b;',
        'stroke: #e9c57a;',
        'stroke-width: 0.8px;',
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
