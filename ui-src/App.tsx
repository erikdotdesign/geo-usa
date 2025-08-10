import { useState, useEffect } from "react";
import { feature } from "topojson-client";
import { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Feature } from "geojson";
import nationTopoJSON from "us-atlas/nation-10m.json";
import statesTopoJSON from "us-atlas/states-10m.json";
import countiesTopoJSON from "us-atlas/counties-10m.json";
import Select from "./Select";
import Button from "./Button";
import Control from "./Control";
import "./App.css";
import { getRelPathData, getPathGenerator, getStateCode } from "./helpers";

const App = () => {
  const [state, setState] = useState<string>("");
  const [states, setStates] = useState<{ id: string; name: string; }[]>([]);
  const [county, setCounty] = useState<string>("");
  const [counties, setCounties] = useState<{ id: string; name: string; }[]>([]);
  const [includeStateBorders, setIncludeStateBorders] = useState<boolean>(true);
  const [includeCountyBorders, setIncludeCountyBorders] = useState<boolean>(false);
  const [nationPathData, setNationPathData] = useState<string | null>(null);
  const [statePathData, setStatePathData] = useState<{name: string; pathData: string}[]>([]);
  const [countyPathData, setCountyPathData] = useState<
    Record<string, { state: string; counties: { name: string; pathData: string }[] }>
  >({});

  const nationTopology = nationTopoJSON as unknown as Topology<{ nation: GeometryCollection }>;
  const nationFeatures: FeatureCollection = feature(nationTopology, nationTopology.objects.nation);

  const statesTopology = statesTopoJSON as unknown as Topology<{ states: GeometryCollection }>;
  const statesFeatures: FeatureCollection = feature(statesTopology, statesTopology.objects.states);

  const countiesTopology = countiesTopoJSON as unknown as Topology<{ counties: GeometryCollection }>;
  const countiesFeatures: FeatureCollection = feature(countiesTopology, countiesTopology.objects.counties);

  const ALBER_STATES = new Set([ "02" ]); // Alaska

  useEffect(() => {
    parent.postMessage({ pluginMessage: { type: "load-storage", key: "cache" } }, "*");
    window.onmessage = (event) => {
      const msg = event.data.pluginMessage;
      if (msg.type === "storage-loaded") {
        if (msg.key === "cache" && msg.value) {
          setState(msg.value.state);
          setCounty(msg.value.county);
          setIncludeStateBorders(msg.value.includeStateBorders);
          setIncludeCountyBorders(msg.value.includeCountyBorders);
        };
      }
    };
    const stateList = statesFeatures.features
      .map((c) => ({
        id: c.id as string,
        name: (c.properties as any).name || "Unnamed"
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const countiesList = countiesFeatures.features
      .map((c) => ({
        id: c.id as string,
        name: (c.properties as any).name || "Unnamed"
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setStates(stateList);
    setCounties(countiesList);
  }, []);

  const handleNationPathData = () => {
    if (!state && !county) {
      const pathGenerator = getPathGenerator(nationFeatures.features, "geoAlbersUsa");
      const pathData = getRelPathData(pathGenerator, nationFeatures.features);
      setNationPathData(pathData);
    } else {
      setNationPathData(null);
    }
  };

  const handleStatePathData = () => {
    if (state) {
      if (county) {
        setStatePathData([]);
        return;
      };
      const useAlbers = ALBER_STATES.has(state);
      const selectedFeature = statesFeatures.features.find((f: any) => f.id === state) as Feature;
      const pathGenerator = getPathGenerator(selectedFeature, useAlbers ? "geoAlbersUsa" : "geoMercator");
      setStatePathData([{
        name: (selectedFeature.properties as any).name,
        pathData: getRelPathData(pathGenerator, selectedFeature)
      }]);
    } else {
      if (includeStateBorders) {
        const pathGenerator = getPathGenerator(statesFeatures.features, "geoAlbersUsa");
        setStatePathData(statesFeatures.features.map((feature) => ({
          name: (feature.properties as any).name,
          pathData: getRelPathData(pathGenerator, feature)
        })).filter((e) => e.pathData).sort((a, b) => a.name.localeCompare(b.name)));
      } else {
        setStatePathData([]);
      }
    }
  };

  const handleCountyPathData = () => {
    if (county) {
      const selectedFeature = countiesFeatures.features.find((f: any) => f.id === county) as Feature;
      const stateCode = getStateCode(selectedFeature.id as string);
      const pathGenerator = getPathGenerator(selectedFeature, "geoMercator");
      setCountyPathData({
        [stateCode]: {
          state,
          counties: [{ 
            name: (selectedFeature.properties as any).name,  
            pathData: getRelPathData(pathGenerator, selectedFeature)
          }]
        }
      });
    } else {
      if (includeCountyBorders) {
        let features;
        let useAlbers;
        if (!state) {
          useAlbers = true;
          features = countiesFeatures.features;
        } else {
          useAlbers = ALBER_STATES.has(state);
          features = countiesFeatures.features.filter((f: any) =>
            f.id.startsWith(state)
          );;
        }
        const pathGenerator = getPathGenerator(features, useAlbers ? "geoAlbersUsa" : "geoMercator");
        const groupedByState = features.reduce((acc, countyFeature) => {
          const stateCode = getStateCode(countyFeature.id as string);
          const stateName = (states.find((s) => s.id === stateCode) as any).name;
          const pathData = getRelPathData(pathGenerator, countyFeature) as string;
          // Only add state if counties have valid pathData
          if (pathData) {
             if (!acc[stateCode]) {
              acc[stateCode] = { state: stateName, counties: [] };
            }
            acc[stateCode].counties.push({
              name: (countyFeature.properties as any).name,
              pathData
            });
          }
          return acc;
        }, {} as Record<string, { state: string; counties: { name: string; pathData: string }[] }>);
        // Sort each continent group alphabetically by country name
        for (const state in groupedByState) {
          groupedByState[state].counties.sort((a, b) => a.name.localeCompare(b.name));
        }
        setCountyPathData(groupedByState);
      } else {
        setCountyPathData({});
      }
    }
  };

  useEffect(() => {
    handleNationPathData();
    handleStatePathData();
    handleCountyPathData();
    parent.postMessage({
      pluginMessage: { type: "save-storage", key: "cache", value: {
        state,
        county,
        includeStateBorders,
        includeCountyBorders
      }},
    }, "*");
  }, [state, county, includeStateBorders, includeCountyBorders]);

  const handleSetState = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState(e.target.value);
    setCounty("");
  };

  const handleSetCounty = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCounty(e.target.value);
  };

  const createGeoShape = () => {
    const pathData = nationPathData || statePathData || countyPathData;
    if (pathData) {
      parent.postMessage(
        { 
          pluginMessage: { 
            type: "create-geo-usa", 
            pathData: {
              nationPathData,
              statePathData,
              countyPathData
            }
          } 
        },
        "*"
      );
    }
  };

  return (
    <main className="c-app">
      <section className="c-app__body">
        <div className="c-app__logo">
          geo-usa
        </div>
        <div className="c-control-group">
          <Select
            label="State"
            value={state}
            onChange={handleSetState}>
            <option value="">All states</option>
            {
              states.map((state) => (
                <option 
                  key={state.id}
                  value={state.id}>
                  {state.name}
                </option>
              ))
            }
          </Select>
          {
            state
            ? <Select
                label="County"
                value={county}
                onChange={handleSetCounty}>
                <option value="">All counties</option>
                {
                  counties
                    .filter(c => c.id.startsWith(state))
                    .map((county) => (
                      <option 
                        key={county.id}
                        value={county.id}>
                        {county.name}
                      </option>
                    ))
                }
              </Select>
            : null
          }
        </div>
        {
          !state
          ? <Control
              as="input"
              type="checkbox"
              label="Include state borders"
              checked={includeStateBorders}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIncludeStateBorders(e.target.checked)} />
          : null
        }
        {
          !county
          ? <Control
              as="input"
              type="checkbox"
              label="Include county borders"
              checked={includeCountyBorders}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIncludeCountyBorders(e.target.checked)} />
          : null
        }
        <div className="c-app__geo-preview">
          <svg>
            <path d={nationPathData ? nationPathData : ""} />
          </svg>
          <svg>
            {
              statePathData.map((v) => (
                <path d={v.pathData} />
              ))
            }
          </svg>
          <svg>
            {Object.entries(countyPathData).map(([stateCode, obj]) => (
              <g key={stateCode}>
                {obj.counties.map((v) => (
                  <path key={v.name} d={v.pathData} />
                ))}
              </g>
            ))}
          </svg>
        </div>
      </section>
      <footer className="c-app__footer">
        <Button 
          type="primary"
          onClick={createGeoShape}>
          Add to document
        </Button>
      </footer>
    </main>
  );
}

export default App;