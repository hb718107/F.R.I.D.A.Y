// Option A: Holographic AI Wireframe Silhouette & Neural Entity Provider

export function getProtocolHologramSvg(protocolName: string, isPowered: boolean, accentColor = "var(--text-muted)"): string {
  const strokeColor = isPowered ? accentColor : "rgba(148, 163, 184, 0.35)";
  const fillColor = isPowered ? "rgba(255, 255, 255, 0.08)" : "transparent";

  switch (protocolName.toLowerCase()) {
    case "helen":
      // Sensory Intake Radar & Wireframe Neural Node
      return `
        <svg class="hologram-entity" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="13" stroke="${strokeColor}" stroke-width="1.2" stroke-dasharray="3 2" />
          <polygon points="16,6 25,22 7,22" stroke="${strokeColor}" stroke-width="1.4" fill="${fillColor}"/>
          <circle cx="16" cy="16" r="3.5" fill="${strokeColor}"/>
          <line x1="16" y1="3" x2="16" y2="6" stroke="${strokeColor}" stroke-width="1.5"/>
          <line x1="16" y1="22" x2="16" y2="29" stroke="${strokeColor}" stroke-width="1.5"/>
        </svg>
      `;

    case "vision":
      // Cybernetic Eye & AST Symbol Lattice
      return `
        <svg class="hologram-entity" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 16C7.5 9 24.5 9 28 16C24.5 23 7.5 23 4 16Z" stroke="${strokeColor}" stroke-width="1.4" fill="${fillColor}"/>
          <circle cx="16" cy="16" r="5" stroke="${strokeColor}" stroke-width="1.4"/>
          <circle cx="16" cy="16" r="2" fill="${strokeColor}"/>
          <line x1="16" y1="6" x2="16" y2="11" stroke="${strokeColor}" stroke-width="1" stroke-dasharray="2 1"/>
          <line x1="16" y1="21" x2="16" y2="26" stroke="${strokeColor}" stroke-width="1" stroke-dasharray="2 1"/>
        </svg>
      `;

    case "forge":
      // Synthesis Core & Crystalline Neural Matrix
      return `
        <svg class="hologram-entity" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 27,9 27,23 16,29 5,23 5,9" stroke="${strokeColor}" stroke-width="1.3" fill="${fillColor}"/>
          <polyline points="5,9 16,16 27,9" stroke="${strokeColor}" stroke-width="1.2"/>
          <line x1="16" y1="16" x2="16" y2="29" stroke="${strokeColor}" stroke-width="1.2"/>
          <circle cx="16" cy="16" r="2.5" fill="${strokeColor}"/>
        </svg>
      `;

    case "aegis":
      // Shield Matrix & Defensive Security Node
      return `
        <svg class="hologram-entity" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 4L26 8V16C26 22.5 21.7 26.5 16 28C10.3 26.5 6 22.5 6 16V8L16 4Z" stroke="${strokeColor}" stroke-width="1.4" fill="${fillColor}"/>
          <polyline points="11,16 14.5,19.5 21,13" stroke="${strokeColor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;

    default:
      return "";
  }
}
