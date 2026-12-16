# PHOBOS / Wireframe

Interactive black-and-white scientific 3D wireframe viewer of Mars's moon Phobos.
[Hosted version](https://phobos-wireframe.philna.chatgpt.site).

## Run locally

From this folder, using Python 3:

```sh
python3 -m pip install -r requirements.txt
python3 build_mesh.py
python3 -m http.server 8000
```

Open http://localhost:8000 in a WebGL 2-capable browser. The one-time build downloads the original scientific OBJ and creates the three required binary mesh assets locally. To use a previously downloaded 148 m v004 OBJ, run `python3 build_mesh.py --obj /path/to/phobos_g_148m_spc_obj_0000n00000_v004.obj`. There are no browser-side third-party libraries or runtime network dependencies once the assets are generated.

Drag to rotate about X and Y, Shift-drag to roll, and scroll or pinch to zoom. Individual X/Y/Z sliders allow all-axis control. Select sparse, medium or full density; toggle X-ray, vertices, spin and the monolith locator.

## Scientific provenance

Ernst et al. (2023), *High-resolution shape models of Phobos and Deimos from stereophotoclinometry*, [doi:10.1186/s40623-023-01814-7](https://doi.org/10.1186/s40623-023-01814-7). Source: Johns Hopkins APL [Small Body Mapping Tool](https://sbmt.jhuapl.edu/shared-files/), Phobos global shape v004, native 148 m OBJ. The source archive bundles the 73 m and 148 m models: the builder extracts the 148 m member.

- **Sparse**: 1,700 selected original vertices; 3,396 triangles.
- **Medium**: 8,500 selected original vertices; 16,996 triangles.
- **Full**: 98,306 original vertices; 196,608 original triangles; native 148 m grid.

Sparse and medium select actual source vertices nearest evenly distributed unit-sphere directions and regenerate triangular connectivity on those directions. They simplify small-scale relief; they are visualization meshes, not independent measurements. Full retains original mesh geometry, normalized by 14 km for rendering only. No shaded surface is rendered.

The monolith marker is approximate (15° N, 14° W), based on the intersection from the 73 m global model at (11.582804, −2.887917, 3.198615) km; it is not a reconstructed rock or a verified survey location. See [MOC image 55103 location annotation](https://commons.wikimedia.org/wiki/File:Monolith55103h-crop.jpg) and [NASA boulder photograph](https://www.jpl.nasa.gov/images/pia04746-boulders-on-phobos/).
