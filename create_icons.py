#!/usr/bin/env python3
"""
Generate PNG icons for KaomojiAI Chrome Extension
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_icon(size):
    """Create a simple icon with kaomoji"""
    # Create image with gradient background (simplified to solid color)
    img = Image.new('RGBA', (size, size), (102, 126, 234, 255))  # #667eea
    draw = ImageDraw.Draw(img)
    
    # Draw rounded rectangle background
    # For simplicity, we'll use a regular rectangle
    draw.rounded_rectangle([(0, 0), (size, size)], radius=size//8, fill=(102, 126, 234, 255))
    
    # Add text (kaomoji)
    text = "◕‿◕"
    
    # Try to use a good font, fallback to default if not available
    try:
        # Try to find a font that supports the kaomoji
        font_size = size // 3
        font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", font_size)
    except:
        # Use default font
        font = ImageFont.load_default()
    
    # Get text bounding box
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    # Center the text
    x = (size - text_width) // 2
    y = (size - text_height) // 2
    
    # Draw white text
    draw.text((x, y), text, fill='white', font=font)
    
    return img

def main():
    """Generate all icon sizes"""
    sizes = [16, 48, 128]
    
    # Create assets directory if it doesn't exist
    assets_dir = '/Users/naron/Desktop/kaomojiAI/src/assets'
    os.makedirs(assets_dir, exist_ok=True)
    
    for size in sizes:
        icon = create_icon(size)
        filename = f'{assets_dir}/icon{size}.png'
        icon.save(filename, 'PNG')
        print(f'Created {filename}')

if __name__ == '__main__':
    try:
        main()
        print('Icons created successfully!')
    except ImportError:
        print('Pillow library not installed. Creating placeholder text files instead...')
        # Create placeholder files
        assets_dir = '/Users/naron/Desktop/kaomojiAI/src/assets'
        os.makedirs(assets_dir, exist_ok=True)
        
        for size in [16, 48, 128]:
            with open(f'{assets_dir}/icon{size}.png', 'w') as f:
                f.write(f'Placeholder for {size}x{size} icon')
            print(f'Created placeholder icon{size}.png')
