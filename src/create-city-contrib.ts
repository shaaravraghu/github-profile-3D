
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const LIT_RATIO = 0.85;

type Point = [number, number];
type Group = d3.Selection<SVGGElement, unknown, any, any>;

type Category = 'brick' | 'classic-glass' | 'modern-glass';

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

const STYLES: Record<Category, Style[]> = {
    brick: ['warehouse', 'stepped', 'mansard'],
    'classic-glass': ['grid', 'setback', 'twin'],
    'modern-glass': ['needle', 'tapered', 'cantilever'],
};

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
// PERCENTILE CLASSIFICATION
// ---------------------------------------------------------

const categoryFromPercentile = (percentile: number): Category => {
    if (percentile < 20) return 'brick';
    if (percentile < 70) return 'classic-glass';
    return 'modern-glass';
};

const styleFromDate = (
    date: Date,
    category: Category,
): Style => {
    const choices = STYLES[category];
    const index = Math.floor(
        random(`${util.toIsoDate(date)}-style`) * choices.length,
    );

    return choices[index];
};

const buildingHeight = (
    count: number,
    maximum: number,
): number => {
    if (maximum <= 0 || count <= 0) return 0;

    const ratio = Math.log1p(count) / Math.log1p(maximum);
    return 15 + Math.pow(ratio, 0.9) * 132;
};

// ---------------------------------------------------------
// GROUND PLOT
// ---------------------------------------------------------

const drawGround = (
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
        'city-ground-tile',
        '#101d2b',
        '#53697d',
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
        '#203346',
        '#8da3b4',
        0.65,
    );
};

// ---------------------------------------------------------
// WINDOW GRID
// ---------------------------------------------------------

const drawWindows = (
    group: Group,
    a: Point,
    b: Point,
    height: number,
    rows: number,
    columns: number,
    seed: string,
    mode: Category,
): void => {
    const rowHeight = height / rows;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const cell = 1 / columns;

            // Modern glass: 95% pane occupancy.
            // Classic glass: slightly smaller panes for framing.
            const horizontalMargin =
                mode === 'modern-glass' ? 0.025 : 0.075;

            const verticalMargin =
                mode === 'modern-glass' ? 0.035 : 0.10;

            const start = col * cell + cell * horizontalMargin;
            const end = (col + 1) * cell - cell * horizontalMargin;

            const y1 = row * rowHeight +
                rowHeight * verticalMargin;

            const y2 = (row + 1) * rowHeight -
                rowHeight * verticalMargin;

            const p1 = interpolate(a, b, start, y1);
            const p2 = interpolate(a, b, end, y1);
            const p3 = interpolate(a, b, end, y2);
            const p4 = interpolate(a, b, start, y2);

            const lit = random(
                `${seed}-${row}-${col}`,
            ) < LIT_RATIO;

            let fill = '#071b2c';
            
            if (mode === 'brick') {
                fill = lit ? '#ffd28c' : '#351b22';
            } else if (mode === 'classic-glass') {
                fill = lit ? '#ffe5a8' : '#102c40';
            } else {
                fill = lit ? '#fff0c4' : '#09263b';
            }
            
            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                fill,
                mode === 'modern-glass' ? '#3d718b' : '#020a13',
                mode === 'modern-glass' ? 0.3 : 0.4,
            );
        }
    }

    // Thin structural framing on classic glass buildings.
    if (mode === 'classic-glass') {
        for (let col = 0; col <= columns; col++) {
            const t = col / columns;
            const top = interpolate(a, b, t, 0);

            line(
                group,
                top,
                [top[0], top[1] + height],
                '#020a13',
                0.65,
            );
        }

        for (let row = 0; row <= rows; row++) {
            const y = row * rowHeight;

            line(
                group,
                [a[0], a[1] + y],
                [b[0], b[1] + y],
                '#020a13',
                0.65,
            );
        }
    }

    // Fine cyan reflection lines on modern glass.
    if (mode === 'modern-glass') {
        for (let col = 0; col < columns; col++) {
            const t = (col + 0.12) / columns;
            const top = interpolate(a, b, t, 0);

            line(
                group,
                top,
                [top[0], top[1] + height],
                '#75b9d4',
                0.35,
            );
        }
    }
};

// ---------------------------------------------------------
// COMPLETE FAÇADE
// ---------------------------------------------------------

const drawFacade = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    category: Category,
    columns = 3,
): void => {
    const A: Point = [-width, depth - height];
    const B: Point = [0, depth * 2 - height];
    const C: Point = [width, depth - height];
    const D: Point = [0, -height];

    const leftColor = category === 'brick'
        ? '#79353c'
        : category === 'classic-glass'
            ? '#17445b'
            : '#164d6b';

    const rightColor = category === 'brick'
        ? '#51232d'
        : category === 'classic-glass'
            ? '#0b2b40'
            : '#0a344f';

    polygon(
        group,
        [
            A,
            B,
            [B[0], B[1] + height],
            [A[0], A[1] + height],
        ],
        category === 'brick'
            ? 'city-wall city-brick-left'
            : 'city-wall city-glass-left',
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
        category === 'brick'
            ? 'city-wall city-brick-right'
            : 'city-wall city-glass-right',
        rightColor,
    );

    const rows = Math.max(
        2,
        Math.floor(height / (category === 'brick' ? 10 : 12)),
    );

    const actualColumns = category === 'brick' ? 2 : columns;

    drawWindows(
        group, A, B, height, rows,
        actualColumns, `${seed}-left`, category,
    );

    drawWindows(
        group, B, C, height, rows,
        actualColumns, `${seed}-right`, category,
    );

    // Brick masonry courses.
    if (category === 'brick') {
        for (let row = 1; row < rows; row++) {
            const y = row * height / rows;

            line(
                group,
                [A[0], A[1] + y],
                [B[0], B[1] + y],
                '#a75b58',
                0.45,
            );

            line(
                group,
                [B[0], B[1] + y],
                [C[0], C[1] + y],
                '#793b40',
                0.45,
            );
        }
    }

    // Roof plane.
    polygon(
        group,
        [D, C, B, A],
        'city-roof',
        category === 'brick'
            ? '#a44f50'
            : category === 'classic-glass'
                ? '#285b73'
                : '#3985a5',
        category === 'modern-glass' ? '#a2d6eb' : '#07111d',
        0.8,
    );
};

// ---------------------------------------------------------
// BRICK ARCHITECTURE
// ---------------------------------------------------------

const addWarehouse = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawFacade(group, width, depth, height, seed, 'brick', 2);

    // Small rooftop water tank.
    const tank = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.22)},${util.toFixed(-height - 2)})`,
        );

    const w = width * 0.15;
    const d = depth * 0.15;

    polygon(
        tank,
        [[-w, d], [0, d * 2], [w, d], [0, 0]],
        'city-water-tank',
        '#765047',
        '#bd8970',
        0.6,
    );

    line(tank, [0, 0], [0, -Math.min(4, height * 0.04)], '#bd8970', 0.7);
};

const addStepped = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 3;

    for (let i = 0; i < sections; i++) {
        const segmentHeight = height / sections;
        const ratio = 1 - i * 0.17;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            section,
            width * ratio,
            depth * ratio,
            segmentHeight,
            `${seed}-${i}`,
            'brick',
            2,
        );
    }
};

const addMansard = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const wallHeight = height * 0.78;

    drawFacade(
        group, width, depth, wallHeight, seed, 'brick', 2,
    );

    const roofHeight = height * 0.22;
    const y = -wallHeight;

    polygon(
        group,
        [
            [-width, depth + y],
            [0, depth * 2 + y],
            [0, depth * 2 + y + roofHeight],
            [-width, depth + y + roofHeight],
        ],
        'city-mansard-left',
        '#49242b',
        '#b46b60',
    );

    polygon(
        group,
        [
            [0, depth * 2 + y],
            [width, depth + y],
            [width, depth + y + roofHeight],
            [0, depth * 2 + y + roofHeight],
        ],
        'city-mansard-right',
        '#612d34',
        '#9b514c',
    );
};

// ---------------------------------------------------------
// CLASSIC GLASS ARCHITECTURE
// ---------------------------------------------------------

const addGrid = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawFacade(group, width, depth, height, seed, 'classic-glass', 4);
};

const addSetback = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 3;

    for (let i = 0; i < sections; i++) {
        const segmentHeight = height / sections;
        const ratio = 1 - i * 0.15;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            section,
            width * ratio,
            depth * ratio,
            segmentHeight,
            `${seed}-${i}`,
            'classic-glass',
            4,
        );
    }
};

const addTwin = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const towerWidth = width * 0.37;
    const towerDepth = depth * 0.37;

    drawFacade(
        group,
        towerWidth,
        towerDepth,
        height,
        `${seed}-a`,
        'classic-glass',
        3,
    );

    const second = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.98)},${util.toFixed(depth * 0.2)})`,
        );

    drawFacade(
        second,
        towerWidth,
        towerDepth,
        height * 0.82,
        `${seed}-b`,
        'classic-glass',
        3,
    );

    // Restrained connecting skybridge.
    line(
        group,
        [towerWidth * 0.2, -height * 0.48],
        [width * 0.98 - towerWidth * 0.2, depth * 0.2 - height * 0.48],
        '#8bc3d9',
        1.2,
    );
};

// ---------------------------------------------------------
// MODERN GLASS ARCHITECTURE
// ---------------------------------------------------------

const addNeedle = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    drawFacade(group, width, depth, height, seed, 'modern-glass', 3);

    const antenna = Math.min(8, Math.max(3, height * 0.04));

    line(
        group,
        [0, -height],
        [0, -height - antenna],
        '#c8efff',
        0.8,
    );

    group.append('circle')
        .attr('cx', 0)
        .attr('cy', -height - antenna)
        .attr('r', 1.1)
        .attr('fill', '#fff0bd');
};

const addTapered = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 4;

    for (let i = 0; i < sections; i++) {
        const segmentHeight = height / sections;
        const ratio = 1 - i * 0.105;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-i * segmentHeight)})`,
            );

        drawFacade(
            section,
            width * ratio,
            depth * ratio,
            segmentHeight,
            `${seed}-${i}`,
            'modern-glass',
            3,
        );
    }

    line(
        group,
        [0, -height],
        [0, -height - Math.min(6, height * 0.035)],
        '#c8efff',
        0.8,
    );
};

const addCantilever = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const lowerHeight = height * 0.52;

    drawFacade(
        group,
        width * 0.78,
        depth * 0.78,
        lowerHeight,
        `${seed}-lower`,
        'modern-glass',
        3,
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.16)},${util.toFixed(-lowerHeight)})`,
        );

    drawFacade(
        upper,
        width * 0.84,
        depth * 0.84,
        height - lowerHeight,
        `${seed}-upper`,
        'modern-glass',
        3,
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

    const sortedCounts = calendar
        .map((day) => day.contributionCount)
        .filter((count) => count > 0)
        .sort((a, b) => a - b);

    const percentileRank = (count: number): number => {
        let belowOrEqual = 0;

        for (const value of sortedCounts) {
            if (value <= count) belowOrEqual++;
            else break;
        }

        return belowOrEqual / sortedCounts.length * 100;
    };

    const firstDate = calendar[0].date;

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekCount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(ANGLE * Math.PI / 180);

    const tileWidth = dx * 0.92;
    const tileDepth = dy * 0.92;

    // Leave a small but visible gap between plots.
    const buildingWidth = tileWidth * 0.80;
    const buildingDepth = tileDepth * 0.80;

    const offsetX = x + dx * 7;
    const offsetY = y + height - (weekCount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    const positioned = calendar.map((day) => {
        const week = Math.floor(
            (
                toEpochDays(day.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = day.date.getUTCDay();

        return {
            day,
            x: offsetX + (week - dayOfWeek) * dx,
            y: offsetY + (week + dayOfWeek) * dy,
        };
    });

    // Ground first: every building sits on an existing plot.
    positioned.forEach(({ x: px, y: py }) => {
        const tile = city.append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(px)},${util.toFixed(py)})`,
            );

        drawGround(tile, tileWidth, tileDepth);
    });

    // Sort by projected ground depth. Farther plots are drawn
    // first, so nearer buildings naturally appear in front.
    const buildingDays = positioned
        .filter(({ day }) => day.contributionCount > 0)
        .sort((a, b) => a.y - b.y || a.x - b.x);

    buildingDays.forEach(({ day, x: px, y: py }) => {
        const percentile = percentileRank(day.contributionCount);
        const category = categoryFromPercentile(percentile);
        const style = styleFromDate(day.date, category);

        const h = buildingHeight(
            day.contributionCount,
            maximum,
        );

        const seed = util.toIsoDate(day.date);

        const building = city.append('g')
            .attr(
                'class',
                `city-day city-category-${category} city-style-${style}`,
            )
            .attr(
                'data-contribution-percentile',
                util.toFixed(percentile),
            )
            .attr(
                'transform',
                `translate(${util.toFixed(px)},${util.toFixed(py)})`,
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
            style,
            buildingWidth,
            buildingDepth,
            h,
            seed,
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
