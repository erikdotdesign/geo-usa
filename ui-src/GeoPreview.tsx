import React from "react";

const Overlay = ({
  pathData, 
  ...props
}: {
  pathData: string
} & React.SVGAttributes<any> ) => (
  <svg {...props}>
    <path d={pathData} />
  </svg>
);

const GeoPreview = ({
  countryPathData,
  statePathData,
  countyPathData
}: {
  countryPathData: string | null;
  statePathData: string | null;
  countyPathData: string | null;
}) => {
  return (
    <div className="c-app__geo-preview">
      {
        countryPathData
        ? <Overlay pathData={countryPathData} />
        : null
      }
      {
        statePathData
        ? <Overlay pathData={statePathData} />
        : null
      }
      {
        countyPathData
        ? <Overlay pathData={countyPathData} />
        : null
      }
    </div>
  );
}

export default GeoPreview;