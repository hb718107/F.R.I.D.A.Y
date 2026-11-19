---
name: Kinetic Sentinel
colors:
  surface: '#051424'
  surface-dim: '#051424'
  surface-bright: '#2c3a4c'
  surface-container-lowest: '#010f1f'
  surface-container-low: '#0d1c2d'
  surface-container: '#122131'
  surface-container-high: '#1c2b3c'
  surface-container-highest: '#273647'
  on-surface: '#d4e4fa'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#d4e4fa'
  inverse-on-surface: '#233143'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#ca8100'
  on-tertiary-container: '#3e2400'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#051424'
  on-background: '#d4e4fa'
  surface-variant: '#273647'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  code-md:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  gutter: 16px
  margin: 24px
---

## Brand & Style

This design system is engineered for high-stakes mission control environments where data density and clarity are paramount. The aesthetic merges **Modern Corporate** reliability with **Technical Futurism**, specifically tailored for S.H.I.E.L.D. (Software Health Inspection & Exception Level Diagnostics).

The visual narrative prioritizes "Situation Awareness." It utilizes a professional dark-mode foundation to reduce eye strain during extended monitoring sessions. The style employs **Subtle Glassmorphism** to create a sense of layered intelligence—where secondary information sits behind semi-transparent surfaces—and **High-Contrast Accents** to draw immediate focus to system anomalies. The interface should feel like a high-fidelity instrument: precise, unwavering, and hyper-functional.

## Colors

The palette is anchored in a deep slate navy to provide a low-luminance background that makes functional colors "pop."

- **Primary (Electric Blue):** Used for interaction states, active navigation, and primary action buttons. It represents the "pulse" of the system.
- **Success (Emerald Green):** Indicates resolved incidents, healthy pipelines, and nominal operations.
- **Warning (Amber):** Identifies non-critical exceptions and system throttling.
- **Critical (Rose):** Reserved strictly for fatal errors, service outages, and high-priority security breaches.
- **Neutral/Borders:** Cool grays are used for structural lines and de-emphasized metadata to maintain a clean hierarchy.

## Typography

The typography system uses a dual-font approach. **Inter** provides high legibility for UI labels, headers, and body content, ensuring the interface feels modern and accessible. **JetBrains Mono** is introduced for all telemetry data, logs, code snippets, and status badges to provide a technical, "monitored" aesthetic that aligns with the developer-centric nature of the platform.

For mobile viewports, `headline-lg` scales down to 24px to maintain readability within condensed dashboards. Use `label-caps` for table headers and section overlines to differentiate them from actionable content.

## Layout & Spacing

This design system utilizes a **Fluid Grid** with a strict 4px baseline. The layout is structured around a 12-column system for desktop environments to handle complex telemetry dashboards.

- **Desktop:** 12 columns, 24px outer margins, 16px gutters. Panels are often sticky to allow for persistent monitoring while scrolling logs.
- **Tablet:** 8 columns, 16px margins, 16px gutters. Sidebar navigation collapses into a rail.
- **Mobile:** 4 columns, 16px margins, 12px gutters. Data-heavy charts should prioritize vertical stacking or horizontal "peek" scrolling.

Information density is high, but "breathability" is maintained through intentional 40px (xl) vertical gaps between major dashboard modules.

## Elevation & Depth

Hierarchy is established through **Tonal Layering** and **Glassmorphism** rather than traditional heavy shadows.

- **Level 0 (Background):** Deep Slate Navy (#0F172A). The "floor" of the application.
- **Level 1 (Cards/Panels):** Surface Color (#1E293B) with a subtle 1px border (#334155).
- **Level 2 (Overlays/Popovers):** Surface color with 60% opacity and a 12px backdrop blur (Glassmorphism). This suggests the overlay is a "HUD" element floating above the data.
- **Shadows:** When used, shadows are highly diffused and tinted with the background hue (e.g., `box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5)`).

## Shapes

The shape language is **Soft (0.25rem)**. This provides a professional, geometric look that feels precise but avoids the "aggressive" nature of sharp 0px corners. 

- **Standard Elements:** 4px (0.25rem) radius for buttons, input fields, and small cards.
- **Large Containers:** 8px (0.5rem) radius for main dashboard panels.
- **Status Pills:** Fully rounded (pill-shaped) to distinguish them from actionable buttons.

## Components

### Buttons & Inputs
- **Primary Action:** Solid Electric Blue with white text. Subtle glow effect on hover (`box-shadow: 0 0 12px rgba(59, 130, 246, 0.4)`).
- **Secondary Action:** Ghost style—Electric Blue border with transparent background.
- **Input Fields:** Darker background than the card surface (#0F172A), 1px cool gray border. On focus, the border becomes Electric Blue with a thin outer glow.

### Status Indicators (Chips)
- **Incident Badges:** Monospaced text inside a subtle tinted container. For example, a "Critical" badge uses a Rose background at 10% opacity with solid Rose text.
- **Health Indicators:** Small circular pips next to service names that pulse slowly when in "Warning" or "Critical" states.

### Cards & Data Visualization
- **Incident Cards:** Feature a 4px left-border accent color corresponding to the severity (Rose/Amber/Emerald).
- **Telemetry Charts:** Line graphs should use the Primary Accent color with a gradient area fill (20% to 0% opacity).
- **Code Diff Views:** Use `code-md` typography. Deletions in Rose background (15%), Additions in Emerald background (15%). 

### Specialized SaaS Components
- **Workspace Switcher:** A compact dropdown in the top-left sidebar featuring a 24x24px glyph for each environment (Prod, Staging, Dev).
- **Pipeline Logs:** Monospaced, high-density list with alternating row zebra-striping (using 2% lighter surface color).