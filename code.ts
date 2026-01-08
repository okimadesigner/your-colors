/// <reference types="@figma/plugin-typings" />
// Plugin main logic for "Your Colors" Figma Plugin
// Implements 8-bit integer rounding diffing engine with burgundy rule hierarchy

interface ColorData {
  id: string;
  name: string;
  hexOld: string | null;
  hexNew: string;
  status: 'NEW' | 'MODIFIED' | 'UNCHANGED';
  color: ColorRGB;
  opacity: number;
  category: string; // Level 2 category name (e.g., "burgundy")
  fillType: 'SOLID' | 'GRADIENT';
  gradientString?: string; // CSS gradient string for UI preview
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

// Helper function to convert RGB to hex
function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) => {
    const rounded = Math.round(value * 255);
    const hex = rounded.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// Generate CSS gradient string for UI preview
function generateGradientString(paint: GradientPaint): string {
  if (paint.type === 'GRADIENT_LINEAR') {
    const stops = paint.gradientStops.map(stop => {
      const hex = rgbToHex(stop.color.r, stop.color.g, stop.color.b);
      const alpha = stop.color.a || 1;
      const position = Math.round(stop.position * 100);
      return alpha < 1 ? `rgba(${Math.round(stop.color.r * 255)}, ${Math.round(stop.color.g * 255)}, ${Math.round(stop.color.b * 255)}, ${alpha}) ${position}%` : `${hex} ${position}%`;
    }).join(', ');
    return `linear-gradient(90deg, ${stops})`;
  }
  // Fallback for other gradient types
  return 'linear-gradient(90deg, #000, #fff)';
}

// 8-bit integer rounding color comparison with strict tolerance
function areColorsEqual(color1: ColorRGB & { opacity?: number }, color2: ColorRGB & { opacity?: number }): boolean {
  // Convert to 8-bit integers for comparison
  const r1 = Math.round(color1.r * 255);
  const g1 = Math.round(color1.g * 255);
  const b1 = Math.round(color1.b * 255);
  
  const r2 = Math.round(color2.r * 255);
  const g2 = Math.round(color2.g * 255);
  const b2 = Math.round(color2.b * 255);
  
  // Compare RGB with exact integer match
  const rgbMatch = r1 === r2 && g1 === g2 && b1 === b2;
  
  // Compare opacity with strict tolerance
  const opacity1 = color1.opacity !== undefined ? color1.opacity : 1;
  const opacity2 = color2.opacity !== undefined ? color2.opacity : 1;
  const opacityMatch = Math.abs(opacity1 - opacity2) <= 0.01;
  
  return rgbMatch && opacityMatch;
}

// Extract fill data from node (supports solid and gradient)
function extractFillData(node: FrameNode | ComponentNode | InstanceNode): { color: ColorRGB; opacity: number; fillType: 'SOLID' | 'GRADIENT'; gradientString?: string; paint: Paint } | null {
  if (!node.fills || !Array.isArray(node.fills)) {
    console.log('Node has no fills or fills is not an array:', node.name);
    return null;
  }
  
  console.log('Node fills count:', node.fills.length, 'for node:', node.name);
  
  // Filter for visible fills
  const visibleFills = node.fills.filter((fill: Paint) => 
    fill.visible !== false && (fill.type === 'SOLID' || fill.type.startsWith('GRADIENT_'))
  );
  
  if (visibleFills.length === 0) {
    return null;
  }
  
  // Select the last fill (top-most visual layer)
  const topFill = visibleFills[visibleFills.length - 1];
  
  if (topFill.type === 'SOLID') {
    const solidFill = topFill as SolidPaint;
    return {
      color: solidFill.color,
      opacity: solidFill.opacity !== undefined ? solidFill.opacity : 1,
      fillType: 'SOLID',
      paint: topFill
    };
  } else if (topFill.type.startsWith('GRADIENT_')) {
    const gradientFill = topFill as GradientPaint;
    // For gradients, use the first stop as the representative color
    const firstStop = gradientFill.gradientStops[0];
    if (!firstStop) return null;
    
    return {
      color: firstStop.color,
      opacity: gradientFill.opacity !== undefined ? gradientFill.opacity : 1,
      fillType: 'GRADIENT',
      gradientString: generateGradientString(gradientFill),
      paint: topFill
    };
  }
  
  return null;
}

// Implement the "Burgundy Rule" - strict 3-level hierarchy parsing
async function findColorNodesWithBurgundyRule(rootNode: FrameNode | ComponentNode | GroupNode | ComponentSetNode | InstanceNode): Promise<ColorData[]> {
  const colorData: ColorData[] = [];
  
  // Level 1: Root selection (ignore this name)
  if (!('children' in rootNode)) {
    console.log('Root node has no children');
    return colorData;
  }
  
  console.log('Root node children count:', rootNode.children.length);
  
  // Level 2: Category frames (e.g., "burgundy", "green")
  for (const level2Node of rootNode.children) {
    console.log('Level 2 node:', level2Node.name, 'type:', level2Node.type);
    
    if (level2Node.type !== 'FRAME' && level2Node.type !== 'COMPONENT' && level2Node.type !== 'GROUP' && level2Node.type !== 'INSTANCE') {
      continue;
    }
    
    const categoryName = level2Node.name; // This becomes the style folder
    
    if (!('children' in level2Node)) {
      console.log('Level 2 node has no children:', categoryName);
      continue;
    }
    
    console.log('Level 2 node children count for', categoryName, ':', level2Node.children.length);
    
    // Level 3: Color frames (e.g., "Burg 60", "Burg 70")
    for (const level3Node of level2Node.children) {
      console.log('Level 3 node:', level3Node.name, 'type:', level3Node.type);
      
      if (level3Node.type !== 'FRAME' && level3Node.type !== 'COMPONENT' && level3Node.type !== 'INSTANCE') {
        continue;
      }
      
      const colorName = level3Node.name; // This becomes the style name
      const fillData = extractFillData(level3Node as FrameNode);
      
      if (!fillData) {
        console.log('No fill data found for:', colorName);
        continue;
      }
      
      console.log('Found color:', colorName, 'in category:', categoryName);
      
      // Construct the style name: "Level 2 Name / Level 3 Name" with spaces replaced by hyphens
      const styleName = `${categoryName.replace(/\s+/g, '-')}/${colorName.replace(/\s+/g, '-')}`;
      
      // Get existing local paint styles
      const existingStyles = await figma.getLocalPaintStylesAsync();
      const existingStyle = existingStyles.find(style => style.name === styleName);
      
      let status: 'NEW' | 'MODIFIED' | 'UNCHANGED';
      let hexOld: string | null = null;
      
      if (existingStyle) {
        // Check if style matches current fill
        const existingPaints = existingStyle.paints;
        if (existingPaints.length > 0) {
          const existingPaint = existingPaints[0];
          
          if (existingPaint.type === 'SOLID' && fillData.fillType === 'SOLID') {
            const existingColor = existingPaint as SolidPaint;
            hexOld = rgbToHex(existingColor.color.r, existingColor.color.g, existingColor.color.b);
            
            const existingColorData = {
              ...existingColor.color,
              opacity: existingColor.opacity !== undefined ? existingColor.opacity : 1
            };
            const newColorData = { ...fillData.color, opacity: fillData.opacity };
            
            status = areColorsEqual(newColorData, existingColorData) ? 'UNCHANGED' : 'MODIFIED';
          } else {
            // Different fill types or complex comparison
            status = 'MODIFIED';
          }
        } else {
          status = 'MODIFIED';
        }
      } else {
        status = 'NEW';
      }
      
      const hexNew = fillData.fillType === 'SOLID' 
        ? rgbToHex(fillData.color.r, fillData.color.g, fillData.color.b)
        : rgbToHex(fillData.color.r, fillData.color.g, fillData.color.b); // For gradients, show first stop color
      
      colorData.push({
        id: level3Node.id,
        name: styleName,
        hexOld,
        hexNew,
        status,
        color: fillData.color,
        opacity: fillData.opacity,
        category: categoryName,
        fillType: fillData.fillType,
        gradientString: fillData.gradientString
      });
    }
  }
  
  return colorData;
}

// Main plugin logic
console.log('🎨 Your Colors Plugin loaded');
figma.showUI(__html__, { width: 400, height: 600 });

figma.ui.onmessage = async (msg: any) => {
  console.log('📨 Backend received message:', msg);
  try {
    if (msg.type === 'scan-colors') {
      const selection = figma.currentPage.selection;
      
      // Add debugging information
      console.log('Selection length:', selection.length);
      if (selection.length > 0) {
        console.log('Selected node type:', selection[0].type);
        console.log('Selected node name:', selection[0].name);
      }
      
      if (selection.length === 0) {
        figma.ui.postMessage({
          type: 'error',
          message: 'Please select a frame to scan for colors.'
        });
        return;
      }
      
      const rootNode = selection[0];
      // Expand the accepted node types to include more possibilities
      const acceptedTypes = ['FRAME', 'GROUP', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE'];
      
      if (!acceptedTypes.includes(rootNode.type)) {
        figma.ui.postMessage({
          type: 'error',
          message: `Selected node type "${rootNode.type}" is not supported. Please select a Frame, Group, Component, Component Set, or Instance to scan.`
        });
        return;
      }
      
      // Find all color nodes using the burgundy rule
      const colorData = await findColorNodesWithBurgundyRule(rootNode as any);
      
      if (colorData.length === 0) {
        figma.ui.postMessage({
          type: 'error',
          message: 'No color frames found following the 3-level hierarchy structure (Root > Category > Color).'
        });
        return;
      }
      
      // Send results to UI
      figma.ui.postMessage({
        type: 'scan-results',
        data: colorData
      });
      
    } else if (msg.type === 'sync-styles') {
      const { colorData } = msg;
      let created = 0;
      let updated = 0;
      let unchanged = 0;
      const totalItems = colorData.length;
      let processed = 0;
      
      for (const item of colorData) {
        try {
          if (item.status === 'UNCHANGED') {
            unchanged++;
            processed++;
            continue;
          }
          
          let paint: Paint;
          
          if (item.fillType === 'SOLID') {
            paint = {
              type: 'SOLID',
              color: item.color,
              opacity: item.opacity
            } as SolidPaint;
          } else {
            // For gradients, we need to create a simple gradient
            // In a real implementation, you'd preserve the original gradient data
            paint = {
              type: 'GRADIENT_LINEAR',
              gradientStops: [
                { color: item.color, position: 0 },
                { color: item.color, position: 1 }
              ],
              gradientTransform: [
                [1, 0, 0],
                [0, 1, 0]
              ],
              opacity: item.opacity
            } as GradientPaint;
          }
          
          if (item.status === 'NEW') {
            // Create new paint style
            const newStyle = figma.createPaintStyle();
            newStyle.name = item.name;
            newStyle.paints = [paint];
            created++;
          } else if (item.status === 'MODIFIED') {
            // Update existing paint style
            const existingStyles = await figma.getLocalPaintStylesAsync();
            const existingStyle = existingStyles.find(style => style.name === item.name);
            if (existingStyle) {
              existingStyle.paints = [paint];
              updated++;
            }
          }
          
          processed++;
          
          // Send progress update every few items
          if (processed % 5 === 0 || processed === totalItems) {
            figma.ui.postMessage({
              type: 'sync-progress',
              current: processed,
              total: totalItems
            });
          }
        } catch (error: any) {
          console.error(`Error processing style "${item.name}":`, error);
          processed++;
        }
      }
      
      // Send success message
      figma.ui.postMessage({
        type: 'sync-complete',
        message: `Sync complete! Created: ${created}, Updated: ${updated}, Unchanged: ${unchanged}`
      });
      
    } else if (msg.type === 'close-plugin') {
      figma.closePlugin();
    }
  } catch (error: any) {
    figma.ui.postMessage({
      type: 'error',
      message: `An error occurred: ${error.message || 'Unknown error'}`
    });
  }
};

// Initial scan when plugin opens
figma.ui.postMessage({ type: 'plugin-ready' });
