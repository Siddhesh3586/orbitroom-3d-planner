# OrbitRoom — 3D Room Planner

**Live:** https://siddhesh3586.github.io/orbitroom-3d-planner/

Design your room before lifting a single piece of furniture. Drag pieces on
the top-down floor plan and the same room rebuilds instantly in an orbitable
3D view — software-3D isometric boxes on canvas, no WebGL, no uploads.

## Features
- **Synced plan + 3D** — drag on the floor plan (6-inch snap), orbit/zoom the
  3D view, camera presets (Corner / Front / Top) and auto-orbit
- **12 furniture pieces** — sofa, bed, desk, wardrobe, TV unit, rug, plant,
  lamp and more, each with real-world footprints in feet
- **Smart placement** — new pieces auto-find the first free spot; overlaps are
  flagged red on both views with a warning badge
- **Layout score /100** — overlap penalties, floor-usage sweet spot and
  wall-hugging bonus, with designer tips in Hinglish
- **Room controls** — width/depth sliders, 6 wall colours, 3 floors
  (oak / walnut / tile), sunlight slider that moves shadows and window glow
- **4 presets** — Living, Bedroom, Study, Studio
- **Budget estimate** — rough sample prices, clearly labelled as andaaz
- **Save & share** — layouts in localStorage, shareable link encodes the whole
  layout in the URL hash, PNG snapshot export
- Keyboard: `R` rotate, `Delete` remove, arrow keys orbit the 3D view

Built with plain HTML/CSS/vanilla JS + GSAP entrance motion.
Project #78 of Siddhesh's 100 live projects.
