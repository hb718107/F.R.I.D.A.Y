import os
from PIL import Image, ImageDraw

def create_friday_icon(size):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    scale = size / 64.0
    
    # Hexagon outer polygon coordinates
    hex_pts = [
        (32 * scale, 4 * scale),
        (58 * scale, 19 * scale),
        (58 * scale, 45 * scale),
        (32 * scale, 60 * scale),
        (6 * scale, 45 * scale),
        (6 * scale, 19 * scale)
    ]
    
    draw.polygon(hex_pts, fill=(11, 15, 25, 235), outline=(56, 189, 248, 255), width=max(1, int(3 * scale)))
    
    # Vertical Spine of F
    spine_w = max(2, int(4.5 * scale))
    draw.line([(22 * scale, 17 * scale), (22 * scale, 47 * scale)], fill=(240, 249, 255, 255), width=spine_w)
    
    # Top Bar of F
    draw.line([(22 * scale, 19 * scale), (44 * scale, 19 * scale)], fill=(240, 249, 255, 255), width=spine_w)
    
    # Middle Pulse Chevron
    chevron_w = max(2, int(3.5 * scale))
    chevron_pts = [
        (22 * scale, 32 * scale),
        (35 * scale, 32 * scale),
        (38 * scale, 29 * scale),
        (41 * scale, 35 * scale),
        (44 * scale, 32 * scale)
    ]
    draw.line(chevron_pts, fill=(34, 211, 238, 255), width=chevron_w, joint="curve")
    
    # Accent node circle
    r = 2.5 * scale
    cx = 45 * scale
    cy = 19 * scale
    draw.ellipse([(cx - r, cy - r), (cx + r, cy + r)], fill=(56, 189, 248, 255))
    
    return img

def main():
    icons_dir = r"D:\Projects\F.R.I.D.A.Y\friday-desktop\src-tauri\icons"
    os.makedirs(icons_dir, exist_ok=True)
    
    sizes = {
        "32x32.png": 32,
        "128x128.png": 128,
        "128x128@2x.png": 256,
        "icon.png": 512,
        "Square30x30Logo.png": 30,
        "Square44x44Logo.png": 44,
        "Square71x71Logo.png": 71,
        "Square89x89Logo.png": 89,
        "Square107x107Logo.png": 107,
        "Square142x142Logo.png": 142,
        "Square150x150Logo.png": 150,
        "Square284x284Logo.png": 284,
        "Square310x310Logo.png": 310,
        "StoreLogo.png": 50
    }
    
    for filename, s in sizes.items():
        icon_img = create_friday_icon(s)
        icon_img.save(os.path.join(icons_dir, filename), "PNG")
        print(f"Generated {filename}")
        
    # Generate multi-size icon.ico
    ico_img = create_friday_icon(256)
    ico_img.save(
        os.path.join(icons_dir, "icon.ico"),
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    )
    print("Generated icon.ico")

if __name__ == "__main__":
    main()
