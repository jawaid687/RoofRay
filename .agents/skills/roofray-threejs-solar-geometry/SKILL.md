---
name: roofray-threejs-solar-geometry
description: Use for RoofRay scene geometry, camera framing, 3D roof picking, Blender asset placement, or the connection between rendered roofs and shadow geometry.
---

# RoofRay 3D and solar geometry

- **Inspect the relevant path.** For framing and picking, start with `src/three/CameraController.tsx`, `cameraFraming.ts`, and `BuildingMesh.tsx`. For occlusion or placement, trace `src/data/buildings.ts` into `src/simulation/shadowRaycaster.ts` or `roofGrid.ts`. For GLBs, read `src/three/assets/manifest.ts` and `assets/blender/build_assets.py` only as needed.
- **Procedure.** Classify the change as camera, rendering, or simulation geometry before editing. Use the building data as the simulation reference. Asset units are metres, with Y up, east +X and north −Z. For a camera or rendering change, keep the model and simulation coordinates aligned and compare the same roof and sun time before and after.
- **Tests.** Start with `tests/cameraFocus.test.ts` for framing, `tests/buildingLayout.test.ts` and `tests/parapetShading.test.ts` for geometry, or `tests/assetPipeline.test.ts` and `tests/streetLayout.test.ts` for scenery. Run the relevant placement or shading suite when its inputs change. Follow the desktop browser procedure in `ROOFRAY_HANDOFF.md` section D. Check actual roof clicks for picking changes and block GLB downloads once to check fallback when changing asset loading.
- **Failure conditions.** A render-only change alters shadow or yield results, a model diverges from its simulation footprint, or the visible roof cannot be selected or used as intended.
- **Completion.** Record the affected roofs, the observed browser behavior, and the before/after shading result for the same inputs. Use the repository verification gate before closing the milestone.
