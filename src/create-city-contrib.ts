
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIGHT_RATIO = 0.85;
const MAX_BUILDING_HEIGHT = 145;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;

type Material = 'brick' | 'classic-glass' | 'modern-glass';

type Category = Material;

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
    x: number;
    y: number;
    count: number;
    ratio: number;
    category: Category;
    date: Date;
    seed: string;
    height: number;
    style?: Style;
}

interface VolumeOptions {
    baseElevation?: number;
    columns?: number;
    drawRoof?: boolean;
}

const STYLES: Record<Category, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'classic-glass': ['grid', 'setback', 'twin'],
    'modern-glass': ['needle', 'tapered', 'cantilever'],
};

const toEpochDays = (date: Date): number =>
    Math.floor(date.getTime() / 86400000);

const random = (seed: string): number => {
    let hash = 2166136261;

    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0) / 4294967295;
};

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
// SVG GRADIENT DEFINITIONS
// ---------------------------------------------------------

const addGradient = (
    defs: d3.Selection<SVGDefsElement, unknown, any, any>,
    id: string,
    stops: Array<[string, string, number]>,
    x1 = '0%',
    y1 = '0%',
    x2 = '100%',
    y2 = '100%',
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

    // Night sky.
    addGradient(
        defs,
        'city-night-sky-gradient',
        [
            ['0%', '#071321', 1],
            ['45%', '#102b43', 1],
            ['100%', '#050d19', 1],
        ],
        '0%',
        '0%',
        '100%',
        '100%',
    );

    // Classic architectural glass.
    addGradient(
        defs,
        'city-classic-left-gradient',
        [
            ['0%', '#102a42', 1],
            ['48%', '#205876', 1],
            ['100%', '#102d45', 1],
        ],
        '0%',
        '0%',
        '100%',
        '0%',
    );

    addGradient(
        defs,
        'city-classic-right-gradient',
        [
            ['0%', '#091b2d', 1],
            ['55%', '#14425c', 1],
            ['100%', '#081b2c', 1],
        ],
        '0%',
        '0%',
        '100%',
        '0%',
    );

    // Modern reflective glass.
    addGradient(
        defs,
        'city-modern-left-gradient',
        [
            ['0%', '#123850', 1],
            ['28%', '#3983a2', 0.98],
            ['52%', '#174a68', 1],
            ['78%', '#276984', 1],
            ['100%', '#0a2a40', 1],
        ],
        '0%',
        '0%',
        '100%',
        '0%',
    );

    addGradient(
        defs,
        'city-modern-right-gradient',
        [
            ['0%', '#071b2e', 1],
            ['42%', '#15506e', 1],
            ['70%', '#0c344d', 1],
            ['100%', '#061829', 1],
        ],
        '0%',
        '0%',
        '100%',
        '0%',
    );

    // Historic brick.
    addGradient(
        defs,
        'city-brick-left-gradient',
        [
            ['0%', '#552832', 1],
            ['50%', '#913e43', 1],
            ['100%', '#682c36', 1],
        ],
    );

    addGradient(
        defs,
        'city-brick-right-gradient',
        [
            ['0%', '#361d28', 1],
            ['50%', '#70303a', 1],
            ['100%', '#49232e', 1],
        ],
    );

    // Windows.
    addGradient(
        defs,
        'city-window-lit-gradient',
        [
            ['0%', '#fff4d0', 1],
            ['50%', '#ffe0a0', 1],
            ['100%', '#e8a95c', 1],
        ],
    );

    addGradient(
        defs,
        'city-window-brick-gradient',
        [
            ['0%', '#fff0c0', 1],
            ['100%', '#e6a45c', 1],
        ],
    );

    addGradient(
        defs,
        'city-window-dark-gradient',
        [
            ['0%', '#183e57', 1],
            ['100%', '#061727', 1],
        ],
    );

    addGradient(
        defs,
        'city-window-modern-gradient',
        [
            ['0%', '#e8f9ff', 1],
            ['45%', '#f8e9be', 1],
            ['100%', '#d5eaf2', 1],
        ],
    );

    // Rooftop glass.
    addGradient(
        defs,
        'city-roof-gradient',
        [
            ['0%', '#4e94b1', 1],
            ['100%', '#17445f', 1],
        ],
    );
};

// ---------------------------------------------------------
// NIGHT SKY BACKDROP
// ---------------------------------------------------------

const cross = (
    o: Point,
    a: Point,
    b: Point,
): number =>
    (a[0] - o[0]) * (b[1] - o[1]) -
    (a[1] - o[1]) * (b[0] - o[0]);

const convexHull = (points: Point[]): Point[] => {
    const sorted = points
        .slice()
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    if (sorted.length <= 2) return sorted;

    const lower: Point[] = [];

    for (const point of sorted) {
        while (
            lower.length >= 2 &&
            cross(
                lower[lower.length - 2],
                lower[lower.length - 1],
                point,
            ) <= 0
        ) {
            lower.pop();
        }

        lower.push(point);
    }

    const upper: Point[] = [];

    for (let i = sorted.length - 1; i >= 0; i--) {
        const point = sorted[i];

        while (
            upper.length >= 2 &&
            cross(
                upper[upper.length - 2],
                upper[upper.length - 1],
                point,
            ) <= 0
        ) {
            upper.pop();
        }

        upper.push(point);
    }

    lower.pop();
    upper.pop();

    return lower.concat(upper);
};

const insidePolygon = (
    point: Point,
    polygonPoints: Point[],
): boolean => {
    let inside = false;

    for (
        let i = 0, j = polygonPoints.length - 1;
        i < polygonPoints.length;
        j = i++
    ) {
        const xi = polygonPoints[i][0];
        const yi = polygonPoints[i][1];
        const xj = polygonPoints[j][0];
        const yj = polygonPoints[j][1];

        const intersects =
            ((yi > point[1]) !== (yj > point[1])) &&
            (
                point[0] <
                (xj - xi) * (point[1] - yi) /
                (yj - yi) + xi
            );

        if (intersects) inside = !inside;
    }

    return inside;
};

const drawNightBackdrop = (
    city: Group,
    plots: Plot[],
    tileWidth: number,
    tileDepth: number,
): void => {
    const corners: Point[] = [];

    plots.forEach((plot) => {
        corners.push(
            [plot.x, plot.y],
            [plot.x - tileWidth, plot.y + tileDepth],
            [plot.x, plot.y + tileDepth * 2],
            [plot.x + tileWidth, plot.y + tileDepth],
        );
    });

    if (corners.length < 3) return;

    const hull = convexHull(corners);

    const center: Point = [
        hull.reduce((sum, point) => sum + point[0], 0) / hull.length,
        hull.reduce((sum, point) => sum + point[1], 0) / hull.length,
    ];

    const expandedHull = hull.map((point): Point => [
        center[0] + (point[0] - center[0]) * 1.035,
        center[1] + (point[1] - center[1]) * 1.035,
    ]);

    polygon(
        city,
        expandedHull,
        'city-night-sky',
        'url(#city-night-sky-gradient)',
        '#20394e',
        0.8,
    );

    const xs = expandedHull.map((point) => point[0]);
    const ys = expandedHull.map((point) => point[1]);

    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    // Stars are rendered before streets and buildings, so they
    // appear naturally in the open gaps of the night backdrop.
    for (let i = 0; i < 95; i++) {
        const starX =
            minX + random(`star-x-${i}`) * (maxX - minX);

        const starY =
            minY + random(`star-y-${i}`) * (maxY - minY);

        if (!insidePolygon([starX, starY], expandedHull)) {
            continue;
        }

        city.append('circle')
            .attr('class', 'city-star')
            .attr('cx', starX)
            .attr('cy', starY)
            .attr('r', 0.35 + random(`star-r-${i}`) * 0.75)
            .attr('opacity', 0.16 + random(`star-o-${i}`) * 0.42);
    }
};

// ---------------------------------------------------------
// CONTRIBUTION CLASSIFICATION
// ---------------------------------------------------------

const categoryFor = (ratio: number): Category => {
    if (ratio < 0.20) return 'brick';
    if (ratio < 0.70) return 'classic-glass';
    return 'modern-glass';
};

const heightFor = (ratio: number): number =>
    Math.max(5, MAX_BUILDING_HEIGHT * ratio);

// Assign a style to each contribution in descending
// contribution order. This ensures the most active day
// receives the landmark needle tower.
const assignStyles = (plots: Plot[]): void => {
    const counters: Record<Category, number> = {
        brick: 0,
        'classic-glass': 0,
        'modern-glass': 0,
    };

    const sorted = plots
        .filter((plot) => plot.count > 0)
        .slice()
        .sort(
            (a, b) =>
                b.count - a.count || a.index - b.index,
        );

    sorted.forEach((plot) => {
        const choices = STYLES[plot.category];
        const index = counters[plot.category]++;

        plot.style = choices[index % choices.length];
    });
};

// ---------------------------------------------------------
// GROUND PLOT AND FOUNDATION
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

const drawFoundation = (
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
        'city-foundation',
        '#203346',
        '#879daf',
        0.6,
    );
};

// ---------------------------------------------------------
// WINDOWS
// ---------------------------------------------------------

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

    // Brick windows are intentionally smaller.
    // Glass panes occupy 95% of their respective cells.
    const horizontalMargin =
        material === 'brick' ? 0.15 : 0.025;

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

            const p1 = interpolate(topLeft, topRight, start, y1);
            const p2 = interpolate(topLeft, topRight, end, y1);
            const p3 = interpolate(topLeft, topRight, end, y2);
            const p4 = interpolate(topLeft, topRight, start, y2);

            const lit =
                random(`${seed}-${row}-${col}`) < LIGHT_RATIO;

            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                lit ? '#ffe6a5' : '#081b2b',
                material === 'modern-glass' ? '#5489a0' : '#020a13',
                material === 'modern-glass' ? 0.3 : 0.4,
            );
        }
    }
};

// ---------------------------------------------------------
// GLASS REFLECTIONS
// ---------------------------------------------------------

const drawGlassReflections = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    side: 'left' | 'right',
): void => {
    const start = side === 'left' ? 0.08 : 0.72;
    const end = side === 'left' ? 0.15 : 0.79;

    polygon(
        group,
        [
            interpolate(a, b, start, 0),
            interpolate(a, b, end, 0),
            interpolate(a, b, end, height),
            interpolate(a, b, start, height),
        ],
        'city-glass-reflection',
        'rgba(131, 211, 238, 0.11)',
        'none',
        0,
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS STRUCTURAL GRID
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

    // Exact 5% structural width relative to each window cell.
    const verticalBar = cellWidth * 0.05;
    const horizontalBar = rowHeight * 0.05;

    for (let col = 0; col <= columns; col++) {
        const p = interpolate(a, b, col / columns, 0);

        line(
            group,
            p,
            [p[0], p[1] + height],
            '#030b14',
            verticalBar,
            'city-old-mullion',
        );
    }

    for (let row = 0; row <= rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            '#030b14',
            horizontalBar,
            'city-old-mullion',
        );
    }
};

// ---------------------------------------------------------
// BRICK DETAIL
// ---------------------------------------------------------

const drawBrickCourses = (
    group: Group,
    a: Point,
    b: Point,
    c: Point,
    height: number,
    rows: number,
): void => {
    const rowHeight = height / rows;

    for (let row = 1; row < rows; row++) {
        const y = row * rowHeight;

        line(
            group,
            [a[0], a[1] + y],
            [b[0], b[1] + y],
            '#b56d64',
            0.35,
            'city-brick-course',
        );

        line(
            group,
            [b[0], b[1] + y],
            [c[0], c[1] + y],
            '#85434a',
            0.35,
            'city-brick-course',
        );
    }
};

// ---------------------------------------------------------
// CORE BUILDING VOLUME
// Every section has an explicit base elevation.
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

    // Left façade.
    polygon(
        group,
        [topA, topB, bottomB, bottomA],
        leftClass,
        material === 'brick' ? '#79353c' : '#17445b',
    );

    // Right façade.
    polygon(
        group,
        [topB, topC, bottomC, bottomB],
        rightClass,
        material === 'brick' ? '#51232d' : '#0b2b40',
    );

    const rows = Math.max(
        2,
        Math.floor(height / (material === 'brick' ? 9 : 11)),
    );

    const columns = material === 'brick' ? 2 : 3;

    // Windows.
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

    // Glass reflections overlay the pane surface subtly.
    if (material !== 'brick') {
        drawGlassReflections(
            group,
            topA,
            topB,
            height,
            'left',
        );

        drawGlassReflections(
            group,
            topB,
            topC,
            height,
            'right',
        );
    }

    // Classic glass gets 5% structural framing.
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

    // Masonry courses on the historic buildings.
    if (material === 'brick') {
        drawBrickCourses(
            group,
            topA,
            topB,
            topC,
            height,
            rows,
        );
    }

    // Roof drawn once for this particular volume section.
    // Upper sections are rendered afterwards, on this roof plane.
    if (drawRoof) {
        polygon(
            group,
            [topD, topC, topB, topA],
            material === 'brick'
                ? 'city-roof city-brick-roof'
                : material === 'classic-glass'
                    ? 'city-roof city-classic-roof'
                    : 'city-roof city-modern-roof',
            material === 'brick'
                ? '#a34f50'
                : material === 'classic-glass'
                    ? '#285b73'
                    : '#3985a5',
            material === 'modern-glass' ? '#9fd5e9' : '#07111d',
            0.75,
        );
    }
};

// ---------------------------------------------------------
// ROOFTOP WATER TANK
// ---------------------------------------------------------

const drawWaterTank = (
    group: Group,
    width: number,
    depth: number,
    baseElevation: number,
): void => {
    const w = width * 0.12;
    const d = depth * 0.12;
    const h = Math.min(5, Math.max(2.5, width * 0.22));

    const A: Point = [-w, d + baseElevation - h];
    const B: Point = [0, d * 2 + baseElevation - h];
    const C: Point = [w, d + baseElevation - h];
    const D: Point = [0, baseElevation - h];

    const bottomA: Point = [-w, d + baseElevation];
    const bottomB: Point = [0, d * 2 + baseElevation];
    const bottomC: Point = [w, d + baseElevation];

    polygon(
        group,
        [A, B, bottomB, bottomA],
        'city-water-tank-wall',
        '#634c43',
        '#d1a17c',
        0.45,
    );

    polygon(
        group,
        [B, C, bottomC, bottomB],
        'city-water-tank-wall',
        '#382c2e',
        '#a67c67',
        0.45,
    );

    polygon(
        group,
        [D, C, B, A],
        'city-water-tank-roof',
        '#986b54',
        '#e0b18b',
        0.55,
    );
};

// ---------------------------------------------------------
// BRICK STYLE 1: WAREHOUSE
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

    if (height > 15) {
        drawWaterTank(
            group,
            width,
            depth,
            -height,
        );
    }
};

// ---------------------------------------------------------
// BRICK STYLE 2: STEPPED BUILDING
// ---------------------------------------------------------

const addStepped = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const tiers = [
        { height: 0.48, width: 1, depth: 1 },
        { height: 0.32, width: 0.82, depth: 0.82 },
        { height: 0.20, width: 0.65, depth: 0.65 },
    ];

    let elevation = 0;

    tiers.forEach((tier, index) => {
        const sectionHeight = height * tier.height;

        drawVolume(
            group,
            width * tier.width,
            depth * tier.depth,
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
// BRICK STYLE 3: MANSARD
// ---------------------------------------------------------

const addMansard = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const wallHeight = height * 0.78;
    const roofHeight = height * 0.22;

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
        depth - wallHeight,
    ];

    const eaveB: Point = [
        0,
        depth * 2 - wallHeight,
    ];

    const eaveC: Point = [
        width,
        depth - wallHeight,
    ];

    const ridgeA: Point = [
        -width * 0.65,
        depth * 0.65 - wallHeight - roofHeight,
    ];

    const ridgeB: Point = [
        0,
        depth - wallHeight - roofHeight,
    ];

    const ridgeC: Point = [
        width * 0.65,
        depth * 0.65 - wallHeight - roofHeight,
    ];

    polygon(
        group,
        [eaveA, eaveB, ridgeB, ridgeA],
        'city-mansard-left',
        '#5c2a33',
        '#bd7966',
        0.7,
    );

    polygon(
        group,
        [eaveB, eaveC, ridgeC, ridgeB],
        'city-mansard-right',
        '#42212b',
        '#9d514a',
        0.7,
    );

    polygon(
        group,
        [ridgeB, ridgeC, [0, -height], ridgeA],
        'city-mansard-top',
        '#743742',
        '#c18169',
        0.6,
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS STYLE 1: GRID TOWER
// ---------------------------------------------------------

const addGridTower = (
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
        { columns: 3 },
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS STYLE 2: SETBACK TOWER
// ---------------------------------------------------------

const addSetbackTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const tiers = [
        { height: 0.52, width: 1, depth: 1 },
        { height: 0.29, width: 0.83, depth: 0.83 },
        { height: 0.19, width: 0.65, depth: 0.65 },
    ];

    let elevation = 0;

    tiers.forEach((tier, index) => {
        const sectionHeight = height * tier.height;

        drawVolume(
            group,
            width * tier.width,
            depth * tier.depth,
            sectionHeight,
            `${seed}-section-${index}`,
            'classic-glass',
            {
                baseElevation: elevation,
                columns: 4,
                drawRoof: true,
            },
        );

        elevation -= sectionHeight;
    });
};

// ---------------------------------------------------------
// CLASSIC GLASS STYLE 3: TWIN TOWER
// ---------------------------------------------------------

const addTwinTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const towerWidth = width * 0.43;
    const towerDepth = depth * 0.82;

    const first = group.append('g')
        .attr('transform', `translate(${-width * 0.47},0)`);

    drawVolume(
        first,
        towerWidth,
        towerDepth,
        height,
        `${seed}-tower-a`,
        'classic-glass',
        { columns: 3 },
    );

    const second = group.append('g')
        .attr('transform', `translate(${width * 0.47},0)`);

    drawVolume(
        second,
        towerWidth,
        towerDepth,
        height * 0.82,
        `${seed}-tower-b`,
        'classic-glass',
        { columns: 3 },
    );

    // Restrained skybridge joining the towers.
    const bridgeY = -height * 0.47;

    line(
        group,
        [-width * 0.04, bridgeY],
        [width * 0.04, bridgeY + depth * 0.15],
        '#a5d5e8',
        1.1,
        'city-skybridge',
    );
};

// ---------------------------------------------------------
// MODERN GLASS STYLE 1: NEEDLE TOWER
// ---------------------------------------------------------

const addNeedleTower = (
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
        { columns: 3 },
    );

    const antennaHeight = Math.min(
        7,
        Math.max(3, height * 0.035),
    );

    line(
        group,
        [0, -height],
        [0, -height - antennaHeight],
        '#bfeaff',
        0.8,
        'city-lightning-conductor',
    );

    group.append('circle')
        .attr('class', 'city-antenna-beacon')
        .attr('cx', 0)
        .attr('cy', -height - antennaHeight)
        .attr('r', 1.1)
        .attr('fill', '#fff1be');
};

// ---------------------------------------------------------
// MODERN GLASS STYLE 2: TAPERED TOWER
// ---------------------------------------------------------

const addTaperedTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const tiers = [
        { height: 0.34, width: 1, depth: 1 },
        { height: 0.28, width: 0.91, depth: 0.91 },
        { height: 0.23, width: 0.82, depth: 0.82 },
        { height: 0.15, width: 0.72, depth: 0.72 },
    ];

    let elevation = 0;

    tiers.forEach((tier, index) => {
        const sectionHeight = height * tier.height;

        drawVolume(
            group,
            width * tier.width,
            depth * tier.depth,
            sectionHeight,
            `${seed}-tier-${index}`,
            'modern-glass',
            {
                baseElevation: elevation,
                columns: 3,
                drawRoof: true,
            },
        );

        elevation -= sectionHeight;
    });
};

// ---------------------------------------------------------
// MODERN GLASS STYLE 3: CANTILEVER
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
        width * 0.80,
        depth * 0.90,
        lowerHeight,
        `${seed}-lower`,
        'modern-glass',
        { columns: 3 },
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.08)},0)`,
        );

    drawVolume(
        upper,
        width * 0.87,
        depth * 0.87,
        height - lowerHeight,
        `${seed}-upper`,
        'modern-glass',
        {
            baseElevation: -lowerHeight,
            columns: 3,
        },
    );
};

// ---------------------------------------------------------
// STYLE DISPATCHER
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
            addGridTower(group, width, depth, height, seed);
            break;

        case 'setback':
            addSetbackTower(group, width, depth, height, seed);
            break;

        case 'twin':
            addTwinTower(group, width, depth, height, seed);
            break;

        case 'needle':
            addNeedleTower(group, width, depth, height, seed);
            break;

        case 'tapered':
            addTaperedTower(group, width, depth, height, seed);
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

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekCount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(ANGLE * Math.PI / 180);

    const tileWidth = dx * 0.96;
    const tileDepth = dy * 0.96;

    // Building footprint fills approximately 90% of the plot.
    const buildingWidth = tileWidth * 0.90;
    const buildingDepth = tileDepth * 0.90;

    const offsetX = x + dx * 7;
    const offsetY = y + height - (weekCount + 7) * dy;

    const plots: Plot[] = calendar.map((day, index) => {
        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const count = day.contributionCount;
        const ratio = count / maximum;

        return {
            index,
            x: offsetX + (week - dayOfWeek) * dx,
            y: offsetY + (week + dayOfWeek) * dy,
            count,
            ratio,
            category: categoryFor(ratio),
            date: day.date,
            seed: util.toIsoDate(day.date),
            height: heightFor(ratio),
        };
    });

    // Give every plot its architecture before drawing.
    assignStyles(plots);

    // SVG gradients and dark night backdrop.
    addCityDefinitions(svg);

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    drawNightBackdrop(
        city,
        plots,
        tileWidth,
        tileDepth,
    );

    // -----------------------------------------------------
    // PASS 1: ALL GROUND PLOTS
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
        );
    });

    // -----------------------------------------------------
    // PASS 2: BUILDINGS, FAR TO NEAR
    // -----------------------------------------------------

    const orderedPlots = plots
        .filter((plot) => plot.count > 0 && plot.style)
        .slice()
        .sort(
            (a, b) => a.y - b.y || a.x - b.x,
        );

    orderedPlots.forEach((plot) => {
        const paletteIndex = Math.floor(
            random(`${plot.seed}-palette`) * 8,
        );
        
        const building = city.append('g')
            .attr(
                'class',
                `city-day city-category-${plot.category} city-style-${plot.style} city-palette-${paletteIndex}`,
            )
            .attr(
                'data-contribution-ratio',
                util.toFixed(plot.ratio * 100),
            )
            .attr(
                'transform',
                `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
            );

        // A foundation shares the exact ground origin.
        drawFoundation(
            building,
            buildingWidth,
            buildingDepth,
        );

        // Every building section is drawn inside one group.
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
