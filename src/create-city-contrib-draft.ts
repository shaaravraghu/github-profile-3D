//         .filter((plot) => plot.day.contributionCount > 0 && plot.style)
//         .slice()
//         .sort(
//             (a, b) => a.y - b.y || a.x - b.x,
//         );

//     ordered.forEach((plot) => {
//         const building = city.append('g')
//             .attr(
//                 'class',
//                 `city-day city-category-${plot.material} city-style-${plot.style} city-palette-${plot.palette}`,
//             )
//             .attr(
//                 'data-contribution-percent',
//                 util.toFixed(plot.ratio * 100),
//             )
//             .attr(
//                 'transform',
//                 `translate(${util.toFixed(plot.x)},${util.toFixed(plot.y)})`,
//             );

//         drawFoundation(
//             building,
//             buildingWidth,
//             buildingDepth,
//         );

//         const structure = building.append('g')
//             .attr('class', 'city-structure');

//         renderBuilding(
//             structure,
//             plot.style as Style,
//             buildingWidth,
//             buildingDepth,
//             plot.height,
//             plot.seed,
//         );

//         if (settings.growingAnimation || isForcedAnimation) {
//             structure.append('animate')
//                 .attr('attributeName', 'opacity')
//                 .attr('from', '0')
//                 .attr('to', '1')
//                 .attr('dur', '0.8s')
//                 .attr('fill', 'freeze');
//         }
//     });
// };
