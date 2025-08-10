import { cleanSvgPathData, splitIntoSubpaths, getGeoFill } from "./helpers";

figma.showUI(__html__, { themeColors: true, width: 350, height: 598 + 64 });

const createPathDataGroup = ({name, pathData}: {name: string; pathData: string}): GroupNode => {
  const bgPaint = figma.currentPage.backgrounds?.[0] as SolidPaint;
  const subpaths = splitIntoSubpaths(pathData);

  const vectors = subpaths.map(subpath => {
    const vector = figma.createVector();
    vector.vectorPaths = [{
      windingRule: 'NONZERO',
      data: cleanSvgPathData(subpath)
    }];
    vector.fills = [{type: "SOLID", color: getGeoFill()}];
    vector.strokes = [{type: "SOLID", color: bgPaint.color}];
    vector.strokeWeight = 0.5;
    return vector;
  });

  const pathDataGroup = figma.group(vectors, figma.currentPage);
  pathDataGroup.name = name;
  
  return pathDataGroup;
};

const createPathDataGroups = (name: string, pathDataGroups: { name: string; pathData: string }[]): GroupNode => {
  const groups = pathDataGroups.map((pathDataGroup) => createPathDataGroup(pathDataGroup));

  const group = figma.group(groups, figma.currentPage);
  group.name = name;

  return group;
};

figma.ui.onmessage = (msg) => {
  if (msg.type === "create-geo-usa") {
    const { nationPathData, statePathData, countyPathData } = msg.pathData;
    const groups = [];
    
    if (nationPathData) {
      const nationGroup = createPathDataGroup({name: "nation", pathData: nationPathData});
      groups.push(nationGroup);
    }
    if (statePathData.length > 0) {
      const statesGroup = createPathDataGroups("states", statePathData.reverse());
      groups.push(statesGroup);
    }
    if (Object.keys(countyPathData).length > 0) {
      const stateCountryGroups: GroupNode[] = [];
      Object.keys(countyPathData).sort((a, b) => a.localeCompare(b)).reverse().forEach((key) => {
        const stateGroup = createPathDataGroups(countyPathData[key].state, countyPathData[key].counties.reverse())
        stateCountryGroups.push(stateGroup);
      });
      const countiesGroup = figma.group(stateCountryGroups, figma.currentPage);
      countiesGroup.name = "counties";
      groups.push(countiesGroup);
    } 

    const group = figma.group(groups, figma.currentPage);
    group.name = "geo-usa";

    group.x = figma.viewport.center.x - group.width / 2;
    group.y = figma.viewport.center.y - group.height / 2;
  }
  figma.closePlugin();
};