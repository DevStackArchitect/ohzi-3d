# Claude Code Prompt: OHZI-Style Immersive 3D Scroll Website

## Project Overview

Build a Next.js 14 (App Router) demo website that showcases an immersive 3D scroll experience similar to https://ohzi.io. The homepage should feature a WebGL 3D environment where the camera moves through a stylized cave/tunnel as the user scrolls. Include interactive hotspots, post-processing effects, and smooth animations.

This is a proof-of-concept demo for a client presentation, so use procedurally generated geometry and placeholder content instead of external 3D models.

---

## Tech Stack

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "three": "^0.162.0",
    "@react-three/fiber": "^8.15.0",
    "@react-three/drei": "^9.100.0",
    "@react-three/postprocessing": "^2.16.0",
    "gsap": "^3.12.5",
    "lenis": "^1.0.42",
    "tailwindcss": "^3.4.0",
    "framer-motion": "^11.0.0"
  }
}
```

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                 # Homepage with 3D experience
│   ├── layout.tsx               # Root layout
│   ├── globals.css              # Global styles + Tailwind
│   └── about/
│       └── page.tsx             # Static about page (simple)
├── components/
│   ├── three/
│   │   ├── Scene.tsx            # Main R3F Canvas wrapper
│   │   ├── Experience.tsx       # All 3D content combined
│   │   ├── CaveEnvironment.tsx  # Procedural cave/tunnel geometry
│   │   ├── CameraRig.tsx        # Scroll-controlled camera
│   │   ├── Hotspots.tsx         # Interactive 3D hotspots
│   │   ├── FloatingObjects.tsx  # Ambient floating elements
│   │   ├── Particles.tsx        # Particle system
│   │   ├── Effects.tsx          # Post-processing
│   │   └── Lights.tsx           # Scene lighting
│   ├── ui/
│   │   ├── Loader.tsx           # 3D loading screen with progress
│   │   ├── ScrollIndicator.tsx  # "Scroll to explore" indicator
│   │   ├── ContentOverlay.tsx   # HTML content sections
│   │   ├── Modal.tsx            # Hotspot detail modal
│   │   ├── Navigation.tsx       # Fixed navigation
│   │   └── Cursor.tsx           # Custom cursor
│   └── providers/
│       └── SmoothScrollProvider.tsx
├── hooks/
│   ├── useScrollProgress.ts     # Custom scroll progress hook
│   └── useIsMobile.ts           # Mobile detection
├── lib/
│   └── utils.ts                 # Helper functions
└── styles/
    └── fonts.ts                 # Font configuration
```

---

## Detailed Implementation Requirements

### 1. Homepage (app/page.tsx)

```tsx
// Structure:
// - Full-screen 3D canvas (fixed, behind everything)
// - Scroll container (5-6x viewport height for scroll length)
// - HTML content overlays that appear at specific scroll positions
// - Loading screen that fades out when 3D is ready
```

### 2. Scene Setup (components/three/Scene.tsx)

Create the main Canvas wrapper with:
- `dpr={[1, 2]}` for responsive pixel ratio
- `gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}`
- Dark background color (#0a0a0f or similar)
- Suspense wrapper with loading callback
- ScrollControls from drei with `pages={5}` and `damping={0.1}`

### 3. Cave Environment (components/three/CaveEnvironment.tsx)

Create a procedural tunnel/cave using:

**Option A - Tube Geometry:**
```tsx
// Create a curved path using CatmullRomCurve3
// Points should go from z=20 to z=-40 with some curves
// Use TubeGeometry with the path
// Apply a dark rocky material with:
//   - Base color: dark grey/purple (#1a1a2e)
//   - Roughness: 0.8
//   - Metalness: 0.1
//   - Normal map (use drei's useTexture with a procedural noise texture or skip)
// Invert the geometry so we're inside the tube
```

**Option B - Multiple Ring Geometries:**
```tsx
// Create 20-30 TorusGeometry rings
// Position them along the z-axis from z=20 to z=-40
// Vary their size slightly for organic feel
// Rotate them randomly for variety
// Use instancing for performance
```

**Add visual elements inside the cave:**
- Glowing crystal formations (IcosahedronGeometry with emissive material)
- Floating dust particles
- Subtle fog (use drei's Fog or custom shader)

### 4. Camera Rig (components/three/CameraRig.tsx)

Implement scroll-controlled camera movement:

```tsx
// Camera path waypoints (position, lookAt, scrollRange):
const CAMERA_PATH = [
  { 
    position: [0, 0, 18],      // Start outside cave entrance
    lookAt: [0, 0, 0], 
    scrollRange: [0, 0.15] 
  },
  { 
    position: [0, 0, 10],      // Enter the cave
    lookAt: [0, 0, -5], 
    scrollRange: [0.15, 0.3] 
  },
  { 
    position: [2, 1, 2],       // First feature area (drift right)
    lookAt: [-2, 0, -3], 
    scrollRange: [0.3, 0.45] 
  },
  { 
    position: [-2, 0.5, -5],   // Second feature area (drift left)
    lookAt: [2, 0, -10], 
    scrollRange: [0.45, 0.6] 
  },
  { 
    position: [0, 2, -12],     // Third feature area (rise up)
    lookAt: [0, 0, -20], 
    scrollRange: [0.6, 0.75] 
  },
  { 
    position: [0, 0, -25],     // Deep in cave
    lookAt: [0, 0, -35], 
    scrollRange: [0.75, 0.9] 
  },
  { 
    position: [0, 0, -35],     // Final area / exit
    lookAt: [0, 0, -40], 
    scrollRange: [0.9, 1] 
  },
]

// Use useScroll from drei to get scroll.offset (0-1)
// Interpolate between waypoints using THREE.Vector3.lerpVectors
// Apply easing with gsap.parseEase('power2.inOut')
// Smooth the camera movement with lerp in useFrame
// Add subtle camera shake/sway for organic feel
```

### 5. Interactive Hotspots (components/three/Hotspots.tsx)

Create 4-5 interactive hotspot spheres positioned along the camera path:

```tsx
// Hotspot data structure:
const HOTSPOTS = [
  {
    id: 'feature-1',
    position: [-3, 0.5, 5],
    title: 'Immersive Design',
    description: 'We create experiences that pull users into your brand story.',
    color: '#00ff88',
    visibleScrollRange: [0.2, 0.4], // Only visible in this scroll range
  },
  {
    id: 'feature-2',
    position: [3, 1, -2],
    title: 'Interactive Elements',
    description: 'Every element responds to user input for maximum engagement.',
    color: '#ff6b6b',
    visibleScrollRange: [0.35, 0.55],
  },
  {
    id: 'feature-3',
    position: [-2, 1.5, -10],
    title: 'Performance First',
    description: '60fps smooth animations across all devices.',
    color: '#4ecdc4',
    visibleScrollRange: [0.5, 0.7],
  },
  {
    id: 'feature-4',
    position: [0, 0.5, -22],
    title: 'Custom Shaders',
    description: 'Unique visual effects that set your brand apart.',
    color: '#ffe66d',
    visibleScrollRange: [0.7, 0.9],
  },
]

// Each hotspot should:
// - Use SphereGeometry with glowing material (emissive + fresnel effect)
// - Float up/down with sin wave animation
// - Scale up on hover
// - Show HTML label on hover (use drei's Html component)
// - Trigger modal on click
// - Fade in/out based on visibleScrollRange
```

### 6. Floating Objects (components/three/FloatingObjects.tsx)

Add ambient floating geometric shapes:

```tsx
// Create 15-20 floating objects:
// - Mix of geometries: Octahedron, Icosahedron, Tetrahedron, Box
// - Scattered throughout the cave
// - Slow rotation animation
// - Subtle floating animation (sin wave on y-axis)
// - Wireframe or glass-like material
// - Use instancing if possible for performance
// - Some should have emissive glow
```

### 7. Particles (components/three/Particles.tsx)

Create a dust/sparkle particle system:

```tsx
// Use drei's Points or custom BufferGeometry
// 500-1000 particles
// Scattered in a cylinder shape along the cave path
// Subtle movement (drift + slight noise)
// Small point size (0.02-0.05)
// Slight opacity variation
// Color: white/cyan with low opacity
```

### 8. Post-Processing Effects (components/three/Effects.tsx)

Apply OHZI-style post-processing:

```tsx
import { 
  EffectComposer, 
  Bloom, 
  ChromaticAberration,
  Vignette,
  Noise,
  DepthOfField
} from '@react-three/postprocessing'

// Effects to include:
// 1. Bloom - intensity: 0.4, luminanceThreshold: 0.8, for glowing elements
// 2. ChromaticAberration - subtle, offset: [0.0005, 0.0005]
// 3. Vignette - offset: 0.3, darkness: 0.6
// 4. Noise - opacity: 0.03, for film grain
// 5. Optional: DepthOfField for focus effect (may impact performance)

// Make effects configurable based on device performance
```

### 9. Lighting (components/three/Lights.tsx)

Set up atmospheric lighting:

```tsx
// 1. Ambient light - very low intensity (0.1), dark blue tint
// 2. Point lights at hotspot positions - colored to match hotspots
// 3. Spot light following camera - subtle, warm color
// 4. Optional: RectAreaLight for dramatic effect
// Use drei's Environment with a dark preset or custom HDRI
```

### 10. Loading Screen (components/ui/Loader.tsx)

Create an animated loading screen:

```tsx
// Full-screen overlay
// Animated logo or geometric shape
// Progress percentage (use drei's useProgress)
// Smooth fade out when loaded
// Minimum display time of 2 seconds for effect
// Dark background matching the scene
```

### 11. Content Overlay (components/ui/ContentOverlay.tsx)

HTML sections that appear at scroll positions:

```tsx
// Section 1 (scroll 0-15%): Hero
// - Large title: "Dive Into Digital Magic"
// - Subtitle: "Immersive 3D Web Experiences"
// - Scroll indicator arrow

// Section 2 (scroll 25-40%): Feature 1
// - Title + description
// - Appears on left side

// Section 3 (scroll 45-60%): Feature 2  
// - Title + description
// - Appears on right side

// Section 4 (scroll 65-80%): Feature 3
// - Title + description
// - Centered

// Section 5 (scroll 85-100%): CTA
// - "Ready to create something amazing?"
// - Contact button
// - Fade in dramatically

// Use framer-motion for animations
// Opacity and transform based on scroll position
// Text should have text-shadow for readability over 3D
```

### 12. Custom Cursor (components/ui/Cursor.tsx)

Implement a custom cursor:

```tsx
// Custom circular cursor that follows mouse
// Grows larger on hoverable elements
// Changes color on hotspot hover
// Smooth follow with lerp
// Hide on mobile
// Use CSS or canvas-based approach
```

### 13. Smooth Scroll Provider

Set up Lenis for smooth scrolling:

```tsx
// Initialize Lenis with:
// - duration: 1.2
// - smooth easing function
// - Sync with GSAP if needed
// - Provide scroll progress to child components via context
```

### 14. Navigation (components/ui/Navigation.tsx)

Fixed navigation bar:

```tsx
// Logo on left
// Links: Home, About, Contact (About links to /about page)
// Hamburger menu on mobile
// Semi-transparent background
// Hides on scroll down, shows on scroll up (optional)
```

---

## Styling Requirements

### Colors
```css
:root {
  --color-bg: #0a0a0f;
  --color-bg-secondary: #12121a;
  --color-text: #ffffff;
  --color-text-muted: #888899;
  --color-accent-1: #00ff88;  /* Green glow */
  --color-accent-2: #ff6b6b;  /* Red/coral */
  --color-accent-3: #4ecdc4;  /* Teal */
  --color-accent-4: #ffe66d;  /* Yellow */
}
```

### Typography
- Use a modern sans-serif font (e.g., Space Grotesk, Outfit, or Inter)
- Large display text for headings
- High contrast for readability

### Responsive Design
- Full 3D experience on desktop
- Simplified version on mobile (reduce particles, effects)
- Touch-friendly hotspots on mobile

---

## Performance Considerations

1. Use `React.memo` for static components
2. Use `useMemo` for geometry and materials
3. Implement frustum culling (automatic in Three.js)
4. Reduce particle count on mobile
5. Disable some post-processing effects on mobile
6. Use `dpr={[1, 1.5]}` on mobile instead of `[1, 2]`
7. Lazy load the 3D scene

---

## Key Interactions Summary

1. **Scroll**: Camera moves through cave, content sections appear/disappear
2. **Hotspot Hover**: Sphere scales up, label appears, cursor changes
3. **Hotspot Click**: Modal opens with feature details
4. **Mouse Move**: Subtle parallax on floating objects (optional)
5. **Page Load**: Loading animation, then smooth reveal of scene

---

## Example Output Preview

When complete, the demo should:

1. Show a dark loading screen with progress indicator
2. Fade into a view of a stylized 3D cave entrance
3. As user scrolls, camera smoothly moves into and through the cave
4. Glowing crystals and floating geometric shapes appear along the path
5. Interactive hotspots pulse and can be clicked for more info
6. HTML text sections fade in at appropriate scroll positions
7. Post-processing creates a cinematic, polished look
8. Final section shows a CTA before the journey ends
9. Navigation allows jumping to static About page

---

## Additional Notes

- Prioritize visual impact over complexity
- Keep the code clean and well-commented
- Make it easy to swap placeholder content with real assets later
- Test on Chrome, Firefox, and Safari
- Ensure it works on both desktop and mobile
- Add console logs for debugging scroll positions during development

---

## Success Criteria

The demo is successful if:
1. ✅ Smooth 60fps on modern desktop browsers
2. ✅ Camera movement feels cinematic and intentional
3. ✅ Hotspots are clearly interactive
4. ✅ Post-processing effects create atmosphere without being distracting
5. ✅ Content is readable and well-timed with scroll
6. ✅ Loading experience is polished
7. ✅ Mobile version is functional (even if simplified)
8. ✅ Client can visualize the final product concept

---

Build this step by step, testing each component before moving to the next. Start with the basic scene and camera movement, then add interactivity and effects.
