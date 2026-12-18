# Ninja Wars art direction

Use [the illustrated art bible](ArtBible.html) for all visual work, including a request for just one asset. Deliver the requested scope in this established style. Keep the portrait mobile browser layout, collecting and progression systems, front-facing 3×3 summon board, fixed side-view combat, three battle cells and existing timing unless the user changes them.

- Draw original silhouettes with two identifying cues. Use hard light from the upper left, grouped blue shadows and selective ink contours. The rule applies to the final frame for 2D and 3D. Leave out photographic grain, smooth shading, busy seams and borrowed designs.
- Use the locked sRGB values in `art.js`. Reuse `panels.js` for shared marks and scenery, `comic.css` for UI treatments and `cinematics.js` for graphic effects. Preserve atlas sizes, IDs, gutters, pivots and cell order on the last page of the bible.
- Check at 390 × 844 and 360 × 640 CSS px. Keep 14 px copy, 12 px short labels and 44 × 44 px targets as minima. Pair hue with shape or text. Keep warning and skill order legible in grayscale and reduced motion.
- For batch checks use `node test-art.cjs`. The README covers offline builds and regenerating the print proof.
