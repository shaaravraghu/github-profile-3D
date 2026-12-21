
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIT_PROBABILITY = 0.85;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;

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

type Category = 'brick' | 'old-glass' | 'modern-glass';

const STYLES: Record<Category, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'old-glass': ['grid', 'setback', 'twin'],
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
    stroke = '#07111d',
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
): void => {
    group.append('line')
        .attr('x1', a[0])
        .attr('y1', a[1])
        .attr('x2', b[0])
        .attr('y2', b[1])
        .attr('stroke', color)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-linecap', 'round');
};

const categoryFor = (percentage: number): Category => {
    if (percentage < 20) return 'brick';
    if (percentage < 70) return 'old-glass';
    return 'modern-glass';
};

const heightFor = (percentage: number): number =>
    12 + Math.pow(percentage / 100, 0.85) * 145;

const styleFor = (date: Date, category: Category): Style => {
    const choices = STYLES[category];
    const index = Math.floor(
        random(`${util.toIsoDate(date)}-building-style`) * choices.length,
    );

    return choices[index];
};

// ---------------------------------------------------------
// GROUND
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
        '#111d2b',
        '#526476',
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
            [-width, depth],
            [0, depth * 2],
            [width, depth],
            [0, 0],
        ],
        'city-foundation',
        '#25394a',
        '#8498a8',
        0.7,
    );
};

// ---------------------------------------------------------
// WINDOW GEOMETRY
// ---------------------------------------------------------

const interpolate = (
    a: Point,
    b: Point,
    t: number,
    vertical: number,
): Point => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + vertical,
];

const drawWindowFace = (
    group: Group,
    topLeft: Point,
    topRight: Point,
    height: number,
    seed: string,
    columns: number,
    rows: number,
    mode: 'old' | 'modern' | 'brick',
): void => {
    const rowHeight = height / rows;
    const faceDx = topRight[0] - topLeft[0];
    const faceDy = topRight[1] - topLeft[1];

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const cellStart = col / columns;
            const cellEnd = (col + 1) / columns;

            // Large modern glass panes use 95% of their
            // available window cell.
            const margin = mode === 'modern' ? 0.025 : 0.075;

            const start = cellStart +
                (cellEnd - cellStart) * margin;

            const end = cellEnd -
                (cellEnd - cellStart) * margin;

            const topMargin = mode === 'modern' ? 0.025 : 0.10;
            const bottomMargin = topMargin;

            const topY = row * rowHeight;
            const verticalTop = topY + rowHeight * topMargin;
            const verticalBottom = (row + 1) * rowHeight -
                rowHeight * bottomMargin;

            const p1 = interpolate(
                topLeft, topRight, start, verticalTop,
            );
            const p2 = interpolate(
                topLeft, topRight, end, verticalTop,
            );
            const p3 = interpolate(
                topLeft, topRight, end, verticalBottom,
            );
            const p4 = interpolate(
                topLeft, topRight, start, verticalBottom,
            );

            const lit = random(
                `${seed}-${row}-${col}`,
            ) < LIT_PROBABILITY;

            let fill: string;

            if (mode === 'brick') {
                fill = lit ? '#ffcf83' : '#351b23';
            } else if (mode === 'old') {
                fill = lit ? '#ffe5a5' : '#102a3c';
            } else {
                fill = lit ? '#fff0bd' : '#09283e';
            }

            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                fill,
                mode === 'modern' ? '#416d83' : '#020a13',
                mode === 'modern' ? 0.35 : 0.45,
            );
        }
    }

    // Old glass buildings: structural stripes are 5% of
    // each window-cell width.
    if (mode === 'old') {
        const stripeWidth = faceDx / columns * 0.05;

        for (let col = 0; col <= columns; col++) {
            const t = col / columns;

            const a = interpolate(
                topLeft, topRight, t, 0,
            );

            const b: Point = [
                a[0],
                a[1] + height,
            ];

            line(
                group,
                a,
                b,
                '#020913',
                Math.max(0.45, stripeWidth * 0.15),
            );
        }

        for (let row = 0; row <= rows; row++) {
            const yy = row * rowHeight;

            const a: Point = [
                topLeft[0],
                topLeft[1] + yy,
            ];

            const b: Point = [
                topRight[0],
                topRight[1] + yy,
            ];

            line(
                group,
                a,
                b,
                '#020913',
                Math.max(0.45, rowHeight * 0.05),
            );
        }
    }

    // Modern glass: subtle reflective highlights instead
    // of thick black window frames.
    if (mode === 'modern') {
        for (let col = 0; col < columns; col++) {
            const t = (col + 0.18) / columns;

            const a = interpolate(
                topLeft, topRight, t, 0,
            );

            const b: Point = [
                a[0],
                a[1] + height,
            ];

            line(
                group,
                a,
                b,
                '#79b6d0',
                0.35,
            );
        }
    }

    void faceDx;
    void faceDy;
};

// ---------------------------------------------------------
// FAÇADE BUILDER
// ---------------------------------------------------------

const drawFacade = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    mode: 'old' | 'modern' | 'brick',
): void => {
    const A: Point = [-width, depth - height];
    const B: Point = [0, depth * 2 - height];
    const C: Point = [width, depth - height];
    const D: Point = [0, -height];

    const leftColor = mode === 'brick'
        ? '#78343c'
        : mode === 'old'
            ? '#17445b'
            : '#164d6a';

    const rightColor = mode === 'brick'
        ? '#51232d'
        : mode === 'old'
            ? '#0c2c40'
            : '#0b344e';

    polygon(
        group,
        [
            A,
            B,
            [B[0], B[1] + height],
            [A[0], A[1] + height],
        ],
        'city-wall city-wall-left',
        leftColor,
    );

    polygon(
        group,
        [
            B,
            C,
            [C[0], C[1] + height],
            [B[0], B[1] + height],
        ],
        'city-wall city-wall-right',
        rightColor,
    );

    const rows = Math.max(
        2,
        Math.floor(height / (mode === 'brick' ? 10 : 12)),
    );

    const columns = mode === 'brick' ? 2 : mode === 'old' ? 4 : 3;

    drawWindowFace(
        group,
        A,
        B,
        height,
        `${seed}-left`,
        columns,
        rows,
        mode,
    );

    drawWindowFace(
        group,
        B,
        C,
        height,
        `${seed}-right`,
        columns,
        rows,
        mode,
    );

    // Roof is drawn last, but only once per complete
    // building segment. Avoid drawing overlapping roofs.
    polygon(
        group,
        [D, C, B, A],
        'city-roof',
        mode === 'brick'
            ? '#a34e50'
            : mode === 'old'
                ? '#285b74'
                : '#3981a0',
        mode === 'modern' ? '#8fc7df' : '#07111d',
        0.75,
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
    drawFacade(
        group,
        width,
        depth,
        height,
        seed,
        'brick',
    );

    const tank = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.25)},${util.toFixed(-height - 2)})`,
        );

    const tankWidth = width * 0.15;
    const tankDepth = depth * 0.15;

    polygon(
        tank,
        [
            [-tankWidth, tankDepth],
            [0, tankDepth * 2],
            [tankWidth, tankDepth],
            [0, 0],
        ],
        'city-water-tank',
        '#805449',
        '#c28b6b',
        0.55,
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
    const levels = 3;

    for (let i = 0; i < levels; i++) {
        const ratio = 1 - i * 0.20;
        const segmentHeight = height / levels;

        const segment = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            segment,
            width * ratio,
            depth * ratio,
            segmentHeight + 0.2,
            `${seed}-${i}`,
            'brick',
        );
    }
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
    const wallHeight = height * 0.78;

    drawFacade(
        group,
        width,
        depth,
        wallHeight,
        seed,
        'brick',
    );

    const roofHeight = height * 0.22;
    const topY = -wallHeight;

    polygon(
        group,
        [
            [-width, depth + topY],
            [0, depth * 2 + topY],
            [0, depth * 2 + topY + roofHeight],
            [-width, depth + topY + roofHeight],
        ],
        'city-mansard',
        '#49232b',
        '#b66b60',
        0.65,
    );

    polygon(
        group,
        [
            [0, depth * 2 + topY],
            [width, depth + topY],
            [width, depth + topY + roofHeight],
            [0, depth * 2 + topY + roofHeight],
        ],
        'city-mansard',
        '#612b34',
        '#9c514b',
        0.65,
    );
};

// ---------------------------------------------------------
// OLD GLASS TYPE 1: REGULAR GRID
// ---------------------------------------------------------

const addGridTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawFacade(
        group,
        width,
        depth,
        height,
        seed,
        'old',
    );
};

// ---------------------------------------------------------
// OLD GLASS TYPE 2: SETBACK TOWER
// ---------------------------------------------------------

const addSetbackTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const levels = 3;

    for (let i = 0; i < levels; i++) {
        const ratio = 1 - i * 0.17;
        const segmentHeight = height / levels;

        const segment = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            segment,
            width * ratio,
            depth * ratio,
            segmentHeight + 0.2,
            `${seed}-${i}`,
            'old',
        );
    }
};

// ---------------------------------------------------------
// OLD GLASS TYPE 3: TWIN TOWERS
// ---------------------------------------------------------

const addTwinTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const towerWidth = width * 0.40;
    const towerDepth = depth * 0.40;

    const left = group.append('g');

    drawFacade(
        left,
        towerWidth,
        towerDepth,
        height,
        `${seed}-left`,
        'old',
    );

    const right = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.95)},${util.toFixed(depth * 0.2)})`,
        );

    drawFacade(
        right,
        towerWidth,
        towerDepth,
        height * 0.82,
        `${seed}-right`,
        'old',
    );

    const bridgeY = -height * 0.48;

    polygon(
        group,
        [
            [-width * 0.35, bridgeY],
            [width * 1.25, depth * 0.2 + bridgeY],
            [width * 1.25, depth * 0.2 + bridgeY + 3],
            [-width * 0.35, bridgeY + 3],
        ],
        'city-skybridge',
        '#376a83',
        '#a8d9ed',
        0.5,
    );
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 1: NEEDLE TOWER
// ---------------------------------------------------------

const addNeedleTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawFacade(
        group,
        width,
        depth,
        height,
        seed,
        'modern',
    );

    // Very small lightning conductor.
    const antennaHeight = Math.min(
        8,
        Math.max(3, height * 0.04),
    );

    line(
        group,
        [0, -height],
        [0, -height - antennaHeight],
        '#b9eaff',
        0.8,
    );

    group.append('circle')
        .attr('cx', 0)
        .attr('cy', -height - antennaHeight)
        .attr('r', 1.1)
        .attr('fill', '#fff0b7');
};

// ---------------------------------------------------------
// MODERN GLASS TYPE 2: TAPERED TOWER
// ---------------------------------------------------------

const addTaperedTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const levels = 4;

    for (let i = 0; i < levels; i++) {
        const ratio = 1 - i * 0.12;
        const segmentHeight = height / levels;

        const segment = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            segment,
            width * ratio,
            depth * ratio,
            segmentHeight + 0.2,
            `${seed}-${i}`,
            'modern',
        );
    }

    line(
        group,
        [0, -height],
        [0, -height - Math.min(6, height * 0.035)],
        '#c9edff',
        0.8,
    );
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
    const baseHeight = height * 0.48;

    drawFacade(
        group,
        width * 0.78,
        depth * 0.78,
        baseHeight,
        `${seed}-base`,
        'modern',
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.18)},${util.toFixed(-baseHeight)})`,
        );

    drawFacade(
        upper,
        width * 0.88,
        depth * 0.88,
        height - baseHeight,
        `${seed}-upper`,
        'modern',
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

    const weekcount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(
        ANGLE * (2 * Math.PI / 360),
    );

    const tileWidth = dx * 0.92;
    const tileDepth = dy * 0.92;

    // Occupy 90% of each plot while leaving a small
    // visible boundary between neighbouring buildings.
    const buildingWidth = tileWidth * 0.90;
    const buildingDepth = tileDepth * 0.90;

    const offsetX = x + dx * 7;
    const offsetY = y + height - (weekcount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    const positions = calendar.map((day) => {
        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        return {
            x: offsetX + (week - dayOfWeek) * dx,
            y: offsetY + (week + dayOfWeek) * dy,
        };
    });

    // Pass 1: all ground tiles.
    calendar.forEach((day, index) => {
        const position = positions[index];

        const tile = city.append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(position.x)},${util.toFixed(position.y)})`,
            );

        drawGroundTile(
            tile,
            tileWidth,
            tileDepth,
        );
    });

    // Pass 2: buildings, in calendar order.
    calendar.forEach((day, index) => {
        if (day.contributionCount <= 0) return;

        const percentage = Math.min(
            100,
            Math.max(
                0,
                day.contributionCount / maximum * 100,
            ),
        );

        const category = categoryFor(percentage);
        const style = styleFor(day.date, category);
        const buildingHeight = heightFor(percentage);
        const position = positions[index];
        const seed = util.toIsoDate(day.date);

        const building = city.append('g')
            .attr(
                'class',
                `city-day city-category-${category} city-style-${style}`,
            )
            .attr(
                'data-contribution-percent',
                util.toFixed(percentage),
            )
            .attr(
                'transform',
                `translate(${util.toFixed(position.x)},${util.toFixed(position.y)})`,
            );

        drawFoundation(
            building,
            buildingWidth,
            buildingDepth,
        );

        // A single structure group keeps all architectural
        // parts attached to the same ground origin.
        const structure = building.append('g')
            .attr('class', 'city-structure');

        renderBuilding(
            structure,
            style,
            buildingWidth,
            buildingDepth,
            buildingHeight,
            seed,
        );

        if (settings.growingAnimation || isForcedAnimation) {
            structure.append('animate')
                .attr('attributeName', 'opacity')
                .attr('from', '0.2')
                .attr('to', '1')
                .attr('dur', '0.8s')
                .attr('fill', 'freeze');
        }
    });
};
