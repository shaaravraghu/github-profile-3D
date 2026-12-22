import * as d3 from 'd3';
import * as util from './utils';
import * as type from './type';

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
            `translate(${util.toFixed(x + cx)}, ${util.toFixed(y + cy)})`,
        );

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
        .style('fill', '#e9e2c8')
        .style('stroke', '#fff5d9')
        .style('stroke-width', `${util.toFixed(radius / 65)}px`);

    // A soft crescent-like highlight makes the moon read as a rounded cartoon
    // illustration without adding another chart layer or changing its layout.
    group
        .append('ellipse')
        .attr('class', 'moon-surface-highlight')
        .attr('cx', util.toFixed(-radius * 0.23))
        .attr('cy', util.toFixed(-radius * 0.30))
        .attr('rx', util.toFixed(radius * 0.55))
        .attr('ry', util.toFixed(radius * 0.39))
        .attr('transform', 'rotate(-28)')
        .style('fill', '#fff9e8')
        .style('opacity', 0.30);

    // Fixed crater positions keep the moon illustration stable between runs.
    const craters = [
        { x: -0.48, y: -0.53, r: 0.105 },
        { x: 0.34, y: -0.62, r: 0.075 },
        { x: 0.63, y: -0.18, r: 0.115 },
        { x: -0.67, y: 0.03, r: 0.075 },
        { x: -0.28, y: 0.42, r: 0.135 },
        { x: 0.40, y: 0.48, r: 0.085 },
        { x: 0.06, y: 0.08, r: 0.055 },
    ];

    const craterLayer = group.append('g').attr('class', 'moon-craters');
    craters.forEach((crater, i) => {
        const craterGroup = craterLayer
            .append('g')
            .attr(
                'transform',
                `translate(${util.toFixed(crater.x * radius)}, ${util.toFixed(crater.y * radius)})`,
            );

        craterGroup
            .append('circle')
            .attr('class', 'moon-crater')
            .attr('r', util.toFixed(crater.r * radius))
            .style('fill', '#b7b19b')
            .style('stroke', '#918b77')
            .style('stroke-width', `${util.toFixed(radius / 180)}px`);

        craterGroup
            .append('ellipse')
            .attr('class', 'moon-crater-highlight')
            .attr('cx', util.toFixed(-crater.r * radius * 0.22))
            .attr('cy', util.toFixed(-crater.r * radius * 0.2))
            .attr('rx', util.toFixed(crater.r * radius * 0.62))
            .attr('ry', util.toFixed(crater.r * radius * 0.38))
            .style('fill', '#f7efd7')
            .style('opacity', 0.78);

        if (i % 2 === 0) {
            craterGroup
                .append('circle')
                .attr('class', 'moon-crater-core')
                .attr('cx', util.toFixed(crater.r * radius * 0.12))
                .attr('cy', util.toFixed(crater.r * radius * 0.16))
                .attr('r', util.toFixed(crater.r * radius * 0.38))
                .style('fill', '#a29b85')
                .style('opacity', 0.65);
        }
    });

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
        .style('fill', '#e7a83f')
        .style('fill-opacity', 0.43)
        .style('stroke', '#a96319')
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

    // Small friendly face: eyes and a curved smile sit on top of the map,
    // giving the lunar surface a playful cartoon identity.
    const face = group
        .append('g')
        .attr('class', 'moon-face')
        .attr(
            'transform',
            `translate(${util.toFixed(radius * 0.24)}, ${util.toFixed(-radius * 0.22)})`,
        );

    face.append('circle')
        .attr('cx', util.toFixed(-radius * 0.075))
        .attr('cy', util.toFixed(-radius * 0.025))
        .attr('r', util.toFixed(radius * 0.018))
        .style('fill', '#4c4b43');

    face.append('circle')
        .attr('cx', util.toFixed(radius * 0.075))
        .attr('cy', util.toFixed(-radius * 0.025))
        .attr('r', util.toFixed(radius * 0.018))
        .style('fill', '#4c4b43');

    face.append('path')
        .attr(
            'd',
            `M ${util.toFixed(-radius * 0.065)} ${util.toFixed(radius * 0.045)} Q 0 ${util.toFixed(radius * 0.12)} ${util.toFixed(radius * 0.07)} ${util.toFixed(radius * 0.045)}`,
        )
        .style('fill', 'none')
        .style('stroke', '#75604b')
        .style('stroke-width', `${util.toFixed(radius / 95)}px`)
        .style('stroke-linecap', 'round');

    face.append('circle')
        .attr('cx', util.toFixed(-radius * 0.13))
        .attr('cy', util.toFixed(radius * 0.035))
        .attr('r', util.toFixed(radius * 0.025))
        .style('fill', '#d99b89')
        .style('opacity', 0.50);

    face.append('circle')
        .attr('cx', util.toFixed(radius * 0.13))
        .attr('cy', util.toFixed(radius * 0.035))
        .attr('r', util.toFixed(radius * 0.025))
        .style('fill', '#d99b89')
        .style('opacity', 0.50);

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
            .style('stroke', '#788477')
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
        .style('fill', '#4e5c55')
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
        .style('fill', '#fff0b0')
        .style('stroke', '#a96319')
        .style('stroke-width', `${util.toFixed(radius / 100)}px`)
        .style('filter', 'drop-shadow(0 0 2px #ffd36e)')
        .append('title')
        .text((d) => `${d.name}: ${d.value}`);
};
