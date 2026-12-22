import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

import { readFileSync, existsSync } from 'fs';
import * as path from 'path';

const moonPlanetPath = [
    path.join(__dirname, 'moon-planet.png'),
    path.join(__dirname, '..', 'src', 'moon-planet.png'),
].find((filePath) => existsSync(filePath));

if (!moonPlanetPath) {
    throw new Error('moon-planet.png could not be found.');
}

const moonPlanetDataUri = `data:image/png;base64,${readFileSync(
    moonPlanetPath,
).toString('base64')}`;

const rangeLabels: ReadonlyArray<string> = ['1', '10', '100', '1K', '10K'];
const levels = rangeLabels.length;
const radians = 2 * Math.PI;

const toLevel = (value: number): number => {
    if (value < 1) {
        return 0.8;
    }
    const result = Math.log10(value);
    return Math.min(result, 5) + 1;
};

export const createRadarContrib = (
    svg: d3.Selection<SVGSVGElement, unknown, null, unknown>,
    userInfo: type.UserInfo,
    x: number,
    y: number,
    width: number,
    height: number,
    settings: type.RadarContribSettings,
    isForcedAnimation: boolean,
): void => {
    const radius = (height / 2) * 0.8;
    const cx = width / 2;
    const cy = (height / 2) * 1.1;

    const graphScale = 0.65;
    const shiftRight = width * 0.30;
    const shiftUp = height * 0.30;

    const isAnimate = settings.growingAnimation || isForcedAnimation;

    const commitLabel = settings.l10n ? settings.l10n.commit : 'Commit';
    const issueLabel = settings.l10n ? settings.l10n.issue : 'Issue';
    const pullReqLabel = settings.l10n ? settings.l10n.pullreq : 'PullReq';
    const reviewLabel = settings.l10n ? settings.l10n.review : 'Review';
    const repoLabel = settings.l10n ? settings.l10n.repo : 'Repo';

    const data = [
        { name: commitLabel, value: userInfo.totalCommitContributions },
        { name: issueLabel, value: userInfo.totalIssueContributions },
        { name: pullReqLabel, value: userInfo.totalPullRequestContributions },
        { name: reviewLabel, value: userInfo.totalPullRequestReviewContributions },
        { name: repoLabel, value: userInfo.totalRepositoryContributions },
    ];

    const total = data.length;
    const posX = (level: number, num: number) =>
        util.toFixed(
            radius * (level / levels) * Math.sin((num / total) * radians),
        );
    const posY = (level: number, num: number) =>
        util.toFixed(
            radius * (level / levels) * -Math.cos((num / total) * radians),
        );

    const group = svg
        .append('g')
        .attr('class', 'moon-radar')
        .attr(
            'transform',
            `translate(${util.toFixed(x + cx + shiftRight)}, ${util.toFixed(y + cy - shiftUp)}) scale(${graphScale})`,
        );

    // // Moon lighting gradients: subtle grey variation gives the surface
    // // depth while keeping the chart readable over the lunar texture.
    // const defs = group.append('defs');
    // const moonGradient = defs.append('radialGradient')
    //     .attr('id', 'radar-moon-surface')
    //     .attr('cx', '34%').attr('cy', '28%').attr('r', '78%');
    // moonGradient.append('stop').attr('offset', '0%').attr('stop-color', '#fffef2');
    // moonGradient.append('stop').attr('offset', '48%').attr('stop-color', '#e6e3d8');
    // moonGradient.append('stop').attr('offset', '82%').attr('stop-color', '#c5c5bf');
    // moonGradient.append('stop').attr('offset', '100%').attr('stop-color', '#92979a');

    // const craterGradient = defs.append('radialGradient')
    //     .attr('id', 'radar-moon-crater');
    // craterGradient.append('stop').attr('offset', '0%').attr('stop-color', '#858987');
    // craterGradient.append('stop').attr('offset', '70%').attr('stop-color', '#b7bab5');
    // craterGradient.append('stop').attr('offset', '100%').attr('stop-color', '#f4f2e8');

    // Cartoon moon shadow and body. These are decorative background layers;
    // the radar's original scale geometry and contribution values are untouched.
    group
        .append('circle')
        .attr('class', 'moon-disc-shadow')
        .attr('cx', util.toFixed(radius * 0.035))
        .attr('cy', util.toFixed(radius * 0.045))
        .attr('r', util.toFixed(radius * 1.025))
        .style('fill', '#020914')
        .style('opacity', 0.68);

    group
        .append('circle')
        .attr('class', 'moon-disc')
        .attr('r', util.toFixed(radius * 1.025))
        .style('fill', 'url(#radar-moon-surface)')
        .style('stroke', '#fff5d9')
        .style('stroke-width', `${util.toFixed(radius / 65)}px`);

    // Render the actual moon artwork above the base disc.
    group.append('image')
        .attr('href', moonPlanetDataUri)
        .attr('x', -radius * 1.175)
        .attr('y', -radius * 1.175)
        .attr('width', radius * 2.30)
        .attr('height', radius * 2.30)
        .attr('preserveAspectRatio', 'xMidYMid meet');

    // // A soft crescent-like highlight makes the moon read as a rounded cartoon
    // // illustration without adding another chart layer or changing its layout.
    // group
    //     .append('ellipse')
    //     .attr('class', 'moon-surface-highlight')
    //     .attr('cx', util.toFixed(-radius * 0.23))
    //     .attr('cy', util.toFixed(-radius * 0.30))
    //     .attr('rx', util.toFixed(radius * 0.55))
    //     .attr('ry', util.toFixed(radius * 0.39))
    //     .attr('transform', 'rotate(-28)')
    //     .style('fill', '#fff9e8')
    //     .style('opacity', 0.30);

    // // Deterministic pseudo-random craters create natural variation without
    // // changing from one render to the next. Every crater stays inside the disc.
    // let craterSeed = 731;
    // const random = (): number => {
    //     craterSeed = (craterSeed * 9301 + 49297) % 233280;
    //     return craterSeed / 233280;
    // };
    // const craterLayer = group.append('g').attr('class', 'moon-craters');
    // const craterCount = 34;
    // for (let i = 0; i < craterCount; i++) {
    //     const angle = random() * Math.PI * 2;
    //     const distance = Math.sqrt(random()) * 0.86;
    //     const craterRadius = (0.018 + random() * 0.075) * radius;
    //     const craterX = Math.cos(angle) * distance * radius;
    //     const craterY = Math.sin(angle) * distance * radius;
    //     const craterGroup = craterLayer.append('g')
    //         .attr('transform', `translate(${util.toFixed(craterX)}, ${util.toFixed(craterY)}) rotate(${util.toFixed(random() * 360)})`);

    //     craterGroup.append('ellipse')
    //         .attr('rx', util.toFixed(craterRadius * (0.78 + random() * 0.42)))
    //         .attr('ry', util.toFixed(craterRadius * (0.52 + random() * 0.30)))
    //         .attr('class', 'moon-crater')
    //         .style('fill', 'url(#radar-moon-crater)')
    //         .style('stroke', '#898d89')
    //         .style('stroke-width', `${util.toFixed(Math.max(0.7, radius / 240))}px`)
    //         .style('opacity', 0.72 + random() * 0.25);

    //     craterGroup.append('path')
    //         .attr('d', `M ${util.toFixed(-craterRadius * 0.62)} 0 Q 0 ${util.toFixed(-craterRadius * 0.72)} ${util.toFixed(craterRadius * 0.58)} ${util.toFixed(-craterRadius * 0.12)}`)
    //         .style('fill', 'none')
    //         .style('stroke', '#fffef4')
    //         .style('stroke-width', `${util.toFixed(Math.max(0.8, radius / 210))}px`)
    //         .style('stroke-linecap', 'round')
    //         .style('opacity', 0.72);
    // }

    // // A few broad, low-contrast lunar maria add irregular surface colour.
    // const maria = [
    //     { x: -0.43, y: -0.30, rx: 0.24, ry: 0.13, rotate: -24 },
    //     { x: 0.38, y: -0.40, rx: 0.19, ry: 0.12, rotate: 18 },
    //     { x: -0.12, y: 0.48, rx: 0.27, ry: 0.12, rotate: 12 },
    //     { x: 0.48, y: 0.28, rx: 0.17, ry: 0.10, rotate: -32 },
    // ];
    // const mariaLayer = group.append('g').attr('class', 'moon-maria');
    // maria.forEach((patch) => {
    //     mariaLayer.append('ellipse')
    //         .attr('cx', util.toFixed(patch.x * radius))
    //         .attr('cy', util.toFixed(patch.y * radius))
    //         .attr('rx', util.toFixed(patch.rx * radius))
    //         .attr('ry', util.toFixed(patch.ry * radius))
    //         .attr('transform', `rotate(${patch.rotate} ${util.toFixed(patch.x * radius)} ${util.toFixed(patch.y * radius)})`)
    //         .style('fill', '#aeb2ae')
    //         .style('opacity', 0.20);
    // });

    // Contribution territory: the polygon still uses the exact five values
    // and the original logarithmic scale. Its translucent gold fill allows
    // the lunar craters to remain visible beneath the conquered area.
    const points = data
        .map((d) => toLevel(d.value))
        .map((level, i) => `${posX(level, i)},${posY(level, i)}`)
        .join(' ');

    const radar = group
        .append('polygon')
        .attr('class', 'radar moon-territory')
        .attr('points', points)
        .style('fill', '#e9a63b')
        .style('fill-opacity', 0.38)
        .style('stroke', '#b86d19')
        .style('stroke-width', `${util.toFixed(radius / 42)}px`)
        .style('stroke-linejoin', 'round')
        .style('filter', 'drop-shadow(0 0 3px rgba(255, 190, 83, 0.75))');

    if (isAnimate) {
        const level0 = toLevel(0);
        const points0 = data
            .map((d, i) => `${posX(level0, i)},${posY(level0, i)}`)
            .join(' ');
        radar
            .append('animate')
            .attr('attributeName', 'points')
            .attr('values', `${points0};${points}`)
            .attr('dur', '3s')
            .attr('repeatCount', '1');
    }

    // // Small friendly face: eyes and a curved smile sit on top of the map,
    // // giving the lunar surface a playful cartoon identity.
    // const face = group
    //     .append('g')
    //     .attr('class', 'moon-face')
    //     .attr(
    //         'transform',
    //         `translate(${util.toFixed(radius * 0.24)}, ${util.toFixed(-radius * 0.22)})`,
    //     );

    // face.append('circle')
    //     .attr('cx', util.toFixed(-radius * 0.075))
    //     .attr('cy', util.toFixed(-radius * 0.025))
    //     .attr('r', util.toFixed(radius * 0.018))
    //     .style('fill', '#4c4b43');

    // face.append('circle')
    //     .attr('cx', util.toFixed(radius * 0.075))
    //     .attr('cy', util.toFixed(-radius * 0.025))
    //     .attr('r', util.toFixed(radius * 0.018))
    //     .style('fill', '#4c4b43');

    // face.append('path')
    //     .attr(
    //         'd',
    //         `M ${util.toFixed(-radius * 0.065)} ${util.toFixed(radius * 0.045)} Q 0 ${util.toFixed(radius * 0.12)} ${util.toFixed(radius * 0.07)} ${util.toFixed(radius * 0.045)}`,
    //     )
    //     .style('fill', 'none')
    //     .style('stroke', '#75604b')
    //     .style('stroke-width', `${util.toFixed(radius / 95)}px`)
    //     .style('stroke-linecap', 'round');

    // face.append('circle')
    //     .attr('cx', util.toFixed(-radius * 0.13))
    //     .attr('cy', util.toFixed(radius * 0.035))
    //     .attr('r', util.toFixed(radius * 0.025))
    //     .style('fill', '#d99b89')
    //     .style('opacity', 0.50);

    // face.append('circle')
    //     .attr('cx', util.toFixed(radius * 0.13))
    //     .attr('cy', util.toFixed(radius * 0.035))
    //     .attr('r', util.toFixed(radius * 0.025))
    //     .style('fill', '#d99b89')
    //     .style('opacity', 0.50);

    // Preserve the original five dashed polygon demarcation rings exactly:
    // same five levels, same vertices, and same 4/4 dash pattern.
    for (let j = 0; j < levels; j++) {
        group
            .selectAll(null)
            .data(data)
            .enter()
            .append('line')
            .attr('x1', (d, i) => posX(j + 1, i))
            .attr('y1', (d, i) => posY(j + 1, i))
            .attr('x2', (d, i) => posX(j + 1, i + 1))
            .attr('y2', (d, i) => posY(j + 1, i + 1))
            .attr('class', 'moon-grid stroke-weak')
            .style('stroke', '#171717')
            .style('stroke-dasharray', '4 4')
            .style('stroke-width', '1px')
            .style('opacity', 0.88);
    }

    // Keep the original numeric demarcation labels and their positions.
    group
        .selectAll(null)
        .data(rangeLabels)
        .enter()
        .append('text')
        .text((d) => d)
        .style('font-size', `${util.toFixed(radius / 12)}px`)
        .attr('text-anchor', 'start')
        .attr('dominant-baseline', 'auto')
        .attr('x', util.toFixed(radius / 50))
        .attr('y', (d, i) => util.toFixed(-radius * ((i + 1) / levels)))
        .attr('class', 'moon-scale-label fill-weak')
        .style('fill', '#0d0a02')
        .style('stroke', '#27313a')
        .style('stroke-width', '0.8px')
        .style('paint-order', 'stroke')
        .style('font-weight', 700);

    const axis = group
        .selectAll(null)
        .data(data)
        .enter()
        .append('g')
        .attr('class', 'axis moon-axis');

    axis.append('line')
        .attr('x1', (d, i) => posX(1, i))
        .attr('y1', (d, i) => posY(1, i))
        .attr('x2', (d, i) => posX(levels, i))
        .attr('y2', (d, i) => posY(levels, i))
        .attr('class', 'moon-axis-line stroke-weak')
        .style('stroke', '#788477')
        .style('stroke-dasharray', '4 4')
        .style('stroke-width', '1px')
        .style('opacity', 0.88);

    axis.append('text')
        .text((d) => d.name)
        .style('font-size', `${util.toFixed(radius / 7.5)}px`)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('x', (d, i) => posX(1.25 * levels, i))
        .attr('y', (d, i) => posY(1.17 * levels, i))
        .attr('class', 'moon-axis-label fill-fg')
        .style('fill', '#ffffff')
        .style('stroke', '#172333')
        .style('stroke-width', '1.6px')
        .style('paint-order', 'stroke')
        .style('font-weight', 700)
        .append('title')
        .text((d) => d.value);

    // Glowing endpoints show the frontier reached on each contribution axis.
    group
        .selectAll('.moon-territory-point')
        .data(
            data.map((d, i) => ({
                ...d,
                x: posX(toLevel(d.value), i),
                y: posY(toLevel(d.value), i),
            })),
        )
        .enter()
        .append('circle')
        .attr('class', 'moon-territory-point')
        .attr('cx', (d) => d.x)
        .attr('cy', (d) => d.y)
        .attr('r', util.toFixed(Math.max(2, radius / 75)))
        .style('fill', '#ffe17a')
        .style('stroke', '#b86d19')
        .style('stroke-width', `${util.toFixed(radius / 100)}px`)
        .style('filter', 'drop-shadow(0 0 2px #ffd36e)')
        .append('title')
        .text((d) => `${d.name}: ${d.value}`);
};
