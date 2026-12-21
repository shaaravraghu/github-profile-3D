
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIGHT_RATIO = 0.85;
const DAY_MS = 86400000;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;
type Material = 'brick' | 'classic-glass' | 'modern-glass';

type Style =
    | 'warehouse' | 'stepped' | 'mansard'
    | 'grid' | 'setback' | 'twin'
    | 'needle' | 'tapered' | 'cantilever';

interface Tone {
    color: string;
    weight: number;
}

const STYLES: Record<Material, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'classic-glass': ['grid', 'setback', 'twin'],
    'modern-glass': ['needle', 'tapered', 'cantilever'],
};

// Warm yellow shades based on the supplied reference image.
const LIT_TONES: Tone[] = [
    { color: '#FFF8B3', weight: 22 },
    { color: '#FFE18E', weight: 25 },
    { color: '#FFE9A9', weight: 13 },
    { color: '#FFD77C', weight: 12 },
    { color: '#F8CB72', weight: 9 },
    { color: '#FFF1C9', weight: 7 },
    { color: '#F4BD61', weight: 5 },
    { color: '#FFE5B0', weight: 4 },
    { color: '#EBAF52', weight: 3 },
];

const DARK_TONES: Tone[] = [
    { color: '#071725', weight: 20 },
    { color: '#0C2639', weight: 18 },
    { color: '#102F43', weight: 15 },
    { color: '#142B3A', weight: 12 },
    { color: '#1A3949', weight: 10 },
    { color: '#0A2030', weight: 10 },
    { color: '#193345', weight: 8 },
    { color: '#223D4A', weight: 7 },
];

const BRICK_DARK_TONES: Tone[] = [
    { color: '#321B25', weight: 25 },
    { color: '#45232C', weight: 20 },
    { color: '#542B32', weight: 16 },
    { color: '#2B1923', weight: 14 },
    { color: '#61323A', weight: 10 },
    { color: '#3A202A', weight: 15 },
];

const DAY_MS_TO_ANGLE = ANGLE * Math.PI / 180;

const toEpochDays = (date: Date): number =>
    Math.floor(date.getTime() / DAY_MS);

const random = (seed: string): number => {
    let hash = 2166136261;

    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0) / 4294967295;
};

const chooseWeighted = (
    tones: Tone[],
    seed: string,
): string => {
    const total = tones.reduce(
        (sum, tone) => sum + tone.weight,
        0,
    );

    let value = random(seed) * total;

    for (const tone of tones) {
        value -= tone.weight;
        if (value <= 0) return tone.color;
    }

    return tones[tones.length - 1].color;
};

const choose = <T,>(items: T[], seed: string): T =>
    items[Math.floor(random(seed) * items.length)];

const polygon = (
    group: Group,
    points: Point[],
    className: string,
    fill: string,
    stroke = '#06111d',
    strokeWidth = 0.65,
): void => {
    group.append('polygon')
        .attr(
            'points',
            points.map(([px, py]) =>
                `${util.toFixed(px)},${util.toFixed(py)}`,
            ).join(' '),
        )
        .attr('class', className)
        .attr('fill', fill)
        .attr('stroke', stroke)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-linejoin', 'round');
};

const drawLine = (
    group: Group,
    a: Point,
    b: Point,
    color: string,
    width: number,
    className: string,
): void => {
    group.append('line')
        .attr('class', className)
        .attr('x1', a[0])
        .attr('y1', a[1])
        .attr('x2', b[0])
        .attr('y2', b[1])
        .attr('stroke', color)
        .attr('stroke-width', width)
        .attr('stroke-linecap', 'round');
};

const interpolate = (
    a: Point,
    b: Point,
    t: number,
    vertical: number,
): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + vertical,
];

// ---------------------------------------------------------
// MATERIAL GRADIENTS
// ---------------------------------------------------------

const addGradient = (
    defs: d3.Selection<SVGDefsElement, unknown, any, any>,
    id: string,
    colors: string[],
): void => {
    const gradient = defs.append('linearGradient')
        .attr('id', id)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '100%')
        .attr('y2', '0%');

    colors.forEach((color, index) => {
        gradient.append('stop')
            .attr('offset', `${index * 100 / (colors.length - 1)}%`)
            .attr('stop-color', color);
    });
};

const addDefinitions = (
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
): void => {
    const defs = svg.append('defs');

    addGradient(defs, 'city-classic-left-gradient', [
        '#102A42', '#235873', '#1A4B65', '#102D45',
    ]);

    addGradient(defs, 'city-classic-right-gradient', [
        '#091B2D', '#16445E', '#081B2C',
    ]);

    addGradient(defs, 'city-modern-left-gradient', [
        '#153B55', '#397F9B', '#1A526E', '#31758E',
    ]);

    addGradient(defs, 'city-modern-right-gradient', [
        '#081A2C', '#15506D', '#0D3851', '#061827',
    ]);

    addGradient(defs, 'city-brick-left-gradient', [
        '#602C35', '#93454A', '#73333D',
    ]);

    addGradient(defs, 'city-brick-right-gradient', [
        '#3E202B', '#6E303A', '#4A222E',
    ]);

    addGradient(defs, 'city-glass-reflection-gradient', [
        '#A6E5F5', '#A6E5F5', '#D7F6FF',
    ]);
};

// ---------------------------------------------------------
// CONTRIBUTION CLASSIFICATION
// ---------------------------------------------------------

const categoryFor = (ratio: number): Material => {
    if (ratio < 0.20) return 'brick';
    if (ratio < 0.70) return 'classic-glass';
    return 'modern-glass';
};

const styleFor = (
    date: Date,
    material: Material,
): Style => choose(
    STYLES[material],
    `${util.toIsoDate(date)}-architecture`,
);

const heightFor = (
    ratio: number,
    material: Material,
): number => {
    if (material === 'brick') {
        // Historic houses and low-rise brick buildings
        // deliberately have much shorter rooflines.
        return 7 + Math.pow(ratio, 0.7) * 27;
    }

    if (material === 'classic-glass') {
        return 17 + Math.pow(ratio, 0.78) * 88;
    }

    return 22 + Math.pow(ratio, 0.78) * 138;
};

const floorsFor = (
    height: number,
    material: Material,
): number => {
    const floorHeight = material === 'brick' ? 7.5 : 6.5;

    return Math.max(
        2,
        Math.min(28, Math.ceil(height / floorHeight)),
    );
};

const columnsFor = (
    width: number,
    material: Material,
): number => {
    if (material === 'brick') {
        return Math.max(2, Math.min(4, Math.ceil(width / 4)));
    }

    return Math.max(5, Math.min(8, Math.ceil(width / 2.7)));
};

// ---------------------------------------------------------
// EMPTY PLOTS — CENTRAL PARK INSPIRED NIGHT LANDSCAPE
// ---------------------------------------------------------

const drawParkTree = (
    group: Group,
    x: number,
    y: number,
    scale: number,
    seed: string,
): void => {
    const trunkHeight = 1.8 * scale;
    const crownRadius = 2.0 * scale;

    group.append('line')
        .attr('x1', x)
        .attr('y1', y)
        .attr('x2', x)
        .attr('y2', y - trunkHeight)
        .attr('stroke', '#9B7655')
        .attr('stroke-width', 0.65 * scale);

    const greens = [
        '#183C32',
        '#204638',
        '#28513B',
        '#17362F',
        '#345A43',
        '#1D493B',
    ];

    group.append('circle')
        .attr('cx', x)
        .attr('cy', y - trunkHeight - crownRadius * 0.65)
        .attr('r', crownRadius)
        .attr('fill', choose(greens, `${seed}-foliage`))
        .attr('stroke', '#51715B')
        .attr('stroke-width', 0.35);
};

const drawParkLamp = (
    group: Group,
    x: number,
    y: number,
    scale: number,
): void => {
    const lampHeight = 3.4 * scale;

    group.append('line')
        .attr('x1', x)
        .attr('y1', y)
        .attr('x2', x)
        .attr('y2', y - lampHeight)
        .attr('stroke', '#9EB7C2')
        .attr('stroke-width', 0.55);

    group.append('circle')
        .attr('cx', x)
        .attr('cy', y - lampHeight)
        .attr('r', 0.9 * scale)
        .attr('fill', '#FFE9A2')
        .attr('filter', 'url(#city-lamp-glow)');
};

const drawParkPlot = (
    group: Group,
    width: number,
    depth: number,
    seed: string,
): void => {
    polygon(
        group,
        [
            [0, 0],
            [width, depth],
            [0, depth * 2],
            [-width, depth],
        ],
        'city-park-ground',
        '#142B27',
        '#536D62',
        0.65,
    );

    // Small paths and clearings across the park plot.
    if (random(`${seed}-path`) > 0.45) {
        drawLine(
            group,
            [-width * 0.45, depth],
            [width * 0.45, depth],
            '#657365',
            0.75,
            'city-park-path',
        );
    }

    // Trees are deliberately sparse so the park remains readable.
    if (random(`${seed}-tree-a`) > 0.32) {
        drawParkTree(
            group,
            -width * 0.30,
            depth * 1.12,
            0.75,
            `${seed}-tree-a`,
        );
    }

    if (random(`${seed}-tree-b`) > 0.54) {
        drawParkTree(
            group,
            width * 0.28,
            depth * 1.35,
            0.65,
            `${seed}-tree-b`,
        );
    }

    if (random(`${seed}-lamp`) > 0.72) {
        drawParkLamp(
            group,
            0,
            depth * 1.0,
            0.8,
        );
    }
};

// ---------------------------------------------------------
// WINDOW COLOUR AND LIGHTING
// ---------------------------------------------------------

const windowAppearance = (
    material: Material,
    seed: string,
): { lit: boolean; color: string } => {
    const lit = random(`${seed}-illumination`) < LIGHT_RATIO;

    if (lit) {
        return {
            lit: true,
            color: chooseWeighted(
                LIT_TONES,
                `${seed}-warm-tone`,
            ),
        };
    }

    return {
        lit: false,
        color: chooseWeighted(
            material === 'brick' ? BRICK_DARK_TONES : DARK_TONES,
            `${seed}-dark-tone`,
        ),
    };
};

const drawWindowFace = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    rows: number,
    columns: number,
    seed: string,
    material: Material,
): void => {
    const rowHeight = height / rows;
    const cellWidth = 1 / columns;

    const horizontalMargin = material === 'brick' ? 0.13 : 0.025;
    const verticalMargin = material === 'brick' ? 0.12 : 0.025;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const start = col * cellWidth +
                cellWidth * horizontalMargin;

            const end = (col + 1) * cellWidth -
                cellWidth * horizontalMargin;

            const y1 = row * rowHeight +
                rowHeight * verticalMargin;

            const y2 = (row + 1) * rowHeight -
                rowHeight * verticalMargin;

            const p1 = interpolate(a, b, start, y1);
            const p2 = interpolate(a, b, end, y1);
            const p3 = interpolate(a, b, end, y2);
            const p4 = interpolate(a, b, start, y2);

            const appearance = windowAppearance(
                material,
                `${seed}-${row}-${col}`,
            );

            polygon(
                group,
                [p1, p2, p3, p4],
                appearance.lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                appearance.color,
                appearance.lit ? '#A98950' : '#061522',
                0.32,
            );
        }
    }
};

// ---------------------------------------------------------
// GLASS REFLECTIONS AND STRUCTURAL LINES
// ---------------------------------------------------------

const drawReflection = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    seed: string,
): void => {
    const start = 0.10 + random(`${seed}-reflection-start`) * 0.15;
    const end = start + 0.055;

    polygon(
        group,
        [
            interpolate(a, b, start, 0),
            interpolate(a, b, end, 0),
            interpolate(a, b, end, height),
            interpolate(a, b, start, height),
        ],
        'city-glass-reflection',
        '#A6E5F5',
        'none',
        0,
    );
};

const drawMullions = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    rows: number,
    columns: number,
    material: Material,
): void => {
    const cellWidth = Math.hypot(
        b[0] - a[0],
        b[1] - a[1],
    ) / columns;

    const rowHeight = height / rows;

    const verticalWidth = material === 'classic-glass'
        ? cellWidth * 0.05
        : cellWidth * 0.018;

    const horizontalWidth = material === 'classic-glass'
        ? rowHeight * 0.05
        : 0.35;

    const color = material === 'classic-glass'
        ? '#071522'
        : '#8AB9CF';

    for (let col = 0; col <= columns; col++) {
        const p = interpolate(a, b, col / columns, 0);

        drawLine(
            group,
            p,
            [p[0], p[1] + height],
            color,
            verticalWidth,
            material === 'classic-glass'
                ? 'city-old-mullion'
                : 'city-modern-column',
        );
    }

    for (let row = 0; row <= rows; row++) {
        const y = row * rowHeight;

        drawLine(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            color,
            horizontalWidth,
            'city-floor-band',
        );
    }
};

// ---------------------------------------------------------
// BASIC BUILDING VOLUME
// ---------------------------------------------------------

const drawVolume = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    material: Material,
    baseElevation = 0,
): void => {
    const rows = floorsFor(height, material);
    const columns = columnsFor(width, material);

    const topA: Point = [-width, depth + baseElevation - height];
    const topB: Point = [0, depth * 2 + baseElevation - height];
    const topC: Point = [width, depth + baseElevation - height];
    const topD: Point = [0, baseElevation - height];

    const bottomA: Point = [-width, depth + baseElevation];
    const bottomB: Point = [0, depth * 2 + baseElevation];
    const bottomC: Point = [width, depth + baseElevation];

    const leftClass = material === 'brick'
        ? 'city-brick-left'
        : 'city-glass-left';

    const rightClass = material === 'brick'
        ? 'city-brick-right'
        : 'city-glass-right';

    // Walls.
    polygon(
        group,
        [topA, topB, bottomB, bottomA],
        `city-wall ${leftClass}`,
        '#17445B',
    );

    polygon(
        group,
        [topB, topC, bottomC, bottomB],
        `city-wall ${rightClass}`,
        '#0B2B40',
    );

    // Windows.
    drawWindowFace(
        group, topA, topB, height, rows, columns,
        `${seed}-left`, material,
    );

    drawWindowFace(
        group, topB, topC, height, rows, columns,
        `${seed}-right`, material,
    );

    // Structural frames.
    if (material !== 'brick') {
        drawMullions(
            group, topA, topB, height, rows, columns, material,
        );

        drawMullions(
            group, topB, topC, height, rows, columns, material,
        );
    }

    // Brick buildings retain a subtler horizontal course pattern.
    if (material === 'brick') {
        for (let row = 1; row < rows; row++) {
            const y = height * row / rows;

            drawLine(
                group,
                [topA[0], topA[1] + y],
                [topB[0], topB[1] + y],
                '#C17B69',
                0.35,
                'city-brick-course',
            );

            drawLine(
                group,
                [topB[0], topB[1] + y],
                [topC[0], topC[1] + y],
                '#9B5C56',
                0.35,
                'city-brick-course',
            );
        }
    } else {
        drawReflection(group, topA, topB, height, `${seed}-left`);
        drawReflection(group, topB, topC, height, `${seed}-right`);
    }

    // Roof.
    polygon(
        group,
        [topD, topC, topB, topA],
        material === 'brick'
            ? 'city-roof city-brick-roof'
            : material === 'classic-glass'
                ? 'city-roof city-classic-roof'
                : 'city-roof city-modern-roof',
        material === 'brick'
            ? '#93454A'
            : material === 'classic-glass'
                ? '#356D85'
                : '#478BA6',
    );
};

// ---------------------------------------------------------
// BRICK BUILDINGS
// ---------------------------------------------------------

const addWarehouse = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(group, width, depth, height, seed, 'brick');

    if (height > 17) {
        const tank = group.append('g')
            .attr('class', 'city-water-tank')
            .attr('transform', `translate(0,${-height})`);

        polygon(
            tank,
            [
                [-width * 0.12, depth * 0.12],
                [0, depth * 0.24],
                [width * 0.12, depth * 0.12],
                [0, 0],
            ],
            'city-water-tank-roof',
            '#986B54',
        );
    }
};

const addStepped = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { width: 1, height: 0.52 },
        { width: 0.83, height: 0.30 },
        { width: 0.66, height: 0.18 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.height;

        drawVolume(
            group,
            width * section.width,
            depth * section.width,
            sectionHeight,
            `${seed}-step-${index}`,
            'brick',
            elevation,
        );

        elevation -= sectionHeight;
    });
};

const addMansard = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const wallHeight = height * 0.83;

    drawVolume(
        group,
        width,
        depth,
        wallHeight,
        seed,
        'brick',
    );

    const roofY = -wallHeight;
    const roofHeight = height * 0.17;

    polygon(
        group,
        [
            [-width, depth + roofY],
            [0, depth * 2 + roofY],
            [0, depth * 2 + roofY - roofHeight],
            [-width * 0.65, depth * 0.7 + roofY - roofHeight],
        ],
        'city-mansard-left',
        '#63313A',
        '#BD7966',
    );

    polygon(
        group,
        [
            [0, depth * 2 + roofY],
            [width, depth + roofY],
            [width * 0.65, depth * 0.7 + roofY - roofHeight],
            [0, depth * 2 + roofY - roofHeight],
        ],
        'city-mansard-right',
        '#47242E',
        '#A35D54',
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS BUILDINGS
// ---------------------------------------------------------

const addGrid = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(group, width, depth, height, seed, 'classic-glass');
};

const addSetback = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { scale: 1, height: 0.52 },
        { scale: 0.84, height: 0.29 },
        { scale: 0.68, height: 0.19 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.height;

        drawVolume(
            group,
            width * section.scale,
            depth * section.scale,
            sectionHeight,
            `${seed}-setback-${index}`,
            'classic-glass',
            elevation,
        );

        elevation -= sectionHeight;
    });
};

const addTwin = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const towerWidth = width * 0.35;
    const towerDepth = depth * 0.75;

    const left = group.append('g')
        .attr('transform', `translate(${-width * 0.48},0)`);

    drawVolume(
        left,
        towerWidth,
        towerDepth,
        height,
        `${seed}-twin-left`,
        'classic-glass',
    );

    const right = group.append('g')
        .attr('transform', `translate(${width * 0.48},${depth * 0.2})`);

    drawVolume(
        right,
        towerWidth,
        towerDepth,
        height * 0.82,
        `${seed}-twin-right`,
        'classic-glass',
    );

    drawLine(
        group,
        [-width * 0.12, -height * 0.48],
        [width * 0.12, -height * 0.48 + depth * 0.2],
        '#A5D5E8',
        1,
        'city-skybridge',
    );
};

// ---------------------------------------------------------
// MODERN GLASS LANDMARKS
// ---------------------------------------------------------

const addLightningConductor = (
    group: Group,
    width: number,
    height: number,
): void => {
    // The conductor is attached to the roof centre and extends
    // a short but clearly visible distance above the building.
    const conductorHeight = Math.max(
        5,
        Math.min(12, height * 0.075),
    );

    const roofY = -height;
    const tipY = roofY - conductorHeight;

    drawLine(
        group,
        [0, roofY],
        [0, tipY],
        '#D5F2FF',
        Math.max(0.8, width * 0.045),
        'city-lightning-conductor',
    );

    // Small crossbar makes the conductor easier to see.
    drawLine(
        group,
        [-width * 0.055, tipY + conductorHeight * 0.35],
        [width * 0.055, tipY + conductorHeight * 0.35],
        '#BCEAFF',
        0.65,
        'city-lightning-crossbar',
    );

    group.append('circle')
        .attr('class', 'city-antenna-beacon')
        .attr('cx', 0)
        .attr('cy', tipY)
        .attr('r', 1.15)
        .attr('fill', '#FFF2BE');
};

const addNeedle = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(group, width, depth, height, seed, 'modern-glass');

    addLightningConductor(group, width, height);
};

const addTapered = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { scale: 1, height: 0.34 },
        { scale: 0.90, height: 0.28 },
        { scale: 0.80, height: 0.23 },
        { scale: 0.70, height: 0.15 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.height;

        drawVolume(
            group,
            width * section.scale,
            depth * section.scale,
            sectionHeight,
            `${seed}-taper-${index}`,
            'modern-glass',
            elevation,
        );

        elevation -= sectionHeight;
    });

    addLightningConductor(group, width * 0.70, height);
};

const addCantilever = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const lowerHeight = height * 0.52;

    drawVolume(
        group,
        width * 0.82,
        depth * 0.86,
        lowerHeight,
        `${seed}-lower`,
        'modern-glass',
    );

    const upper = group.append('g')
        .attr('transform', `translate(${width * 0.12},0)`);

    drawVolume(
        upper,
        width * 0.86,
        depth * 0.86,
        height - lowerHeight,
        `${seed}-upper`,
        'modern-glass',
        -lowerHeight,
    );

    addLightningConductor(group, width * 0.86, height);
};

// ---------------------------------------------------------
// BUILDING STYLE DISPATCH
// ---------------------------------------------------------

const renderBuilding = (
    group: Group,
    style: Style,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    switch (style) {
        case 'warehouse':
            addWarehouse(group, width, depth, height, seed);
            break;
        case 'stepped':
            addStepped(group, width, depth, height, seed);
            break;
        case 'mansard':
            addMansard(group, width, depth, height, seed);
            break;
        case 'grid':
            addGrid(group, width, depth, height, seed);
            break;
        case 'setback':
            addSetback(group, width, depth, height, seed);
            break;
        case 'twin':
            addTwin(group, width, depth, height, seed);
            break;
        case 'needle':
            addNeedle(group, width, depth, height, seed);
            break;
        case 'tapered':
            addTapered(group, width, depth, height, seed);
            break;
        case 'cantilever':
            addCantilever(group, width, depth, height, seed);
            break;
    }
};

// ---------------------------------------------------------
// FOUR-NEIGHBOURHOOD CALENDAR MAPPING
// ---------------------------------------------------------

interface Plot {
    date: Date;
    count: number;
    ratio: number;
    material: Material;
    style?: Style;
    seed: string;
    x: number;
    y: number;
    height: number;
    palette: number;
}

const mapToNeighbourhood = (
    week: number,
    day: number,
    dx: number,
    dy: number,
): Point => {
    const district = Math.floor(week / 13);
    const localWeek = week % 13;

    const districtColumn = district % 2;
    const districtRow = Math.floor(district / 2);

    const column = districtColumn * 15 + localWeek;
    const row = districtRow * 9 + day;

    return [
        (column - row) * dx,
        (column + row) * dy,
    ];
};

// ---------------------------------------------------------
// MAIN CITY GENERATOR
// ---------------------------------------------------------

export const createCityContrib = (
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
    userInfo: type.UserInfo,
    x: number,
    y: number,
    width: number,
    height: number,
    settings: type.BitmapPatternSettings,
    isForcedAnimation = false,
): void => {
    const calendar = userInfo.contributionCalendar;

    if (calendar.length === 0) return;

    const maximum = Math.max(
        0,
        ...calendar.map((day) => day.contributionCount),
    );

    if (maximum <= 0) return;

    const firstDate = calendar[0].date;

    const firstSunday =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    // The four districts are fitted into a compact 2 × 2 plan.
    const dx = width / 43;
    const dy = dx * Math.tan(DAY_MS_TO_ANGLE);

    const tileWidth = dx * 0.95;
    const tileDepth = dy * 0.95;

    const buildingWidth = tileWidth * 0.88;
    const buildingDepth = tileDepth * 0.88;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    addDefinitions(svg);

    // Lamp glow filter.
    const defs = svg.select('defs');

    const filter = defs.append('filter')
        .attr('id', 'city-lamp-glow')
        .attr('x', '-100%')
        .attr('y', '-100%')
        .attr('width', '300%')
        .attr('height', '300%');

    filter.append('feGaussianBlur')
        .attr('stdDeviation', '1.2')
        .attr('result', 'blur');

    const merge = filter.append('feMerge');
    merge.append('feMergeNode').attr('in', 'blur');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');

    const plots: Plot[] = calendar.map((day) => {
        const week = Math.floor(
            (toEpochDays(day.date) - firstSunday) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const [plotX, plotY] = mapToNeighbourhood(
            week,
            dayOfWeek,
            dx,
            dy,
        );

        const ratio = Math.min(
            1,
            Math.max(0, day.contributionCount / maximum),
        );

        const material = categoryFor(ratio);
        const seed = util.toIsoDate(day.date);

        return {
            date: day.date,
            count: day.contributionCount,
            ratio,
            material,
            style: day.contributionCount > 0
                ? styleFor(day.date, material)
                : undefined,
            seed,
            x: x + width * 0.46 + plotX,
            y: y + height * 0.18 + plotY,
            height: heightFor(ratio, material),
            palette: Math.floor(random(`${seed}-palette`) * 8),
        };
    });

    // Draw empty plots as Central Park-inspired green spaces.
    plots
        .filter((plot) => plot.count === 0)
        .forEach((plot) => {
            const park = city.append('g')
                .attr(
                    'transform',
                    `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
                );

            drawParkPlot(
                park,
                tileWidth,
                tileDepth,
                plot.seed,
            );
        });

    // Draw the city street grid below occupied plots.
    plots
        .filter((plot) => plot.count > 0)
        .forEach((plot) => {
            const ground = city.append('g')
                .attr(
                    'transform',
                    `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
                );

            polygon(
                ground,
                [
                    [0, 0],
                    [tileWidth, tileDepth],
                    [0, tileDepth * 2],
                    [-tileWidth, tileDepth],
                ],
                'city-ground-tile',
                '#101D2B',
                '#52697D',
                0.65,
            );
        });

    // Painter's order: back-to-front to prevent floating overlap.
    plots
        .filter((plot) => plot.count > 0 && plot.style)
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .forEach((plot) => {
            const building = city.append('g')
                .attr(
                    'class',
                    `city-day city-category-${plot.material} city-style-${plot.style} city-palette-${plot.palette}`,
                )
                .attr(
                    'data-contribution-percent',
                    util.toFixed(plot.ratio * 100),
                )
                .attr(
                    'transform',
                    `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
                );

            const structure = building.append('g')
                .attr('class', 'city-structure');

            renderBuilding(
                structure,
                plot.style as Style,
                buildingWidth,
                buildingDepth,
                plot.height,
                plot.seed,
            );

            // Only the strongest modern towers become landmarks.
            if (
                plot.material === 'modern-glass' &&
                plot.ratio >= 0.92 &&
                plot.style !== 'needle' &&
                plot.style !== 'tapered' &&
                plot.style !== 'cantilever'
            ) {
                addLightningConductor(
                    structure,
                    buildingWidth,
                    plot.height,
                );
            }

            if (settings.growingAnimation || isForcedAnimation) {
                structure.append('animate')
                    .attr('attributeName', 'opacity')
                    .attr('from', '0')
                    .attr('to', '1')
                    .attr('dur', '0.8s')
                    .attr('fill', 'freeze');
            }
        });
};
