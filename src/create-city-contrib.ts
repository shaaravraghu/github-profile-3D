
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIT_WINDOW_PROBABILITY = 0.85;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;

type BuildingStyle =
    | 'needle'
    | 'art-deco'
    | 'tapered'
    | 'grid'
    | 'twin'
    | 'cantilever'
    | 'warehouse'
    | 'stepped'
    | 'mansard';

type BuildingCategory =
    | 'low'
    | 'mid'
    | 'high'
    | 'landmark';

const STYLES: BuildingStyle[] = [
    'needle',
    'art-deco',
    'tapered',
    'grid',
    'twin',
    'cantilever',
    'warehouse',
    'stepped',
    'mansard',
];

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
    stroke = '#020914',
    strokeWidth = 0.7,
): void => {
    group.append('polygon')
        .attr(
            'points',
            points
                .map(([px, py]) =>
                    `${util.toFixed(px)},${util.toFixed(py)}`,
                )
                .join(' '),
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

// ---------------------------------------------------------
// CONTRIBUTION CLASSIFICATION
// ---------------------------------------------------------

const getCategory = (
    percentage: number,
): BuildingCategory => {
    if (percentage <= 25) return 'low';
    if (percentage <= 50) return 'mid';
    if (percentage <= 75) return 'high';
    return 'landmark';
};

const getBuildingHeight = (
    percentage: number,
): number => {
    return 12 + Math.pow(percentage / 100, 0.85) * 145;
};

// ---------------------------------------------------------
// GROUND AND FOUNDATION
// ---------------------------------------------------------

const drawGroundTile = (
    group: Group,
    width: number,
    depth: number,
    seed: string,
): void => {
    const variation = random(seed);

    const groundColor = variation > 0.92
        ? '#1a2a3b'
        : '#101c2b';

    polygon(
        group,
        [
            [0, 0],
            [width, depth],
            [0, depth * 2],
            [-width, depth],
        ],
        'city-ground-tile',
        groundColor,
        '#526171',
        0.65,
    );

    drawLine(
        group,
        [-width * 0.8, depth],
        [0, depth * 1.8],
        '#657484',
        0.35,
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
        '#263545',
        '#9baab8',
        0.65,
    );
};

// ---------------------------------------------------------
// WINDOWS
// ---------------------------------------------------------

const drawWindows = (
    group: Group,
    topLeft: Point,
    topRight: Point,
    height: number,
    rows: number,
    columns: number,
    seed: string,
    brick = false,
): void => {
    const dx = topRight[0] - topLeft[0];
    const dy = topRight[1] - topLeft[1];

    const rowHeight = height / (rows + 0.35);
    const windowHeight = Math.min(6, rowHeight * 0.52);

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const start =
                0.12 + col * (0.76 / columns);

            const end =
                start + (0.76 / columns) * 0.65;

            const vertical = rowHeight * (row + 0.55);

            const p1: Point = [
                topLeft[0] + dx * start,
                topLeft[1] + dy * start + vertical,
            ];

            const p2: Point = [
                topLeft[0] + dx * end,
                topLeft[1] + dy * end + vertical,
            ];

            const p3: Point = [
                p2[0],
                p2[1] + windowHeight,
            ];

            const p4: Point = [
                p1[0],
                p1[1] + windowHeight,
            ];

            const lit =
                random(`${seed}-${row}-${col}`) <
                LIT_WINDOW_PROBABILITY;

            const fill = brick
                ? (lit ? '#ffd18b' : '#351b20')
                : (lit ? '#ffe8ad' : '#071a2c');

            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                fill,
                '#020914',
                0.35,
            );
        }
    }
};

// ---------------------------------------------------------
// GLASS FAÇADE
// ---------------------------------------------------------

const drawGlassFacade = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    columns = 3,
): void => {
    const A: Point = [-width, depth - height];
    const B: Point = [0, depth * 2 - height];
    const C: Point = [width, depth - height];
    const D: Point = [0, -height];

    polygon(
        group,
        [
            A,
            B,
            [B[0], B[1] + height],
            [A[0], A[1] + height],
        ],
        'city-wall city-wall-left',
        '#17435b',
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
        '#0b2c42',
    );

    const rows = Math.max(2, Math.floor(height / 10));

    drawWindows(
        group,
        A,
        B,
        height,
        rows,
        columns,
        `${seed}-left`,
    );

    drawWindows(
        group,
        B,
        C,
        height,
        rows,
        columns,
        `${seed}-right`,
    );

    // Vertical structural columns.
    for (let i = 0; i <= columns; i++) {
        const t = i / columns;

        drawLine(
            group,
            [
                A[0] + (B[0] - A[0]) * t,
                A[1] + (B[1] - A[1]) * t,
            ],
            [
                A[0] + (B[0] - A[0]) * t,
                A[1] + (B[1] - A[1]) * t + height,
            ],
            '#020b14',
            1.05,
        );

        drawLine(
            group,
            [
                B[0] + (C[0] - B[0]) * t,
                B[1] + (C[1] - B[1]) * t,
            ],
            [
                B[0] + (C[0] - B[0]) * t,
                B[1] + (C[1] - B[1]) * t + height,
            ],
            '#020b14',
            1.05,
        );
    }

    // Horizontal floor bands.
    for (let row = 0; row <= rows; row++) {
        const yy = height * row / rows;

        drawLine(
            group,
            [A[0], A[1] + yy],
            [B[0], B[1] + yy],
            '#020b14',
            1.05,
        );

        drawLine(
            group,
            [B[0], B[1] + yy],
            [C[0], C[1] + yy],
            '#020b14',
            1.05,
        );
    }

    polygon(
        group,
        [D, C, B, A],
        'city-roof city-glass-roof',
        '#34708c',
        '#a2d5e8',
        0.8,
    );
};

// ---------------------------------------------------------
// BRICK FAÇADE
// ---------------------------------------------------------

const drawBrickFacade = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const A: Point = [-width, depth - height];
    const B: Point = [0, depth * 2 - height];
    const C: Point = [width, depth - height];
    const D: Point = [0, -height];

    polygon(
        group,
        [
            A,
            B,
            [B[0], B[1] + height],
            [A[0], A[1] + height],
        ],
        'city-wall city-brick-left',
        '#79333a',
    );

    polygon(
        group,
        [
            B,
            C,
            [C[0], C[1] + height],
            [B[0], B[1] + height],
        ],
        'city-wall city-brick-right',
        '#54232d',
    );

    const rows = Math.max(2, Math.floor(height / 11));

    drawWindows(
        group,
        A,
        B,
        height,
        rows,
        2,
        `${seed}-brick-left`,
        true,
    );

    drawWindows(
        group,
        B,
        C,
        height,
        rows,
        2,
        `${seed}-brick-right`,
        true,
    );

    // Decorative masonry courses.
    for (let row = 0; row <= rows; row++) {
        const yy = height * row / rows;

        drawLine(
            group,
            [A[0], A[1] + yy],
            [B[0], B[1] + yy],
            '#a85a58',
            0.45,
        );

        drawLine(
            group,
            [B[0], B[1] + yy],
            [C[0], C[1] + yy],
            '#77323a',
            0.45,
        );
    }

    polygon(
        group,
        [D, C, B, A],
        'city-roof city-brick-roof',
        '#a24c4e',
    );

    drawLine(group, A, B, '#c16d60', 1.5);
    drawLine(group, B, C, '#894044', 1.5);
};

// ---------------------------------------------------------
// LANDMARK 1: NEEDLE TOWER
// ---------------------------------------------------------

const addNeedleTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawGlassFacade(
        group,
        width,
        depth,
        height,
        seed,
        3,
    );

    // Compact lightning conductor.
    const conductorHeight = Math.max(
        4,
        Math.min(11, height * 0.065),
    );

    drawLine(
        group,
        [0, -height],
        [0, -height - conductorHeight],
        '#d7f2ff',
        1.1,
    );

    drawLine(
        group,
        [-2.5, -height - conductorHeight * 0.72],
        [2.5, -height - conductorHeight * 0.72],
        '#d7f2ff',
        0.8,
    );

    group.append('circle')
        .attr('cx', 0)
        .attr('cy', -height - conductorHeight)
        .attr('r', 1.5)
        .attr('fill', '#fff1b5');
};

// ---------------------------------------------------------
// LANDMARK 2: ART DECO TOWER
// ---------------------------------------------------------

const addArtDecoTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 4;

    for (let i = 0; i < sections; i++) {
        const ratio = 1 - i * 0.16;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / sections)})`,
            );

        drawGlassFacade(
            section,
            width * ratio,
            depth * ratio,
            height / sections + 1,
            `${seed}-${i}`,
            3,
        );
    }

    polygon(
        group,
        [
            [-width * 0.55, -height],
            [0, -height - 12],
            [width * 0.55, -height],
            [0, -height + 4],
        ],
        'city-art-deco-crown',
        '#b28a4b',
        '#e9c57a',
        1,
    );

    const crownAntenna = Math.min(8, height * 0.045);

    drawLine(
        group,
        [0, -height - 12],
        [0, -height - 12 - crownAntenna],
        '#e8cf92',
        1,
    );
};

// ---------------------------------------------------------
// LANDMARK 3: TAPERED TOWER
// ---------------------------------------------------------

const addTaperedTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const levels = 5;

    for (let i = 0; i < levels; i++) {
        const ratio = 1 - i * 0.105;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / levels)})`,
            );

        drawGlassFacade(
            section,
            width * ratio,
            depth * ratio,
            height / levels + 1,
            `${seed}-${i}`,
            3,
        );
    }

    drawLine(
        group,
        [0, -height],
        [0, -height - Math.min(8, height * 0.05)],
        '#d9f4ff',
        1,
    );
};

// ---------------------------------------------------------
// MODERN 1: GRID TOWER
// ---------------------------------------------------------

const addGridTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawGlassFacade(
        group,
        width,
        depth,
        height,
        seed,
        4,
    );
};

// ---------------------------------------------------------
// MODERN 2: TWIN TOWER
// ---------------------------------------------------------

const addTwinTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const left = group.append('g');

    drawGlassFacade(
        left,
        width * 0.42,
        depth * 0.42,
        height,
        `${seed}-left`,
        3,
    );

    const right = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.72)},${util.toFixed(depth * 0.2)})`,
        );

    drawGlassFacade(
        right,
        width * 0.42,
        depth * 0.42,
        height * 0.83,
        `${seed}-right`,
        3,
    );

    // Small skybridge.
    polygon(
        group,
        [
            [-width * 0.2, -height * 0.52],
            [width * 1.05, depth * 0.2 - height * 0.52],
            [width * 1.05, depth * 0.2 - height * 0.52 + 3],
            [-width * 0.2, -height * 0.52 + 3],
        ],
        'city-skybridge',
        '#52809a',
        '#b3d8e8',
        0.6,
    );
};

// ---------------------------------------------------------
// MODERN 3: CANTILEVER TOWER
// ---------------------------------------------------------

const addCantileverTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawGlassFacade(
        group,
        width * 0.7,
        depth * 0.7,
        height * 0.48,
        `${seed}-base`,
        3,
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.25)},${util.toFixed(-height * 0.48)})`,
        );

    drawGlassFacade(
        upper,
        width * 0.75,
        depth * 0.75,
        height * 0.52,
        `${seed}-upper`,
        3,
    );
};

// ---------------------------------------------------------
// HISTORIC 1: BRICK WAREHOUSE
// ---------------------------------------------------------

const addBrickWarehouse = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawBrickFacade(
        group,
        width,
        depth,
        height * 0.72,
        seed,
    );

    // Compact rooftop water tank.
    const tank = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.2)},${util.toFixed(-height * 0.72 - 3)})`,
        );

    const tankWidth = width * 0.16;
    const tankDepth = depth * 0.16;
    const tankHeight = Math.min(5, height * 0.035);

    polygon(
        tank,
        [
            [-tankWidth, tankDepth],
            [0, tankDepth * 2],
            [tankWidth, tankDepth],
            [0, 0],
        ],
        'city-water-tank',
        '#8a5545',
        '#d29b77',
        0.8,
    );

    drawLine(
        tank,
        [0, 0],
        [0, -tankHeight],
        '#b88969',
        1,
    );
};

// ---------------------------------------------------------
// HISTORIC 2: STEPPED BRICK BUILDING
// ---------------------------------------------------------

const addSteppedBrick = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 3;

    for (let i = 0; i < sections; i++) {
        const ratio = 1 - i * 0.18;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / sections)})`,
            );

        drawBrickFacade(
            section,
            width * ratio,
            depth * ratio,
            height / sections + 1,
            `${seed}-${i}`,
        );
    }
};

// ---------------------------------------------------------
// HISTORIC 3: MANSARD BUILDING
// ---------------------------------------------------------

const addMansard = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawBrickFacade(
        group,
        width,
        depth,
        height * 0.72,
        seed,
    );

    const roofHeight = height * 0.25;

    polygon(
        group,
        [
            [-width, depth - height * 0.72],
            [0, depth * 2 - height * 0.72],
            [0, depth * 2 - height * 0.72 + roofHeight],
            [-width, depth - height * 0.72 + roofHeight],
        ],
        'city-mansard',
        '#47222a',
        '#b76c5e',
        0.8,
    );

    polygon(
        group,
        [
            [0, depth * 2 - height * 0.72],
            [width, depth - height * 0.72],
            [width, depth - height * 0.72 + roofHeight],
            [0, depth * 2 - height * 0.72 + roofHeight],
        ],
        'city-mansard',
        '#622b32',
        '#9c514b',
        0.8,
    );
};

// ---------------------------------------------------------
// BUILDING DISPATCHER
// ---------------------------------------------------------

const renderBuilding = (
    group: Group,
    style: BuildingStyle,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    switch (style) {
        case 'needle':
            addNeedleTower(group, width, depth, height, seed);
            break;

        case 'art-deco':
            addArtDecoTower(group, width, depth, height, seed);
            break;

        case 'tapered':
            addTaperedTower(group, width, depth, height, seed);
            break;

        case 'grid':
            addGridTower(group, width, depth, height, seed);
            break;

        case 'twin':
            addTwinTower(group, width, depth, height, seed);
            break;

        case 'cantilever':
            addCantileverTower(group, width, depth, height, seed);
            break;

        case 'warehouse':
            addBrickWarehouse(group, width, depth, height, seed);
            break;

        case 'stepped':
            addSteppedBrick(group, width, depth, height, seed);
            break;

        case 'mansard':
            addMansard(group, width, depth, height, seed);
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

    const firstDate = calendar[0].date;

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekcount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;

    const dy =
        dx * Math.tan(
            ANGLE * ((2 * Math.PI) / 360),
        );

    // Ground tile dimensions.
    const tileWidth = dx * 0.92;
    const tileDepth = dy * 0.92;

    // Buildings now occupy most of their ground plots.
    const buildingWidth = tileWidth * 0.82;
    const buildingDepth = tileDepth * 0.82;

    const offsetX = x + dx * 7;

    const offsetY =
        y + height - (weekcount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    // Draw every ground tile first.
    calendar.forEach((day) => {
        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const baseX =
            offsetX + (week - dayOfWeek) * dx;

        const baseY =
            offsetY + (week + dayOfWeek) * dy;

        const tile = city.append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(baseX)},${util.toFixed(baseY)})`,
            );

        drawGroundTile(
            tile,
            tileWidth,
            tileDepth,
            util.toIsoDate(day.date),
        );
    });

    // Then render the buildings, anchored at ground level.
    calendar.forEach((day, index) => {
        if (day.contributionCount <= 0 || maximum <= 0) {
            return;
        }

        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        const baseX =
            offsetX + (week - dayOfWeek) * dx;

        const baseY =
            offsetY + (week + dayOfWeek) * dy;

        const percentage = Math.max(
            0,
            Math.min(
                100,
                day.contributionCount / maximum * 100,
            ),
        );

        const category = getCategory(percentage);

        const buildingHeight =
            getBuildingHeight(percentage);

        const seed = util.toIsoDate(day.date);

        const styleIndex = Math.floor(
            random(`${seed}-architecture`) * STYLES.length,
        );

        const style = STYLES[styleIndex];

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
                `translate(${util.toFixed(baseX)},${util.toFixed(baseY)})`,
            );

        // Foundation and building share the same ground origin.
        drawFoundation(
            building,
            buildingWidth,
            buildingDepth,
        );

        const structure = building.append('g');

        renderBuilding(
            structure,
            style,
            buildingWidth,
            buildingDepth,
            buildingHeight,
            seed,
        );

        if (settings.growingAnimation || isForcedAnimation) {
            structure.append('animateTransform')
                .attr('attributeName', 'transform')
                .attr('type', 'translate')
                .attr('values', '0 0; 0 0')
                .attr('dur', '3s')
                .attr('repeatCount', '1')
                .attr('fill', 'freeze');
        }
    });
};
