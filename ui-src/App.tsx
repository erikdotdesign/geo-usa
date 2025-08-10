import { useState, useEffect } from "react";
import * as d3 from "d3-geo";
import { feature, merge } from "topojson-client";
import states10m from "us-atlas/states-10m.json";
import usNation10m from "us-atlas/nation-10m.json";
import counties10m from "us-atlas/counties-10m.json";
import Select from "./Select";
import Button from "./Button";
import Control from "./Control";
import GeoPreview from "./GeoPreview";
import "./App.css";
import { getPathData } from "./helpers";

const App = () => {
  const [state, setState] = useState<string>("");
  const [states, setStates] = useState([]);
  const [county, setCounty] = useState<string>("");
  const [counties, setCounties] = useState([]);
  const [includeStateBorders, setIncludeStateBorders] = useState<boolean>(false);
  const [includeCountyBorders, setIncludeCountyBorders] = useState<boolean>(false);
  const [countryPathData, setCountryPathData] = useState<string | null>(null);
  const [statePathData, setStatePathData] = useState<string | null>(null);
  const [countyPathData, setCountyPathData] = useState<string | null>(null);

  useEffect(() => {
    const statesGeo = feature(states10m as any, states10m.objects.states).features;
    const countiesGeo = feature(counties10m as any, counties10m.objects.counties).features;
    const stateList = statesGeo
      .map((c) => ({
        id: c.id,
        name: c.properties.name || "Unnamed"
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const countiesList = countiesGeo
      .map((c) => ({
        id: c.id,
        name: c.properties.name || "Unnamed"
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setStates(stateList);
    setCounties(countiesList);
  }, []);

  const handleCountryPathData = () => {
    if (!state && !county) {
      const usNationGeo = feature(usNation10m, usNation10m.objects.nation);
      const pathData = getPathData(usNationGeo.features, "geoAlbersUsa");
      setCountryPathData(pathData);
    } else {
      setCountryPathData(null);
    }
  };

  const handleStatePathData = () => {
    const statesGeo = feature(states10m, states10m.objects.states);
    if (state) {
      if (county) {
        setStatePathData(null);
        return;
      };
      const ALBER_STATES = new Set([ "02" ]); // Alaska
      const useAlbers = ALBER_STATES.has(state);
      const selected = statesGeo.features.find((f: any) => f.id === state);
      const pathData = getPathData([selected], useAlbers ? "geoAlbersUsa" : "geoMercator");
      setStatePathData(pathData);
    } else {
      if (includeStateBorders) {
        const pathData = getPathData(statesGeo.features, "geoAlbersUsa");
        setStatePathData(pathData);
      } else {
        setStatePathData(null);
      }
    }
  };

  const handleCountyPathData = () => {
    const countiesGeo = feature(counties10m, counties10m.objects.counties);
    if (county) {
      const selected = countiesGeo.features.find((f: any) => f.id === county);
      const pathData = getPathData([selected], "geoMercator");
      setCountyPathData(pathData);
    } else {
      if (includeCountyBorders) {
        let features;
        let useAlbers;
        if (!state) {
          useAlbers = true;
          features = countiesGeo.features;
        } else {
          const ALBER_STATES = new Set([ "02" ]); // Alaska
          useAlbers = ALBER_STATES.has(state);
          features = countiesGeo.features.filter((f: any) =>
            f.id.startsWith(state)
          );;
        }
        const pathData = getPathData(features, useAlbers ? "geoAlbersUsa" : "geoMercator");
        setCountyPathData(pathData);
      } else {
        setCountyPathData(null);
      }
    }
  };

  useEffect(() => {
    handleCountryPathData();
    handleStatePathData();
    handleCountyPathData();
  }, [state, county, includeStateBorders, includeCountyBorders]);

  const handleSetState = (e) => {
    setState(e.target.value);
    setCounty("");
  };

  const handleSetCounty = (e) => {
    setCounty(e.target.value);
  };

  const createGeoShape = () => {
    const pathData = statePathData || countyPathData;
    if (pathData) {
      parent.postMessage(
        { 
          pluginMessage: { 
            type: "create-geo-shape", 
            pathData: {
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
        <GeoPreview
          countryPathData={countryPathData}
          statePathData={statePathData}
          countyPathData={countyPathData} />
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