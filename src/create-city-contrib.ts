
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const BUILDING_TYPES = 9;
const LIT_WINDOW_PROBABILITY = 0.85;

type Point = [number, number];

type BuildingCategory =
    | 'low'
    | 'mid'
    | 'high'
    | 'landmark';

type BuildingStyle =
    | 'needle'
    | 'tapered'
    | 'setback'
    | 'grid'
    | 'twin'
    | 'cantilever'
    | 'warehouse'
    | 'stepped'
    | 'mansard';

type Group = d3.Selection<SVGGElement, unknown, any, any>;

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
    strokeWidth = 0.8,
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
        .attr('stroke-width', strokeWidth);
};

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
    return 15 + Math.pow(percentage / 100, 0.85) * 145;
};

const selectBuildingType = (
    index: number,
    date: Date,
): BuildingStyle => {
    const seed = `${util.toIsoDate(date)}-${index}`;

    const offset = Math.floor(
        random(seed) * BUILDING_TYPES,
    );

    const types: BuildingStyle[] = [
        'needle',
        'tapered',
        'setback',
        'grid',
        'twin',
        'cantilever',
        'warehouse',
        'stepped',
        'mansard',
    ];

    return types[(index + offset) % BUILDING_TYPES];
};

const addWindows = (
    group: Group,
    left: Point,
    right: Point,
    height: number,
    rows: number,
    columns: number,
    seed: string,
    style: 'glass' | 'brick',
): void => {
    const dx = right[0] - left[0];
    const dy = right[1] - left[1];

    const rowHeight = height / (rows + 0.4);
    const windowHeight = Math.min(6, rowHeight * 0.55);

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const start =
                0.12 + col * (0.76 / columns);

            const end =
                start + 0.76 / columns * 0.66;

            const vertical =
                rowHeight * (row + 0.55);

            const p1: Point = [
                left[0] + dx * start,
                left[1] + dy * start + vertical,
            ];

            const p2: Point = [
                left[0] + dx * end,
                left[1] + dy * end + vertical,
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

            const color = style === 'brick'
                ? (lit ? '#ffd18a' : '#321a20')
                : (lit ? '#ffe9ad' : '#071b2c');

            polygon(
                group,
                [p1, p2, p3, p4],
                lit
                    ? 'city-window city-window-lit'
                    : 'city-window city-window-dark',
                color,
                '#020914',
                0.4,
            );
        }
    }
};

const addPrism = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
    style: 'glass' | 'brick',
    rowsMultiplier = 1,
): void => {
    const A: Point = [-width, depth];
    const B: Point = [0, depth * 2];
    const C: Point = [width, depth];
    const D: Point = [0, 0];

    const brick = style === 'brick';

    const leftColor = brick ? '#702b32' : '#143c54';
    const rightColor = brick ? '#4b2029' : '#0b293e';
    const roofColor = brick ? '#a34a4d' : '#285d79';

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
        1,
        Math.floor(height / (brick ? 10 : 11) * rowsMultiplier),
    );

    addWindows(
        group,
        A,
        B,
        height,
        rows,
        brick ? 2 : 3,
        `${seed}-left`,
        style,
    );

    addWindows(
        group,
        B,
        C,
        height,
        rows,
        brick ? 2 : 3,
        `${seed}-right`,
        style,
    );

    if (!brick) {
        for (let row = 0; row <= rows; row++) {
            const y = height * row / rows;

            line(
                group,
                [A[0], A[1] + y],
                [B[0], B[1] + y],
                '#020a13',
                1,
            );

            line(
                group,
                [B[0], B[1] + y],
                [C[0], C[1] + y],
                '#020a13',
                1,
            );
        }
    }

    polygon(
        group,
        [D, C, B, A],
        'city-roof',
        roofColor,
    );
};

// ---------------------------------------------------------
// FAMILY 1: LANDMARK GLASS SKYSCRAPERS
// ---------------------------------------------------------

const addNeedleTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(
        group,
        width,
        depth,
        height,
        seed,
        'glass',
        1.2,
    );

    line(
        group,
        [0, 0],
        [0, -height * 0.35],
        '#d9f4ff',
        2,
    );

    line(
        group,
        [-3, -height * 0.28],
        [3, -height * 0.28],
        '#d9f4ff',
        1.5,
    );

    group.append('circle')
        .attr('cx', 0)
        .attr('cy', -height * 0.35)
        .attr('r', 2.5)
        .attr('fill', '#fff2b0');
};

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

        const layer = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / levels)})`,
            );

        const layerHeight = height / levels + 1;

        addPrism(
            layer,
            width * ratio,
            depth * ratio,
            layerHeight,
            `${seed}-${i}`,
            'glass',
        );
    }
};

const addSetbackTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const segments = 4;

    for (let i = 0; i < segments; i++) {
        const ratio = 1 - i * 0.17;

        const segment = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / segments)})`,
            );

        addPrism(
            segment,
            width * ratio,
            depth * ratio,
            height / segments + 1,
            `${seed}-${i}`,
            'glass',
        );
    }
};

// ---------------------------------------------------------
// FAMILY 2: CONTEMPORARY GLASS BUILDINGS
// ---------------------------------------------------------

const addGridTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(group, width, depth, height, seed, 'glass');

    const A: Point = [-width, depth];
    const B: Point = [0, depth * 2];
    const C: Point = [width, depth];

    for (let i = 0; i <= 4; i++) {
        const t = i / 4;

        line(
            group,
            [
                A[0] + (B[0] - A[0]) * t,
                A[1] + (B[1] - A[1]) * t,
            ],
            [
                A[0] + (B[0] - A[0]) * t,
                A[1] + (B[1] - A[1]) * t + height,
            ],
            '#010812',
            1.3,
        );

        line(
            group,
            [
                B[0] + (C[0] - B[0]) * t,
                B[1] + (C[1] - B[1]) * t,
            ],
            [
                B[0] + (C[0] - B[0]) * t,
                B[1] + (C[1] - B[1]) * t + height,
            ],
            '#010812',
            1.3,
        );
    }
};

const addTwinTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(
        group,
        width * 0.55,
        depth * 0.55,
        height,
        `${seed}-left`,
        'glass',
    );

    const second = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.95)},${util.toFixed(depth * 0.3)})`,
        );

    addPrism(
        second,
        width * 0.55,
        depth * 0.55,
        height * 0.82,
        `${seed}-right`,
        'glass',
    );

    polygon(
        group,
        [
            [-width * 0.35, depth * 0.8],
            [width * 1.3, depth * 1.3],
            [width * 1.3, depth * 1.3 + 4],
            [-width * 0.35, depth * 0.8 + 4],
        ],
        'city-connector',
        '#1c4a64',
    );
};

const addCantileverTower = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(
        group,
        width * 0.7,
        depth * 0.7,
        height * 0.45,
        `${seed}-base`,
        'glass',
    );

    const upper = group.append('g')
        .attr(
            'transform',
            `translate(${util.toFixed(width * 0.5)},${util.toFixed(-height * 0.45)})`,
        );

    addPrism(
        upper,
        width * 1.15,
        depth * 1.15,
        height * 0.55,
        `${seed}-upper`,
        'glass',
    );
};

// ---------------------------------------------------------
// FAMILY 3: HISTORIC RED-BRICK BUILDINGS
// ---------------------------------------------------------

const addBrickWarehouse = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(
        group,
        width * 1.15,
        depth * 1.15,
        height * 0.7,
        seed,
        'brick',
        1.1,
    );

    // Industrial rooftop structure.
    const roofUnit = group.append('g')
        .attr('transform', 'translate(0,-3)');

    polygon(
        roofUnit,
        [
            [-width * 0.35, depth * 0.4],
            [0, depth * 0.8],
            [0, depth * 0.8 - 7],
            [-width * 0.35, depth * 0.4 - 7],
        ],
        'city-rooftop',
        '#51232a',
    );
};

const addSteppedBrick = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    const sections = 3;

    for (let i = 0; i < sections; i++) {
        const ratio = 1 - i * 0.22;

        const section = group.append('g')
            .attr(
                'transform',
                `translate(0,${util.toFixed(-height * i / sections)})`,
            );

        addPrism(
            section,
            width * ratio,
            depth * ratio,
            height / sections + 1,
            `${seed}-${i}`,
            'brick',
        );
    }
};

const addMansardBuilding = (
    group: Group,
    width: number,
    depth: number,
    height: number,
    seed: string,
): void => {
    addPrism(
        group,
        width,
        depth,
        height * 0.72,
        seed,
        'brick',
    );

    const roofY = -height * 0.72;

    polygon(
        group,
        [
            [-width, depth],
            [0, depth * 2],
            [0, depth * 2 + height * 0.25],
            [-width, depth + height * 0.25],
        ],
        'city-mansard',
        '#43212b',
    );

    polygon(
        group,
        [
            [0, depth * 2],
            [width, depth],
            [width, depth + height * 0.25],
            [0, depth * 2 + height * 0.25],
        ],
        'city-mansard',
        '#5a2630',
    );

    line(
        group,
        [0, roofY],
        [0, roofY - 3],
        '#d28c69',
        1,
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

        case 'tapered':
            addTaperedTower(group, width, depth, height, seed);
            break;

        case 'setback':
            addSetbackTower(group, width, depth, height, seed);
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
            addMansardBuilding(group, width, depth, height, seed);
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

    // Find the highest daily contribution count.
    const maximum = Math.max(
        0,
        ...calendar.map((day) => day.contributionCount),
    );

    if (maximum === 0) return;

    const firstDate = calendar[0].date;

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekcount = Math.ceil(
        (calendar.length + firstDate.getUTCDay()) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(
        ANGLE * ((2 * Math.PI) / 360),
    );

    const offsetX = x + dx * 7;
    const offsetY = y + height - (weekcount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    calendar.forEach((day, index) => {
        const percentage = Math.max(
            0,
            Math.min(
                100,
                (day.contributionCount / maximum) * 100,
            ),
        );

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

        const category = getCategory(percentage);

        const seed = util.toIsoDate(day.date);

        const building = city.append('g')
            .attr('class', `city-day city-category-${category}`)
            .attr(
                'data-contribution-percent',
                util.toFixed(percentage),
            );

        // Position each structure in the existing isometric grid.
        const buildingHeight = getBuildingHeight(percentage);

        const buildingWidth = dx * (
            category === 'landmark' ? 1.05 : 0.9
        );

        const buildingDepth = dy * 0.9;

        building.attr(
            'transform',
            `translate(
                ${util.toFixed(baseX)}
                ${util.toFixed(baseY - buildingHeight)}
            )`,
        );

        if (day.contributionCount === 0) {
            polygon(
                building,
                [
                    [0, 0],
                    [buildingWidth, buildingDepth],
                    [0, buildingDepth * 2],
                    [-buildingWidth, buildingDepth],
                ],
                'city-empty-lot',
                '#101c2a',
                '#344253',
                0.5,
            );

            return;
        }

        const style = selectBuildingType(index, day.date);

        building.classed(`city-style-${style}`, true);

        if (settings.growingAnimation || isForcedAnimation) {
            building.append('animateTransform')
                .attr('attributeName', 'transform')
                .attr('type', 'translate')
                .attr(
                    'values',
                    `${util.toFixed(baseX)} ${util.toFixed(baseY - 3)};` +
                    `${util.toFixed(baseX)} ${util.toFixed(baseY - buildingHeight)}`,
                )
                .attr('dur', '3s')
                .attr('repeatCount', '1')
                .attr('fill', 'freeze');
        }

        renderBuilding(
            building,
            style,
            buildingWidth,
            buildingDepth,
            buildingHeight,
            seed,
        );
    });
};
