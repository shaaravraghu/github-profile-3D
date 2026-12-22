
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
    // CITY FOUNDATION
    // -----------------------------------------------------

    cssColors.push(`
        .contribution-city {
            isolation: isolate;
            shape-rendering: geometricPrecision;
        }

        .city-day {
            stroke-linejoin: round;
            stroke-linecap: round;

            --classic-hue: 0deg;
            --modern-hue: 0deg;
            --brick-hue: 0deg;

            --classic-saturation: 1;
            --modern-saturation: 1.15;
            --brick-saturation: 1;

            --classic-roof: #326b84;
            --modern-roof: #478ba6;
            --brick-roof: #9d484b;

            --reflection-strength: 0.15;
            --frame-color: #06131e;
        }

        .city-ground-tile {
            fill: #101d2b;
            stroke: #52697d;
            stroke-width: 0.65px;
        }

        /* Vacant contribution plots become a subdued Central Park at night. */
        .city-park-ground {
            fill: #0b211e;
            stroke: #36564a;
            stroke-width: 0.6px;
        }

        .city-park-path {
            fill: none;
            stroke: #657364;
            stroke-width: 1.05px;
            stroke-linecap: round;
            stroke-linejoin: round;
            opacity: 0.58;
        }

        .city-park-path-secondary {
            stroke: #87907a;
            stroke-width: 0.55px;
            opacity: 0.42;
        }

        .city-park-tree {
            fill: #153d30;
            stroke: #315b45;
            stroke-width: 0.35px;
            opacity: 0.96;
        }

        .city-park-tree-highlight {
            fill: #37684a;
            opacity: 0.42;
        }

        .city-park-lamp-glow {
            fill: #d6b978;
            opacity: 0.18;
        }

        .city-park-lamp {
            fill: #f0d18b;
            stroke: #8c7950;
            stroke-width: 0.25px;
        }

        .city-park-pond {
            fill: #071b24;
            stroke: #6b968d;
            stroke-width: 0.8px;
        }

        .city-park-pond-highlight {
            fill: #153b3b;
            stroke: #638d7c;
            stroke-width: 0.45px;
            opacity: 0.85;
        }

        .city-park-path-wide {
            stroke: #b0a889;
            stroke-width: 1.15px;
            opacity: 0.72;
        }

        .city-park-bench {
            stroke: #76533c;
            stroke-width: 1.5px;
            stroke-linecap: round;
        }

        .city-park-bench-seat {
            stroke: #d2a779;
            stroke-width: 0.8px;
            stroke-linecap: round;
        }

        .city-foundation {
            fill: #203346;
            stroke: #879daf;
            stroke-width: 0.65px;
        }

        .city-structure {
            isolation: isolate;
        }

        .city-night-sky {
            fill: #081421;
            stroke: #20394e;
        }
    `);

    // -----------------------------------------------------
    // CLASSIC GLASS
    // -----------------------------------------------------

    cssColors.push(`
        .city-glass-left {
            fill: url(#city-classic-left-gradient);
            stroke: #071522;
            stroke-width: 0.55px;
            filter:
                hue-rotate(var(--classic-hue))
                saturate(var(--classic-saturation));
        }

        .city-glass-right {
            fill: url(#city-classic-right-gradient);
            stroke: #030e19;
            stroke-width: 0.55px;
            filter:
                hue-rotate(var(--classic-hue))
                saturate(var(--classic-saturation))
                brightness(0.88);
        }

        .city-category-classic-glass .city-classic-roof {
            fill: var(--classic-roof);
            stroke: #91bfd1;
            stroke-width: 0.75px;
        }

        .city-old-mullion {
            stroke: var(--frame-color);
            stroke-linejoin: miter;
            stroke-linecap: square;
        }
    `);

    // -----------------------------------------------------
    // MODERN GLASS
    // -----------------------------------------------------

    cssColors.push(`
        .city-category-modern-glass .city-glass-left {
            fill: url(#city-modern-left-gradient);
            stroke: #39738c;
            stroke-width: 0.4px;
            filter:
                hue-rotate(var(--modern-hue))
                saturate(var(--modern-saturation));
        }

        .city-category-modern-glass .city-glass-right {
            fill: url(#city-modern-right-gradient);
            stroke: #0a293c;
            stroke-width: 0.4px;
            filter:
                hue-rotate(var(--modern-hue))
                saturate(var(--modern-saturation))
                brightness(0.86);
        }

        .city-category-modern-glass .city-modern-roof {
            fill: var(--modern-roof);
            stroke: #a4d5e8;
            stroke-width: 0.7px;
        }

        .city-glass-reflection {
            fill: url(#city-glass-reflection-gradient);
            stroke: none;
            mix-blend-mode: screen;
        }

        .city-modern-column {
            stroke: #8bbbd0;
            stroke-linecap: square;
        }
    `);

    // -----------------------------------------------------
    // HISTORIC RED BRICK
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

        .city-category-brick .city-brick-roof {
            fill: var(--brick-roof);
            stroke: #351b23;
            stroke-width: 0.75px;
        }

        .city-brick-course {
            stroke: rgba(236, 169, 140, 0.52);
            stroke-width: 0.4px;
        }

        .city-mansard-left {
            fill: #5c2a33;
            stroke: #bd7966;
            stroke-width: 0.65px;
        }

        .city-mansard-right {
            fill: #42212b;
            stroke: #9d514a;
            stroke-width: 0.65px;
        }

        .city-mansard-top {
            fill: #743742;
            stroke: #c18169;
            stroke-width: 0.65px;
        }
    `);

    // -----------------------------------------------------
    // WINDOWS
    //
    // Deliberately no fixed fill value here.
    // TypeScript assigns an independent inline fill to every
    // window, preserving its randomly selected yellow shade.
    // -----------------------------------------------------

    cssColors.push(`
        .city-window {
            stroke-linejoin: round;
            shape-rendering: geometricPrecision;
        }

        .city-window-lit {
            opacity: 1;
            stroke: rgba(184, 139, 68, 0.40);
            stroke-width: 0.35px;
        }

        .city-window-dark {
            opacity: 0.98;
            stroke: rgba(3, 13, 25, 0.85);
            stroke-width: 0.4px;
        }

        .city-category-brick .city-window-lit {
            stroke: rgba(177, 113, 56, 0.5);
        }

        .city-category-classic-glass .city-window-lit {
            stroke: rgba(207, 172, 105, 0.38);
        }

        .city-category-modern-glass .city-window-lit {
            stroke: rgba(195, 228, 239, 0.55);
        }
    `);

    // -----------------------------------------------------
    // ARCHITECTURAL VARIATIONS
    // -----------------------------------------------------

    cssColors.push(`
        .city-style-warehouse .city-brick-roof {
            filter: brightness(0.93);
        }

        .city-style-stepped .city-brick-roof {
            filter: brightness(1.10);
        }

        .city-style-mansard .city-brick-roof {
            filter: brightness(0.84);
        }

        .city-style-grid .city-classic-roof {
            filter: brightness(1.06);
        }

        .city-style-setback .city-classic-roof {
            filter: brightness(0.89);
        }

        .city-style-twin .city-classic-roof {
            filter: brightness(1.12);
        }

        .city-style-needle .city-modern-roof {
            filter: brightness(1.18);
        }

        .city-style-tapered .city-modern-roof {
            filter: brightness(0.95);
        }

        .city-style-cantilever .city-modern-roof {
            filter: brightness(1.08);
        }

        /* Empire State Building: cool steel crown and Art Deco silhouette. */
        .city-style-empire-state .city-classic-roof {
            fill: #527d91;
            stroke: #c0dce6;
            stroke-width: 0.9px;
        }

        .city-empire-crown {
            fill: #4a7182;
            stroke: #c5dce4;
            stroke-width: 0.9px;
        }

        .city-empire-mast-outline {
            stroke: #061522;
            stroke-width: 3px;
            stroke-linecap: round;
        }

        .city-empire-mast {
            stroke: #e7f5fa;
            stroke-width: 1.35px;
            stroke-linecap: round;
            filter: drop-shadow(0 0 1px #8fd4ef);
        }

        .city-empire-mast-brace {
            stroke: #b6d9e5;
            stroke-width: 0.85px;
        }
    `);

    // -----------------------------------------------------
    // EIGHT COLOUR PALETTES
    // Each building gets a stable palette class from the
    // deterministic random generator in create-city-contrib.
    // -----------------------------------------------------

    cssColors.push(`
        /* 0: Manhattan blue and traditional amber */
        .city-palette-0 {
            --classic-hue: 0deg;
            --modern-hue: 0deg;
            --brick-hue: 0deg;
            --classic-saturation: 1.10;
            --modern-saturation: 1.22;
            --brick-saturation: 1.05;
            --classic-roof: #356d85;
            --modern-roof: #4d92aa;
            --brick-roof: #a14b4c;
            --reflection-strength: 0.17;
            --frame-color: #06131e;
        }

        /* 1: Sapphire and champagne */
        .city-palette-1 {
            --classic-hue: 12deg;
            --modern-hue: 8deg;
            --brick-hue: -4deg;
            --classic-saturation: 1.20;
            --modern-saturation: 1.30;
            --brick-saturation: 0.95;
            --classic-roof: #3d6485;
            --modern-roof: #5288a5;
            --brick-roof: #91474a;
            --reflection-strength: 0.20;
            --frame-color: #091522;
        }

        /* 2: Petrol and copper */
        .city-palette-2 {
            --classic-hue: -18deg;
            --modern-hue: -13deg;
            --brick-hue: 8deg;
            --classic-saturation: 1.18;
            --modern-saturation: 1.32;
            --brick-saturation: 1.15;
            --classic-roof: #2b7481;
            --modern-roof: #398d9b;
            --brick-roof: #a04b42;
            --reflection-strength: 0.19;
            --frame-color: #06161c;
        }

        /* 3: Midnight indigo */
        .city-palette-3 {
            --classic-hue: 30deg;
            --modern-hue: 24deg;
            --brick-hue: -10deg;
            --classic-saturation: 1.28;
            --modern-saturation: 1.33;
            --brick-saturation: 1.04;
            --classic-roof: #465b88;
            --modern-roof: #4a7da2;
            --brick-roof: #87434f;
            --reflection-strength: 0.20;
            --frame-color: #0a1028;
        }

        /* 4: Deep ocean and silver */
        .city-palette-4 {
            --classic-hue: -12deg;
            --modern-hue: -19deg;
            --brick-hue: 4deg;
            --classic-saturation: 0.98;
            --modern-saturation: 1.19;
            --brick-saturation: 1.09;
            --classic-roof: #315f76;
            --modern-roof: #39849d;
            --brick-roof: #a35147;
            --reflection-strength: 0.22;
            --frame-color: #06131e;
        }

        /* 5: Steel blue and warm copper */
        .city-palette-5 {
            --classic-hue: 18deg;
            --modern-hue: 12deg;
            --brick-hue: 12deg;
            --classic-saturation: 0.94;
            --modern-saturation: 1.15;
            --brick-saturation: 1.18;
            --classic-roof: #597487;
            --modern-roof: #508795;
            --brick-roof: #ad5a47;
            --reflection-strength: 0.16;
            --frame-color: #0b1821;
        }

        /* 6: Emerald and antique gold */
        .city-palette-6 {
            --classic-hue: -30deg;
            --modern-hue: -26deg;
            --brick-hue: -3deg;
            --classic-saturation: 1.20;
            --modern-saturation: 1.35;
            --brick-saturation: 0.98;
            --classic-roof: #28766d;
            --modern-roof: #39877c;
            --brick-roof: #94494b;
            --reflection-strength: 0.19;
            --frame-color: #061815;
        }

        /* 7: Royal blue and charcoal */
        .city-palette-7 {
            --classic-hue: 35deg;
            --modern-hue: 30deg;
            --brick-hue: -8deg;
            --classic-saturation: 1.05;
            --modern-saturation: 1.27;
            --brick-saturation: 1.10;
            --classic-roof: #405d86;
            --modern-roof: #39739d;
            --brick-roof: #974752;
            --reflection-strength: 0.19;
            --frame-color: #080e18;
        }
    `);

    // -----------------------------------------------------
    // ROOFTOPS AND ARCHITECTURAL DETAILS
    // -----------------------------------------------------

    cssColors.push(`
        .city-roof {
            stroke-linejoin: round;
            stroke-width: 0.75px;
        }

        .city-classic-roof {
            fill: var(--classic-roof);
            stroke: #8db9cd;
        }

        .city-modern-roof {
            fill: url(#city-roof-glass-gradient);
            stroke: #a4d5e8;
        }

        .city-brick-roof {
            fill: var(--brick-roof);
            stroke: #351b23;
        }

        .city-water-tank-wall {
            stroke: #bd987e;
        }

        .city-water-tank-roof {
            stroke: #e0b18b;
        }

        .city-skybridge {
            stroke: #a5d5e8;
            stroke-width: 1px;
        }

        .city-lightning-conductor-outline {
            stroke: #061522;
            stroke-width: 2.5px;
            stroke-linecap: round;
        }

        .city-lightning-conductor {
            stroke: #e2f6ff;
            stroke-width: 1.15px;
            stroke-linecap: round;
            filter: drop-shadow(0 0 1px #8fd4ef);
        }

        .city-antenna-brace {
            stroke: #9ed5e8;
            stroke-width: 0.75px;
            stroke-linecap: round;
        }

        .city-antenna-beacon-halo {
            fill: none;
            stroke: #a8e2f4;
            stroke-width: 0.7px;
            opacity: 0.9;
        }

        .city-antenna-beacon {
            fill: #fff1be;
            stroke: #4e91ad;
            stroke-width: 0.45px;
            filter: drop-shadow(0 0 1.4px #fff1be);
        }

        .city-old-mullion {
            stroke: var(--frame-color);
        }
    `);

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
