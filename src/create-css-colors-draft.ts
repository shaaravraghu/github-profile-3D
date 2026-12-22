
// import * as d3 from 'd3';
// import * as type from './type';

// const DARKER_RIGHT = 1;
// const DARKER_LEFT = 0.5;
// const DARKER_TOP = 0;

// const createColors = (settings: type.Settings): string => {
//     const cssColors: string[] = [];

//     cssColors.push(
//         `.fill-fg { fill: ${settings.foregroundColor}; }`,
//         `.stroke-fg { stroke: ${settings.foregroundColor}; }`,
//         `.fill-bg { fill: ${settings.backgroundColor}; }`,
//         `.stroke-bg { stroke: ${settings.backgroundColor}; }`,
//     );

//     if (
//         settings.type === 'normal' ||
//         settings.type === 'season' ||
//         settings.type === 'rainbow' ||
//         settings.type === 'bitmap'
//     ) {
//         cssColors.push(
//             `.fill-strong { fill: ${settings.strongColor}; }`,
//         );
//     }

//     cssColors.push(
//         `.fill-weak { fill: ${settings.weakColor}; }`,
//         `.stroke-weak { stroke: ${settings.weakColor}; }`,
//         '.radar {',
//         'stroke-width: 4px;',
//         `stroke: ${settings.radarColor};`,
//         `fill: ${settings.radarColor};`,
//         'fill-opacity: 0.5;',
//         '}',
//     );

//     // -----------------------------------------------------
//     // CITY FOUNDATION
//     // -----------------------------------------------------

//     cssColors.push(`
//         .contribution-city {
//             isolation: isolate;
//             shape-rendering: geometricPrecision;
//         }
