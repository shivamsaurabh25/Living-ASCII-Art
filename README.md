# 🌌 Living ASCII Art

An interactive, GPU-accelerated living ASCII art visualizer and physics simulation. It converts images into dynamic typography grids that breathe, shimmer, react to fluid mouse physics, and disperse like digital particles before springing back into form.

![Living ASCII Art Demo Preview](Demo.png)

---

## ✨ Features

- **🌊 Organic Living Dynamics**:
  - **Harmonic Breathing**: Continuous sinusoidal wave fields make the portrait breathe and undulate naturally.
  - **Glyph Shimmer**: Characters probabilisticly fluctuate between adjacent luminance glyphs, creating a humming, quantum-digital vitality.

- **⚡ Interactive Particle & Spring Physics**:
  - **Repel Mode**: Pushes characters away as your cursor glides across the screen.
  - **Attract Mode**: Draws ASCII glyphs toward your pointer into a gravity well.
  - **Vortex / Swirl**: Imparts angular velocity, spinning characters in a vortex.
  - **Shockwave Blast**: Clicking or hitting <kbd>Space</kbd> detonates the grid into chaotic dispersal with smooth spring-damper recovery.

- **🎨 Color Themes & Aesthetic Presets**:
  - **Original Colors**: Retains true sampled colors from your image with custom contrast and brightness.
  - **Matrix Green**: Phosphor terminal green with high-intensity highlights.
  - **Cyberpunk Neon**: Magenta-cyan duotone glow.
  - **Amber CRT**: Nostalgic 1980s monochrome monitor phosphor warmth.
  - **Ethereal Cyan**: Cool ice-blue ghost aesthetic.
  - **Monochrome**: Pure high-contrast black and white.

- **🎛️ Real-Time Control Dock (<kbd>H</kbd> to toggle)**:
  - Resolution / Cell size adjustment ($4\text{px} - 16\text{px}$).
  - Character ramps: *Classic Density*, *Detailed 70-character*, *Blocks & Shading*, *Matrix Code*, *Binary*, and *Minimal Dots*.
  - Contrast, brightness, and luminance inversion.
  - Digital bloom / glow and CRT scanline overlays.
  - Drag-and-drop or file upload to visualize any custom image on the fly.
  - One-click PNG snapshot export.

---

## ⌨️ Controls & Keyboard Shortcuts

| Key / Action | Description |
|---|---|
| **Hover / Move Mouse** | Interact with characters based on active mouse physics |
| **Click / Tap** | Trigger a localized shockwave |
| <kbd>Space</kbd> | Detonate / disperse characters into a chaotic burst |
| <kbd>P</kbd> | Pause / resume physics & breathing simulation |
| <kbd>H</kbd> | Toggle the floating settings & controls panel |
| <kbd>S</kbd> | Capture and download a high-res PNG snapshot |
| <kbd>R</kbd> | Instantly reset particles to their resting anchor grid |

---

## 🚀 Getting Started

No build steps or dependencies required—runs directly in any modern web browser!

### Option 1: Direct File Open
Simply double-click or open `index.html` in your browser of choice (Chrome, Edge, Firefox, Safari).

### Option 2: Local HTTP Server
If using VS Code, right-click `index.html` and choose **"Open with Live Server"**, or run:

```bash
# Python 3
python -m http.server 8000

# Node.js (npx)
npx serve .
```

Then navigate to `http://localhost:8000`.

---

## 📁 Project Structure

```
Living Ascii Art/
├── index.html        # Main HTML layout, viewport & HUD controls
├── style.css         # Glassmorphism styling, theme variables & animations
├── script.js         # Particle physics, ASCII sampling engine & interaction
├── Shivam.jpg          # Default source image
└── README.md         # Project documentation
```

---

## 🛠️ Built With

- **HTML5 Canvas 2D API** (High-DPI Retina support)
- **Vanilla JavaScript (ES6+)** (Zero external runtime dependencies)
- **Modern CSS3** (CSS Grid, Flexbox, backdrop-filter glassmorphism)
- **Google Fonts** (*JetBrains Mono* & *Outfit*)
