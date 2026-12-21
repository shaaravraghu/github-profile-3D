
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
    // 1. CITY BASE AND NIGHT ATMOSPHERE
    // -----------------------------------------------------

    cssColors.push(`
        .contribution-city {
            isolation: isolate;
            shape-rendering: geometricPrecision;
        }

        .city-day {
            stroke-linejoin: round;
            stroke-linecap: round;

            --glass-hue: 0deg;
            --modern-hue: 0deg;
            --brick-hue: 0deg;

            --glass-saturation: 1.05;
            --modern-saturation: 1.2;
            --brick-saturation: 1.05;

            --glass-window-light: #ffe3a5;
            --modern-window-light: #fff0c5;
            --brick-window-light: #ffd18a;

            --glass-window-dark: #102c40;
            --modern-window-dark: #09263b;
            --brick-window-dark: #351b22;

            --glass-roof: #326b84;
            --modern-roof: #478ba6;
            --brick-roof: #9d484b;

            --frame-color: #06131e;
            --reflection-color: rgba(150, 220, 245, 0.18);
        }

        .city-night-sky {
            stroke: #20394e;
            stroke-width: 0.8px;
        }

        .city-star {
            fill: #d4eaff;
        }

        .city-ground-tile {
            fill: #101d2b;
            stroke: #63778a;
            stroke-width: 0.65px;
        }

        .city-foundation {
            fill: #223649;
            stroke: #8ca2b4;
            stroke-width: 0.65px;
        }

        .city-day:hover {
            filter: brightness(1.08);
        }

        .city-structure {
            isolation: isolate;
        }
    `);

    // -----------------------------------------------------
    // 2. CLASSIC GLASS FAÇADES
    // -----------------------------------------------------

    cssColors.push(`
        .city-glass-left {
            fill: url(#city-classic-left-gradient);
            stroke: #071522;
            stroke-width: 0.6px;
        }

        .city-glass-right {
            fill: url(#city-classic-right-gradient);
            stroke: #030e19;
            stroke-width: 0.6px;
        }

        .city-category-classic-glass .city-glass-left {
            filter:
                hue-rotate(var(--glass-hue))
                saturate(var(--glass-saturation));
        }

        .city-category-classic-glass .city-glass-right {
            filter:
                hue-rotate(var(--glass-hue))
                saturate(var(--glass-saturation))
                brightness(0.88);
        }

        .city-category-classic-glass .city-roof {
            fill: var(--glass-roof);
            stroke: #9bc4d4;
        }

        .city-old-mullion {
            stroke: var(--frame-color);
            stroke-linecap: square;
            stroke-linejoin: miter;
        }

        .city-category-classic-glass .city-old-mullion {
            stroke-width: 0.75px;
        }
    `);

    // -----------------------------------------------------
    // 3. MODERN REFLECTIVE GLASS
    // -----------------------------------------------------

    cssColors.push(`
        .city-category-modern-glass .city-glass-left {
            fill: url(#city-modern-left-gradient);
            stroke: #477f99;
            stroke-width: 0.4px;
            filter:
                hue-rotate(var(--modern-hue))
                saturate(var(--modern-saturation));
        }

        .city-category-modern-glass .city-glass-right {
            fill: url(#city-modern-right-gradient);
            stroke: #183c53;
            stroke-width: 0.4px;
            filter:
                hue-rotate(var(--modern-hue))
                saturate(var(--modern-saturation))
                brightness(0.86);
        }

        .city-category-modern-glass .city-roof {
            fill: var(--modern-roof);
            stroke: #b3dbea;
            stroke-width: 0.8px;
        }

        .city-glass-reflection {
            fill: var(--reflection-color);
            stroke: none;
            opacity: 0.9;
        }

        .city-category-modern-glass .city-glass-reflection {
            opacity: 1;
        }
    `);

    // -----------------------------------------------------
    // 4. HISTORIC BRICK FAÇADES
    // -----------------------------------------------------

    cssColors.push(`
        .city-brick-left {
            fill: url(#city-brick-left-gradient);
            stroke: #301923;
            stroke-width: 0.65px;
            filter:
                hue-rotate(var(--brick-hue))
                saturate(var(--brick-saturation));
        }

        .city-brick-right {
            fill: url(#city-brick-right-gradient);
            stroke: #21131d;
            stroke-width: 0.65px;
            filter:
                hue-rotate(var(--brick-hue))
                saturate(var(--brick-saturation))
                brightness(0.84);
        }

        .city-brick-course {
            stroke: rgba(236, 169, 140, 0.52);
            stroke-width: 0.4px;
        }

        .city-brick-roof {
            fill: var(--brick-roof);
            stroke: #3b2026;
            stroke-width: 0.75px;
        }

        .city-mansard-left {
            fill: #63313a;
            stroke: #c17c6a;
        }

        .city-mansard-right {
            fill: #47242e;
            stroke: #a35d54;
        }

        .city-mansard-top {
            fill: #82404a;
            stroke: #cb8d74;
        }
    `);

    // -----------------------------------------------------
    // 5. WINDOW LIGHTING
    // -----------------------------------------------------

    cssColors.push(`
        .city-window {
            stroke-linejoin: round;
            shape-rendering: geometricPrecision;
        }

        .city-window-lit {
            opacity: 1;
            stroke: rgba(255, 224, 168, 0.4);
            stroke-width: 0.35px;
        }

        .city-window-dark {
            opacity: 0.98;
            stroke: rgba(5, 15, 28, 0.8);
            stroke-width: 0.4px;
        }

        .city-category-brick .city-window-lit {
            fill: var(--brick-window-light);
            stroke: #d89a60;
        }

        .city-category-brick .city-window-dark {
            fill: var(--brick-window-dark);
        }

        .city-category-classic-glass .city-window-lit {
            fill: var(--glass-window-light);
        }

        .city-category-classic-glass .city-window-dark {
            fill: var(--glass-window-dark);
        }

        .city-category-modern-glass .city-window-lit {
            fill: var(--modern-window-light);
            stroke: rgba(190, 226, 239, 0.6);
        }

        .city-category-modern-glass .city-window-dark {
            fill: var(--modern-window-dark);
            stroke: #1a4a63;
        }
    `);

    // -----------------------------------------------------
    // 6. EIGHT DETERMINISTIC COLOUR PALETTES
    // -----------------------------------------------------

    // Palette 0: Classic Manhattan.
    cssColors.push(`
        .city-palette-0 {
            --glass-hue: -5deg;
            --modern-hue: -8deg;
            --brick-hue: 0deg;
            --glass-saturation: 1.15;
            --modern-saturation: 1.25;
            --brick-saturation: 1.1;
            --glass-window-light: #ffdda0;
            --modern-window-light: #fff1c5;
            --brick-window-light: #ffd18a;
            --glass-window-dark: #102b43;
            --modern-window-dark: #08243a;
            --brick-window-dark: #361b23;
            --glass-roof: #356e87;
            --modern-roof: #478da9;
            --brick-roof: #a34d4d;
            --frame-color: #06121e;
            --reflection-color: rgba(133, 208, 232, 0.2);
        }
    `);

    // Palette 1: Sapphire and champagne.
    cssColors.push(`
        .city-palette-1 {
            --glass-hue: 12deg;
            --modern-hue: 8deg;
            --brick-hue: -4deg;
            --glass-saturation: 1.25;
            --modern-saturation: 1.35;
            --brick-saturation: 0.95;
            --glass-window-light: #f7e8c0;
            --modern-window-light: #f2f6e9;
            --brick-window-light: #ffce91;
            --glass-window-dark: #142d4b;
            --modern-window-dark: #0c2941;
            --brick-window-dark: #3d2025;
            --glass-roof: #345b82;
            --modern-roof: #477e9d;
            --brick-roof: #8e4447;
            --frame-color: #080f1b;
            --reflection-color: rgba(165, 212, 255, 0.2);
        }
    `);

    // Palette 2: Petrol and warm amber.
    cssColors.push(`
        .city-palette-2 {
            --glass-hue: -18deg;
            --modern-hue: -13deg;
            --brick-hue: 8deg;
            --glass-saturation: 1.2;
            --modern-saturation: 1.4;
            --brick-saturation: 1.15;
            --glass-window-light: #ffe1a6;
            --modern-window-light: #ffedbf;
            --brick-window-light: #ffcb80;
            --glass-window-dark: #0c3844;
            --modern-window-dark: #092e3a;
            --brick-window-dark: #422329;
            --glass-roof: #287181;
            --modern-roof: #368b98;
            --brick-roof: #a14a3f;
            --frame-color: #06161c;
            --reflection-color: rgba(107, 226, 215, 0.18);
        }
    `);

    // Palette 3: Midnight indigo and icy light.
    cssColors.push(`
        .city-palette-3 {
            --glass-hue: 30deg;
            --modern-hue: 23deg;
            --brick-hue: -10deg;
            --glass-saturation: 1.3;
            --modern-saturation: 1.35;
            --brick-saturation: 1.05;
            --glass-window-light: #e7e9ff;
            --modern-window-light: #e6f5ff;
            --brick-window-light: #ffdaaa;
            --glass-window-dark: #1a2649;
            --modern-window-dark: #0b2540;
            --brick-window-dark: #351d2a;
            --glass-roof: #3c4e82;
            --modern-roof: #42759a;
            --brick-roof: #87404c;
            --frame-color: #080f25;
            --reflection-color: rgba(172, 190, 255, 0.2);
        }
    `);

    // Palette 4: Deep ocean and silver.
    cssColors.push(`
        .city-palette-4 {
            --glass-hue: -12deg;
            --modern-hue: -20deg;
            --brick-hue: 4deg;
            --glass-saturation: 0.95;
            --modern-saturation: 1.2;
            --brick-saturation: 1.1;
            --glass-window-light: #f3e7c9;
            --modern-window-light: #d9f4ff;
            --brick-window-light: #ffce87;
            --glass-window-dark: #122f43;
            --modern-window-dark: #082c40;
            --brick-window-dark: #391e26;
            --glass-roof: #315d72;
            --modern-roof: #34839d;
            --brick-roof: #a24f45;
            --frame-color: #06131e;
            --reflection-color: rgba(151, 224, 255, 0.22);
        }
    `);

    // Palette 5: Steel blue and copper.
    cssColors.push(`
        .city-palette-5 {
            --glass-hue: 18deg;
            --modern-hue: 12deg;
            --brick-hue: 12deg;
            --glass-saturation: 0.9;
            --modern-saturation: 1.15;
            --brick-saturation: 1.2;
            --glass-window-light: #ffe9c6;
            --modern-window-light: #fff2d5;
            --brick-window-light: #ffd7a0;
            --glass-window-dark: #26384a;
            --modern-window-dark: #142e43;
            --brick-window-dark: #45252a;
            --glass-roof: #526f82;
            --modern-roof: #4c8394;
            --brick-roof: #ab5847;
            --frame-color: #0b1821;
            --reflection-color: rgba(174, 218, 231, 0.18);
        }
    `);

    // Palette 6: Emerald glass and gold.
    cssColors.push(`
        .city-palette-6 {
            --glass-hue: -30deg;
            --modern-hue: -26deg;
            --brick-hue: -3deg;
            --glass-saturation: 1.25;
            --modern-saturation: 1.4;
            --brick-saturation: 0.95;
            --glass-window-light: #f6e5b2;
            --modern-window-light: #e8f6dd;
            --brick-window-light: #ffd18a;
            --glass-window-dark: #103d3c;
            --modern-window-dark: #0a3338;
            --brick-window-dark: #382029;
            --glass-roof: #28766d;
            --modern-roof: #39877c;
            --brick-roof: #944749;
            --frame-color: #061815;
            --reflection-color: rgba(125, 225, 192, 0.2);
        }
    `);

    // Palette 7: Charcoal, royal blue and candlelight.
    cssColors.push(`
        .city-palette-7 {
            --glass-hue: 35deg;
            --modern-hue: 30deg;
            --brick-hue: -8deg;
            --glass-saturation: 1.05;
            --modern-saturation: 1.3;
            --brick-saturation: 1.1;
            --glass-window-light: #ffedc6;
            --modern-window-light: #f0f4ff;
            --brick-window-light: #ffd49b;
            --glass-window-dark: #1c2d46;
            --modern-window-dark: #0c2740;
            --brick-window-dark: #3c2029;
            --glass-roof: #3c5d87;
            --modern-roof: #356f9b;
            --brick-roof: #93444e;
            --frame-color: #080e18;
            --reflection-color: rgba(151, 195, 255, 0.19);
        }
    `);

    // -----------------------------------------------------
    // 7. ARCHITECTURAL LINEWORK
    // -----------------------------------------------------

    cssColors.push(`
        .city-old-mullion {
            stroke: var(--frame-color);
            stroke-linecap: square;
            stroke-linejoin: miter;
        }

        .city-glass-reflection {
            opacity: 0.9;
            mix-blend-mode: screen;
        }

        .city-brick-course {
            stroke-linecap: round;
            opacity: 0.75;
        }

        .city-roof {
            stroke-linejoin: round;
        }

        .city-art-deco-crown {
            stroke: #d8b56a;
        }

        .city-skybridge {
            stroke: #a5d5e8;
            stroke-width: 1px;
        }

        .city-lightning-conductor {
            stroke: #c5edff;
            stroke-width: 0.8px;
        }

        .city-antenna-beacon {
            fill: #fff1be;
        }

        .city-water-tank-wall {
            stroke: #bd987e;
        }

        .city-water-tank-roof {
            stroke: #e0b18b;
        }
    `);

    // -----------------------------------------------------
    // EXISTING NORMAL CONTRIBUTION COLOURS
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
    // EXISTING SEASONAL CONTRIBUTION COLOURS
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
    // EXISTING BITMAP CONTRIBUTION COLOURS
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
    // EXISTING RAINBOW CONTRIBUTION COLOURS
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
