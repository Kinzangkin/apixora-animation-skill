# Motion clips (Mixamo)

`mixamo_xbot_clips.json`: the `walk`, `idle` and `run` clips from three.js
`examples/models/gltf/Xbot.glb`, a Mixamo character with Mixamo animations.
The mesh is stripped out. The file keeps only the bone rest pose and the
rotation tracks of 27 body bones, plus the Hips translation, resampled to 30 fps.

- Extraction script: the logic is written inline in the session that created it and is not checked in.
  It reads the GLB JSON, resamples the tracks, and drops fingers and the mesh.
- Runtime: `src/three/mixamo_retarget.js` retargets the clips onto any Apixora rig
  that follows the paper/3D rig contract (`darmo_paper`, `darmo_3d`).

## Licence

These are Mixamo (Adobe) animations. They come from the three.js example model, whose
licence notes state that its Mixamo assets may be used in projects royalty-free.
Do not redistribute the clip file on its own as an animation pack.

## Adding more Mixamo clips (plant, wave, jump …)

1. Download from mixamo.com (login required) as **FBX Binary, Without Skin, 30 fps**.
   Turn **In Place** on for locomotion.
2. Put the file in `src/assets/motions/raw/`.
3. Convert it to a clips JSON with the same structure (bones + tracks).
   `mixamo_retarget.js` accepts any Mixamo skeleton, because the bone names are standard.
