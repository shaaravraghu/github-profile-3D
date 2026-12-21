
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;
const TOWER_INDEX_RATIO = 0.48;
const GLASS_DISTRICT_RATIO = 0.25;
const LIT_WINDOW_PROBABILITY = 0.85;

type Point = [number, number];

type BuildingStyle = 'glass' | 'brick' | 'tower';

const toEpochDays = (date: Date): number =>
    Math.floor(date.getTime() / (24 * 60 * 60 * 1000));

// Stable pseudo-random value between 0 and 1.
// The same date and window always produce the same result.
const seededRandom = (seed: string): number => {
    let hash = 2166136261;

    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0) / 4294967295;
};

const polygon = (
    group: d3.Selection<SVGGElement, unknown, any, any>,
    points: Point[],
    className: string,
    fill: string,
    stroke = 'rgba(5, 12, 24, 0.7)',
    strokeWidth = 0.6,
): void => {
    group.append('polygon')
        .attr(
            'points',
            points
                .map(([x, y]) =>
                    `${util.toFixed(x)},${util.toFixed(y)}`,
                )
                .join(' '),
        )
        .attr('class', className)
        .attr('fill', fill)
        .attr('stroke', stroke)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-linejoin', 'round');
};

const addWindows = (
    group: d3.Selection<SVGGElement, unknown, any, any>,
    left: Point,
    right: Point,
    height: number,
    rows: number,
    windowSeed: string,
    style: BuildingStyle,
): void => {
    const columns = style === 'tower' ? 3 : 2;

    const dx = right[0] - left[0];
    const dy = right[1] - left[1];

    const rowHeight = height / (rows + 0.4);
    const windowHeight = Math.min(
        style === 'tower' ? 7 : 5,
        rowHeight * 0.52,
    );

    const windowWidth = 0.76 / columns;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const start =
                0.12 + col * (0.76 / columns);

            const end = start + windowWidth;

            const vertical = rowHeight * (row + 0.55);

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
                seededRandom(
                    `${windowSeed}-${row}-${col}`,
                ) < LIT_WINDOW_PROBABILITY;

            let windowColor: string;

            if (style === 'brick') {
                windowColor = lit
                    ? '#ffd58a'
                    : '#351b20';
            } else {
                windowColor = lit
                    ? '#ffe6a1'
                    : '#071a2c';
            }

            polygon(
                group,
                [p1, p2, p3, p4],
                lit ? 'city-window city-window-lit' : 'city-window city-window-dark',
                windowColor,
                style === 'brick'
                    ? '#24151a'
                    : '#020a13',
                style === 'glass' ? 0.8 : 0.45,
            );
        }
    }
};

const addBuilding = (
    group: d3.Selection<SVGGElement, unknown, any, any>,
    width: number,
    depth: number,
    height: number,
    style: BuildingStyle,
    seed: string,
): void => {
    const isBrick = style === 'brick';

    const roofColor = isBrick
        ? '#762d32'
        : '#183b52';

    const wallLeft = isBrick
        ? '#67262d'
        : '#12364e';

    const wallRight = isBrick
        ? '#491c25'
        : '#092538';

    const A: Point = [-width, depth];
    const B: Point = [0, depth * 2];
    const C: Point = [width, depth];
    const D: Point = [0, 0];

    // Left façade.
    polygon(
        group,
        [
            A,
            B,
            [B[0], B[1] + height],
            [A[0], A[1] + height],
        ],
        'city-wall city-wall-left',
        wallLeft,
        '#020914',
        0.9,
    );

    // Right façade.
    polygon(
        group,
        [
            B,
            C,
            [C[0], C[1] + height],
            [B[0], B[1] + height],
        ],
        'city-wall city-wall-right',
        wallRight,
        '#020914',
        0.9,
    );

    const rows = Math.max(
        2,
        Math.min(
            18,
            Math.floor(height / (style === 'tower' ? 12 : 10)),
        ),
    );

    // Windows on both façades.
    addWindows(
        group,
        A,
        B,
        height,
        rows,
        `${seed}-left`,
        style,
    );

    addWindows(
        group,
        B,
        C,
        height,
        rows,
        `${seed}-right`,
        style,
    );

    // Modern glass buildings: pronounced floor bands.
    if (!isBrick) {
        for (let row = 0; row <= rows; row++) {
            const floorY =
                height * (row / rows);

            group.append('line')
                .attr('x1', A[0])
                .attr('y1', A[1] + floorY)
                .attr('x2', B[0])
                .attr('y2', B[1] + floorY)
                .attr('stroke', '#020a13')
                .attr('stroke-width', 1.1)
                .attr('opacity', 0.95);

            group.append('line')
                .attr('x1', B[0])
                .attr('y1', B[1] + floorY)
                .attr('x2', C[0])
                .attr('y2', C[1] + floorY)
                .attr('stroke', '#020a13')
                .attr('stroke-width', 1.1)
                .attr('opacity', 0.95);
        }

        // Vertical structural columns.
        for (let col = 0; col <= 2; col++) {
            const ratio = col / 2;

            group.append('line')
                .attr('x1', A[0] + (B[0] - A[0]) * ratio)
                .attr('y1', A[1] + (B[1] - A[1]) * ratio)
                .attr('x2', A[0] + (B[0] - A[0]) * ratio)
                .attr('y2', A[1] + (B[1] - A[1]) * ratio + height)
                .attr('stroke', '#020a13')
                .attr('stroke-width', 1.2);
            
            group.append('line')
                .attr('x1', B[0] + (C[0] - B[0]) * ratio)
                .attr('y1', B[1] + (C[1] - B[1]) * ratio)
                .attr('x2', B[0] + (C[0] - B[0]) * ratio)
                .attr('y2', B[1] + (C[1] - B[1]) * ratio + height)
                .attr('stroke', '#020a13')
                .attr('stroke-width', 1.2);
        }
    }

    // Rooftop.
    polygon(
        group,
        [D, C, B, A],
        'city-roof',
        isBrick ? '#963d40' : '#24516b',
        '#020914',
        1,
    );

    // Rooftop equipment on selected modern buildings.
    if (!isBrick && height > 65) {
        const antennaHeight = Math.min(14, height * 0.12);

        group.append('line')
            .attr('x1', 0)
            .attr('y1', 0)
            .attr('x2', 0)
            .attr('y2', -antennaHeight)
            .attr('stroke', '#a9d9ed')
            .attr('stroke-width', 1.5);
    }

    // Signature tower: lightning conductor and roof beacon.
    if (style === 'tower') {
        const rodHeight = 58;

        group.append('line')
            .attr('x1', 0)
            .attr('y1', 0)
            .attr('x2', 0)
            .attr('y2', -rodHeight)
            .attr('stroke', '#d8f3ff')
            .attr('stroke-width', 2.2);

        group.append('line')
            .attr('x1', -5)
            .attr('y1', -rodHeight + 9)
            .attr('x2', 5)
            .attr('y2', -rodHeight + 9)
            .attr('stroke', '#d8f3ff')
            .attr('stroke-width', 1.4);

        group.append('circle')
            .attr('cx', 0)
            .attr('cy', -rodHeight)
            .attr('r', 3.2)
            .attr('fill', '#fff4bd')
            .attr('stroke', '#d7f5ff')
            .attr('stroke-width', 1);
    }

    // Old buildings get subtle rooftop parapets.
    if (isBrick) {
        group.append('line')
            .attr('x1', A[0])
            .attr('y1', A[1])
            .attr('x2', B[0])
            .attr('y2', B[1])
            .attr('stroke', '#bd6260')
            .attr('stroke-width', 1.5);

        group.append('line')
            .attr('x1', B[0])
            .attr('y1', B[1])
            .attr('x2', C[0])
            .attr('y2', C[1])
            .attr('stroke', '#a34c4e')
            .attr('stroke-width', 1.5);
    }
};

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

    if (calendar.length === 0) {
        return;
    }

    const firstDate = calendar[0].date;

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekcount = Math.ceil(
        (
            calendar.length +
            firstDate.getUTCDay()
        ) / 7,
    );

    const dx = width / 64;

    const dy =
        dx * Math.tan(
            ANGLE * ((2 * Math.PI) / 360),
        );

    const buildingWidth = dx * 0.9;
    const buildingDepth = dy * 0.9;

    const offsetX = x + dx * 7;

    const offsetY =
        y + height - (weekcount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    const towerIndex = Math.floor(
        calendar.length * TOWER_INDEX_RATIO,
    );

    const glassEndIndex = Math.min(
        calendar.length,
        towerIndex +
        Math.floor(calendar.length * GLASS_DISTRICT_RATIO),
    );

    calendar.forEach((cal, index) => {
        const week = Math.floor(
            (
                toEpochDays(cal.date) -
                sundayOfFirstWeek
            ) / 7,
        );

        const dayOfWeek = cal.date.getUTCDay();

        const baseX =
            offsetX + (week - dayOfWeek) * dx;

        const baseY =
            offsetY + (week + dayOfWeek) * dy;

        const level = Math.max(
            0,
            Math.min(4, cal.contributionLevel),
        );

        const isTower = index === towerIndex;

        let style: BuildingStyle;

        if (isTower) {
            style = 'tower';
        } else if (
            index < towerIndex ||
            index <= glassEndIndex
        ) {
            style = 'glass';
        } else {
            style = 'brick';
        }

        const normalHeight =
            Math.log10(
                cal.contributionCount / 20 + 1,
            ) * 144 + 3;

        const buildingHeight = isTower
            ? 330
            : Math.max(
                12,
                normalHeight * (
                    style === 'brick' ? 0.82 : 1
                ),
            );

        const actualWidth = isTower
            ? buildingWidth * 2.8
            : buildingWidth;

        const actualDepth = isTower
            ? buildingDepth * 2.8
            : buildingDepth;

        const building = city.append('g')
            .attr(
                'transform',
                `translate(
                    ${util.toFixed(baseX)}
                    ${util.toFixed(baseY - buildingHeight)}
                )`,
            )
            .attr('class', `city-building city-building-${style}`);

        // Empty days remain as dark city plots.
        if (
            !isTower &&
            (level === 0 || cal.contributionCount === 0)
        ) {
            polygon(
                building,
                [
                    [0, 0],
                    [actualWidth, actualDepth],
                    [0, actualDepth * 2],
                    [-actualWidth, actualDepth],
                ],
                'city-empty-lot',
                '#101c2a',
                '#344253',
                0.5,
            );

            return;
        }

        // Contribution intensity subtly influences building brightness.
        const seed = util.toIsoDate(cal.date);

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

        addBuilding(
            building,
            actualWidth,
            actualDepth,
            buildingHeight,
            style,
            seed,
        );
    });
};
