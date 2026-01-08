# Your Colors Figma Plugin

A powerful Figma plugin that automatically scans your color swatch frame and creates/updates color styles with a smart 3-level hierarchy structure.

## What does it do?

Have you ever struggled with creating muliple batch color styles and manage updates in your Figma files? This plugin makes it easy!

1. **Organize your colors** in a simple 3-level folder structure:
   - **Level 1**: Main container (frame, group, or component)
   - **Level 2**: Color categories (like "Burgundy", "Blue", "Green")
   - **Level 3**: Individual color shades (like "Burg 60", "Burg 70")

2. **Scan automatically**: Select your color swatch frame and let the plugin scan all colors

3. **Create styles instantly**: The plugin creates Figma paint styles for each color, organized in folders

4. **Keep them in sync**: Update existing styles when colors change, or add new ones as you design

## How to use it

### Setup your color system
1. Create a frame in Figma
2. Inside it, create sub-frames for each color category (e.g., "Burgundy", "Green")
3. In each category frame, create rectangles or frames filled with your color shades
4. Name them clearly (e.g., "Burg 60", "Burg 70")

Example structure:
```
Color System (main frame)
├── Burgundy (category frame)
│   ├── Burg 60 (color frame with burgundy 60% fill)
│   ├── Burg 70 (color frame with burgundy 70% fill)
│   └── Burg 80 (color frame with burgundy 80% fill)
├── Green (category frame)
│   ├── Green 50 (color frame with green 50% fill)
│   └── Green 60 (color frame with green 60% fill)
└── Blue (category frame)
    ├── Blue 40 (color frame with blue 40% fill)
    └── Blue 50 (color frame with blue 50% fill)
```

### Run the plugin
1. Select your main color system frame
2. Run the "Your Colors" plugin
3. Click "Scan Colors" - the plugin will find all your colors
4. Click "Sync Styles" to create/update the Figma color styles
5. Done! Your colors are now available as paint styles in the right sidebar

## Features

- **Smart scanning**: Automatically detects solid colors and gradients
- **Precise matching**: Uses 8-bit color comparison for exact matches
- **Gradient support**: Handles linear gradients and shows preview
- **Progress tracking**: See real-time progress for large color systems
- **Error handling**: Clear messages if something goes wrong

## Installation

1. Download this repository
2. In Figma, go to Plugins > Development > Import plugin from manifest
3. Select the `manifest.json` file from this folder
4. The plugin will appear in your plugins menu

## Development

This plugin is built with TypeScript and uses the Figma Plugin API.

### Prerequisites
- Node.js and npm
- TypeScript

### Setup
```bash
npm install
npm run build
```

### Watch mode
```bash
npm run watch
```

## License

MIT License - feel free to use and modify as needed.

---

Made with ❤️ for designers who want organized color systems
