# Equipment reference library

John · Tenshi Systems

These original, unbranded assemblies are class references. They illustrate form, connectivity and cooling or power paths. They carry no dimensions, equipment ratings, procurement claims or product photography rights.

The website needs only the published assets. To rebuild them offline with Blender 5.3, Python 3.12, FFmpeg and ffprobe, run the following from the source root. Use a scratch directory outside the repository.

```sh
python tools/conduit_media/bake.py ../renders --blender blender
python tools/conduit_media/tours.py ../takes --blender blender
```

Both commands accept `--only` with one or more asset keys. The orbit job exports each material as a separate Draco-compressed mesh. It renders 192 frames with a full turn and no repeated endpoint. The configuration uses Cycles and OptiX on a supported GPU. Each orbit uses H.264, 24 fps and 1280 × 720 with no audio. The WebP comes from the first frame. Tours have separate wide and portrait camera passes with three eight-second chapters. The camera path is independent of the orbit renders.

`cms/midnight/conduit_export.py` lists completed film pairs, three-chapter sets, models and diagrams in the exported asset index. The page requests a model only when the visitor chooses the cutaway tab. The renderer uses the existing Studio Three.js distribution. The local JavaScript decoder in `static/vendor/draco` comes from the glTF variant distributed with Three.js r160. Its [upstream project](https://github.com/google/draco) and [license](../../static/vendor/draco/LICENSE.txt) cover that component.
