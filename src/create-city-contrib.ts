
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIGHT_RATIO = 0.85;
const MAX_BUILDING_HEIGHT = 168;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;
type Material = 'brick' | 'classic-glass' | 'modern-glass';

type Style =
    | 'warehouse'
    | 'stepped'
    | 'mansard'
    | 'grid'
    | 'setback'
    | 'twin'
    | 'needle'
    | 'tapered'
    | 'cantilever';

interface Plot {
    index: number;
    district: number;
    x: number;
    y: number;
    count: number;
    ratio: number;
    material: Material;
    style?: Style;
    seed: string;
    palette: number;
    height: number;
    landmark: boolean;
}

interface VolumeOptions {
    baseElevation?: number;
    columns?: number;
    drawRoof?: boolean;
}

interface WeightedColor {
    color: string;
    weight: number;
}

const STYLES: Record<Material, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'classic-glass': ['grid', 'setback', 'twin'],
    'modern-glass': ['needle', 'tapered', 'cantilever'],
};

// ---------------------------------------------------------
// WINDOW COLOUR PALETTES
// Principal yellows are #FFE18E and #FFF8B3.
// Every window receives its own stable colour selection.
// ---------------------------------------------------------

const WARM_WINDOW_TONES: WeightedColor[] = [
    { color: '#FFE18E', weight: 24 },
    { color: '#FFF8B3', weight: 22 },
    { color: '#FFE7A0', weight: 12 },
    { color: '#FFD77C', weight: 10 },
    { color: '#F6CB76', weight: 8 },
    { color: '#FFF0BE', weight: 8 },
    { color: '#EFBF66', weight: 5 },
    { color: '#F9D992', weight: 5 },
    { color: '#FFEBB8', weight: 3 },
    { color: '#F3C96F', weight: 3 },
];

const COOL_WINDOW_TONES: WeightedColor[] = [
    { color: '#FFF8B3', weight: 22 },
    { color: '#FFE18E', weight: 20 },
    { color: '#E9F1DB', weight: 12 },
    { color: '#E5F4F7', weight: 10 },
    { color: '#FFE7A0', weight: 10 },
    { color: '#CFE7E9', weight: 8 },
    { color: '#F4D58A', weight: 8 },
    { color: '#FFF0BE', weight: 5 },
    { color: '#F6CB76', weight: 5 },
];

const BRICK_WINDOW_TONES: WeightedColor[] = [
    { color: '#FFE18E', weight: 24 },
    { color: '#FFF8B3', weight: 18 },
    { color: '#FFD27B', weight: 17 },
    { color: '#F2BD68', weight: 13 },
    { color: '#FFE6A5', weight: 12 },
    { color: '#F5CF83', weight: 9 },
    { color: '#E9AD62', weight: 7 },
];

const CLASSIC_DARK_TONES = [
    '#071827',
    '#10283B',
    '#142F43',
    '#0B2437',
    '#18384A',
    '#102536',
    '#1A3547',
    '#0B1D30',
    '#1C3040',
];

const MODERN_DARK_TONES = [
    '#061625',
    '#071C2D',
    '#0B2940',
    '#10344A',
    '#092337',
    '#102D42',
    '#13384B',
    '#0B2035',
    '#183B50',
];

const BRICK_DARK_TONES = [
    '#2B171F',
    '#351B22',
    '#42212A',
    '#2C1820',
    '#4A252A',
    '#39202B',
    '#301A25',
    '#502930',
];

const DAY_MS = 86400000;

// ---------------------------------------------------------
// DETERMINISTIC RANDOMNESS
// ---------------------------------------------------------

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

const choose = <T,>(
    items: T[],
    seed: string,
): T => {
    const index = Math.floor(random(seed) * items.length);
    return items[Math.min(index, items.length - 1)];
};

const chooseWeighted = (
    tones: WeightedColor[],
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

// ---------------------------------------------------------
// SVG GEOMETRY HELPERS
// ---------------------------------------------------------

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

const line = (
    group: Group,
    a: Point,
    b: Point,
    color: string,
    strokeWidth = 1,
    className = '',
): void => {
    group.append('line')
        .attr('class', className)
        .attr('x1', a[0])
        .attr('y1', a[1])
        .attr('x2', b[0])
        .attr('y2', b[1])
        .attr('stroke', color)
        .attr('stroke-width', strokeWidth)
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
// SVG MATERIAL GRADIENTS
// ---------------------------------------------------------

const addGradient = (
    defs: d3.Selection<SVGDefsElement, unknown, any, any>,
    id: string,
    stops: Array<[string, string, number]>,
    x1 = '0%',
    y1 = '0%',
    x2 = '100%',
    y2 = '0%',
): void => {
    const gradient = defs.append('linearGradient')
        .attr('id', id)
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2);

    stops.forEach(([offset, color, opacity]) => {
        gradient.append('stop')
            .attr('offset', offset)
            .attr('stop-color', color)
            .attr('stop-opacity', opacity);
    });
};

const addCityDefinitions = (
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
): void => {
    const defs = svg.append('defs');

    addGradient(
        defs,
        'city-classic-left-gradient',
        [
            ['0%', '#10283e', 1],
            ['30%', '#245b76', 1],
            ['58%', '#1a4a64', 1],
            ['100%', '#0d2940', 1],
        ],
    );

    addGradient(
        defs,
        'city-classic-right-gradient',
        [
            ['0%', '#081b2d', 1],
            ['45%', '#16435c', 1],
            ['100%', '#071a2b', 1],
        ],
    );

    addGradient(
        defs,
        'city-modern-left-gradient',
        [
            ['0%', '#163b55', 1],
            ['24%', '#438ba7', 1],
            ['48%', '#1b5673', 1],
            ['76%', '#377d98', 1],
            ['100%', '#10334c', 1],
        ],
    );

    addGradient(
        defs,
        'city-modern-right-gradient',
        [
            ['0%', '#071b2d', 1],
            ['42%', '#15506e', 1],
            ['70%', '#0d3851', 1],
            ['100%', '#061827', 1],
        ],
    );

    addGradient(
        defs,
        'city-brick-left-gradient',
        [
            ['0%', '#632c35', 1],
            ['48%', '#97464a', 1],
            ['100%', '#70323c', 1],
        ],
    );

    addGradient(
        defs,
        'city-brick-right-gradient',
        [
            ['0%', '#3b1e29', 1],
            ['50%', '#71313b', 1],
            ['100%', '#47212d', 1],
        ],
    );

    addGradient(
        defs,
        'city-glass-reflection-gradient',
        [
            ['0%', '#b5edff', 0],
            ['45%', '#b5edff', 0.26],
            ['100%', '#b5edff', 0],
        ],
        '0%',
        '0%',
        '100%',
        '0%',
    );

    addGradient(
        defs,
        'city-roof-glass-gradient',
        [
            ['0%', '#65a5bd', 1],
            ['55%', '#367790', 1],
            ['100%', '#17445d', 1],
        ],
        '0%',
        '0%',
        '100%',
        '100%',
    );
};

// ---------------------------------------------------------
// CONTRIBUTION CLASSIFICATION
// ---------------------------------------------------------

const categoryFor = (ratio: number): Material => {
    if (ratio < 0.20) return 'brick';
    if (ratio < 0.70) return 'classic-glass';
    return 'modern-glass';
};

const heightFor = (
    ratio: number,
    material: Material,
): number => {
    if (material === 'brick') {
        // Short historic houses, warehouses and low-rise blocks.
        const activity = Math.min(1, ratio / 0.20);
        return 9 + Math.pow(activity, 0.68) * 31;
    }

    if (material === 'classic-glass') {
        const activity = Math.max(0, Math.min(1, (ratio - 0.20) / 0.50));
        return 42 + Math.pow(activity, 0.82) * 72;
    }

    const activity = Math.max(0, Math.min(1, (ratio - 0.70) / 0.30));
    return 112 + Math.pow(activity, 0.85) * (MAX_BUILDING_HEIGHT - 112);
};

const styleFor = (
    date: Date,
    material: Material,
): Style => {
    return choose(
        STYLES[material],
        `${util.toIsoDate(date)}-building-style`,
    );
};

const floorCountFor = (
    height: number,
    material: Material,
): number => {
    if (material === 'brick') {
        return Math.max(2, Math.min(5, Math.round(height / 8)));
    }

    return Math.max(5, Math.min(27, Math.ceil(height / 6.6)));
};

const columnCountFor = (
    width: number,
    depth: number,
    material: Material,
): number => {
    if (material === 'brick') return 2;

    const faceWidth = Math.hypot(width, depth);
    const columns = Math.round(faceWidth / 2.8);

    return Math.max(5, Math.min(8, columns));
};

// ---------------------------------------------------------
// CENTRAL PARK — NIGHTTIME LANDSCAPING
// ---------------------------------------------------------

interface ParkBounds {
    left: number;
    top: number;
    width: number;
    height: number;
}

const drawParkTree = (
    group: Group,
    x: number,
    y: number,
    seed: string,
): void => {
    const size = 3.2 + random(seed) * 1.5;

    group.append('ellipse')
        .attr('class', 'city-park-tree')
        .attr('cx', x)
        .attr('cy', y)
        .attr('rx', size * 1.25)
        .attr('ry', size * 0.86);

    group.append('circle')
        .attr('class', 'city-park-tree-highlight')
        .attr('cx', x - size * 0.22)
        .attr('cy', y - size * 0.12)
        .attr('r', size * 0.34);

    group.append('circle')
        .attr('class', 'city-park-tree-core')
        .attr('cx', x + size * 0.25)
        .attr('cy', y + size * 0.12)
        .attr('r', size * 0.48);
};

const drawParkLamp = (
    group: Group,
    x: number,
    y: number,
): void => {
    group.append('circle')
        .attr('class', 'city-park-lamp-glow')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', 4.6);

    group.append('circle')
        .attr('class', 'city-park-lamp')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', 1.25);

    group.append('circle')
        .attr('class', 'city-park-lamp-core')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', 0.55);
};

const drawParkBench = (
    group: Group,
    x: number,
    y: number,
    rotation: number,
): void => {
    const bench = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(x)},${util.toFixed(y)}) rotate(${rotation})`,
        );

    bench.append('rect')
        .attr('class', 'city-park-bench')
        .attr('x', -4)
        .attr('y', -1.4)
        .attr('width', 8)
        .attr('height', 2.8)
        .attr('rx', 0.45);

    line(
        bench,
        [-3.2, 1.7],
        [-3.2, 3],
        '#5b4934',
        0.7,
    );

    line(
        bench,
        [3.2, 1.7],
        [3.2, 3],
        '#5b4934',
        0.7,
    );
};

const drawCentralPark = (
    city: Group,
    bounds: ParkBounds,
): void => {
    const group = city.append('g')
        .attr('class', 'central-park');

    const left = bounds.left;
    const top = bounds.top;
    const right = left + bounds.width;
    const bottom = top + bounds.height;

    const cx = left + bounds.width / 2;
    const cy = top + bounds.height / 2;

    // Dark landscaped park, with an isometric diamond boundary.
    polygon(
        group,
        [
            [cx, top + 3],
            [right - 5, cy],
            [cx, bottom - 3],
            [left + 5, cy],
        ],
        'city-park-ground',
        '#102c25',
        '#537256',
        1.1,
    );

    // Inner landscaped edge.
    polygon(
        group,
        [
            [cx, top + 9],
            [right - 15, cy],
            [cx, bottom - 9],
            [left + 15, cy],
        ],
        'city-park-lawn',
        '#16372b',
        '#355b42',
        0.7,
    );

    // Curved Central Park-style pedestrian promenade.
    const pathD =
        `M ${left + 23} ${cy + 7}
         C ${left + 40} ${top + 20},
           ${left + 59} ${bottom - 17},
           ${cx - 12} ${cy - 2}
         S ${right - 45} ${top + 15},
           ${right - 22} ${cy - 7}`;

    group.append('path')
        .attr('class', 'city-park-path-edge')
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', '#756f59')
        .attr('stroke-width', 7)
        .attr('stroke-linecap', 'round');

    group.append('path')
        .attr('class', 'city-park-path')
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', '#b9ab84')
        .attr('stroke-width', 4.8)
        .attr('stroke-linecap', 'round');

    group.append('path')
        .attr('class', 'city-park-path-highlight')
        .attr('d', pathD)
        .attr('fill', 'none')
        .attr('stroke', '#d8cda9')
        .attr('stroke-width', 0.9)
        .attr('stroke-linecap', 'round');

    // A small reflecting pond.
    group.append('ellipse')
        .attr('class', 'city-park-pond')
        .attr('cx', cx - bounds.width * 0.17)
        .attr('cy', cy - bounds.height * 0.17)
        .attr('rx', bounds.width * 0.065)
        .attr('ry', bounds.height * 0.105);

    group.append('ellipse')
        .attr('class', 'city-park-pond-reflection')
        .attr('cx', cx - bounds.width * 0.18)
        .attr('cy', cy - bounds.height * 0.19)
        .attr('rx', bounds.width * 0.032)
        .attr('ry', bounds.height * 0.035);

    // Mature tree clusters.
    const treePoints: Point[] = [
        [left + 29, top + 22],
        [left + 50, top + 13],
        [left + 69, top + 28],
        [right - 30, top + 20],
        [right - 44, top + 36],
        [left + 28, bottom - 22],
        [left + 53, bottom - 15],
        [cx - 10, bottom - 15],
        [right - 31, bottom - 21],
        [right - 53, bottom - 15],
        [cx + 45, top + 20],
    ];

    treePoints.forEach(([tx, ty], index) => {
        drawParkTree(
            group,
            tx,
            ty,
            `central-park-tree-${index}`,
        );
    });

    // Traditional park lamps along the walking route.
    const lampPoints: Point[] = [
        [left + 25, cy + 7],
        [left + 67, cy - 7],
        [cx - 8, cy - 1],
        [cx + 38, cy + 2],
        [right - 24, cy - 7],
    ];

    lampPoints.forEach(([lx, ly]) => {
        drawParkLamp(group, lx, ly);
    });

    // Small benches beside the promenade.
    drawParkBench(group, left + 47, top + 39, -18);
    drawParkBench(group, cx + 29, bottom - 23, 18);
    drawParkBench(group, right - 38, top + 43, -18);
};

// ---------------------------------------------------------
// GROUND PLOTS AND FOUNDATIONS
// ---------------------------------------------------------

const drawGroundTile = (
    group: Group,
    width: number,
    depth: number,
    seed: string,
): void => {
    const variation = random(seed);

    const fill = variation > 0.90
        ? '#162634'
        : variation > 0.58
            ? '#111f2d'
            : '#0e1b28';

    polygon(
        group,
        [
            [0, 0],
            [width, depth],
            [0, depth * 2],
            [-width, depth],
        ],
        'city-ground-tile',
        fill,
        '#607183',
        0.6,
    );
};

const drawFoundation = (
    group: Group,
    width: number,
    depth: number,
): void => {
    polygon(
        group,
        [
            [-width, depth],
            [0, depth * 2],
            [width, depth],
            [0, 0],
        ],
        'city-foundation',
        '#26394a',
        '#91a4b2',
        0.6,
    );
};

// ---------------------------------------------------------
// WINDOW LIGHTING
// ---------------------------------------------------------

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

    const horizontalMargin =
        material === 'brick' ? 0.14 : 0.025;

    const verticalMargin =
        material === 'brick' ? 0.13 : 0.025;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const cellWidth = 1 / columns;

            const start =
                col * cellWidth +
                cellWidth * horizontalMargin;

            const end =
                (col + 1) * cellWidth -
                cellWidth * horizontalMargin;

            const y1 =
                row * rowHeight +
                rowHeight * verticalMargin;

            const y2 =
                (row + 1) * rowHeight -
                rowHeight * verticalMargin;

            const p1 = interpolate(a, b, start, y1);
            const p2 = interpolate(a, b, end, y1);
            const p3 = interpolate(a, b, end, y2);
            const p4 = interpolate(a, b, start, y2);

            const lit =
                random(`${seed}-${row}-${col}-lit`) < LIGHT_RATIO;

            let fill: string;

            if (lit) {
                const tones = material === 'brick'
                    ? BRICK_WINDOW_TONES
                    : material === 'classic-glass'
                        ? WARM_WINDOW_TONES
                        : COOL_WINDOW_TONES;

                fill = chooseWeighted(
                    tones,
                    `${seed}-${row}-${col}-light-colour`,
                );
            } else {
                const tones = material === 'brick'
                    ? BRICK_DARK_TONES
                    : material === 'classic-glass'
                        ? CLASSIC_DARK_TONES
                        : MODERN_DARK_TONES;

                fill = choose(
                    tones,
                    `${seed}-${row}-${col}-dark-colour`,
                );
            }

            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                fill,
                lit
                    ? '#b58c58'
                    : '#071522',
                0.3,
            );
        }
    }
};

// ---------------------------------------------------------
// GLASS REFLECTIONS
// ---------------------------------------------------------

const drawGlassReflection = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    side: 'left' | 'right',
    seed: string,
): void => {
    const start = side === 'left' ? 0.10 : 0.72;
    const end = side === 'left' ? 0.16 : 0.78;

    const opacity = 0.08 +
        random(`${seed}-${side}-reflection`) * 0.10;

    group.append('polygon')
        .attr('class', 'city-glass-reflection')
        .attr(
            'points',
            [
                interpolate(a, b, start, 0),
                interpolate(a, b, end, 0),
                interpolate(a, b, end, height),
                interpolate(a, b, start, height),
            ].map(([px, py]) =>
                `${util.toFixed(px)},${util.toFixed(py)}`,
            ).join(' '),
        )
        .style('opacity', opacity);
};

// ---------------------------------------------------------
// CLASSIC GLASS: 5% STRUCTURAL FRAMING
// ---------------------------------------------------------

const drawClassicMullions = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    rows: number,
    columns: number,
): void => {
    const faceWidth = Math.hypot(
        b[0] - a[0],
        b[1] - a[1],
    );

    const cellWidth = faceWidth / columns;
    const rowHeight = height / rows;

    const verticalThickness = cellWidth * 0.05;
    const horizontalThickness = rowHeight * 0.05;

    for (let col = 0; col <= columns; col++) {
        const top = interpolate(a, b, col / columns, 0);

        line(
            group,
            top,
            [top[0], top[1] + height],
            '#06131e',
            verticalThickness,
            'city-old-mullion',
        );
    }

    for (let row = 0; row <= rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            '#06131e',
            horizontalThickness,
            'city-old-mullion',
        );
    }
};

// ---------------------------------------------------------
// MODERN GLASS: ADDITIONAL VERTICAL COLUMNS
// ---------------------------------------------------------

const drawModernColumns = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    columns: number,
): void => {
    const faceWidth = Math.hypot(
        b[0] - a[0],
        b[1] - a[1],
    );

    const cellWidth = faceWidth / columns;

    for (let col = 0; col <= columns; col++) {
        const top = interpolate(a, b, col / columns, 0);

        line(
            group,
            top,
            [top[0], top[1] + height],
            '#8ab9cf',
            cellWidth * 0.012,
            'city-modern-column',
        );
    }
};

// ---------------------------------------------------------
// FLOOR BANDS AND BRICK COURSES
// ---------------------------------------------------------

const drawFloorBands = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    rows: number,
    material: Material,
): void => {
    const rowHeight = height / rows;

    const stroke = material === 'brick'
        ? '#b56d64'
        : material === 'classic-glass'
            ? '#071521'
            : '#82b3c8';

    const thickness = material === 'brick'
        ? 0.38
        : material === 'classic-glass'
            ? rowHeight * 0.05
            : 0.34;

    for (let row = 1; row < rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            stroke,
            thickness,
            material === 'brick'
                ? 'city-brick-course'
                : 'city-floor-band',
        );
    }
};

// ---------------------------------------------------------
// COMPLETE BUILDING VOLUME
// Every section has a controlled base elevation.
// ---------------------------------------------------------

const drawVolume = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    material: Material,
    options: VolumeOptions = {},
): void => {
    const baseElevation = options.baseElevation || 0;
    const drawRoof = options.drawRoof !== false;

    const rows = floorCountFor(height, material);

    const columns = options.columns ||
        columnCountFor(width, depth, material);

    const topA: Point = [
        -width,
        depth + baseElevation - height,
    ];

    const topB: Point = [
        0,
        depth * 2 + baseElevation - height,
    ];

    const topC: Point = [
        width,
        depth + baseElevation - height,
    ];

    const topD: Point = [
        0,
        baseElevation - height,
    ];

    const bottomA: Point = [
        -width,
        depth + baseElevation,
    ];

    const bottomB: Point = [
        0,
        depth * 2 + baseElevation,
    ];

    const bottomC: Point = [
        width,
        depth + baseElevation,
    ];

    // 1. Façade surfaces.
    polygon(
        group,
        [topA, topB, bottomB, bottomA],
        material === 'brick'
            ? 'city-wall city-brick-left'
            : 'city-wall city-glass-left',
        '#17445b',
    );

    polygon(
        group,
        [topB, topC, bottomC, bottomB],
        material === 'brick'
            ? 'city-wall city-brick-right'
            : 'city-wall city-glass-right',
        '#0b2b40',
    );

    // 2. Individually coloured windows.
    drawWindowFace(
        group,
        topA,
        topB,
        height,
        rows,
        columns,
        `${seed}-left`,
        material,
    );

    drawWindowFace(
        group,
        topB,
        topC,
        height,
        rows,
        columns,
        `${seed}-right`,
        material,
    );

    // 3. Structural grid, columns and floor bands.
    if (material === 'classic-glass') {
        drawClassicMullions(
            group,
            topA,
            topB,
            height,
            rows,
            columns,
        );

        drawClassicMullions(
            group,
            topB,
            topC,
            height,
            rows,
            columns,
        );
    }

    if (material === 'modern-glass') {
        drawModernColumns(
            group,
            topA,
            topB,
            height,
            columns,
        );

        drawModernColumns(
            group,
            topB,
            topC,
            height,
            columns,
        );
    }

    drawFloorBands(
        group,
        topA,
        topB,
        height,
        rows,
        material,
    );

    drawFloorBands(
        group,
        topB,
        topC,
        height,
        rows,
        material,
    );

    // 4. Glass highlights.
    if (material !== 'brick') {
        drawGlassReflection(
            group,
            topA,
            topB,
            height,
            'left',
            seed,
        );

        drawGlassReflection(
            group,
            topB,
            topC,
            height,
            'right',
            seed,
        );
    }

    // 5. Roof last. Higher sections are drawn afterwards.
    if (drawRoof) {
        polygon(
            group,
            [topD, topC, topB, topA],
            material === 'brick'
                ? 'city-roof city-brick-roof'
                : material === 'classic-glass'
                    ? 'city-roof city-classic-roof'
                    : 'city-roof city-modern-roof',
            '#326b84',
        );
    }
};

// ---------------------------------------------------------
// SMALL HISTORIC ROOFTOP MOUNTS
// ---------------------------------------------------------

const drawShortWaterTank = (
    group: Group,
    width: number,
    depth: number,
    roofElevation: number,
    seed: string,
): void => {
    // Only selected historic buildings receive water tanks.
    if (random(`${seed}-water-tank`) > 0.24) return;

    const w = width * 0.105;
    const d = depth * 0.12;
    const h = Math.min(3.2, Math.max(1.9, width * 0.12));

    const base: Point = [
        width * 0.18,
        roofElevation,
    ];

    const tank = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(base[0])},${util.toFixed(base[1])})`,
        );

    const A: Point = [-w, d - h];
    const B: Point = [0, d * 2 - h];
    const C: Point = [w, d - h];
    const D: Point = [0, -h];

    const bottomA: Point = [-w, d];
    const bottomB: Point = [0, d * 2];
    const bottomC: Point = [w, d];

    polygon(
        tank,
        [A, B, bottomB, bottomA],
        'city-water-tank-wall',
        '#765044',
        '#c59a78',
        0.5,
    );

    polygon(
        tank,
        [B, C, bottomC, bottomB],
        'city-water-tank-wall',
        '#44303a',
        '#a67e69',
        0.5,
    );

    polygon(
        tank,
        [D, C, B, A],
        'city-water-tank-roof',
        '#986b54',
        '#e0b18b',
        0.55,
    );
};

const drawShortChimney = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    if (random(`${seed}-chimney`) > 0.20) return;

    const w = width * 0.075;
    const h = Math.min(3, height * 0.055);

    const x = -width * 0.35;
    const y = -height;

    polygon(
        group,
        [
            [x - w, y],
            [x, y + depth * 0.10],
            [x, y + depth * 0.10 - h],
            [x - w, y - h],
        ],
        'city-brick-chimney-left',
        '#743c39',
        '#291a20',
        0.4,
    );

    polygon(
        group,
        [
            [x, y + depth * 0.10],
            [x + w, y],
            [x + w, y - h],
            [x, y + depth * 0.10 - h],
        ],
        'city-brick-chimney-right',
        '#512a30',
        '#291a20',
        0.4,
    );
};

// ---------------------------------------------------------
// BRICK TYPE 1: WAREHOUSE
// ---------------------------------------------------------

const addWarehouse = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(
        group,
        width,
        depth,
        height,
        seed,
        'brick',
    );

    drawShortWaterTank(
        group,
        width,
        depth,
        -height,
        seed,
    );
};

// ---------------------------------------------------------
// BRICK TYPE 2: STEPPED BUILDING
// ---------------------------------------------------------

const addStepped = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { ratio: 1, heightRatio: 0.54 },
        { ratio: 0.82, heightRatio: 0.30 },
        { ratio: 0.65, heightRatio: 0.16 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.heightRatio;

        drawVolume(
            group,
            width * section.ratio,
            depth * section.ratio,
            sectionHeight,
            `${seed}-tier-${index}`,
            'brick',
            {
                baseElevation: elevation,
                drawRoof: true,
            },
        );

        elevation -= sectionHeight;
    });
};

// ---------------------------------------------------------
// BRICK TYPE 3: MANSARD
// ---------------------------------------------------------

const addMansard = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const wallHeight = height * 0.79;
    const roofHeight = height * 0.21;
    const roofY = -wallHeight;

    drawVolume(
        group,
        width,
        depth,
        wallHeight,
        seed,
        'brick',
        { drawRoof: false },
    );

    const eaveA: Point = [-width, depth + roofY];
    const eaveB: Point = [0, depth * 2 + roofY];
    const eaveC: Point = [width, depth + roofY];

    const ridgeA: Point = [
        -width * 0.58,
        depth * 0.65 + roofY - roofHeight,
    ];

    const ridgeB: Point = [
        0,
        depth + roofY - roofHeight,
    ];

    const ridgeC: Point = [
        width * 0.58,
        depth * 0.65 + roofY - roofHeight,
    ];

    polygon(
        group,
        [eaveA, eaveB, ridgeB, ridgeA],
        'city-mansard-left',
        '#5c2a33',
        '#bd7966',
        0.65,
    );

    polygon(
        group,
        [eaveB, eaveC, ridgeC, ridgeB],
        'city-mansard-right',
        '#42212b',
        '#9d514a',
        0.65,
    );

    polygon(
        group,
        [ridgeA, ridgeB, ridgeC, [0, -height]],
        'city-mansard-top',
        '#743742',
        '#c18169',
        0.65,
    );

    drawShortChimney(
        group,
        width,
        depth,
        height,
        seed,
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS TYPE 1: GRID TOWER
// ---------------------------------------------------------

const addGrid = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(
        group,
        width,
        depth,
        height,
        seed,
        'classic-glass',
        {
            columns: columnCountFor(
                width,
                depth,
                'classic-glass',
            ),
        },
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS TYPE 2: SETBACK TOWER
// ---------------------------------------------------------

const addSetback = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { ratio: 1, heightRatio: 0.54 },
        { ratio: 0.83, heightRatio: 0.29 },
        { ratio: 0.66, heightRatio: 0.17 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.heightRatio;

        drawVolume(
            group,
            width * section.ratio,
            depth * section.ratio,
            sectionHeight,
            `${seed}-section-${index}`,
            'classic-glass',
            {
                baseElevation: elevation,
                columns: columnCountFor(
                    width * section.ratio,
                    depth * section.ratio,
                    'classic-glass',
                ),
            },
        );

        elevation -= sectionHeight;
    });
};

// ---------------------------------------------------------
// CLASSIC GLASS TYPE 3: TWIN TOWER
// ---------------------------------------------------------

const addTwin = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const towerWidth = width * 0.35;
    const towerDepth = depth * 0.72;

    const left = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(-width * 0.43)},0)`,
        );

    drawVolume(
        left,
        towerWidth,
        towerDepth,
        height,
        `${seed}-left`,
        'classic-glass',
    );

    const right = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.43)},${util.toFixed(depth * 0.16)})`,
        );

    drawVolume(
        right,
        towerWidth,
        towerDepth,
        height * 0.84,
        `${seed}-right`,
        'classic-glass',
    );

    // Small, proportionate connector between the towers.
    const bridgeY = -height * 0.47;

    line(
        group,
        [-width * 0.06, bridgeY],
        [width * 0.06, bridgeY + depth * 0.16],
        '#a5d5e8',
        1,
        'city-skybridge',
    );
};

// ---------------------------------------------------------
// LIGHTNING CONDUCTOR
// Applied to selected landmark buildings, not every tower.
// ---------------------------------------------------------

const drawLightningConductor = (
    group: Group,
    height: number,
    width: number,
    seed: string,
): void => {
    const rodHeight = Math.max(
        9,
        Math.min(16, height * 0.09),
    );

    const rodTop = -height - rodHeight;
    const rodBase = -height;

    // Soft halo behind the conductor's tip.
    group.append('circle')
        .attr('class', 'city-lightning-halo')
        .attr('cx', 0)
        .attr('cy', rodTop)
        .attr('r', 3.2)
        .attr('opacity', 0.48);

    // Main metal conductor.
    line(
        group,
        [0, rodBase],
        [0, rodTop],
        '#effaff',
        1.45,
        'city-lightning-conductor',
    );

    // Side arm.
    line(
        group,
        [-width * 0.13, rodTop + rodHeight * 0.28],
        [width * 0.13, rodTop + rodHeight * 0.28],
        '#d6effb',
        1.05,
    );

    // Small support mast.
    line(
        group,
        [-width * 0.07, rodBase],
        [0, rodBase + 1.8],
        '#b5d8e8',
        0.75,
    );

    group.append('circle')
        .attr('class', 'city-antenna-beacon')
        .attr('cx', 0)
        .attr('cy', rodTop)
        .attr('r', 1.45)
        .attr('fill', '#fff4c7')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 0.45);

    // Small secondary glint.
    group.append('circle')
        .attr('cx', width * 0.13)
        .attr('cy', rodTop + rodHeight * 0.28)
        .attr('r', 0.65)
        .attr('fill', '#c9efff');

    void seed;
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 1: NEEDLE TOWER
// ---------------------------------------------------------

const addNeedle = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawVolume(
        group,
        width,
        depth,
        height,
        seed,
        'modern-glass',
    );
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 2: TAPERED TOWER
// ---------------------------------------------------------

const addTapered = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { ratio: 1, heightRatio: 0.34 },
        { ratio: 0.91, heightRatio: 0.28 },
        { ratio: 0.81, heightRatio: 0.23 },
        { ratio: 0.71, heightRatio: 0.15 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.heightRatio;

        drawVolume(
            group,
            width * section.ratio,
            depth * section.ratio,
            sectionHeight,
            `${seed}-tier-${index}`,
            'modern-glass',
            {
                baseElevation: elevation,
                columns: columnCountFor(
                    width * section.ratio,
                    depth * section.ratio,
                    'modern-glass',
                ),
            },
        );

        elevation -= sectionHeight;
    });
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 3: CANTILEVER
// ---------------------------------------------------------

const addCantilever = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const lowerHeight = height * 0.53;

    drawVolume(
        group,
        width * 0.82,
        depth * 0.86,
        lowerHeight,
        `${seed}-lower`,
        'modern-glass',
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.07)},0)`,
        );

    drawVolume(
        upper,
        width * 0.83,
        depth * 0.86,
        height - lowerHeight,
        `${seed}-upper`,
        'modern-glass',
        { baseElevation: -lowerHeight },
    );
};

// ---------------------------------------------------------
// ARCHITECTURE DISPATCHER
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

    const weekCount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    // Four neighbourhoods, each receiving approximately
    // one quarter of the calendar weeks.
    const weeksPerNeighbourhood = Math.ceil(weekCount / 4);

    const dx = Math.min(
        24,
        width / 50,
        height / 30,
    );

    const dy = dx * Math.tan(ANGLE * Math.PI / 180);

    const tileWidth = dx * 0.92;
    const tileDepth = dy * 0.92;

    const buildingWidth = tileWidth * 0.84;
    const buildingDepth = tileDepth * 0.84;

    const blockSpanX =
        (weeksPerNeighbourhood + 5) * dx;

    const blockSpanY =
        (weeksPerNeighbourhood + 5) * dy;

    // The central gap is deliberately sized for Central Park.
    const parkGapX = dx * 7;
    const parkGapY = dy * 6;

    const districtPitchX =
        blockSpanX + 2 * tileWidth + parkGapX;

    const districtPitchY =
        blockSpanY + 2 * tileDepth + parkGapY;

    const totalWidth =
        2 * blockSpanX + 4 * tileWidth + parkGapX;

    const totalHeight =
        2 * blockSpanY + 4 * tileDepth + parkGapY;

    const startX =
        x + (width - totalWidth) / 2 + tileWidth;

    const startY =
        y + (height - totalHeight) / 2;

    // -----------------------------------------------------
    // CREATE THE CALENDAR PLOTS IN FOUR NEIGHBOURHOODS
    // -----------------------------------------------------

    const plots: Plot[] = calendar.map((day, index) => {
        const week = Math.floor(
            (toEpochDays(day.date) - firstSunday) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const district = Math.min(
            3,
            Math.floor(week / weeksPerNeighbourhood),
        );

        const localWeek =
            week - district * weeksPerNeighbourhood;

        const districtColumn = district % 2;
        const districtRow = Math.floor(district / 2);

        // Same date and weekday identity, repositioned into
        // four compact calendar neighbourhoods.
        const px =
            startX +
            districtColumn * districtPitchX +
            (localWeek - dayOfWeek + 6) * dx;

        const py =
            startY +
            districtRow * districtPitchY +
            (localWeek + dayOfWeek) * dy;

        const ratio = Math.max(
            0,
            Math.min(1, day.contributionCount / maximum),
        );

        const material = categoryFor(ratio);
        const seed = util.toIsoDate(day.date);

        return {
            index,
            district,
            x: px,
            y: py,
            count: day.contributionCount,
            ratio,
            material,
            seed,
            palette: Math.floor(
                random(`${seed}-building-palette`) * 8,
            ),
            height: heightFor(ratio, material),
            landmark: false,
        };
    });

    // Assign varied architecture.
    plots.forEach((plot) => {
        if (plot.count <= 0) return;

        plot.style = styleFor(
            calendar[plot.index].date,
            plot.material,
        );
    });

    // Select the strongest modern building in each district
    // as a possible landmark.
    for (let district = 0; district < 4; district++) {
        const candidates = plots
            .filter(
                (plot) =>
                    plot.district === district &&
                    plot.material === 'modern-glass' &&
                    plot.count > 0,
            )
            .sort((a, b) => b.count - a.count);

        if (candidates.length > 0) {
            candidates[0].landmark = true;
            candidates[0].style = 'needle';
        }
    }

    // The global maximum always receives a visible conductor.
    const globalLandmark = plots
        .filter((plot) => plot.count > 0)
        .sort((a, b) => b.count - a.count)[0];

    if (
        globalLandmark &&
        globalLandmark.material === 'modern-glass'
    ) {
        globalLandmark.landmark = true;
        globalLandmark.style = 'needle';
    }

    // -----------------------------------------------------
    // REGISTER MATERIAL GRADIENTS
    // -----------------------------------------------------

    addCityDefinitions(svg);

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    // -----------------------------------------------------
    // CENTRAL PARK POSITION
    // -----------------------------------------------------

    const parkBounds: ParkBounds = {
        left: startX + blockSpanX + tileWidth,
        top: startY + blockSpanY + 2 * tileDepth,
        width: parkGapX,
        height: parkGapY,
    };

    // -----------------------------------------------------
    // PASS 1: ALL GROUND TILES
    // -----------------------------------------------------

    plots.forEach((plot) => {
        const ground = city.append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
            );

        drawGroundTile(
            ground,
            tileWidth,
            tileDepth,
            plot.seed,
        );
    });

    // -----------------------------------------------------
    // PASS 2: CENTRAL PARK
    // -----------------------------------------------------

    drawCentralPark(
        city,
        parkBounds,
    );

    // -----------------------------------------------------
    // PASS 3: BUILDINGS, BACK TO FRONT
    // -----------------------------------------------------

    const orderedPlots = plots
        .filter(
            (plot) => plot.count > 0 && plot.style,
        )
        .slice()
        .sort(
            (a, b) => a.y - b.y || a.x - b.x,
        );

    orderedPlots.forEach((plot) => {
        const building = city.append('g')
            .attr(
                'class',
                [
                    'city-day',
                    `city-category-${plot.material}`,
                    `city-style-${plot.style}`,
                    `city-palette-${plot.palette}`,
                    `city-district-${plot.district}`,
                    plot.landmark ? 'city-landmark' : '',
                ].filter(Boolean).join(' '),
            )
            .attr(
                'data-contribution-percent',
                util.toFixed(plot.ratio * 100),
            )
            .attr(
                'transform',
                `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
            );

        drawFoundation(
            building,
            buildingWidth,
            buildingDepth,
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

        // Visible lightning conductors on selected landmarks.
        if (plot.landmark) {
            drawLightningConductor(
                structure,
                plot.height,
                buildingWidth,
                plot.seed,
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
