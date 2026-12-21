
import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

const ANGLE = 30;

const toEpochDays = (date: Date): number =>
    Math.floor(date.getTime() / (24 * 60 * 60 * 1000));

type Point = [number, number];

const polygon = (
    group: d3.Selection<SVGGElement, unknown, null, undefined>,
    points: Point[],
    className: string,
    fill: string,
    stroke = 'rgba(20, 30, 25, 0.25)',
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
        .attr('stroke-width', 0.45)
        .attr('stroke-linejoin', 'round');
};

const addWindows = (
    group: d3.Selection<SVGGElement, unknown, null, null>,
    left: Point,
    right: Point,
    depth: number,
    height: number,
    rows: number,
    windowColor: string,
): void => {
    const columns = 2;
    const dx = right[0] - left[0];
    const dy = right[1] - left[1];

    const stepX = dx / columns;
    const stepY = dy / columns;

    const rowHeight = height / (rows + 0.4);
    const windowHeight = Math.min(5, rowHeight * 0.48);

    for (let row = 0; row < rows; row++) {
        const vertical = rowHeight * (row + 0.55);

        for (let col = 0; col < columns; col++) {
            const start = 0.15 + col * 0.48;
            const end = start + 0.25;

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

            polygon(
                group,
                [p1, p2, p3, p4],
                'city-window',
                windowColor,
                'rgba(10, 25, 20, 0.2)',
            );
        }
    }
};

const addBuilding = (
    group: d3.Selection<SVGGElement, unknown, null, undefined>,
    width: number,
    depth: number,
    height: number,
    roofColor: string,
    level: number,
): void => {
    const wallLeft = d3.rgb(roofColor).darker(0.65).formatHex();
    const wallRight = d3.rgb(roofColor).darker(1.15).formatHex();

    const windowColor =
        level >= 3 ? '#f9f0c4' : '#e5f5ed';

    // Isometric roof vertices.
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
    );

    // Windows on both façades.
    const rows = Math.max(
        1,
        Math.min(12, Math.floor(height / 10)),
    );

    addWindows(
        group,
        A,
        B,
        depth,
        height,
        rows,
        windowColor,
    );

    addWindows(
        group,
        B,
        C,
        depth * 2,
        height,
        rows,
        windowColor,
    );

    // Rooftop structures for taller buildings.
    if (height > 34) {
        const roofWidth = width * 0.34;
        const roofDepth = depth * 0.34;
        const roofHeight = Math.min(12, height * 0.15);

        const roofA: Point = [
            -roofWidth,
            depth * 0.8,
        ];

        const roofB: Point = [
            0,
            depth * 0.8 + roofDepth,
        ];

        const roofC: Point = [
            roofWidth,
            depth * 0.8,
        ];

        const roofD: Point = [
            0,
            depth * 0.8 - roofDepth,
        ];

        polygon(
            group,
            [
                roofA,
                roofB,
                [roofB[0], roofB[1] + roofHeight],
                [roofA[0], roofA[1] + roofHeight],
            ],
            'city-rooftop-wall',
            d3.rgb(wallLeft).darker(0.2).formatHex(),
        );

        polygon(
            group,
            [
                roofB,
                roofC,
                [roofC[0], roofC[1] + roofHeight],
                [roofB[0], roofB[1] + roofHeight],
            ],
            'city-rooftop-wall',
            d3.rgb(wallRight).darker(0.2).formatHex(),
        );

        polygon(
            group,
            [roofD, roofA, roofB, roofC],
            'city-rooftop',
            d3.rgb(roofColor).brighter(0.35).formatHex(),
        );
    }

    // Main rooftop, drawn last for a clean outline.
    polygon(
        group,
        [D, C, B, A],
        'city-roof',
        d3.rgb(roofColor).brighter(0.18).formatHex(),
        d3.rgb(roofColor).darker(0.8).formatHex(),
    );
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
    if (userInfo.contributionCalendar.length === 0) {
        return;
    }

    const firstDate = userInfo.contributionCalendar[0].date;

    const sundayOfFirstWeek =
        toEpochDays(firstDate) - firstDate.getUTCDay();

    const weekcount = Math.ceil(
        (
            userInfo.contributionCalendar.length +
            firstDate.getUTCDay()
        ) / 7,
    );

    const dx = width / 64;
    const dy = dx * Math.tan(
        ANGLE * ((2 * Math.PI) / 360),
    );

    const buildingWidth = dx * 0.9;
    const buildingDepth = dy * 0.9;

    const offsetX = x + dx * 7;
    const offsetY =
        y + height - (weekcount + 7) * dy;

    const city = svg.append('g')
        .attr('class', 'contribution-city');

    userInfo.contributionCalendar.forEach((cal) => {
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

        const buildingHeight =
            Math.log10(
                cal.contributionCount / 20 + 1,
            ) * 144 + 3;

        const building = city.append('g')
            .attr(
                'transform',
                `translate(
                    ${util.toFixed(baseX)}
                    ${util.toFixed(baseY - buildingHeight)}
                )`,
            );

        // Empty contribution day: render an empty plot.
        if (level === 0 || cal.contributionCount === 0) {
            polygon(
                building,
                [
                    [0, 0],
                    [buildingWidth, buildingDepth],
                    [0, buildingDepth * 2],
                    [-buildingWidth, buildingDepth],
                ],
                'city-empty-lot',
                '#edf0ed',
                '#c9d0ca',
            );

            return;
        }

        const roofColor =
            settings.contribPatterns[level].top.backgroundColor;

        // Animate buildings growing from the ground.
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
            buildingWidth,
            buildingDepth,
            buildingHeight,
            roofColor,
            level,
        );
    });
};
