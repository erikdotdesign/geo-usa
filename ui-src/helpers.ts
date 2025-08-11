import * as d3 from "d3-geo";
import type { FeatureCollection, Feature } from "geojson";
import { geoPath, geoAlbersUsa, geoMercator, GeoPath } from "d3-geo";

export const getPathGenerator = (
  features: Feature | Feature[],
  projectionType: "geoAlbersUsa" | "geoMercator"
) => {
  const normalizedFeatures = Array.isArray(features) ? features : [features];
  const collection: FeatureCollection = {
    type: "FeatureCollection",
    features: normalizedFeatures
  };
  let projection;
  if (projectionType === "geoMercator") {
    projection = geoMercator().rotate([160, 0]).fitSize([302, 302], collection);
  } else {
    projection = geoAlbersUsa().fitSize([302, 302], collection);
  }
  return geoPath(projection);
};

export const getRelPathData = (
  pathGenerator: GeoPath,
  features: Feature | Feature[],
): string => {
  const normalizedFeatures = Array.isArray(features) ? features : [features];
  const featureCollection: FeatureCollection = {
    type: "FeatureCollection",
    features: normalizedFeatures
  };
  return pathGenerator(featureCollection) as string;
};

// export const getPathData = (features, projectionType) => {
//   const collection = { type: "FeatureCollection", features };
//   const projection = d3[projectionType]().fitSize([302, 302], collection);
//   const path = geoPath(projection);
//   return path(collection);
// };

export const capitalize = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const getStateCode = (countyId: string): string => {
  return countyId.slice(0, 2);
};