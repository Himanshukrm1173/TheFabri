# The Fabri homepage motion review

The numbered ranges refer to the 450-point brief. This is a coverage summary. A range includes both implemented work and open ideas. Existing effects are included so future edits can build on them.

| Brief | Current experience | Open work |
|---|---|---|
| 1–25 · Art direction | Crimson woven ribbon, service-specific illustrations, reduced decoration over reading areas | One connected 3D scene across the entire page |
| 26–55 · Hero | Faceted particles, depth-dependent softness, glints, directional scene reveals, interactive video lens and sampled portrait | Shared geometry morphing between all three scenes, physically thick glass |
| 56–95 · Rendering | See the technique breakdown below | Several offline-quality or multi-pass techniques remain open |
| 96–120 · Fabric | Fixed-step 3D cloth, pins, structural, diagonal and bending constraints, wind, gravity, damping, pointer pull, scroll impulse, woven shader | Self-collision, object collisions, cloth directly textured with projects |
| 121–145 · Type | Existing responsive type, kinetic highlights, contrast shadows, menu hierarchy, motion alternatives | Bespoke typeface and variable-width animation |
| 146–170 · Scroll | Small-delta momentum handling, direction reversal, keyboard scrolling, depth layers, scroll-linked reveals | Hardware-specific tuning, complete camera journey |
| 171–190 · Pointer | Project ring, directional screen scrubbing, magnetic controls, lens, fluid trails | Site-wide contextual cursor with drag and play states |
| 191–220 · Work | Live device mockups, project palette, modal entrance from selection, swipe, device modes | Fullscreen editorial sequence, zoom, video thumbnail timeline |
| 221–250 · Services | Expand each existing panel to try the website reveal, film scrub, image wipe, device layout, brand swatches and node flow | Full interactive design editors, storyboard sequences, packaging visualization |
| 251–265 · Navigation | Desktop image previews, active section, matching focus states, menu keyboard handling | Menu-to-section geometry transition |
| 266–295 · Process and about | Scroll-scrubbed footage, clouds, milestone lines, showreel, floating cards | 3D milestone path, changing sunlight and physical card collisions |
| 296–310 · Pricing and inquiry | Delivery-row reveal, field feedback, confirmation animation, in-memory draft recovery on the same page | Full keyboard and error-state testing across browsers |
| 311–325 · Footer | Converging strands, staggered wordmark, interactive refraction, intentional return to top | Seamless cloth-to-logo morph and scene replay |
| 326–350 · Styling | Responsive display styles, contrast, spacing, surfaces, focus indicators | Complete consolidation of existing component-level styles |
| 351–365 · Sound | Opt-in synthesized scene chords with stereo placement, existing hover and click feedback | Custom recorded material sounds and velocity mixing |
| 366–390 · Mobile | Smaller mesh, native touch scroll, touch studies, responsive artwork, static alternatives | Physical Android and iOS validation, adaptive media encodes |
| 391–420 · Performance | Visibility gating, adaptive cloth resolution, shader disposal, direct video scrubbing, lazy portrait | Shared renderer, compression pipeline, worker processing, production monitoring |
| 421–450 · Accessibility and QA | Skip link, reduced motion, dialog focus return, menu and keyboard checks | Screen readers, captions, browser matrix, physical devices, full audit |

## Rendering techniques

- **56–57, 65** · HeroSilk uses a 3D constraint solver and an approximate directional silk highlight.
- **58–64** · Existing procedural turbulence, cloud noise and lens effects include Fresnel, refraction and color separation. Full thin-film interference remains open.
- **66–79** · Particle defocus, atmospheric cloud shading and local lens blur are approximations. No claim of full subsurface scattering, volumetric ray integration, god rays, bloom pipeline, ambient occlusion, dynamic reflection probes, metaballs or ray-marched environments.
- **80–89** · Particle simulation, shader deformation and texture passes are present. Full parallax occlusion, normal-map assets, temporal accumulation and blue-noise sampling remain open.
- **90–95** · Grain, vignettes, lens distortion, stylized caustic highlights and fluid simulation are present. Optical bokeh remains open.

## Verification

From the frontend directory, run `npm run build` and `node --experimental-strip-types --test tests/weave.test.mjs` with Node 24. The solver tests cover stability, pin positions, depth, pointer response and relaxation. They do not measure browser FPS.

Local Chrome checks included ten viewport widths, desktop menu preview, opening all six service panels, reduced motion, unsent draft restoration, project dialog dismissal and footer navigation. One run intentionally blocked external requests. No live inquiry was submitted. Production performance scores and awards have not been verified.
