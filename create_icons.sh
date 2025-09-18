#!/bin/bash
# Create simple PNG icons using ImageMagick or base64 data

# Check if ImageMagick is installed
if command -v convert &> /dev/null; then
    echo "Creating icons with ImageMagick..."
    
    # Create 16x16 icon
    convert -size 16x16 xc:'#667eea' -fill white -gravity center -pointsize 10 -annotate +0+0 'K' src/assets/icon16.png
    
    # Create 48x48 icon
    convert -size 48x48 xc:'#667eea' -fill white -gravity center -pointsize 24 -annotate +0+0 'K' src/assets/icon48.png
    
    # Create 128x128 icon
    convert -size 128x128 xc:'#667eea' -fill white -gravity center -pointsize 64 -annotate +0+0 'K' src/assets/icon128.png
    
    echo "Icons created successfully!"
else
    echo "ImageMagick not found. Creating minimal PNG files..."
    
    # Create minimal valid PNG files
    # These are 1x1 pixel PNGs with a purple color
    
    # Base64 encoded minimal PNG (1x1 purple pixel)
    echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==" | base64 -d > src/assets/icon16.png
    echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==" | base64 -d > src/assets/icon48.png
    echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==" | base64 -d > src/assets/icon128.png
    
    echo "Minimal PNG icons created. They will appear as small purple squares."
fi
