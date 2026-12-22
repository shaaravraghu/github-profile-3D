
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIGHT_RATIO = 0.85;
const MAX_BUILDING_HEIGHT = 160;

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
    | 'cantilever'
    | 'empire-state';

interface VolumeOptions {
    baseElevation?: number;
    columns?: number;
    drawRoof?: boolean;
}

interface WindowTone {
    color: string;
    weight: number;
}

const STYLES: Record<Material, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'classic-glass': ['grid', 'setback', 'twin'],
    'modern-glass': ['needle', 'tapered', 'cantilever'],
};

// These two principal colours were sampled from your skyline screenshot.
const SCREENSHOT_WINDOW_TONES: WindowTone[] = [
    { color: '#FFE18E', weight: 30 },
    { color: '#FFF8B3', weight: 24 },
    { color: '#FFE7A0', weight: 15 },
    { color: '#FFD77C', weight: 10 },
    { color: '#F6CB76', weight: 7 },
    { color: '#FFF0BE', weight: 6 },
    { color: '#EFBF66', weight: 4 },
    { color: '#F9D992', weight: 4 },
];

const BRICK_WINDOW_TONES: WindowTone[] = [
    { color: '#FFE18E', weight: 24 },
    { color: '#FFF8B3', weight: 14 },
    { color: '#FFD27B', weight: 16 },
    { color: '#F2BD68', weight: 10 },
    { color: '#FFE6A5', weight: 10 },
    { color: '#F5CF83', weight: 9 },
    { color: '#FFEC9E', weight: 6 },
    { color: '#F8B95F', weight: 4 },
    { color: '#FCECC6', weight: 4 },
    { color: '#EAB45C', weight: 2 },
    { color: '#FFF2D0', weight: 5 },
    { color: '#EFD58B', weight: 4 },
];

const GLASS_WINDOW_TONES: WindowTone[] = [
    { color: '#FFF8B3', weight: 18 },
    { color: '#FFE18E', weight: 20 },
    { color: '#FFE8A7', weight: 14 },
    { color: '#F4D58A', weight: 10 },
    { color: '#FFF1C6', weight: 10 },
    { color: '#F6C96E', weight: 8 },
    { color: '#EFC16F', weight: 6 },
    { color: '#FFEDC2', weight: 6 },
    { color: '#FFD98A', weight: 5 },
    { color: '#E8C275', weight: 3 },
    { color: '#FDF6D8', weight: 4 },
    { color: '#E7AF60', weight: 2 },
];

const CLASSIC_DARK_TONES = [
    '#091D2C',
    '#10283B',
    '#142F43',
    '#0B2437',
    '#18384A',
    '#102536',
    '#193A50',
    '#0B1B2A',
    '#224357',
];

const MODERN_DARK_TONES = [
    '#061726',
    '#071C2D',
    '#0B2940',
    '#10344A',
    '#092337',
    '#102D42',
    '#123A50',
    '#0B2638',
    '#173D50',
];

const BRICK_DARK_TONES = [
    '#241920',
    '#2B151C',
    '#351B22',
    '#42212A',
    '#2C1820',
    '#4A252A',
    '#3B252B',
    '#5A3034',
];

const DAY_MS = 86400000;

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

const weightedWindowTone = (
    seed: string,
    tones: WindowTone[],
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

const polygon = (
    group: Group,
    points: Point[],
    className: string,
    fill: string,
    stroke = '#06111d',
    strokeWidth = 0.65,
): d3.Selection<SVGPolygonElement, unknown, any, any> => {
    return group.append('polygon')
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
            ['0%', '#102A42', 1],
            ['28%', '#235873', 1],
            ['55%', '#1A4B65', 1],
            ['100%', '#102D45', 1],
        ],
    );

    addGradient(
        defs,
        'city-classic-right-gradient',
        [
            ['0%', '#091B2D', 1],
            ['48%', '#16445E', 1],
            ['100%', '#081B2C', 1],
        ],
    );

    addGradient(
        defs,
        'city-modern-left-gradient',
        [
            ['0%', '#153B55', 1],
            ['22%', '#397F9B', 1],
            ['48%', '#1A526E', 1],
            ['75%', '#31758E', 1],
            ['100%', '#10334D', 1],
        ],
    );

    addGradient(
        defs,
        'city-modern-right-gradient',
        [
            ['0%', '#081A2C', 1],
            ['38%', '#15506D', 1],
            ['67%', '#0D3851', 1],
            ['100%', '#061827', 1],
        ],
    );

    addGradient(
        defs,
        'city-brick-left-gradient',
        [
            ['0%', '#602C35', 1],
            ['45%', '#93454A', 1],
            ['100%', '#73333D', 1],
        ],
    );

    addGradient(
        defs,
        'city-brick-right-gradient',
        [
            ['0%', '#3E202B', 1],
            ['48%', '#6E303A', 1],
            ['100%', '#4A222E', 1],
        ],
    );

    addGradient(
        defs,
        'city-glass-reflection-gradient',
        [
            ['0%', '#A6E5F5', 0],
            ['45%', '#A6E5F5', 0.22],
            ['100%', '#A6E5F5', 0],
        ],
    );

    addGradient(
        defs,
        'city-roof-glass-gradient',
        [
            ['0%', '#64A4BC', 1],
            ['45%', '#316F8A', 1],
            ['100%', '#17445F', 1],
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

const styleFor = (
    date: Date,
    material: Material,
): Style => {
    return choose(
        STYLES[material],
        `${util.toIsoDate(date)}-architectural-style`,
    );
};

const heightFor = (
    ratio: number,
): number => {
    if (ratio <= 0) return 0;

    return 18 +
        Math.pow(ratio, 0.78) * MAX_BUILDING_HEIGHT;
};

const floorCountFor = (
    height: number,
    material: Material,
): number => {
    const floorHeight = material === 'brick' ? 8.2 : 7.0;

    return Math.max(
        2,
        Math.min(28, Math.ceil(height / floorHeight)),
    );
};

const columnCountFor = (
    width: number,
    material: Material,
): number => {
    if (material === 'brick') {
        return Math.max(
            2,
            Math.min(4, Math.ceil(width / 4.2)),
        );
    }

    return Math.max(
        5,
        Math.min(
            8,
            Math.ceil(width / (material === 'classic-glass' ? 2.6 : 2.9)),
        ),
    );
};

// ---------------------------------------------------------
// GROUND AND FOUNDATION
// ---------------------------------------------------------

const drawGroundTile = (
    group: Group,
    width: number,
    depth: number,
): void => {
    polygon(
        group,
        [
            [0, 0],
            [width, depth],
            [0, depth * 2],
            [-width, depth],
        ],
        'city-ground-tile',
        '#101d2b',
        '#52697d',
        0.65,
    );
};

const drawParkTile = (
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
        'city-ground-tile city-park-ground',
        '#0b211e',
        '#36564a',
        0.6,
    );

    // Quiet, winding park paths sit below the tree canopy.
    const pathOffset = (random(`${seed}-park-path`) - 0.5) * depth * 0.16;
    group.append('path')
        .attr('class', 'city-park-path')
        .attr(
            'd',
            `M ${-width * 0.76} ${depth * 0.96} ` +
            `Q ${-width * 0.24} ${depth + pathOffset} ${width * 0.08} ${depth * 0.92} ` +
            `T ${width * 0.76} ${depth * 1.04}`,
        );

    if (random(`${seed}-park-cross-path`) > 0.48) {
        group.append('path')
            .attr('class', 'city-park-path city-park-path-secondary')
            .attr(
                'd',
                `M ${-width * 0.12} ${depth * 0.20} ` +
                `Q ${-width * 0.02} ${depth * 0.72} ${width * 0.20} ${depth * 1.28}`,
            );
    }

    // Small, low-profile tree crowns make the vacant plots read as parkland.
    const treeSpots: Point[] = [
        [-width * 0.34, depth * 0.62],
        [width * 0.32, depth * 0.65],
        [-width * 0.28, depth * 1.36],
        [width * 0.34, depth * 1.34],
        [0, depth * 0.42],
    ];
    const treeCount = 2 + Math.floor(random(`${seed}-park-tree-count`) * 3);
    const canopyTones = ['#12372d', '#174333', '#1b4936', '#0e3029', '#20503b'];

    treeSpots.forEach(([baseX, baseY], index) => {
        if (index >= treeCount) return;

        const jitterX = (random(`${seed}-tree-${index}-x`) - 0.5) * width * 0.09;
        const jitterY = (random(`${seed}-tree-${index}-y`) - 0.5) * depth * 0.10;
        const cx = baseX + jitterX;
        const cy = baseY + jitterY;
        const rx = width * (0.075 + random(`${seed}-tree-${index}-rx`) * 0.025);
        const ry = depth * (0.12 + random(`${seed}-tree-${index}-ry`) * 0.045);

        group.append('ellipse')
            .attr('class', 'city-park-tree')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('rx', rx)
            .attr('ry', ry)
            .style('fill', choose(canopyTones, `${seed}-tree-${index}-tone`));

        group.append('ellipse')
            .attr('class', 'city-park-tree-highlight')
            .attr('cx', cx - rx * 0.22)
            .attr('cy', cy - ry * 0.20)
            .attr('rx', rx * 0.46)
            .attr('ry', ry * 0.43);
    });

    // Occasional warm path lamps are intentionally subtle at this scale.
    if (random(`${seed}-park-lamp`) > 0.34) {
        const lampX = (random(`${seed}-park-lamp-x`) - 0.5) * width * 0.72;
        const lampY = depth * (0.88 + random(`${seed}-park-lamp-y`) * 0.22);

        group.append('ellipse')
            .attr('class', 'city-park-lamp-glow')
            .attr('cx', lampX)
            .attr('cy', lampY)
            .attr('rx', width * 0.075)
            .attr('ry', depth * 0.11);

        group.append('circle')
            .attr('class', 'city-park-lamp')
            .attr('cx', lampX)
            .attr('cy', lampY)
            .attr('r', Math.max(0.35, depth * 0.055));
    }

    // -----------------------------------------------------
    // CENTRAL PARK: POND, PATHS, BENCHES AND LAMP LIGHTS
    // -----------------------------------------------------

    // A small irregular-looking pond, rendered as layered isometric ellipses.
    if (random(`${seed}-pond`) > 0.35) {
        const pondX = (random(`${seed}-pond-x`) - 0.5) * width * 0.55;
        const pondY = depth * (0.72 + random(`${seed}-pond-y`) * 0.40);

        group.append('ellipse')
            .attr('class', 'city-park-pond')
            .attr('cx', pondX)
            .attr('cy', pondY)
            .attr('rx', width * 0.17)
            .attr('ry', depth * 0.19);

        group.append('ellipse')
            .attr('class', 'city-park-pond-highlight')
            .attr('cx', pondX - width * 0.025)
            .attr('cy', pondY - depth * 0.025)
            .attr('rx', width * 0.105)
            .attr('ry', depth * 0.09);
    }

    // Secondary diagonal walking routes create a more organic park grid.
    group.append('path')
        .attr('class', 'city-park-path city-park-path-wide')
        .attr(
            'd',
            `M ${-width * 0.82} ${depth * 1.30} ` +
            `Q ${-width * 0.32} ${depth * 0.62} ${width * 0.05} ${depth * 0.88} ` +
            `T ${width * 0.82} ${depth * 0.54}`,
        );

    group.append('path')
        .attr('class', 'city-park-path')
        .attr(
            'd',
            `M ${-width * 0.56} ${depth * 0.28} ` +
            `Q ${width * 0.08} ${depth * 0.90} ${width * 0.62} ${depth * 1.65}`,
        );

    // Benches beside the paths.
    const benchSpots: Point[] = [
        [-width * 0.45, depth * 0.88],
        [width * 0.48, depth * 1.15],
    ];

    benchSpots.forEach(([bx, by], index) => {
        if (random(`${seed}-bench-${index}`) < 0.40) return;

        line(
            group,
            [bx - width * 0.055, by],
            [bx + width * 0.055, by],
            '#987052',
            1.5,
            'city-park-bench',
        );

        line(
            group,
            [bx - width * 0.045, by - 1],
            [bx + width * 0.045, by - 1],
            '#d2a779',
            0.8,
            'city-park-bench-seat',
        );
    });

    // A few additional warm lights make the paths readable at night.
    for (let i = 0; i < 3; i++) {
        const lampX =
            (random(`${seed}-extra-lamp-${i}-x`) - 0.5) * width * 1.35;
        const lampY =
            depth * (0.35 + random(`${seed}-extra-lamp-${i}-y`) * 1.30);

        group.append('circle')
            .attr('class', 'city-park-lamp-glow')
            .attr('cx', lampX)
            .attr('cy', lampY)
            .attr('r', Math.max(1.2, depth * 0.10));

        group.append('circle')
            .attr('class', 'city-park-lamp')
            .attr('cx', lampX)
            .attr('cy', lampY)
            .attr('r', Math.max(0.45, depth * 0.045));
    }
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
        '#203346',
        '#879daf',
        0.65,
    );
};

// ---------------------------------------------------------
// RANDOMLY ILLUMINATED WINDOWS
// ---------------------------------------------------------

const windowColors = (
    material: Material,
    seed: string,
): { lit: boolean; fill: string } => {
    const lit = random(`${seed}-lit`) < LIGHT_RATIO;

    if (!lit) {
        const tones = material === 'brick'
            ? BRICK_DARK_TONES
            : material === 'classic-glass'
                ? CLASSIC_DARK_TONES
                : MODERN_DARK_TONES;

        return {
            lit: false,
            fill: choose(tones, `${seed}-dark-tone`),
        };
    }

    const tones = material === 'brick'
        ? BRICK_WINDOW_TONES
        : GLASS_WINDOW_TONES;

    return {
        lit: true,
        fill: weightedWindowTone(
            `${seed}-yellow-tone`,
            tones,
        ),
    };
};

const drawWindowFace = (
    group: Group,
    topLeft: Point,
    topRight: Point,
    height: number,
    rows: number,
    columns: number,
    seed: string,
    material: Material,
): void => {
    const rowHeight = height / rows;

    // Historic windows are smaller. Glass panes fill 95%
    // of their available cell area.
    const horizontalMargin =
        material === 'brick' ? 0.14 : 0.025;

    const verticalMargin =
        material === 'brick' ? 0.12 : 0.025;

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

            const p1 = interpolate(topLeft, topRight, start, y1);
            const p2 = interpolate(topLeft, topRight, end, y1);
            const p3 = interpolate(topLeft, topRight, end, y2);
            const p4 = interpolate(topLeft, topRight, start, y2);

            const lighting = windowColors(
                material,
                `${seed}-${row}-${col}`,
            );

            polygon(
                group,
                [p1, p2, p3, p4],
                lighting.lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                lighting.fill,
                lighting.lit
                    ? '#b58d50'
                    : '#071522',
                0.35,
            )
                // Inline fill intentionally preserves each window's
                // own randomly selected yellow tone against CSS rules.
                .style('fill', lighting.fill);
        }
    }
};

// ---------------------------------------------------------
// FAÇADE REFLECTIONS
// ---------------------------------------------------------

const drawGlassReflection = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    side: 'left' | 'right',
    seed: string,
): void => {
    const reflectionStart = side === 'left' ? 0.08 : 0.68;
    const reflectionEnd = side === 'left' ? 0.15 : 0.75;

    const opacity = 0.10 +
        random(`${seed}-${side}-reflection`) * 0.10;

    const shape = polygon(
        group,
        [
            interpolate(a, b, reflectionStart, 0),
            interpolate(a, b, reflectionEnd, 0),
            interpolate(a, b, reflectionEnd, height),
            interpolate(a, b, reflectionStart, height),
        ],
        'city-glass-reflection',
        'url(#city-glass-reflection-gradient)',
        'none',
        0,
    );

    shape.style('opacity', opacity.toString());
};

// ---------------------------------------------------------
// STRUCTURAL MULLIONS AND FLOOR BANDS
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

    // Black structural strips occupy 5% of a window cell.
    const verticalWidth = cellWidth * 0.05;
    const horizontalWidth = rowHeight * 0.05;

    for (let col = 0; col <= columns; col++) {
        const top = interpolate(a, b, col / columns, 0);

        line(
            group,
            top,
            [top[0], top[1] + height],
            '#071522',
            verticalWidth,
            'city-old-mullion',
        );
    }

    for (let row = 0; row <= rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            '#071522',
            horizontalWidth,
            'city-old-mullion',
        );
    }
};

const drawModernStructuralColumns = (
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
    const mullionWidth = Math.max(0.35, cellWidth * 0.018);

    for (let col = 0; col <= columns; col++) {
        const top = interpolate(a, b, col / columns, 0);

        line(
            group,
            top,
            [top[0], top[1] + height],
            '#8ab9cf',
            mullionWidth,
            'city-modern-column',
        );
    }
};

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
        ? '#b36a61'
        : material === 'classic-glass'
            ? '#071521'
            : '#72a5bd';

    const width = material === 'brick'
        ? 0.45
        : material === 'classic-glass'
            ? rowHeight * 0.05
            : 0.35;

    for (let row = 1; row < rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            stroke,
            width,
            'city-floor-band',
        );
    }
};

// ---------------------------------------------------------
// COMPLETE BUILDING VOLUME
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
        columnCountFor(width, material);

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

    const leftClass = material === 'brick'
        ? 'city-wall city-brick-left'
        : 'city-wall city-glass-left';

    const rightClass = material === 'brick'
        ? 'city-wall city-brick-right'
        : 'city-wall city-glass-right';

    // 1. Walls first.
    polygon(
        group,
        [topA, topB, bottomB, bottomA],
        leftClass,
        '#17445b',
    );

    polygon(
        group,
        [topB, topC, bottomC, bottomB],
        rightClass,
        '#0b2b40',
    );

    // 2. Interior windows.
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

    // 3. Material-specific structural details.
    if (material === 'classic-glass') {
        drawClassicMullions(
            group, topA, topB, height, rows, columns,
        );

        drawClassicMullions(
            group, topB, topC, height, rows, columns,
        );
    } else if (material === 'modern-glass') {
        drawModernStructuralColumns(
            group, topA, topB, height, columns,
        );

        drawModernStructuralColumns(
            group, topB, topC, height, columns,
        );
    }

    // 4. Extra floor bands make the vertical structure legible.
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

    // 5. Glass reflections sit above window surfaces.
    if (material !== 'brick') {
        drawGlassReflection(
            group, topA, topB, height, 'left', seed,
        );

        drawGlassReflection(
            group, topB, topC, height, 'right', seed,
        );
    }

    // 6. Roof is last in this section. Upper sections are
    // rendered afterwards, so exposed lower roofs become terraces.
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
// BRICK ROOFTOP WATER TANK
// ---------------------------------------------------------

const drawWaterTank = (
    group: Group,
    width: number,
    depth: number,
    roofElevation: number,
): void => {
    const tankWidth = width * 0.12;
    const tankDepth = depth * 0.12;
    const tankHeight = Math.min(3.8, Math.max(1.8, width * 0.15));

    const roofY = roofElevation - tankHeight;

    const A: Point = [-tankWidth, tankDepth + roofY];
    const B: Point = [0, tankDepth * 2 + roofY];
    const C: Point = [tankWidth, tankDepth + roofY];
    const D: Point = [0, roofY];

    const bottomA: Point = [
        -tankWidth,
        tankDepth + roofElevation,
    ];

    const bottomB: Point = [
        0,
        tankDepth * 2 + roofElevation,
    ];

    const bottomC: Point = [
        tankWidth,
        tankDepth + roofElevation,
    ];

    polygon(
        group,
        [A, B, bottomB, bottomA],
        'city-water-tank-wall',
        '#765044',
        '#c59a78',
        0.55,
    );

    polygon(
        group,
        [B, C, bottomC, bottomB],
        'city-water-tank-wall',
        '#44303a',
        '#a67e69',
        0.55,
    );

    polygon(
        group,
        [D, C, B, A],
        'city-water-tank-roof',
        '#986b54',
        '#e0b18b',
        0.6,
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

    if (height > 18) {
        drawWaterTank(
            group,
            width,
            depth,
            -height,
        );
    }
};

// ---------------------------------------------------------
// BRICK TYPE 2: STEPPED
// ---------------------------------------------------------

const addStepped = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { ratio: 1, heightRatio: 0.50 },
        { ratio: 0.82, heightRatio: 0.34 },
        { ratio: 0.64, heightRatio: 0.16 },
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
            'brick',
            { baseElevation: elevation },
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
    const wallHeight = height * 0.84;
    const roofHeight = height * 0.16;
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

    const eaveA: Point = [
        -width,
        depth + roofY,
    ];

    const eaveB: Point = [
        0,
        depth * 2 + roofY,
    ];

    const eaveC: Point = [
        width,
        depth + roofY,
    ];

    const ridgeA: Point = [
        -width * 0.60,
        depth * 0.65 + roofY - roofHeight,
    ];

    const ridgeB: Point = [
        0,
        depth + roofY - roofHeight,
    ];

    const ridgeC: Point = [
        width * 0.60,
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
};

// ---------------------------------------------------------
// CLASSIC GLASS TYPE 1: GRID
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
    );

    if (height >= 125) {
        drawLightningConductor(group, 0, -height, height);
    }
};

// ---------------------------------------------------------
// CLASSIC GLASS TYPE 2: SETBACK
// ---------------------------------------------------------

const addSetback = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = [
        { ratio: 1, heightRatio: 0.52 },
        { ratio: 0.84, heightRatio: 0.29 },
        { ratio: 0.67, heightRatio: 0.19 },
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
                    'classic-glass',
                ),
            },
        );

        elevation -= sectionHeight;
    });

    if (height >= 125) {
        drawLightningConductor(group, 0, -height, height);
    }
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
    const towerWidth = width * 0.36;
    const towerDepth = depth * 0.74;

    const left = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(-width * 0.48)},0)`,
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
            `translate(${util.toFixed(width * 0.48)},${util.toFixed(depth * 0.2)})`,
        );

    drawVolume(
        right,
        towerWidth,
        towerDepth,
        height * 0.82,
        `${seed}-right`,
        'classic-glass',
    );

    // A small bridge proportionate to the tower width.
    const bridgeY = -height * 0.48;

    line(
        group,
        [-width * 0.12, bridgeY],
        [width * 0.12, bridgeY + depth * 0.2],
        '#a5d5e8',
        1.0,
        'city-skybridge',
    );

    if (height >= 125) {
        drawLightningConductor(group, -width * 0.48, -height, height);
        drawLightningConductor(
            group,
            width * 0.48,
            depth * 0.2 - height * 0.82,
            height * 0.82,
        );
    }
};

const drawLightningConductor = (
    group: Group,
    x: number,
    roofY: number,
    buildingHeight: number,
): void => {
    const conductorHeight = Math.min(
        13,
        Math.max(7, buildingHeight * 0.065),
    );
    const tipY = roofY - conductorHeight;

    // Dark outline plus a bright inner rod keeps the conductor visible
    // against both the white page and the tower's blue roof.
    line(
        group,
        [x, roofY - 0.4],
        [x, tipY],
        '#061522',
        2.5,
        'city-lightning-conductor-outline',
    );
    line(
        group,
        [x, roofY - 0.4],
        [x, tipY],
        '#e2f6ff',
        1.15,
        'city-lightning-conductor',
    );
    line(
        group,
        [x - 1.6, roofY - 2.1],
        [x + 1.6, roofY - 2.1],
        '#9ed5e8',
        0.75,
        'city-antenna-brace',
    );

    group.append('circle')
        .attr('class', 'city-antenna-beacon-halo')
        .attr('cx', x)
        .attr('cy', tipY)
        .attr('r', 2.35);

    group.append('circle')
        .attr('class', 'city-antenna-beacon')
        .attr('cx', x)
        .attr('cy', tipY)
        .attr('r', 1.25)
        .attr('fill', '#fff1be');
};


// ---------------------------------------------------------
// NEW YORK LANDMARK: EMPIRE STATE BUILDING
// ---------------------------------------------------------

const addEmpireState = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    // Art Deco setbacks: broad lower floors taper toward the crown.
    const sections = [
        { ratio: 1.00, heightRatio: 0.35 },
        { ratio: 0.84, heightRatio: 0.20 },
        { ratio: 0.69, heightRatio: 0.16 },
        { ratio: 0.54, heightRatio: 0.13 },
        { ratio: 0.40, heightRatio: 0.09 },
        { ratio: 0.28, heightRatio: 0.07 },
    ];

    let elevation = 0;

    sections.forEach((section, index) => {
        const sectionHeight = height * section.heightRatio;
        const sectionWidth = width * section.ratio;
        const sectionDepth = depth * section.ratio;

        drawVolume(
            group,
            sectionWidth,
            sectionDepth,
            sectionHeight,
            `${seed}-empire-section-${index}`,
            'classic-glass',
            {
                baseElevation: elevation,
                columns: Math.max(4, Math.ceil(sectionWidth / 2.2)),
            },
        );

        elevation -= sectionHeight;
    });

    // Raised Art Deco crown at the top of the final setback.
    const crownY = -height;
    const crownWidth = width * 0.20;
    const crownDepth = depth * 0.20;
    const crownHeight = Math.max(4, height * 0.035);

    polygon(
        group,
        [
            [-crownWidth, crownDepth + crownY],
            [0, crownDepth * 2 + crownY],
            [crownWidth, crownDepth + crownY],
            [0, crownY - crownHeight],
        ],
        'city-empire-crown',
        '#4a7182',
        '#c5dce4',
        0.85,
    );

    // Tall, clearly visible antenna above the crown.
    const mastHeight = Math.max(13, height * 0.13);
    const mastBaseY = crownY - crownHeight;
    const mastTipY = mastBaseY - mastHeight;

    line(
        group,
        [0, mastBaseY],
        [0, mastTipY],
        '#061522',
        3.0,
        'city-empire-mast-outline',
    );
    line(
        group,
        [0, mastBaseY],
        [0, mastTipY],
        '#e7f5fa',
        1.35,
        'city-empire-mast',
    );

    [0.25, 0.48, 0.70].forEach((fraction) => {
        const braceY = mastBaseY - mastHeight * fraction;
        const braceWidth = width * (0.12 - fraction * 0.10);

        line(
            group,
            [-braceWidth, braceY + 1],
            [braceWidth, braceY + 1],
            '#b6d9e5',
            0.85,
            'city-empire-mast-brace',
        );
    });

    group.append('circle')
        .attr('class', 'city-antenna-beacon-halo')
        .attr('cx', 0)
        .attr('cy', mastTipY)
        .attr('r', 3.0);

    group.append('circle')
        .attr('class', 'city-antenna-beacon')
        .attr('cx', 0)
        .attr('cy', mastTipY)
        .attr('r', 1.5)
        .attr('fill', '#fff1be');
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 1: NEEDLE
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

    drawLightningConductor(group, 0, -height, height);
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 2: TAPERED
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
        { ratio: 0.90, heightRatio: 0.28 },
        { ratio: 0.80, heightRatio: 0.23 },
        { ratio: 0.70, heightRatio: 0.15 },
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
            'modern-glass',
            {
                baseElevation: elevation,
                columns: columnCountFor(
                    width * section.ratio,
                    'modern-glass',
                ),
            },
        );

        elevation -= sectionHeight;
    });

    drawLightningConductor(group, 0, -height, height);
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
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.12)},0)`,
        );

    drawVolume(
        upper,
        width * 0.86,
        depth * 0.86,
        height - lowerHeight,
        `${seed}-upper`,
        'modern-glass',
        { baseElevation: -lowerHeight },
    );

    drawLightningConductor(
        group,
        width * 0.12,
        -height,
        height,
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

        case 'empire-state':
            addEmpireState(group, width, depth, height, seed);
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

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekCount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(ANGLE * Math.PI / 180);

    // The occupied footprint is 90% of each plot.
    const tileWidth = dx * 0.96;
    const tileDepth = dy * 0.96;

    const buildingWidth = tileWidth * 0.90;
    const buildingDepth = tileDepth * 0.90;

    const offsetX = x + dx * 7;
    const offsetY = y + height - (weekCount + 7) * dy;

    addCityDefinitions(svg);

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    const plots = calendar.map((day, index) => {
        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const px = offsetX + (week - dayOfWeek) * dx;
        const py = offsetY + (week + dayOfWeek) * dy;

        const ratio = Math.min(
            1,
            Math.max(0, day.contributionCount / maximum),
        );

        const material = categoryFor(ratio);
        const seed = util.toIsoDate(day.date);

        const style = day.contributionCount > 0
            ? styleFor(day.date, material)
            : undefined;

        return {
            index,
            day,
            x: px,
            y: py,
            ratio,
            material,
            style,
            seed,
            height: heightFor(ratio),
            palette: Math.floor(random(`${seed}-palette`) * 8),
        };
    });

    // One deterministic Manhattan landmark: the tallest occupied plot.
    const landmark = plots
        .filter((plot) => plot.day.contributionCount > 0)
        .sort((a, b) => b.height - a.height || a.index - b.index)[0];

    if (landmark && landmark.height >= 65) {
        landmark.style = 'empire-state';
    }

    // Ground is drawn before every building.
    plots.forEach((plot) => {
        const ground = city.append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
            );

        if (plot.day.contributionCount > 0) {
            drawGroundTile(
                ground,
                tileWidth,
                tileDepth,
            );
        } else {
            drawParkTile(
                ground,
                tileWidth,
                tileDepth,
                plot.seed,
            );
        }
    });

    // Back-to-front painter's order.
    const ordered = plots
        .filter((plot) => plot.day.contributionCount > 0 && plot.style)
        .slice()
        .sort(
            (a, b) => a.y - b.y || a.x - b.x,
        );

    ordered.forEach((plot) => {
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
