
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
    // CITY BASE AND NIGHTTIME PAVEMENT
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

        .city-structure {
            isolation: isolate;
        }

        .city-ground-tile {
            fill: #111f2c;
            stroke: #697a89;
            stroke-width: 0.6px;
        }

        .city-foundation {
            fill: #26394a;
            stroke: #91a4b2;
            stroke-width: 0.6px;
        }

        .city-day:hover {
            filter: brightness(1.08);
        }
    `);

    // -----------------------------------------------------
    // CENTRAL PARK
    // Inspired by Central Park after dark:
    // dark tree canopy, winding paths, warm lamps and pond.
    // -----------------------------------------------------

    cssColors.push(`
        .central-park {
            isolation: isolate;
        }

        .city-park-ground {
            fill: #0b261e;
            stroke: #68836a;
            stroke-width: 1px;
        }

        .city-park-lawn {
            fill: #17382b;
            stroke: #45694a;
            stroke-width: 0.7px;
        }

        .city-park-path-edge {
            stroke: #665e4b;
            stroke-width: 7px;
            stroke-linecap: round;
            stroke-linejoin: round;
            fill: none;
        }

        .city-park-path {
            stroke: #b9ab84;
            stroke-width: 4.8px;
            stroke-linecap: round;
            stroke-linejoin: round;
            fill: none;
        }

        .city-park-path-highlight {
            stroke: #e0d3af;
            stroke-width: 0.9px;
            stroke-linecap: round;
            fill: none;
            opacity: 0.75;
        }

        .city-park-pond {
            fill: #102f40;
            stroke: #538a94;
            stroke-width: 0.8px;
        }

        .city-park-pond-reflection {
            fill: #7cb0b4;
            opacity: 0.42;
        }

        .city-park-tree {
            fill: #102d22;
            stroke: #65815a;
            stroke-width: 0.6px;
        }

        .city-park-tree-highlight {
            fill: #45684a;
            opacity: 0.8;
        }

        .city-park-tree-core {
            fill: #091f19;
            stroke: #2d563b;
            stroke-width: 0.45px;
        }

        .city-park-lamp-glow {
            fill: #f7d58a;
            opacity: 0.23;
        }

        .city-park-lamp {
            fill: #f8e4a6;
            stroke: #c6a96f;
            stroke-width: 0.35px;
        }

        .city-park-lamp-core {
            fill: #fffbe3;
        }

        .city-park-bench {
            fill: #5b4632;
            stroke: #b08b61;
            stroke-width: 0.45px;
        }
    `);

    // -----------------------------------------------------
    // BRICK FAÇADES
    // -----------------------------------------------------

    cssColors.push(`
        .city-brick-left {
            fill: url(#city-brick-left-gradient);
            stroke: #301923;
            stroke-width: 0.65px;
        }

        .city-brick-right {
            fill: url(#city-brick-right-gradient);
            stroke: #21131d;
            stroke-width: 0.65px;
        }

        .city-brick-course {
            stroke: rgba(236, 169, 140, 0.52);
            stroke-width: 0.4px;
        }

        .city-brick-roof {
            fill: #9b454b;
            stroke: #351b23;
            stroke-width: 0.75px;
        }

        .city-brick-chimney-left {
            fill: #743c39;
            stroke: #291a20;
        }

        .city-brick-chimney-right {
            fill: #512a30;
            stroke: #291a20;
        }

        .city-mansard-left {
            fill: #5c2a33;
            stroke: #bd7966;
        }

        .city-mansard-right {
            fill: #42212b;
            stroke: #9d514a;
        }

        .city-mansard-top {
            fill: #743742;
            stroke: #c18169;
        }

        .city-water-tank-wall {
            fill: #634c43;
            stroke: #d1a17c;
        }

        .city-water-tank-roof {
            fill: #986b54;
            stroke: #e0b18b;
        }
    `);

    // -----------------------------------------------------
    // CLASSIC GLASS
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

        .city-classic-roof {
            fill: #326b84;
            stroke: #9bc4d4;
            stroke-width: 0.75px;
        }

        .city-old-mullion {
            stroke: #06131e;
            stroke-linejoin: miter;
            stroke-linecap: square;
        }

        .city-floor-band {
            stroke: #071521;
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
        }

        .city-category-modern-glass .city-glass-right {
            fill: url(#city-modern-right-gradient);
            stroke: #0a293c;
            stroke-width: 0.4px;
        }

        .city-modern-roof {
            fill: url(#city-roof-glass-gradient);
            stroke: #a4d5e8;
            stroke-width: 0.75px;
        }

        .city-glass-reflection {
            fill: url(#city-glass-reflection-gradient);
            stroke: none;
            mix-blend-mode: screen;
        }

        .city-modern-column {
            stroke: #8ab9cf;
            stroke-linecap: square;
            opacity: 0.8;
        }
    `);

    // -----------------------------------------------------
    // WINDOWS
    // IMPORTANT:
    // Do not assign fixed fills here. Each window receives
    // its individual deterministic colour from TypeScript.
    // -----------------------------------------------------

    cssColors.push(`
        .city-window {
            stroke-linejoin: round;
            shape-rendering: geometricPrecision;
        }

        .city-window-lit {
            opacity: 1;
            stroke: rgba(184, 139, 68, 0.4);
            stroke-width: 0.35px;
        }

        .city-window-dark {
            opacity: 0.98;
            stroke: rgba(3, 13, 25, 0.82);
            stroke-width: 0.4px;
        }

        .city-category-brick .city-window-lit {
            stroke: rgba(177, 113, 56, 0.5);
        }

        .city-category-classic-glass .city-window-lit {
            stroke: rgba(207, 172, 105, 0.4);
        }

        .city-category-modern-glass .city-window-lit {
            stroke: rgba(195, 228, 239, 0.5);
        }
    `);

    // -----------------------------------------------------
    // EIGHT BUILDING PALETTES
    // Random palette classes are assigned in TypeScript.
    // -----------------------------------------------------

    const palettes = [
        {
            name: 'classic-manhattan',
            classic: '0deg',
            modern: '-5deg',
            brick: '0deg',
            saturation: '1.10',
            brightness: '1',
            brickSaturation: '1.06',
            roofBrick: '#9f494b',
            roofClassic: '#356f88',
            roofModern: '#4b90aa',
        },
        {
            name: 'sapphire-champagne',
            classic: '10deg',
            modern: '8deg',
            brick: '-4deg',
            saturation: '1.22',
            brightness: '1.02',
            brickSaturation: '0.98',
            roofBrick: '#91474a',
            roofClassic: '#3e6687',
            roofModern: '#5689a7',
        },
        {
            name: 'petrol-copper',
            classic: '-16deg',
            modern: '-13deg',
            brick: '8deg',
            saturation: '1.17',
            brightness: '0.98',
            brickSaturation: '1.15',
            roofBrick: '#a04b42',
            roofClassic: '#2b7481',
            roofModern: '#398d9b',
        },
        {
            name: 'midnight-indigo',
            classic: '27deg',
            modern: '22deg',
            brick: '-10deg',
            saturation: '1.25',
            brightness: '0.98',
            brickSaturation: '1.04',
            roofBrick: '#87434f',
            roofClassic: '#465b88',
            roofModern: '#4a7da2',
        },
        {
            name: 'deep-ocean',
            classic: '-11deg',
            modern: '-18deg',
            brick: '4deg',
            saturation: '1.02',
            brightness: '1.03',
            brickSaturation: '1.08',
            roofBrick: '#a35147',
            roofClassic: '#315f76',
            roofModern: '#39849d',
        },
        {
            name: 'steel-copper',
            classic: '17deg',
            modern: '12deg',
            brick: '12deg',
            saturation: '0.96',
            brightness: '1.02',
            brickSaturation: '1.18',
            roofBrick: '#ad5a47',
            roofClassic: '#597487',
            roofModern: '#508795',
        },
        {
            name: 'emerald-gold',
            classic: '-28deg',
            modern: '-24deg',
            brick: '-3deg',
            saturation: '1.20',
            brightness: '0.99',
            brickSaturation: '1.02',
            roofBrick: '#94494b',
            roofClassic: '#28766d',
            roofModern: '#39877c',
        },
        {
            name: 'royal-blue',
            classic: '33deg',
            modern: '28deg',
            brick: '-8deg',
            saturation: '1.12',
            brightness: '1.02',
            brickSaturation: '1.10',
            roofBrick: '#974752',
            roofClassic: '#405d86',
            roofModern: '#39739d',
        },
    ];

    palettes.forEach((palette, index) => {
        cssColors.push(`
            .city-palette-${index} {
                --classic-hue: ${palette.classic};
                --modern-hue: ${palette.modern};
                --brick-hue: ${palette.brick};
                --building-saturation: ${palette.saturation};
                --building-brightness: ${palette.brightness};
                --brick-saturation: ${palette.brickSaturation};
                --brick-roof: ${palette.roofBrick};
                --classic-roof: ${palette.roofClassic};
                --modern-roof: ${palette.roofModern};
            }

            .city-palette-${index}.city-category-classic-glass .city-glass-left {
                filter:
                    hue-rotate(var(--classic-hue))
                    saturate(var(--building-saturation))
                    brightness(var(--building-brightness));
            }

            .city-palette-${index}.city-category-classic-glass .city-glass-right {
                filter:
                    hue-rotate(var(--classic-hue))
                    saturate(var(--building-saturation))
                    brightness(0.86);
            }

            .city-palette-${index}.city-category-modern-glass .city-glass-left {
                filter:
                    hue-rotate(var(--modern-hue))
                    saturate(var(--building-saturation))
                    brightness(var(--building-brightness));
            }

            .city-palette-${index}.city-category-modern-glass .city-glass-right {
                filter:
                    hue-rotate(var(--modern-hue))
                    saturate(var(--building-saturation))
                    brightness(0.86);
            }

            .city-palette-${index}.city-category-brick .city-brick-left {
                filter:
                    hue-rotate(var(--brick-hue))
                    saturate(var(--brick-saturation));
            }

            .city-palette-${index}.city-category-brick .city-brick-right {
                filter:
                    hue-rotate(var(--brick-hue))
                    saturate(var(--brick-saturation))
                    brightness(0.84);
            }

            .city-palette-${index}.city-category-brick .city-brick-roof {
                fill: var(--brick-roof);
            }

            .city-palette-${index}.city-category-classic-glass .city-classic-roof {
                fill: var(--classic-roof);
            }

            .city-palette-${index}.city-category-modern-glass .city-modern-roof {
                fill: var(--modern-roof);
            }
        `);
    });

    // -----------------------------------------------------
    // STYLE-SPECIFIC ARCHITECTURAL TREATMENTS
    // -----------------------------------------------------

    cssColors.push(`
        .city-style-warehouse .city-brick-roof {
            filter: brightness(0.94);
        }

        .city-style-stepped .city-brick-roof {
            filter: brightness(1.08);
        }

        .city-style-mansard .city-mansard-top {
            filter: brightness(0.9);
        }

        .city-style-grid .city-classic-roof {
            filter: brightness(1.06);
        }

        .city-style-setback .city-classic-roof {
            filter: brightness(0.91);
        }

        .city-style-twin .city-classic-roof {
            filter: brightness(1.10);
        }

        .city-style-needle .city-modern-roof {
            filter: brightness(1.18);
        }

        .city-style-tapered .city-modern-roof {
            filter: brightness(0.96);
        }

        .city-style-cantilever .city-modern-roof {
            filter: brightness(1.08);
        }
    `);

    // -----------------------------------------------------
    // LANDMARK LIGHTNING CONDUCTORS
    // -----------------------------------------------------

    cssColors.push(`
        .city-landmark {
            filter: drop-shadow(0 1px 1px rgba(1, 9, 18, 0.35));
        }

        .city-lightning-conductor {
            stroke: #eaf8ff;
            stroke-width: 1.45px;
            stroke-linecap: round;
        }

        .city-lightning-halo {
            fill: #ffeab4;
            opacity: 0.24;
        }

        .city-antenna-beacon {
            fill: #fff4c7;
            stroke: #ffffff;
            stroke-width: 0.45px;
        }
    `);

    // -----------------------------------------------------
    // ROOFTOPS AND DETAIL MATERIALS
    // -----------------------------------------------------

    cssColors.push(`
        .city-roof {
            stroke-linejoin: round;
            stroke-width: 0.75px;
        }

        .city-water-tank-wall {
            stroke: #c59a78;
        }

        .city-water-tank-roof {
            stroke: #e0b18b;
        }

        .city-brick-chimney-left,
        .city-brick-chimney-right {
            stroke-width: 0.45px;
        }

        .city-skybridge {
            stroke: #a5d5e8;
            stroke-width: 1px;
        }

        .city-floor-band {
            opacity: 0.82;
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
// LIGHT AND DARK MODE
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
