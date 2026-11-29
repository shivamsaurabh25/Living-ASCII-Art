/**
 * Living ASCII Art - Interactive Physics & Shimmer Engine
 */

(function () {
    'use strict';

    // Character ramps ordered by visual density (dark to bright)
    const CHAR_RAMPS = {
        standard: ' .:-=+*#%@',
        detailed: ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
        blocks: ' ░▒▓█',
        matrix: ' 0123456789ABCDEF$#*+-',
        binary: ' 01',
        minimal: ' ·•●█'
    };

    // Application State
    const state = {
        imageSrc: 'Shivam.jpg',
        imageObj: null,
        cellSize: 7,            // Grid resolution in pixels
        contrast: 1.2,          // Contrast multiplier
        brightness: 1.0,        // Brightness multiplier
        invert: false,          // Invert brightness
        colorTheme: 'original', // 'original', 'matrix', 'cyberpunk', 'amber', 'ghost', 'mono'
        charsetKey: 'standard', // Key in CHAR_RAMPS
        waveAmp: 5,             // Amplitude of harmonic breathing wave
        waveSpeed: 1.0,         // Speed multiplier of wave
        shimmerRate: 35,        // Probability/frequency of character shimmer (0 - 100)
        mouseMode: 'repel',     // 'repel', 'attract', 'swirl'
        mouseRadius: 120,       // Radius of mouse influence in pixels
        mouseForce: 1.2,        // Strength of mouse interaction
        glow: true,             // Canvas shadow glow
        crtScanlines: false,    // CRT overlay toggle
        isPaused: false,        // Play / Pause simulation
        springK: 0.05,          // Spring stiffness back to origin
        damping: 0.88           // Velocity damping factor
    };

    // DOM Elements
    const canvas = document.getElementById('ascii-canvas');
    const ctx = canvas.getContext('2d');
    const sampleCanvas = document.getElementById('sample-canvas');
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    const crtOverlay = document.getElementById('crt-overlay');
    const controlsPanel = document.getElementById('controls-panel');
    const panelBackdrop = document.getElementById('panel-backdrop');
    const hintsContent = document.getElementById('hints-content');
    const fpsBadge = document.getElementById('fps-badge');
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('image-upload');
    const currentImageName = document.getElementById('current-image-name');

    // UI Buttons
    const btnBurst = document.getElementById('btn-burst');
    const btnPause = document.getElementById('btn-pause');
    const btnSnapshot = document.getElementById('btn-snapshot');
    const btnToggleHud = document.getElementById('btn-toggle-hud');
    const btnClosePanel = document.getElementById('btn-close-panel');
    const btnResetParams = document.getElementById('btn-reset-params');

    // UI Inputs & Value Displays
    const sliderCellSize = document.getElementById('slider-cell-size');
    const valCellSize = document.getElementById('val-cell-size');
    const sliderContrast = document.getElementById('slider-contrast');
    const valContrast = document.getElementById('val-contrast');
    const sliderBrightness = document.getElementById('slider-brightness');
    const valBrightness = document.getElementById('val-brightness');
    const sliderWave = document.getElementById('slider-wave');
    const valWave = document.getElementById('val-wave');
    const sliderWaveSpeed = document.getElementById('slider-wave-speed');
    const valWaveSpeed = document.getElementById('val-wave-speed');
    const sliderShimmer = document.getElementById('slider-shimmer');
    const valShimmer = document.getElementById('val-shimmer');
    const sliderMouseRadius = document.getElementById('slider-mouse-radius');
    const valMouseRadius = document.getElementById('val-mouse-radius');
    const sliderMouseForce = document.getElementById('slider-mouse-force');
    const valMouseForce = document.getElementById('val-mouse-force');
    const charsetSelect = document.getElementById('charset-select');
    const toggleGlow = document.getElementById('toggle-glow');
    const toggleCrt = document.getElementById('toggle-crt');
    const toggleInvert = document.getElementById('toggle-invert');
    const colorChips = document.querySelectorAll('.chip[data-color]');
    const mouseModeRadios = document.querySelectorAll('input[name="mouse-mode"]');

    // Engine Variables
    let particles = [];
    let animationFrameId = null;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = performance.now();
    let simTime = 0;
    let dpr = window.devicePixelRatio || 1;

    // Mouse Tracking
    const mouse = {
        x: -9999,
        y: -9999,
        isDown: false,
        isActive: false
    };

    /**
     * Particle Class representing an individual Living ASCII glyph
     */
    class AsciiParticle {
        constructor(col, row, originX, originY, r, g, b, luminance) {
            this.col = col;
            this.row = row;
            this.originX = originX;
            this.originY = originY;
            this.x = originX;
            this.y = originY;
            this.vx = (Math.random() - 0.5) * 4;
            this.vy = (Math.random() - 0.5) * 4;
            this.r = r;
            this.g = g;
            this.b = b;
            this.baseLuminance = luminance; // 0 to 1
            this.charIndex = 0;
            this.char = ' ';
            this.shimmerTimer = Math.random() * 100;
            this.mass = 0.8 + Math.random() * 0.4;
            this.colorStyle = '';

            this.updateGlyph();
            this.updateColor();
        }

        updateGlyph() {
            const ramp = CHAR_RAMPS[state.charsetKey] || CHAR_RAMPS.standard;
            let lum = this.baseLuminance;

            // Apply contrast & brightness
            lum = ((lum - 0.5) * state.contrast + 0.5) * state.brightness;
            lum = Math.max(0, Math.min(1, lum));

            if (state.invert) {
                lum = 1 - lum;
            }

            // Map to ramp index
            let index = Math.floor(lum * (ramp.length - 1));

            // Shimmer effect: slight random fluctuation in character
            if (state.shimmerRate > 0 && Math.random() < (state.shimmerRate * 0.003)) {
                const shift = Math.random() < 0.5 ? -1 : 1;
                index = Math.max(0, Math.min(ramp.length - 1, index + shift));
            }

            this.charIndex = index;
            this.char = ramp[index] || ' ';
        }

        updateColor() {
            const { r, g, b, baseLuminance } = this;
            let lum = Math.max(0, Math.min(1, baseLuminance * state.brightness));

            switch (state.colorTheme) {
                case 'matrix': {
                    // Phosphor green matrix glow
                    const gVal = Math.floor(60 + lum * 195);
                    const rVal = Math.floor(lum * 70);
                    const bVal = Math.floor(lum * 90);
                    this.colorStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
                    break;
                }
                case 'cyberpunk': {
                    // Vibrant dual-tone neon: magenta to electric cyan
                    const rVal = Math.floor(255 * (1 - lum) * 0.85 + 40);
                    const gVal = Math.floor(lum * 240);
                    const bVal = Math.floor(220 + lum * 35);
                    this.colorStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
                    break;
                }
                case 'amber': {
                    // Vintage 1980s monochrome phosphor amber
                    const rVal = Math.floor(255 * lum);
                    const gVal = Math.floor(165 * lum + 15);
                    const bVal = Math.floor(20 * lum);
                    this.colorStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
                    break;
                }
                case 'ghost': {
                    // Ethereal ice blue / cyan
                    const rVal = Math.floor(lum * 100);
                    const gVal = Math.floor(210 * lum + 30);
                    const bVal = Math.floor(255 * lum);
                    this.colorStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
                    break;
                }
                case 'mono': {
                    // Crisp monochrome white
                    const v = Math.floor(lum * 255);
                    this.colorStyle = `rgb(${v}, ${v}, ${v})`;
                    break;
                }
                case 'original':
                default: {
                    // Sampled image color with boost
                    const factor = state.brightness;
                    const rVal = Math.min(255, Math.floor(r * factor));
                    const gVal = Math.min(255, Math.floor(g * factor));
                    const bVal = Math.min(255, Math.floor(b * factor));
                    this.colorStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
                    break;
                }
            }
        }

        updatePhysics(t) {
            // 1. Organic Harmonic "Breathing" Wave displacement
            let targetX = this.originX;
            let targetY = this.originY;

            if (state.waveAmp > 0) {
                const freq = 0.025;
                const spd = t * state.waveSpeed;
                const waveX = Math.sin(this.originY * freq + spd) * Math.cos(this.originX * 0.015);
                const waveY = Math.cos(this.originX * freq + spd * 0.9) * Math.sin(this.originY * 0.015);
                targetX += waveX * state.waveAmp;
                targetY += waveY * state.waveAmp;
            }

            // 2. Spring force returning to resting anchor
            const dxAnchor = targetX - this.x;
            const dyAnchor = targetY - this.y;
            this.vx += dxAnchor * state.springK * this.mass;
            this.vy += dyAnchor * state.springK * this.mass;

            // 3. Mouse Interaction Physics
            if (mouse.isActive) {
                const dxMouse = this.x - mouse.x;
                const dyMouse = this.y - mouse.y;
                const distSq = dxMouse * dxMouse + dyMouse * dyMouse;
                const radiusSq = state.mouseRadius * state.mouseRadius;

                if (distSq < radiusSq && distSq > 0.001) {
                    const dist = Math.sqrt(distSq);
                    const normX = dxMouse / dist;
                    const normY = dyMouse / dist;
                    const forceFactor = (1 - dist / state.mouseRadius) * state.mouseForce * 10;

                    if (state.mouseMode === 'repel') {
                        this.vx += normX * forceFactor;
                        this.vy += normY * forceFactor;
                    } else if (state.mouseMode === 'attract') {
                        this.vx -= normX * forceFactor;
                        this.vy -= normY * forceFactor;
                    } else if (state.mouseMode === 'swirl') {
                        // Perpendicular tangential vortex force
                        this.vx += -normY * forceFactor * 1.2;
                        this.vy += normX * forceFactor * 1.2;
                    }

                    // Extra blast on mouse click
                    if (mouse.isDown) {
                        this.vx += normX * forceFactor * 2;
                        this.vy += normY * forceFactor * 2;
                    }
                }
            }

            // 4. Apply velocity & damping
            this.vx *= state.damping;
            this.vy *= state.damping;
            this.x += this.vx;
            this.y += this.vy;

            // Shimmer character mutation periodic update
            if (state.shimmerRate > 0) {
                this.shimmerTimer += 1;
                if (this.shimmerTimer > 15) {
                    this.shimmerTimer = 0;
                    this.updateGlyph();
                }
            }
        }
    }

    /**
     * Load an image from URL or data URI
     */
    function loadImage(src, name = 'Image') {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            state.imageObj = img;
            currentImageName.textContent = `${name} (${img.naturalWidth}×${img.naturalHeight})`;
            rebuildAsciiGrid();
        };
        img.onerror = (err) => {
            console.error('Failed to load image:', src, err);
            currentImageName.textContent = 'Error loading image';
        };
        img.src = src;
    }

    /**
     * Process image data and instantiate particle grid
     */
    function rebuildAsciiGrid() {
        if (!state.imageObj) return;

        const img = state.imageObj;
        const rect = canvas.getBoundingClientRect();
        const viewW = rect.width || window.innerWidth || 800;
        const viewH = rect.height || window.innerHeight || 600;

        // Dynamic responsive padding: on narrow mobile screens, use tight margins to maximize art visibility
        const isMobile = viewW < 640;
        const padX = isMobile ? Math.max(8, Math.round(viewW * 0.03)) : 40;
        const padY = isMobile ? Math.max(48, Math.round(viewH * 0.07)) : 60;
        const maxW = Math.max(120, viewW - padX * 2);
        const maxH = Math.max(120, viewH - padY * 2);

        const imgAspect = img.naturalWidth / img.naturalHeight;
        let targetW = maxW;
        let targetH = targetW / imgAspect;

        if (targetH > maxH) {
            targetH = maxH;
            targetW = targetH * imgAspect;
        }

        const cellSize = state.cellSize;
        const cols = Math.floor(targetW / cellSize);
        const rows = Math.floor(targetH / cellSize);

        // Offscreen sampling canvas
        sampleCanvas.width = cols;
        sampleCanvas.height = rows;
        sampleCtx.clearRect(0, 0, cols, rows);
        sampleCtx.drawImage(img, 0, 0, cols, rows);

        const imgData = sampleCtx.getImageData(0, 0, cols, rows).data;

        // Centering offset
        const totalGridW = cols * cellSize;
        const totalGridH = rows * cellSize;
        const startX = Math.round((viewW - totalGridW) / 2);
        const startY = Math.round((viewH - totalGridH) / 2);

        const newParticles = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const idx = (r * cols + c) * 4;
                const red = imgData[idx];
                const green = imgData[idx + 1];
                const blue = imgData[idx + 2];
                const alpha = imgData[idx + 3];

                // Skip fully transparent pixels
                if (alpha < 20) continue;

                // Perceived luminance (standard Rec. 709 / sRGB formula)
                const lum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

                const posX = startX + c * cellSize + cellSize / 2;
                const posY = startY + r * cellSize + cellSize / 2;

                newParticles.push(new AsciiParticle(c, r, posX, posY, red, green, blue, lum));
            }
        }

        particles = newParticles;
    }

    /**
     * Resize Canvas handling high-DPI displays
     */
    function resizeCanvas() {
        dpr = window.devicePixelRatio || 1;
        const w = window.innerWidth;
        const h = window.innerHeight;

        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (state.imageObj) {
            rebuildAsciiGrid();
        }
    }

    /**
     * Main Animation & Render Loop
     */
    function render(timestamp) {
        animationFrameId = requestAnimationFrame(render);

        // FPS Calculation
        frameCount++;
        if (timestamp - fpsTimer >= 1000) {
            const currentFps = Math.round((frameCount * 1000) / (timestamp - fpsTimer));
            fpsBadge.textContent = `${currentFps} FPS`;
            frameCount = 0;
            fpsTimer = timestamp;
        }

        const delta = Math.min(0.05, (timestamp - lastTime) / 1000);
        lastTime = timestamp;

        if (!state.isPaused) {
            simTime += delta * 2;
        }

        const rect = canvas.getBoundingClientRect();
        const width = rect.width || window.innerWidth;
        const height = rect.height || window.innerHeight;

        // Clear canvas with subtle motion trail or solid dark clear
        ctx.fillStyle = '#07090e';
        ctx.fillRect(0, 0, width, height);

        // Font & Text Setup
        const fontSize = Math.max(8, state.cellSize * 1.15);
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Glow setup
        if (state.glow) {
            ctx.shadowBlur = Math.min(10, state.cellSize);
            switch (state.colorTheme) {
                case 'matrix': ctx.shadowColor = '#00ff66'; break;
                case 'cyberpunk': ctx.shadowColor = '#00f2fe'; break;
                case 'amber': ctx.shadowColor = '#ffb000'; break;
                case 'ghost': ctx.shadowColor = '#00f0ff'; break;
                default: ctx.shadowColor = 'rgba(0, 242, 254, 0.4)'; break;
            }
        } else {
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';
        }

        // Update and draw particles
        const len = particles.length;
        for (let i = 0; i < len; i++) {
            const p = particles[i];

            if (!state.isPaused) {
                p.updatePhysics(simTime);
            }

            if (p.char && p.char !== ' ') {
                ctx.fillStyle = p.colorStyle;
                ctx.fillText(p.char, p.x, p.y);
            }
        }
    }

    /**
     * Trigger a chaotic burst explosion
     */
    function disperseBurst() {
        const len = particles.length;
        for (let i = 0; i < len; i++) {
            const p = particles[i];
            const angle = Math.random() * Math.PI * 2;
            const speed = 12 + Math.random() * 26;
            p.vx += Math.cos(angle) * speed;
            p.vy += Math.sin(angle) * speed;
        }
    }

    /**
     * Capture high-res snapshot of the canvas
     */
    function captureSnapshot() {
        const link = document.createElement('a');
        link.download = `living-ascii-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    /**
     * Reset particle states and velocities
     */
    function resetParticlePositions() {
        const len = particles.length;
        for (let i = 0; i < len; i++) {
            const p = particles[i];
            p.x = p.originX;
            p.y = p.originY;
            p.vx = 0;
            p.vy = 0;
        }
    }

    /**
     * Refresh glyphs and colors across all particles
     */
    function refreshParticlesVisuals() {
        const len = particles.length;
        for (let i = 0; i < len; i++) {
            const p = particles[i];
            p.updateGlyph();
            p.updateColor();
        }
    }

    /**
     * Setup Event Listeners
     */
    function setupEventListeners() {
        // Window Resize
        window.addEventListener('resize', () => {
            resizeCanvas();
        });

        // Mouse Tracking on Canvas
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
            mouse.isActive = true;
        });

        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) {
                mouse.isDown = true;
                // Click creates dynamic shockwave
                disperseBurst();
            }
        });

        window.addEventListener('mouseup', () => {
            mouse.isDown = false;
        });

        canvas.addEventListener('mouseleave', () => {
            mouse.isActive = false;
            mouse.x = -9999;
            mouse.y = -9999;
        });

        // Touch Interaction for mobile/touch screens
        canvas.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0) {
                e.preventDefault();
                const rect = canvas.getBoundingClientRect();
                mouse.x = e.touches[0].clientX - rect.left;
                mouse.y = e.touches[0].clientY - rect.top;
                mouse.isActive = true;
            }
        }, { passive: false });

        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length > 0) {
                const rect = canvas.getBoundingClientRect();
                mouse.x = e.touches[0].clientX - rect.left;
                mouse.y = e.touches[0].clientY - rect.top;
                mouse.isActive = true;
                mouse.isDown = true;
            }
        }, { passive: true });

        canvas.addEventListener('touchend', () => {
            mouse.isActive = false;
            mouse.isDown = false;
            mouse.x = -9999;
            mouse.y = -9999;
        });

        // UI Controls - Action Buttons
        btnBurst.addEventListener('click', disperseBurst);
        btnSnapshot.addEventListener('click', captureSnapshot);

        btnPause.addEventListener('click', () => {
            state.isPaused = !state.isPaused;
            btnPause.innerHTML = state.isPaused 
                ? '<span class="icon">▶</span><span class="btn-text">Play</span>' 
                : '<span class="icon">⏸</span><span class="btn-text">Pause</span>';
        });

        const togglePanel = (forceState) => {
            const isCollapsed = typeof forceState === 'boolean' 
                ? forceState 
                : !controlsPanel.classList.contains('collapsed');
            
            controlsPanel.classList.toggle('collapsed', isCollapsed);
            if (panelBackdrop) {
                panelBackdrop.classList.toggle('active', !isCollapsed);
            }
        };

        btnToggleHud.addEventListener('click', () => togglePanel());
        btnClosePanel.addEventListener('click', () => togglePanel(true));
        if (panelBackdrop) {
            panelBackdrop.addEventListener('click', () => togglePanel(true));
        }

        // Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            // Ignore when typing in an input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

            if (e.code === 'Space') {
                e.preventDefault();
                disperseBurst();
            } else if (e.key === 'p' || e.key === 'P') {
                btnPause.click();
            } else if (e.key === 'h' || e.key === 'H') {
                togglePanel();
            } else if (e.key === 's' || e.key === 'S') {
                captureSnapshot();
            } else if (e.key === 'r' || e.key === 'R') {
                resetParticlePositions();
            }
        });

        // Sliders
        sliderCellSize.addEventListener('input', (e) => {
            state.cellSize = parseInt(e.target.value, 10);
            valCellSize.textContent = `${state.cellSize}px`;
            rebuildAsciiGrid();
        });

        sliderContrast.addEventListener('input', (e) => {
            state.contrast = parseFloat(e.target.value);
            valContrast.textContent = `${state.contrast.toFixed(1)}x`;
            refreshParticlesVisuals();
        });

        sliderBrightness.addEventListener('input', (e) => {
            state.brightness = parseFloat(e.target.value);
            valBrightness.textContent = `${state.brightness.toFixed(2)}x`;
            refreshParticlesVisuals();
        });

        sliderWave.addEventListener('input', (e) => {
            state.waveAmp = parseFloat(e.target.value);
            valWave.textContent = `${state.waveAmp}px`;
        });

        sliderWaveSpeed.addEventListener('input', (e) => {
            state.waveSpeed = parseFloat(e.target.value);
            valWaveSpeed.textContent = `${state.waveSpeed.toFixed(1)}x`;
        });

        sliderShimmer.addEventListener('input', (e) => {
            state.shimmerRate = parseInt(e.target.value, 10);
            if (state.shimmerRate === 0) valShimmer.textContent = 'Off';
            else if (state.shimmerRate < 30) valShimmer.textContent = 'Subtle';
            else if (state.shimmerRate < 70) valShimmer.textContent = 'Medium';
            else valShimmer.textContent = 'Intense';
        });

        sliderMouseRadius.addEventListener('input', (e) => {
            state.mouseRadius = parseInt(e.target.value, 10);
            valMouseRadius.textContent = `${state.mouseRadius}px`;
        });

        sliderMouseForce.addEventListener('input', (e) => {
            state.mouseForce = parseFloat(e.target.value);
            valMouseForce.textContent = state.mouseForce.toFixed(1);
        });

        // Character Ramp Dropdown
        charsetSelect.addEventListener('change', (e) => {
            state.charsetKey = e.target.value;
            refreshParticlesVisuals();
        });

        // Color Theme Chips
        colorChips.forEach((chip) => {
            chip.addEventListener('click', () => {
                colorChips.forEach((c) => c.classList.remove('active'));
                chip.classList.add('active');
                state.colorTheme = chip.dataset.color;
                refreshParticlesVisuals();
            });
        });

        // Mouse Mode Radios
        mouseModeRadios.forEach((radio) => {
            radio.addEventListener('change', (e) => {
                if (e.target.checked) {
                    state.mouseMode = e.target.value;
                }
            });
        });

        // Toggles
        toggleGlow.addEventListener('change', (e) => {
            state.glow = e.target.checked;
        });

        toggleCrt.addEventListener('change', (e) => {
            state.crtScanlines = e.target.checked;
            crtOverlay.classList.toggle('hidden', !state.crtScanlines);
        });

        toggleInvert.addEventListener('change', (e) => {
            state.invert = e.target.checked;
            refreshParticlesVisuals();
        });

        // Reset to Defaults
        btnResetParams.addEventListener('click', () => {
            state.cellSize = 7;
            state.contrast = 1.2;
            state.brightness = 1.0;
            state.invert = false;
            state.waveAmp = 5;
            state.waveSpeed = 1.0;
            state.shimmerRate = 35;
            state.mouseMode = 'repel';
            state.mouseRadius = 120;
            state.mouseForce = 1.2;
            state.glow = true;
            state.crtScanlines = false;
            state.charsetKey = 'standard';
            state.colorTheme = 'original';

            // Sync UI
            sliderCellSize.value = 7;
            valCellSize.textContent = '7px';
            sliderContrast.value = 1.2;
            valContrast.textContent = '1.2x';
            sliderBrightness.value = 1.0;
            valBrightness.textContent = '1.0x';
            sliderWave.value = 5;
            valWave.textContent = '5px';
            sliderWaveSpeed.value = 1.0;
            valWaveSpeed.textContent = '1.0x';
            sliderShimmer.value = 35;
            valShimmer.textContent = 'Medium';
            sliderMouseRadius.value = 120;
            valMouseRadius.textContent = '120px';
            sliderMouseForce.value = 1.2;
            valMouseForce.textContent = '1.2';
            charsetSelect.value = 'standard';
            toggleGlow.checked = true;
            toggleCrt.checked = false;
            toggleInvert.checked = false;
            crtOverlay.classList.add('hidden');

            colorChips.forEach((c) => {
                c.classList.toggle('active', c.dataset.color === 'original');
            });
            mouseModeRadios.forEach((r) => {
                r.checked = r.value === 'repel';
            });

            rebuildAsciiGrid();
        });

        // File Upload & Drag and Drop Handling
        function handleFile(file) {
            if (!file || !file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                loadImage(e.target.result, file.name);
            };
            reader.readAsDataURL(file);
        }

        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
            }
        });

        // Drag and drop onto upload box or whole window
        ['dragenter', 'dragover'].forEach((eventName) => {
            window.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach((eventName) => {
            window.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZone.classList.remove('dragover');
            });
        });

        window.addEventListener('drop', (e) => {
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFile(e.dataTransfer.files[0]);
            }
        });
    }

    /**
     * Initialization Entry Point
     */
    function init() {
        // Adjust default cell size slightly on small screens for optimal density
        if (window.innerWidth < 500) {
            state.cellSize = 6;
            if (sliderCellSize) sliderCellSize.value = 6;
            if (valCellSize) valCellSize.textContent = '6px';
        }

        // Detect touch capability and adjust helper text
        const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        if (isTouchDevice && hintsContent) {
            hintsContent.innerHTML = '💡 <strong>Touch & drag</strong> to disturb • <strong>Tap</strong> to blast • Tap <strong>⚙</strong> for controls';
        }

        resizeCanvas();
        setupEventListeners();
        loadImage(state.imageSrc, state.imageSrc);
        requestAnimationFrame(render);
    }

    // Run on DOM Ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
