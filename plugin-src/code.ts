import { cleanSvgPathData, splitIntoSubpaths, getGeoFill, getTargetBounds, scaleAndPositionGroup, adjustStrokeWeights } from "./helpers";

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
    vector.lockAspectRatio();
    return vector;
  });

  const pathDataGroup = figma.group(vectors, figma.currentPage);
  pathDataGroup.lockAspectRatio();
  pathDataGroup.name = name;
  
  return pathDataGroup;
};

const createPathDataGroups = (name: string, pathDataGroups: { name: string; pathData: string }[]): GroupNode => {
  const groups = pathDataGroups.map((pathDataGroup) => createPathDataGroup(pathDataGroup));
  const group = figma.group(groups, figma.currentPage);
  group.lockAspectRatio();
  group.name = name;
  return group;
};

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'save-storage') {
    await figma.clientStorage.setAsync(msg.key, msg.value);
  }
  if (msg.type === 'load-storage') {
    const value = await figma.clientStorage.getAsync(msg.key);
    figma.ui.postMessage({ type: 'storage-loaded', key: msg.key, value });
  }
  if (msg.type === "create-geo-usa") {
    const { nationPathData, statePathData, countyPathData } = msg.pathData;
    const groups = [];
    
    if (nationPathData) {
      const nationGroup = createPathDataGroup({name: "Nation", pathData: nationPathData});
      groups.push(nationGroup);
    }
    if (statePathData.length > 0) {
      const statesGroup = createPathDataGroups("States", statePathData.reverse());
      groups.push(statesGroup);
    }
    if (Object.keys(countyPathData).length > 0) {
      const stateCountryGroups: GroupNode[] = [];
      Object.keys(countyPathData).sort((a, b) => a.localeCompare(b)).reverse().forEach((key) => {
        const stateGroup = createPathDataGroups(countyPathData[key].state, countyPathData[key].counties.reverse())
        stateCountryGroups.push(stateGroup);
      });
      const countiesGroup = figma.group(stateCountryGroups, figma.currentPage);
      countiesGroup.name = "Counties";
      countiesGroup.lockAspectRatio();
      groups.push(countiesGroup);
    } 

    const group = figma.group(groups, figma.currentPage);
    group.lockAspectRatio();
    group.name = "Geo-USA";

    // 1. get bounds
    const targetBounds = getTargetBounds();

    // 2. scale & position group to selection or viewport size (80%)
    const scale = scaleAndPositionGroup(group, targetBounds as any);

    // 3. dynamically adjust stroke weight based on scale
    adjustStrokeWeights(group, 0.5, scale);

    // 4. select final group
    figma.currentPage.selection = [group];

    figma.closePlugin();
  }
};