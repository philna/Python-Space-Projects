# UMBRA · Zenith Shadow Clock

How high would a satellite directly overhead have to be to catch the Sun right now?

UMBRA shows two altitudes above mean sea level along the observer’s zenith. At night, compare a satellite’s altitude at an overhead pass with these readings.

| Band | What the satellite sees |
| --- | --- |
| Black · Umbra | Earth hides the entire Sun below the umbra ceiling. |
| Amber · Penumbra | Part of the solar disk is visible between the two readings. |
| Green · Full sunlight | The entire Sun is visible above the upper boundary. |

For example, with boundaries of 390 and 415 km, a satellite at 400 km directly overhead is in partial sunlight. A satellite at the same altitude near the horizon can be in a different lighting regime. Brightness also depends on its range, orientation and reflective surfaces.

## Run locally

Open [index.html](index.html) in a browser after downloading it. All HTML, CSS, JavaScript and geoid data are in that file. No build or dependencies are required.

For browser geolocation, run `python3 -m http.server 8000` from this folder and visit [localhost](http://localhost:8000). Allow location access or enter coordinates and elevation manually. Check the observer fields before reading the clock. Seattle is the default example.

Choose kilometers or miles and live or manual time. Local time follows the device clock even when you enter coordinates elsewhere. Select UTC to compare observations across time zones.

## Model

The calculation uses the WGS84 ellipsoid, an interpolated EGM96 geoid grid and the finite angular size of the Sun. It estimates where the first and last edges of the solar disk clear Earth's limb, ignoring atmospheric refraction and extinction.

Calculations run locally. The optional terrain button sends the entered latitude and longitude to the [Open-Meteo elevation API](https://open-meteo.com/en/docs/elevation-api).
