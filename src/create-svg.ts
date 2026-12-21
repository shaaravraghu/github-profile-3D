
import * as d3 from 'd3';
import { JSDOM } from 'jsdom';
import * as contrib from './create-3d-contrib';
import * as city from './create-city-contrib';
import * as radar from './create-radar-contrib';
import * as colors from './create-css-colors';
import * as util from './utils';
import * as type from './type';

const width = 1280;
const height = 850;

const radarWidth = 400 * 1.3;
const radarHeight = (radarWidth * 3) / 4;
const radarX = width - radarWidth - 40;

export const createSvg = (
    userInfo: type.UserInfo,
    settings: type.Settings,
    isForcedAnimation: boolean,
): string => {
    const svgWidth = width;
    const svgHeight = height;

    const fakeDom = new JSDOM(
        '<!DOCTYPE html><html><body><div class="container"></div></body></html>',
    );

    const container = d3
        .select(fakeDom.window.document)
        .select('.container');

    const svg = container
        .append('svg')
        .attr('xmlns', 'http://www.w3.org/2000/svg')
        .attr('width', svgWidth)
        .attr('height', svgHeight)
        .attr('viewBox', `0 0 ${svgWidth} ${svgHeight}`);

    // SVG styles and contribution colours.
    svg.append('style').html(
        [
            '* { font-family: "Ubuntu", "Helvetica", "Arial", sans-serif; }',
            colors.createCssColors(settings),
        ].join('\n'),
    );

    // Register SVG definitions.
    contrib.addDefines(svg, settings);

    // Background.
    svg.append('rect')
        .attr('x', 0)
        .attr('y', 0)
        .attr('width', svgWidth)
        .attr('height', svgHeight)
        .attr('class', 'fill-bg');

    // Contribution calendar.
    // Bitmap mode now uses the New York-inspired city renderer.
    if (settings.type === 'bitmap') {
        city.createCityContrib(
            svg,
            userInfo,
            0,
            0,
            width,
            height,
            settings,
            isForcedAnimation,
        );
    } else {
        // Preserve original contribution rendering
        // for normal, season and rainbow modes.
        contrib.create3DContrib(
            svg,
            userInfo,
            0,
            0,
            width,
            height,
            settings,
            isForcedAnimation,
        );
    }

    // GitHub activity radar chart.
    radar.createRadarContrib(
        svg,
        userInfo,
        radarX,
        70,
        radarWidth,
        radarHeight,
        settings,
        isForcedAnimation,
    );

    // ISO 8601 date range.
    if (userInfo.contributionCalendar.length > 0) {
        const startDate =
            userInfo.contributionCalendar[0].date;

        const endDate =
            userInfo.contributionCalendar[
                userInfo.contributionCalendar.length - 1
            ].date;

        const period =
            `${util.toIsoDate(startDate)} / ` +
            `${util.toIsoDate(endDate)}`;

        svg.append('text')
            .style('font-size', '16px')
            .attr('x', width - 20)
            .attr('y', 20)
            .attr('dominant-baseline', 'hanging')
            .attr('text-anchor', 'end')
            .text(period)
            .attr('class', 'fill-weak');
    }

    return container.html();
};
