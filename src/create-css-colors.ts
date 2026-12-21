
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
    // CITY ENVIRONMENT
    // -----------------------------------------------------

    cssColors.push(`
        .contribution-city {
            isolation: isolate;
            shape-rendering: geometricPrecision;
        }

        .city-day {
            stroke-linejoin: round;
            stroke-linecap: round;
        }

        .city-ground-tile {
            fill: #101D2B;
            stroke: #52697D;
            stroke-width: 0.65px;
        }

        .city-park-ground {
            fill: #142B27;
            stroke: #536D62;
            stroke-width: 0.65px;
        }

        .city-park-path {
            stroke: #657365;
            stroke-width: 0.75px;
            opacity: 0.8;
        }

        .city-park-tree {
            fill: #204638;
            stroke: #51715B;
        }

        .city-day:hover {
            filter: brightness(1.08);
        }
    `);

    // -----------------------------------------------------
    // PARK LIGHTING
    // -----------------------------------------------------

    cssColors.push(`
        .city-park-path {
            stroke: #75836F;
            opacity: 0.72;
        }

        .city-park-lamp {
            stroke: #9EB7C2;
        }

        .city-park-lamp-glow {
            fill: #FFE9A2;
            opacity: 0.9;
        }
    `);

    // -----------------------------------------------------
    // GLASS FAÇADES
    // -----------------------------------------------------

    cssColors.push(`
        .city-glass-left {
            fill: url(#city-classic-left-gradient);
            stroke: #071522;
            stroke-width: 0.55px;
        }

        .city-glass-right {
            fill: url(#city-classic-right-gradient);
            stroke: #030E19;
            stroke-width: 0.55px;
        }

        .city-category-modern-glass .city-glass-left {
            fill: url(#city-modern-left-gradient);
            stroke: #39738C;
            stroke-width: 0.4px;
        }

        .city-category-modern-glass .city-glass-right {
            fill: url(#city-modern-right-gradient);
            stroke: #0A293C;
            stroke-width: 0.4px;
        }

        .city-glass-reflection {
            fill: url(#city-glass-reflection-gradient);
            stroke: none;
            opacity: 0.25;
            mix-blend-mode: screen;
        }

        .city-old-mullion {
            stroke: #071522;
            stroke-linecap: square;
            stroke-linejoin: miter;
        }

        .city-modern-column {
            stroke: #8AB9CF;
            stroke-linecap: square;
        }

        .city-floor-band {
            opacity: 0.75;
        }
    `);

    // -----------------------------------------------------
    // BRICK BUILDINGS
    // -----------------------------------------------------

    cssColors.push(`
        .city-brick-left {
            fill: url(#city-brick-left-gradient);
            stroke: #301923;
            stroke-width: 0.65px;
        }

        .city-brick-right {
            fill: url(#city-brick-right-gradient);
            stroke: #21131D;
            stroke-width: 0.65px;
        }

        .city-brick-course {
            stroke: #C17B69;
            stroke-width: 0.35px;
            opacity: 0.75;
        }

        .city-brick-roof {
            fill: #93454A;
            stroke: #351B23;
            stroke-width: 0.75px;
        }

        .city-mansard-left {
            fill: #63313A;
            stroke: #BD7966;
        }

        .city-mansard-right {
            fill: #47242E;
            stroke: #A35D54;
        }
    `);

    // -----------------------------------------------------
    // WINDOW LIGHTING
    // Window fill is assigned individually by TypeScript.
    // Do not add a universal fill here.
    // -----------------------------------------------------

    cssColors.push(`
        .city-window {
            shape-rendering: geometricPrecision;
            stroke-linejoin: round;
        }

        .city-window-lit {
            opacity: 1;
            stroke: rgba(184, 139, 68, 0.42);
            stroke-width: 0.35px;
        }

        .city-window-dark {
            opacity: 0.98;
            stroke: rgba(3, 13, 25, 0.85);
            stroke-width: 0.4px;
        }

        .city-category-brick .city-window-lit {
            stroke: rgba(177, 113, 56, 0.52);
        }

        .city-category-classic-glass .city-window-lit {
            stroke: rgba(207, 172, 105, 0.4);
        }

        .city-category-modern-glass .city-window-lit {
            stroke: rgba(195, 228, 239, 0.55);
        }
    `);

    // -----------------------------------------------------
    // ROOFS AND LANDMARKS
    // -----------------------------------------------------

    cssColors.push(`
        .city-roof {
            stroke-linejoin: round;
            stroke-width: 0.75px;
        }

        .city-classic-roof {
            fill: #356D85;
            stroke: #8DB9CD;
        }

        .city-modern-roof {
            fill: #478BA6;
            stroke: #A4D5E8;
        }

        .city-brick-roof {
            fill: #93454A;
            stroke: #351B23;
        }

        .city-lightning-conductor {
            stroke: #D5F2FF;
            stroke-width: 1px;
            filter: drop-shadow(0 0 1.5px #BCEAFF);
        }

        .city-lightning-crossbar {
            stroke: #BCEAFF;
            stroke-width: 0.7px;
        }

        .city-antenna-beacon {
            fill: #FFF2BE;
            filter: drop-shadow(0 0 2px #FFE9A2);
        }

        .city-skybridge {
            stroke: #A5D5E8;
            stroke-width: 1px;
        }

        .city-water-tank {
            stroke: #BD987E;
        }

        .city-water-tank-roof {
            stroke: #E0B18B;
        }
    `);

    // -----------------------------------------------------
    // EIGHT ARCHITECTURAL PALETTES
    // -----------------------------------------------------

    cssColors.push(`
        .city-palette-0 {
            --classic-roof: #356D85;
            --modern-roof: #4D92AA;
            --brick-roof: #A14B4C;
        }

        .city-palette-1 {
            --classic-roof: #3D6485;
            --modern-roof: #5288A5;
            --brick-roof: #91474A;
        }

        .city-palette-2 {
            --classic-roof: #2B7481;
            --modern-roof: #398D9B;
            --brick-roof: #A04B42;
        }

        .city-palette-3 {
            --classic-roof: #465B88;
            --modern-roof: #4A7DA2;
            --brick-roof: #87434F;
        }

        .city-palette-4 {
            --classic-roof: #315F76;
            --modern-roof: #39849D;
            --brick-roof: #A35147;
        }

        .city-palette-5 {
            --classic-roof: #597487;
            --modern-roof: #508795;
            --brick-roof: #AD5A47;
        }

        .city-palette-6 {
            --classic-roof: #28766D;
            --modern-roof: #39877C;
            --brick-roof: #94494B;
        }

        .city-palette-7 {
            --classic-roof: #405D86;
            --modern-roof: #39739D;
            --brick-roof: #974752;
        }

        .city-palette-0 .city-classic-roof,
        .city-palette-1 .city-classic-roof,
        .city-palette-2 .city-classic-roof,
        .city-palette-3 .city-classic-roof,
        .city-palette-4 .city-classic-roof,
        .city-palette-5 .city-classic-roof,
        .city-palette-6 .city-classic-roof,
        .city-palette-7 .city-classic-roof {
            fill: var(--classic-roof);
        }

        .city-palette-0 .city-modern-roof,
        .city-palette-1 .city-modern-roof,
        .city-palette-2 .city-modern-roof,
        .city-palette-3 .city-modern-roof,
        .city-palette-4 .city-modern-roof,
        .city-palette-5 .city-modern-roof,
        .city-palette-6 .city-modern-roof,
        .city-palette-7 .city-modern-roof {
            fill: var(--modern-roof);
        }

        .city-palette-0 .city-brick-roof,
        .city-palette-1 .city-brick-roof,
        .city-palette-2 .city-brick-roof,
        .city-palette-3 .city-brick-roof,
        .city-palette-4 .city-brick-roof,
        .city-palette-5 .city-brick-roof,
        .city-palette-6 .city-brick-roof,
        .city-palette-7 .city-brick-roof {
            fill: var(--brick-roof);
        }
    `);

    // -----------------------------------------------------
    // EXISTING NORMAL CONTRIBUTION COLOURS
    // -----------------------------------------------------

    if (settings.type === 'normal') {
        settings.contribColors.forEach((color, i) => {
            cssColors.push(
                `.cont-top-${i} { fill: ${d3.rgb(color).darker(DARKER_TOP)}; }`,
                `.cont-left-${i} { fill: ${d3.rgb(color).darker(DARKER_LEFT)}; }`,
                `.cont-right-${i} { fill: ${d3.rgb(color).darker(DARKER_RIGHT)}; }`,
            );
        });
    }

    // -----------------------------------------------------
    // EXISTING SEASONAL CONTRIBUTION COLOURS
    // -----------------------------------------------------

    if (settings.type === 'season') {
        let n = 0;

        const interpolators = [
            d3.interpolate(settings.contribColors2, settings.contribColors3),
            d3.interpolate(settings.contribColors3, settings.contribColors4),
            d3.interpolate(settings.contribColors4, settings.contribColors1),
            d3.interpolate(settings.contribColors1, settings.contribColors2),
        ];

        interpolators.forEach((interpolator) => {
            [0.2, 0.4, 0.6, 0.8, 1].forEach((value) => {
                const colors = interpolator(value);

                colors.forEach((color, i) => {
                    cssColors.push(
                        `.cont-top-p${n}-${i} { fill: ${d3.rgb(color).darker(DARKER_TOP)}; }`,
                        `.cont-left-p${n}-${i} { fill: ${d3.rgb(color).darker(DARKER_LEFT)}; }`,
                        `.cont-right-p${n}-${i} { fill: ${d3.rgb(color).darker(DARKER_RIGHT)}; }`,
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

            const rightBack = pattern.right.backgroundColor ||
                d3.rgb(topBack).darker(DARKER_RIGHT).toString();

            const rightFore = pattern.right.foregroundColor ||
                d3.rgb(topFore).darker(DARKER_RIGHT).toString();

            const leftBack = pattern.left.backgroundColor ||
                d3.rgb(topBack).darker(DARKER_LEFT).toString();

            const leftFore = pattern.left.foregroundColor ||
                d3.rgb(topFore).darker(DARKER_LEFT).toString();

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

                const stops = hues.map((hue, i) => {
                    const pct = (
                        i / (hues.length - 1) * 100
                    ).toFixed(2);

                    const fill = d3.rgb(
                        `hsl(${hue},${settings.saturation},${lightness})`,
                    ).darker(darker).toString();

                    return `${pct}%{fill:${fill}}`;
                }).join('');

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
