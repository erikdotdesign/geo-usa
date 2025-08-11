import { 
  groupAndLock,
  createPathDataGroup,
  createPathDataGroups,
  getTargetBounds, 
  scaleAndPositionGroup, 
  adjustStrokeWeights 
} from "./helpers";

figma.showUI(__html__, { themeColors: true, width: 350, height: 598 + 64 });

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
      groups.push(createPathDataGroup({ name: "Nation", pathData: nationPathData }));
    }
    if (statePathData.length) {
      groups.push(createPathDataGroups("States", [...statePathData].reverse()));
    }
    if (Object.keys(countyPathData).length) {
      const countyGroups = Object.keys(countyPathData)
        .sort((a, b) => b.localeCompare(a))
        .map(key => createPathDataGroups(countyPathData[key].state, [...countyPathData[key].counties].reverse()));

      const countiesGroup = groupAndLock(countyGroups, "Counties");
      groups.push(countiesGroup);
    }

    const finalGroup = groupAndLock(groups, "Geo-USA");

    const targetBounds = getTargetBounds();
    const scale = scaleAndPositionGroup(finalGroup, targetBounds as any);
    adjustStrokeWeights(finalGroup, 0.5, scale);
    
    figma.currentPage.selection = [finalGroup];
    figma.closePlugin();
  }
};