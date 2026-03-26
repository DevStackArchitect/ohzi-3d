# OHZI 3D — Developer Guide

A complete walkthrough of how this interactive 3D helmet showcase works. Written for developers who want to understand the architecture, animation techniques, and how to make changes.

---

## Table of Contents

1. [Big Picture — How Everything Fits Together](#1-big-picture)
2. [Project Structure](#2-project-structure)
3. [The Tech Stack (What Each Library Does)](#3-the-tech-stack)
4. [The Render Pipeline — From Scroll to Pixels](#4-the-render-pipeline)
5. [Deep Dive: Each Component Explained](#5-deep-dive-each-component)
   - [Scene.tsx — The Canvas Wrapper](#scenetsxthe-canvas-wrapper)
   - [HelmetModel.tsx — The Core Experience](#helmetmodeltsx--the-core-experience)
   - [Particles.tsx — Ambient Dust](#particlestsx--ambient-dust)
   - [Effects.tsx — Post-Processing](#effectstsx--post-processing)
   - [Lights.tsx — Studio Lighting](#lightstsx--studio-lighting)
   - [ContentOverlay.tsx — HTML Over 3D](#contentoverlaytsx--html-over-3d)
   - [Modal.tsx — Part Detail Popup](#modaltsx--part-detail-popup)
   - [Loader.tsx — Loading Screen](#loadertsx--loading-screen)
   - [Cursor.tsx — Custom Cursor](#cursortsx--custom-cursor)
6. [Key Concepts You Need to Understand](#6-key-concepts)
   - [Loading 3D Models (GLTF/GLB)](#loading-3d-models-gltfglb)
   - [Geometry Splitting — How Parts Are Created](#geometry-splitting--how-parts-are-created)
   - [The Animation Loop (useFrame)](#the-animation-loop-useframe)
   - [Lerp — The Secret Behind Smooth Movement](#lerp--the-secret-behind-smooth-movement)
   - [Smoothstep — Better Than Linear](#smoothstep--better-than-linear)
   - [The Scroll Bridge (scrollStore)](#the-scroll-bridge-scrollstore)
   - [useRef vs useState for Animations](#useref-vs-usestate-for-animations)
7. [Common Changes — How-To Guide](#7-common-changes)
8. [Performance Tips](#8-performance-tips)
9. [Debugging Tips](#9-debugging-tips)

---

## 1. Big Picture

This website is a 3D product showcase. A battle-damaged sci-fi helmet rotates as you scroll, and at the end of the scroll it separates into individually clickable parts. Here is the flow:

```
User scrolls
    ↓
drei's ScrollControls captures the scroll event
    ↓
scroll.offset updates (a number from 0 to 1)
    ↓
HelmetModel reads scroll.offset every frame (~60fps)
    ↓
0–70% scroll: helmet rotates (Y-axis from 0 to 2.5π)
70–100% scroll: parts drift apart (explode view)
    ↓
scrollStore.progress gets updated (shared state)
    ↓
ContentOverlay reads scrollStore via requestAnimationFrame
    ↓
HTML text sections fade in/out based on progress
```

**User clicks a part:**

```
Click event on a mesh → HelmetPart.handleClick()
    ↓
Emits HelmetPartData { id, title, description, color }
    ↓
page.tsx receives it, sets state
    ↓
Modal component renders with AnimatePresence fade-in
```

Two worlds are rendered simultaneously:

- **3D World** (WebGL via Three.js): The helmet (split into 5 parts), particles, studio lighting, post-processing
- **HTML World** (React DOM): Navigation bar, text overlays, loading screen, modal, custom cursor

They are synced through a shared `scrollStore` object.

---

## 2. Project Structure

```
app/
├── page.tsx                    ← Homepage — composes everything
├── layout.tsx                  ← Root layout, fonts, metadata
├── globals.css                 ← Global styles, CSS variables
└── about/page.tsx              ← Static about page

components/
├── three/                      ← Everything inside the WebGL canvas
│   ├── Scene.tsx               ← Canvas + ScrollControls wrapper
│   ├── Experience.tsx          ← Combines all 3D components
│   ├── HelmetModel.tsx         ← GLTF loading, geometry splitting, rotation, explode, click
│   ├── Particles.tsx           ← 400 floating dust particles (sphere distribution)
│   ├── Effects.tsx             ← Bloom, vignette, chromatic aberration
│   └── Lights.tsx              ← Studio 3-point lighting
├── ui/                         ← Regular HTML/React components
│   ├── Loader.tsx              ← Loading screen with progress bar
│   ├── Navigation.tsx          ← Fixed top nav bar
│   ├── ContentOverlay.tsx      ← Text sections that fade in/out with scroll
│   ├── ScrollIndicator.tsx     ← "Scroll to explore" hint
│   ├── Modal.tsx               ← Part detail popup (click a helmet part)
│   └── Cursor.tsx              ← Custom mouse cursor

public/
└── models/
    └── DamagedHelmet.glb       ← Free CC BY 4.0 GLTF model from Khronos Group

hooks/
├── useScrollProgress.ts        ← Smooth scroll progress (inside R3F)
└── useIsMobile.ts              ← Mobile detection

lib/
├── utils.ts                    ← Math helpers (lerp, clamp, smoothstep, mapRange)
└── scrollStore.ts              ← Shared scroll state bridge
```

**Key rule:** Components in `three/` can ONLY be rendered inside a `<Canvas>`. Components in `ui/` are normal React components that render HTML.

---

## 3. The Tech Stack

| Library | What It Does | Where It's Used |
|---------|-------------|-----------------|
| **Three.js** | Low-level 3D engine. Creates meshes, geometries, materials, cameras, lights. | Everywhere in `components/three/` |
| **@react-three/fiber (R3F)** | React renderer for Three.js. Lets you write Three.js as JSX components. `<mesh>`, `<pointLight>`, etc. are R3F elements. | `Scene.tsx`, all 3D components |
| **@react-three/drei** | Helper library for R3F. Provides `ScrollControls`, `useScroll`, `useGLTF`, `Preload`, etc. | `Scene.tsx`, `HelmetModel.tsx` |
| **@react-three/postprocessing** | Screen-space effects (bloom, vignette, chromatic aberration). Applied after the 3D scene renders. | `Effects.tsx` |
| **Framer Motion** | React animation library for HTML elements. Powers fade-ins, spring animations, `AnimatePresence`. | `Loader.tsx`, `Modal.tsx`, `Navigation.tsx`, `ScrollIndicator.tsx` |
| **Next.js** | React framework. Provides routing, server components, dynamic imports. | `app/`, `layout.tsx` |
| **Tailwind CSS v4** | Utility CSS framework. Used sparingly (mostly `hidden md:flex` for responsive nav). | `globals.css`, `Navigation.tsx` |

---

## 4. The Render Pipeline

Every single frame (ideally 60 times per second), this happens:

```
┌─────────────────────────────────────────────────┐
│  1. useFrame callbacks run (in order of mount)   │
│     - HelmetModel: rotate group, sync scroll     │
│     - HelmetPart (×5): explode offset, emissive  │
│     - Lights: pulse rim light intensity          │
│     - Particles: drift positions                 │
├─────────────────────────────────────────────────┤
│  2. Three.js renders the scene to a framebuffer  │
├─────────────────────────────────────────────────┤
│  3. Post-processing applies screen effects       │
│     - Bloom → ChromaticAberration → Vignette     │
├─────────────────────────────────────────────────┤
│  4. Final image drawn to the <canvas> element    │
├─────────────────────────────────────────────────┤
│  5. React DOM updates (if state changed)         │
│     - ContentOverlay reads scrollStore.progress  │
│     - Sections fade in/out via opacity + transform│
└─────────────────────────────────────────────────┘
```

---

## 5. Deep Dive: Each Component

### Scene.tsx — The Canvas Wrapper

**File:** `components/three/Scene.tsx`

This is the entry point for all 3D content. It sets up:

```tsx
<Canvas>                          // Creates the WebGL renderer + scene
  <ScrollControls pages={4}>      // Creates a virtual scrollable area (4x viewport height)
    <Experience />                 // All 3D content lives in here
  </ScrollControls>
</Canvas>
```

**Key settings explained:**

```tsx
camera={{ position: [0, 0.2, 3.2], fov: 50, near: 0.1, far: 100 }}
// position: Fixed camera slightly above center, looking at origin
// fov: 50 degrees — narrower than default 75, gives a product-photography feel
// near/far: Clipping planes

dpr={[1, 2]}
// Device Pixel Ratio range. On Retina screens (dpr=2), renders at 2x.

gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
// antialias: Smooth jagged edges
// alpha: false = opaque background (slightly faster)
// powerPreference: Use the dedicated GPU if available
```

**ScrollControls** creates an invisible scrollable `<div>` over the canvas. When the user scrolls, it updates `scroll.offset` from `0` (top) to `1` (bottom). The `pages={4}` means the total scroll distance is 4x the viewport height.

**To change:** Want more scroll distance? Increase `pages`. Want faster scrolling? Decrease `damping`.

---

### HelmetModel.tsx — The Core Experience

**File:** `components/three/HelmetModel.tsx`

This is the heart of the project. It does four major things:

1. **Loads a GLTF model** (the Damaged Helmet)
2. **Splits the geometry into 5 clickable parts**
3. **Rotates the helmet based on scroll** (0–70%)
4. **Explodes the parts apart** (70–100%)

#### Loading the Model

```tsx
const gltf = useGLTF("/models/DamagedHelmet.glb");

// useGLTF (from drei) loads and caches the GLTF file.
// Returns: { scene, nodes, materials, animations }
// The model is preloaded at module init: useGLTF.preload(MODEL_PATH)
```

The GLTF is a standard 3D file format containing meshes, materials, and textures. The Damaged Helmet has a single mesh with a PBR (Physically Based Rendering) material including albedo, normal, metalness/roughness, emissive, and AO texture maps.

#### Splitting the Geometry

The model is one single mesh. To make individual parts clickable and separable, we split it into 5 pieces based on where each triangle face sits in 3D space:

```tsx
function classifyFace(cx, cy, cz) {
  if (cy > 0.3) return 0;                                      // Top shell
  if (cz < -0.15 && cy > -0.45 && Math.abs(cx) < 0.7) return 1; // Visor
  if (cx < -0.4) return 2;                                     // Left guard
  if (cx > 0.4) return 3;                                      // Right guard
  return 4;                                                     // Back/chin
}
```

For each triangle in the original mesh:
1. Compute the face centroid (average of 3 vertex positions)
2. Classify it into one of 5 parts based on position
3. Copy all vertex attributes (position, normal, UV, tangent) to a new `BufferGeometry`

This produces 5 separate meshes that each get their own cloned material (so hover glow can be applied independently).

#### Scroll-Driven Rotation

```tsx
useFrame(({ clock }) => {
  smoothOffset.current.value +=
    (scroll.offset - smoothOffset.current.value) * 0.06;
  //                                               ^^^^
  // 6% catch-up per frame — smooth, cinematic rotation lag

  const s = smoothOffset.current.value;

  // Map 0–0.7 scroll to 0–2.5π rotation (about 1.25 full turns)
  const rotationT = Math.min(s / 0.7, 1);
  groupRef.current.rotation.y = rotationT * Math.PI * 2.5;

  // Subtle tilt for organic feel
  groupRef.current.rotation.x =
    Math.sin(s * Math.PI * 2) * 0.08 + Math.sin(clock.elapsedTime * 0.3) * 0.02;
});
```

#### Explode Effect

Each `HelmetPart` reads the same scroll value and computes its own offset:

```tsx
// Inside each HelmetPart's useFrame:
const explodeRaw = Math.max(0, (scroll - 0.7) / 0.3);
// When scroll < 0.7 → 0 (no explosion)
// When scroll = 0.85 → 0.5 (halfway)
// When scroll = 1.0 → 1.0 (fully exploded)

const explode = smoothstep(0, 1, explodeRaw);
// Smoothstep eases the movement — accelerates then decelerates

meshRef.current.position.set(
  def.explodeDir[0] * explode,  // e.g., visor moves along [0, 0.2, 1.8]
  def.explodeDir[1] * explode,
  def.explodeDir[2] * explode
);
```

Each part has a unique `explodeDir` vector that determines which direction it drifts:

| Part | Direction | Visual Result |
|------|-----------|---------------|
| Top Shell | `[0, 1.6, 0.3]` | Lifts up and slightly forward |
| Visor | `[0, 0.2, 1.8]` | Pushes forward toward the camera |
| Left Guard | `[-1.6, 0.2, 0]` | Slides left |
| Right Guard | `[1.6, 0.2, 0]` | Slides right |
| Back/Chin | `[0, -1.0, -1.2]` | Drops down and back |

#### Hover & Click

Each part handles pointer events independently:

```tsx
// Hover: animate emissive glow toward the part's accent color
const targetEmissive = hovered ? 2.0 : 0.6;
material.emissiveIntensity += (targetEmissive - material.emissiveIntensity) * 0.1;

if (hovered) material.emissive.lerp(hoverColor, 0.05);
else material.emissive.lerp(defaultColor, 0.05);

// Click: emit part data up to the page
handleClick = (e) => {
  e.stopPropagation();
  onSelect({ id, title, description, color });
};
```

**To change:**
- **Rotation amount:** Change `Math.PI * 2.5` (currently 1.25 full rotations).
- **Explode start point:** Change the `0.7` threshold (e.g., `0.6` for earlier explosion).
- **Explode directions:** Edit the `explodeDir` vectors in `PART_DEFS`.
- **Part boundaries:** Adjust the threshold numbers in `classifyFace()`.
- **Part descriptions:** Edit the `PART_DEFS` array.
- **Swap the model:** Replace `DamagedHelmet.glb` in `public/models/` and update `MODEL_PATH`. If the new model has multiple meshes, the splitting logic may need adjustment.

---

### Particles.tsx — Ambient Dust

**File:** `components/three/Particles.tsx`

400 tiny dots distributed in a sphere around the helmet, slowly drifting.

**How it works:**

1. **Initialization** (runs once via `useMemo`):

```tsx
// Place 400 particles in a spherical shell (radius 2.5 to 6.5)
const theta = Math.random() * Math.PI * 2;          // Random longitude
const phi = Math.acos(2 * Math.random() - 1);       // Uniform latitude
const r = 2.5 + Math.random() * 4;                  // Radius range

pos[i3]     = r * Math.sin(phi) * Math.cos(theta);  // X
pos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);  // Y
pos[i3 + 2] = r * Math.cos(phi);                    // Z
```

2. **Animation** (runs 60fps via `useFrame`):

```tsx
arr[i3]     += Math.sin(t * speed + phase) * 0.0008;  // X drift
arr[i3 + 1] += Math.cos(t * speed + phase) * 0.0008;  // Y drift
arr[i3 + 2] += Math.sin(t * 0.04 + phase) * 0.0004;  // Z drift (very slow)
posAttr.needsUpdate = true;  // Tell Three.js to re-upload to GPU
```

3. **Rendering:**

```tsx
<pointsMaterial
  size={0.02}                          // Tiny dots
  color="#aaeeff"                       // Light cyan
  transparent opacity={0.3}            // Semi-transparent
  blending={THREE.AdditiveBlending}    // Bright where particles overlap
  depthWrite={false}                   // Don't block other objects
/>
```

**To change:**
- **Particle count:** Change `PARTICLE_COUNT`. More = denser, but costs GPU.
- **Distribution radius:** Change the `2.5` and `4` in the radius calculation.
- **Particle size:** Change `size={0.02}`.
- **Color:** Change `color="#aaeeff"`.

---

### Effects.tsx — Post-Processing

**File:** `components/three/Effects.tsx`

Screen-space effects applied AFTER the 3D scene renders. Think of it like Instagram filters for your 3D scene.

```
Raw 3D render → Bloom → Chromatic Aberration → Vignette → Noise → Final output
```

| Effect | What It Does | Visible Result |
|--------|-------------|----------------|
| **Bloom** | Bright areas bleed light outward | Helmet emissive areas and lights glow |
| **Chromatic Aberration** | Splits RGB channels slightly | Subtle color fringing at edges (like a camera lens) |
| **Vignette** | Darkens the corners of the screen | Draws attention to the center, cinematic feel |
| **Noise** | Adds film grain | Subtle texture, prevents color banding |

On mobile, only Bloom and Vignette are used (ChromaticAberration and Noise are disabled to save GPU).

**To change:**
- **More glow:** Increase Bloom `intensity` or lower `luminanceThreshold`.
- **More film grain:** Increase Noise `opacity`.
- **Darker corners:** Increase Vignette `darkness`.
- **Disable an effect:** Remove its JSX element.

---

### Lights.tsx — Studio Lighting

**File:** `components/three/Lights.tsx`

A classic 3-point lighting setup optimized for showcasing the helmet:

```
Ambient Light (dim dark blue)           → Base visibility so nothing is pure black
├── Directional Light (upper right)     → Key light — warm, primary illumination
├── Directional Light (left)            → Fill light — cool teal, softens shadows
├── PointLight (behind, above)          → Rim / back light — red, dramatic edge glow
└── PointLight (below, front)           → Under-fill — green, illuminates chin details
```

The rim light pulses subtly for a living feel:

```tsx
useFrame(({ clock }) => {
  rimRef.current.intensity = 2.5 + Math.sin(clock.elapsedTime * 0.8) * 0.3;
});
```

**To change:**
- **Brighter scene:** Increase `ambientLight intensity` above `0.15`.
- **Key light warmth:** Change the `color="#ffeedd"` on the key directional light.
- **Rim light color:** Change `color="#ff6b6b"` for a different accent.
- **Add a light:** Add another `<pointLight>` or `<spotLight>` element.

---

### ContentOverlay.tsx — HTML Over 3D

**File:** `components/ui/ContentOverlay.tsx`

Text sections that float over the 3D scene, appearing and disappearing as you scroll.

**Sections and their scroll ranges:**

| Section | Scroll Range | Alignment | Content |
|---------|-------------|-----------|---------|
| Hero | 0–0.12 | Center | "Damaged Helmet" + subtitle |
| Design | 0.18–0.32 | Left | "Battle-Tested Design" |
| Systems | 0.38–0.52 | Right | "Advanced Systems" |
| Explore | 0.58–0.70 | Center | "Click Any Part to Explore" |
| Exploded | 0.82–0.96 | Center | "Every Part Engineered" |

**The bridge problem:** The 3D scroll lives inside the `<Canvas>` (drei's ScrollControls), but the HTML text lives outside it. They can't directly share React state efficiently.

**Solution — scrollStore:**

```
Inside Canvas (HelmetModel.tsx):
  scrollStore.progress = smoothOffset.current.value;   // Write every frame

Outside Canvas (ContentOverlay.tsx):
  useEffect → requestAnimationFrame loop → reads scrollStore.progress
```

**Fade math for each section:**

```
scrollRange: [0.18, 0.32]
midpoint = 0.25

Progress 0.00–0.18: opacity = 0        (section hidden)
Progress 0.18–0.25: opacity 0 → 1      (fade in)
Progress 0.25–0.32: opacity 1 → 0      (fade out)
Progress 0.32–1.00: opacity = 0        (section hidden)
```

**To change:**
- **Add a section:** Add to the `SECTIONS` array with `scrollRange`, `align`, `title`, `description`.
- **Text position:** Change `align` to `"left"`, `"right"`, or `"center"`.
- **Fade timing:** Adjust the `scrollRange` values. Wider range = visible longer.

---

### Modal.tsx — Part Detail Popup

**File:** `components/ui/Modal.tsx`

When a helmet part is clicked, a modal slides in showing the part's title, description, and accent color.

**Data flow:**

```
HelmetPart click → onSelectPart({ id, title, description, color })
    ↓
page.tsx: setSelectedPart(data)
    ↓
Modal receives data via props
    ↓
AnimatePresence + motion.div renders with spring animation
```

The modal has:
- A semi-transparent backdrop (click to close)
- A colored accent line matching the part's color
- Title and description text
- A close button

**To change:**
- **Modal width:** Change `maxWidth: 480`.
- **Animation:** Edit the `motion.div` initial/animate/exit props.
- **Add more content:** Add fields to `HelmetPartData` and render them in the modal.

---

### Loader.tsx — Loading Screen

**File:** `components/ui/Loader.tsx`

Shows while the 3D scene and GLTF model load.

**How the progress works:**
1. Starts at 0%, increments by 2% every 50ms (simulated)
2. Caps at 90% until the Canvas fires `onCreated`
3. Once `ready=true`, jumps to 100% in steps of 8%
4. At 100%, waits 800ms, then `AnimatePresence` fades it out

---

### Cursor.tsx — Custom Cursor

**File:** `components/ui/Cursor.tsx`

Replaces the default mouse cursor with a smooth-following circle + dot.

- **Outer ring:** Follows the mouse with lerp (slight lag). Grows when hovering links/buttons.
- **Inner dot:** Tracks the mouse instantly (no lag).

Hidden on mobile (touch devices don't have cursors).

---

## 6. Key Concepts

### Loading 3D Models (GLTF/GLB)

GLTF (GL Transmission Format) is the "JPEG of 3D" — the standard format for web 3D models. GLB is its binary variant (single file, smaller).

```tsx
import { useGLTF } from "@react-three/drei";

const gltf = useGLTF("/models/DamagedHelmet.glb");
// gltf.scene → THREE.Group containing all meshes
// gltf.nodes → Named mesh lookup
// gltf.materials → Named material lookup

// Preload at module level for faster display:
useGLTF.preload("/models/DamagedHelmet.glb");
```

Place `.glb` files in the `public/` directory. They're served as static assets.

**Free model sources:**

| Source | License | URL |
|--------|---------|-----|
| Khronos glTF Samples | CC0 / CC BY | github.com/KhronosGroup/glTF-Sample-Assets |
| Open Source 3D Assets | CC0 | opensource3dassets.com |
| Sketchfab | Various CC | sketchfab.com (filter by "downloadable") |
| Kenney.nl | CC0 | kenney.nl/assets |

### Geometry Splitting — How Parts Are Created

The most novel technique in this project. A single mesh is programmatically divided into separate pieces:

```
Original: 1 mesh with ~15k triangles
    ↓
Step 1: For each triangle, compute its centroid (average of 3 vertices)
    ↓
Step 2: Classify the centroid into a zone (top, front, left, right, back)
    ↓
Step 3: For each zone, build a new BufferGeometry with only those triangles
    ↓
Result: 5 meshes, each with its own geometry but sharing the same UV mapping
```

The key function is `splitMeshGeometry()`:

```tsx
for (const [name, attr] of Object.entries(geometry.attributes)) {
  // Copy position, normal, uv, tangent — any attribute
  const src = attr as THREE.BufferAttribute;
  const arr = new Float32Array(vertCount * src.itemSize);
  // ... copy vertex data for this part's faces only
  newGeo.setAttribute(name, new THREE.BufferAttribute(arr, src.itemSize));
}
```

Since UVs are preserved, the PBR textures (albedo, normal map, etc.) still map correctly to each piece.

Each part gets a **cloned material** so emissive glow can be controlled independently on hover without affecting other parts.

### The Animation Loop (useFrame)

`useFrame` is R3F's equivalent of `requestAnimationFrame`. It runs your callback every frame (~60fps). This is where ALL 3D animation happens.

```tsx
useFrame(({ clock, camera, scene }) => {
  // clock.elapsedTime = seconds since the scene started
  // camera = the scene's camera object
  // This runs 60 times per second — keep it fast!
});
```

**Important:** Never use `useState` inside `useFrame`. State updates trigger React re-renders, which are expensive. Use `useRef` instead.

### Lerp — The Secret Behind Smooth Movement

`lerp` (linear interpolation) is the single most important animation technique in this project. It's used everywhere.

```tsx
// "Move 8% of the remaining distance each frame"
currentValue += (targetValue - currentValue) * 0.08;

// Frame 1: current=0, target=100 → 0 + (100-0)*0.08 = 8
// Frame 2: current=8, target=100 → 8 + (92)*0.08 = 15.36
// Frame 3: current=15.36          → 15.36 + (84.64)*0.08 = 22.13
// ...it asymptotically approaches 100, decelerating as it gets closer
```

This creates **ease-out** motion: fast at first, then gradually slowing. It feels natural and responsive.

The factor controls the "stiffness":
- `0.01` = very slow, floaty, dreamy
- `0.05` = moderate smoothing (hover glow uses `0.05`)
- `0.06` = scroll smoothing (helmet rotation)
- `0.10` = responsive but still smooth (emissive intensity)
- `1.00` = no smoothing at all (instant)

### Smoothstep — Better Than Linear

When interpolating the explode effect, linear interpolation creates jerky transitions. Smoothstep creates an S-curve:

```
Linear:     /        (constant speed, abrupt start/stop)
Smoothstep: _/‾      (accelerates, then decelerates)
```

```tsx
function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);  // The S-curve formula
}
```

Used in HelmetModel for the explode transition — parts start moving slowly, accelerate, then decelerate as they reach their final positions.

### The Scroll Bridge (scrollStore)

The biggest architectural challenge: drei's `ScrollControls` creates a scroll container *inside* the Canvas. Normal React state can't bridge the Canvas boundary efficiently.

```
┌─ React DOM World ─────────────────────────┐
│  ContentOverlay (reads scrollStore)        │
│  ScrollIndicator (reads scrollStore)       │
├─ Canvas Boundary ─────────────────────────┤
│  ┌─ R3F World ───────────────────────┐    │
│  │  ScrollControls (owns the scroll) │    │
│  │  HelmetModel (writes scrollStore) │    │
│  └───────────────────────────────────┘    │
└───────────────────────────────────────────┘

scrollStore = { progress: 0 }  ← Simple mutable object, not React state
```

Why not `useState`? Because `useFrame` runs 60fps. Calling `setState` 60 times/second would trigger 60 React re-renders per second. A mutable object avoids this — the HTML side polls it with its own `requestAnimationFrame` loop.

### useRef vs useState for Animations

```tsx
// BAD — triggers re-render every frame
const [position, setPosition] = useState(0);
useFrame(() => setPosition(p => p + 0.01));  // 60 re-renders/second!

// GOOD — mutates silently, no re-renders
const position = useRef(0);
useFrame(() => {
  position.current += 0.01;
  mesh.current.position.x = position.current;
});
```

**Rule of thumb:** Use `useRef` for values that change every frame (positions, rotations, progress). Use `useState` only for values that change occasionally and need to update the UI (hover state, selected part).

---

## 7. Common Changes

### Swap in a different 3D model

1. Place the new `.glb` file in `public/models/`
2. Update `MODEL_PATH` in `HelmetModel.tsx`
3. Adjust `classifyFace()` thresholds for the new model's geometry
4. Update `PART_DEFS` with new names, descriptions, and explode directions
5. Optionally adjust `scale` on the group if the model is a different size

### Change the number of parts

In `HelmetModel.tsx`:
1. Add/remove entries in `PART_DEFS`
2. Update `classifyFace()` to return the correct number of part indices
3. Update `partFaces` array length to match: `Array.from({ length: N }, () => [])`

### Add a new content section

In `ContentOverlay.tsx`, add to `SECTIONS`:

```tsx
{
  id: "my-section",
  title: "Section Title",
  description: "Description text.",
  align: "left",                  // "left", "right", or "center"
  scrollRange: [0.XX, 0.XX],     // Scroll range when visible
},
```

### Change the explode timing

In `HelmetModel.tsx`, the `HelmetPart` useFrame callback:

```tsx
const explodeRaw = Math.max(0, (scroll - 0.7) / 0.3);
//                                       ^^^     ^^^
// 0.7 = scroll position where explosion starts
// 0.3 = duration of the explosion (1.0 - 0.7)
```

To start earlier: lower `0.7` (e.g., `0.5`). Adjust the divisor accordingly (e.g., `0.5` for `(scroll - 0.5) / 0.5`).

### Change the rotation amount

In the main `HelmetModel` useFrame:

```tsx
groupRef.current.rotation.y = rotationT * Math.PI * 2.5;
//                                        ^^^^^^^^^^^^
// 2.5π ≈ 1.25 full rotations. Use Math.PI * 2 for exactly 1 full turn.
```

### Change the color palette

In `globals.css`, update the CSS variables:

```css
:root {
  --color-accent-1: #00ff88;  /* Green glow */
  --color-accent-2: #ff6b6b;  /* Red/coral */
  --color-accent-3: #4ecdc4;  /* Teal */
  --color-accent-4: #ffe66d;  /* Yellow */
}
```

Then update matching colors in `HelmetModel.tsx` (`PART_DEFS` colors) and `Lights.tsx`.

### Make scrolling faster or slower

In `Scene.tsx`, change `pages`:

```tsx
<ScrollControls pages={4} damping={0.15}>
//              ^^^^^
// Fewer pages = faster scroll through the experience
// More pages = slower, more time at each section
```

### Add a new post-processing effect

In `Effects.tsx`, import from `@react-three/postprocessing` and add inside `<EffectComposer>`:

```tsx
import { ToneMapping } from "@react-three/postprocessing";

// Inside EffectComposer:
<ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
```

---

## 8. Performance Tips

1. **`useMemo` for geometry splitting** — `splitMeshGeometry` is expensive. `useMemo` ensures it only runs once when the GLTF loads.

2. **`useGLTF.preload()`** — Starts loading the model at module init, before the component mounts. Faster first paint.

3. **Clone materials, not textures** — Each part gets a cloned `MeshStandardMaterial`, but the underlying texture maps (albedo, normal, etc.) are shared references. 5 materials, 1 set of textures.

4. **Pre-allocate colors** — `hoverColor` and `defaultColor` are created once in `useMemo`, not every frame. Avoids garbage collection spikes.

5. **`useRef` over `useState` in animations** — State changes cause re-renders. Refs don't.

6. **Additive blending for particles** — `THREE.AdditiveBlending` is cheaper than alpha blending and looks better for glowing particles.

7. **`depthWrite={false}` on particles** — Prevents particles from blocking objects behind them.

8. **Conditional effects on mobile** — `Effects.tsx` renders fewer effects on mobile to save GPU.

9. **Lower DPR on mobile** — The `dpr={[1, 2]}` setting automatically uses lower resolution on weaker devices.

10. **Keep useFrame callbacks fast** — No `console.log`, no array allocations, no string operations inside `useFrame`.

---

## 9. Debugging Tips

### See scroll progress in real-time

Add this temporarily to `HelmetModel.tsx` inside the main `useFrame`:

```tsx
if (Math.floor(clock.elapsedTime * 2) % 2 === 0) {
  console.log('scroll:', smoothOffset.current.value.toFixed(3));
}
```

### Check the explode value

```tsx
// Inside a HelmetPart useFrame:
console.log('explode:', explode.toFixed(3), 'scroll:', scroll.toFixed(3));
```

### Visualize part boundaries

Temporarily change each part's material to a distinct flat color:

```tsx
const material = useMemo(() => {
  const m = new THREE.MeshBasicMaterial({ color: def.color });
  return { material: m, hoverColor: new THREE.Color(def.color), defaultColor: new THREE.Color("#000") };
}, [def.color]);
```

This replaces the PBR material with a solid color so you can see exactly where each part's geometry boundaries fall.

### Check if geometry splitting worked

```tsx
console.log('Part counts:', parts.map((p, i) =>
  `${PART_DEFS[i].id}: ${p.geometry.attributes.position?.count ?? 0} verts`
));
```

### Performance profiling

Open Chrome DevTools → Performance tab → Record while scrolling. Look for:
- Long `useFrame` callbacks (should be < 2ms each)
- Excessive React re-renders in the "Timings" lane
- GPU bottlenecks in the "GPU" lane

---

## Quick Reference: Animation Patterns Used

| Pattern | Where | Purpose |
|---------|-------|---------|
| `lerp` (chase a target) | HelmetModel rotation, HelmetPart emissive, Cursor | Smooth follow / ease-out |
| `smoothstep` (S-curve blend) | HelmetPart explode, ContentOverlay fade | Smooth transitions between states |
| `sin(time)` (oscillation) | Lights pulse, HelmetModel tilt, Particles drift | Floating / pulsing / organic motion |
| Scroll-driven interpolation | HelmetModel rotation + explode, ContentOverlay | Tie animation progress to scroll position |
| `requestAnimationFrame` loop | ContentOverlay, Cursor, ScrollIndicator | Animate HTML elements at 60fps |
| `AnimatePresence` + `motion.div` | Loader, Modal, ScrollIndicator, Navigation | Mount/unmount animations for HTML |
| Geometry splitting | HelmetModel | Divide single mesh into interactive parts |
| Material cloning | HelmetPart | Independent hover glow per part |
