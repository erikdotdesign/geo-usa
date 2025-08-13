# Geo USA

**geo-usa** is a Figma plugin that lets you insert **Mercator** or **Albers USA** projection vector maps of the United States — from the national outline all the way down to individual counties — right inside your designs.

![Screenshot](geo-usa-cover.png)

## Features

- **Full U.S. Coverage** — Insert:
  - Entire USA
  - All states
  - All counties
  - A single state (with or without counties)
  - A single county
- **Nation → State Toggle** — Include or exclude state boundaries when adding the U.S. outline.
- **Nation/State → County Toggle** — Include or exclude all counties for the nation or for a single state.
- **Organized Layers** — All shapes are grouped and named by their state and/or county.
- **Light/Dark Theme Support** — Plugin UI matches your Figma theme.
- **Dynamic Vector Scaling** — Scales to your selection or to the viewport if nothing is selected.
- **Auto Contrast Fill** — Ensures optimal readability against your page background.

## Usage

1. Open **geo-usa** in Figma.
2. Select the map type:
   - USA (with optional states and/or counties)
   - Single state (with optional counties)
   - Single county
3. Click **Insert** — the map will appear in your file, scaled to your selection or viewport and styled for maximum contrast.

## Notes

- Layer names match state and county names for easy search and styling.
- This plugin focuses on accuracy, not simplified shapes — small counties and coastal details are preserved.

## Related Plugins

- [geo-globe](https://github.com/erikdotdesign/geo-globe) – Earth globe vectors
- [geo-country](https://github.com/erikdotdesign/geo-country) – Continent/country vectors

## Dev Info

Built with:

- D3
- TypeScript
- React
- Vite
- colorjs.io
- esbuild
- Figma Plugin API

## License

MIT License