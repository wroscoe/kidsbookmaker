<template>
  <div class="page-composer">
    <svg
      :width="svgWidth"
      :height="svgHeight"
      :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
      class="page-canvas"
      @drop="handleDrop"
      @dragover.prevent
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
    >
      <!-- Bleed area -->
      <rect
        :x="0"
        :y="0"
        :width="svgWidth"
        :height="svgHeight"
        fill="#f0f0f0"
        stroke="none"
      />
      
      <!-- Trim area (actual page) -->
      <rect
        :x="bleedPx"
        :y="bleedPx"
        :width="trimWidthPx"
        :height="trimHeightPx"
        fill="white"
        stroke="#333"
        stroke-width="1"
        stroke-dasharray="5,5"
      />
      
      <!-- Safe margin guides -->
      <rect
        :x="safeX"
        :y="safeY"
        :width="safeWidth"
        :height="safeHeight"
        fill="none"
        stroke="#00aaff"
        stroke-width="1"
        stroke-dasharray="3,3"
        opacity="0.5"
      />
      
      <!-- Page elements -->
      <g v-for="element in page.elements" :key="element.id">
        <!-- Text element -->
        <foreignObject
          v-if="element.type === 'text'"
          :x="element.position.x + bleedPx"
          :y="element.position.y + bleedPx"
          :width="element.dimensions.width"
          :height="element.dimensions.height"
          @mousedown="startDrag($event, element)"
          @click="selectElement(element)"
          class="element-interactive"
          style="cursor: move"
        >
          <div
            :style="{
              fontSize: `${element.fontSize}px`,
              fontFamily: element.fontFamily,
              fontWeight: element.fontWeight,
              color: element.color,
              textAlign: element.alignment,
              width: '100%',
              height: '100%',
              padding: '4px',
              boxSizing: 'border-box',
              border: selectedElement?.id === element.id ? '2px solid #00aaff' : 'none'
            }"
          >
            {{ element.content }}
          </div>
        </foreignObject>
        
        <!-- Image element -->
        <g v-if="element.type === 'image'">
          <image
            :x="element.position.x + bleedPx"
            :y="element.position.y + bleedPx"
            :width="element.dimensions.width"
            :height="element.dimensions.height"
            :href="element.src"
            :preserveAspectRatio="getAspectRatio(element.objectFit)"
            @mousedown="startDrag($event, element)"
            @click="selectElement(element)"
            class="element-interactive"
            style="cursor: move"
            :style="{
              outline: selectedElement?.id === element.id ? '2px solid #00aaff' : 'none'
            }"
          />
          
          <!-- Resize handles for selected image -->
          <g v-if="selectedElement?.id === element.id">
            <!-- Corner resize handles -->
            <rect
              :x="element.position.x + bleedPx - 4"
              :y="element.position.y + bleedPx - 4"
              width="8"
              height="8"
              fill="#00aaff"
              stroke="white"
              stroke-width="1"
              style="cursor: nw-resize"
              @mousedown="startResize($event, element, 'nw')"
              class="resize-handle"
            />
            <rect
              :x="element.position.x + bleedPx + element.dimensions.width - 4"
              :y="element.position.y + bleedPx - 4"
              width="8"
              height="8"
              fill="#00aaff"
              stroke="white"
              stroke-width="1"
              style="cursor: ne-resize"
              @mousedown="startResize($event, element, 'ne')"
              class="resize-handle"
            />
            <rect
              :x="element.position.x + bleedPx - 4"
              :y="element.position.y + bleedPx + element.dimensions.height - 4"
              width="8"
              height="8"
              fill="#00aaff"
              stroke="white"
              stroke-width="1"
              style="cursor: sw-resize"
              @mousedown="startResize($event, element, 'sw')"
              class="resize-handle"
            />
            <rect
              :x="element.position.x + bleedPx + element.dimensions.width - 4"
              :y="element.position.y + bleedPx + element.dimensions.height - 4"
              width="8"
              height="8"
              fill="#00aaff"
              stroke="white"
              stroke-width="1"
              style="cursor: se-resize"
              @mousedown="startResize($event, element, 'se')"
              class="resize-handle"
            />
          </g>
        </g>
        
        <!-- SVG element -->
        <g
          v-if="element.type === 'svg'"
          :transform="`translate(${element.position.x + bleedPx}, ${element.position.y + bleedPx})`"
          @click="selectElement(element)"
          class="element-interactive"
        >
          <foreignObject
            :width="element.dimensions.width"
            :height="element.dimensions.height"
          >
            <div v-html="element.content"></div>
          </foreignObject>
        </g>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import type { Page, PageElement, DocumentSize } from '~/types/document';

interface Props {
  page: Page;
  documentSize: DocumentSize;
  selectedElement?: PageElement | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  'select-element': [element: PageElement];
  'drop-element': [event: DragEvent];
  'update-element': [element: PageElement];
}>();

const DPI = 72;
const SAFE_MARGIN = 0.25;

const inchesToPx = (inches: number) => inches * DPI;

const trimWidthPx = computed(() => inchesToPx(props.documentSize.width));
const trimHeightPx = computed(() => inchesToPx(props.documentSize.height));
const bleedPx = computed(() => inchesToPx(props.documentSize.bleed));
const svgWidth = computed(() => trimWidthPx.value + (bleedPx.value * 2));
const svgHeight = computed(() => trimHeightPx.value + (bleedPx.value * 2));

const safeX = computed(() => bleedPx.value + inchesToPx(SAFE_MARGIN));
const safeY = computed(() => bleedPx.value + inchesToPx(SAFE_MARGIN));
const safeWidth = computed(() => trimWidthPx.value - (inchesToPx(SAFE_MARGIN) * 2));
const safeHeight = computed(() => trimHeightPx.value - (inchesToPx(SAFE_MARGIN) * 2));

const selectElement = (element: PageElement) => {
  emit('select-element', element);
};

const handleDrop = (event: DragEvent) => {
  emit('drop-element', event);
};

const getAspectRatio = (objectFit?: string) => {
  switch (objectFit) {
    case 'cover':
      return 'xMidYMid slice';
    case 'contain':
      return 'xMidYMid meet';
    case 'fill':
      return 'none';
    default:
      return 'xMidYMid meet';
  }
};

const isDragging = ref(false);
const isResizing = ref(false);
const draggedElement = ref<PageElement | null>(null);
const resizeElement = ref<PageElement | null>(null);
const resizeDirection = ref<string>('');
const dragOffset = ref({ x: 0, y: 0 });
const resizeStart = ref({ x: 0, y: 0, width: 0, height: 0 });

const startDrag = (event: MouseEvent, element: PageElement) => {
  event.preventDefault();
  event.stopPropagation();
  
  const svg = (event.currentTarget as SVGElement).closest('svg');
  if (!svg) return;
  
  const pt = svg.createSVGPoint();
  pt.x = event.clientX;
  pt.y = event.clientY;
  const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
  
  isDragging.value = true;
  draggedElement.value = element;
  dragOffset.value = {
    x: svgP.x - element.position.x - bleedPx.value,
    y: svgP.y - element.position.y - bleedPx.value
  };
  
  emit('select-element', element);
};

const startResize = (event: MouseEvent, element: PageElement, direction: string) => {
  event.preventDefault();
  event.stopPropagation();
  
  const svg = (event.currentTarget as SVGElement).closest('svg');
  if (!svg) return;
  
  const pt = svg.createSVGPoint();
  pt.x = event.clientX;
  pt.y = event.clientY;
  const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
  
  isResizing.value = true;
  resizeElement.value = element;
  resizeDirection.value = direction;
  resizeStart.value = {
    x: svgP.x,
    y: svgP.y,
    width: element.dimensions.width,
    height: element.dimensions.height
  };
  
  emit('select-element', element);
};

const handleMouseMove = (event: MouseEvent) => {
  const svg = event.currentTarget as SVGElement;
  const pt = svg.createSVGPoint();
  pt.x = event.clientX;
  pt.y = event.clientY;
  const svgP = pt.matrixTransform(svg.getScreenCTM()?.inverse());
  
  if (isDragging.value && draggedElement.value) {
    const newX = svgP.x - dragOffset.value.x - bleedPx.value;
    const newY = svgP.y - dragOffset.value.y - bleedPx.value;
    
    const updatedElement = {
      ...draggedElement.value,
      position: {
        x: Math.max(0, Math.min(newX, trimWidthPx.value - draggedElement.value.dimensions.width)),
        y: Math.max(0, Math.min(newY, trimHeightPx.value - draggedElement.value.dimensions.height))
      }
    };
    
    emit('update-element', updatedElement);
  } else if (isResizing.value && resizeElement.value) {
    const deltaX = svgP.x - resizeStart.value.x;
    const deltaY = svgP.y - resizeStart.value.y;
    
    const originalAspectRatio = resizeStart.value.width / resizeStart.value.height;
    const minSize = 20;
    
    let newWidth = resizeStart.value.width;
    let newHeight = resizeStart.value.height;
    let newX = resizeElement.value.position.x;
    let newY = resizeElement.value.position.y;
    
    // Calculate new dimensions based on the dominant drag direction
    let scale = 1;
    
    switch (resizeDirection.value) {
      case 'se': // Southeast - bottom right
        // Use the larger of the two deltas to determine scale
        const seScale = Math.max(
          (resizeStart.value.width + deltaX) / resizeStart.value.width,
          (resizeStart.value.height + deltaY) / resizeStart.value.height
        );
        scale = Math.max(minSize / resizeStart.value.width, minSize / resizeStart.value.height, seScale);
        newWidth = resizeStart.value.width * scale;
        newHeight = resizeStart.value.height * scale;
        break;
        
      case 'sw': // Southwest - bottom left  
        const swScaleX = (resizeStart.value.width - deltaX) / resizeStart.value.width;
        const swScaleY = (resizeStart.value.height + deltaY) / resizeStart.value.height;
        scale = Math.max(minSize / resizeStart.value.width, minSize / resizeStart.value.height, Math.max(swScaleX, swScaleY));
        newWidth = resizeStart.value.width * scale;
        newHeight = resizeStart.value.height * scale;
        newX = resizeElement.value.position.x + (resizeStart.value.width - newWidth);
        break;
        
      case 'ne': // Northeast - top right
        const neScaleX = (resizeStart.value.width + deltaX) / resizeStart.value.width;
        const neScaleY = (resizeStart.value.height - deltaY) / resizeStart.value.height;
        scale = Math.max(minSize / resizeStart.value.width, minSize / resizeStart.value.height, Math.max(neScaleX, neScaleY));
        newWidth = resizeStart.value.width * scale;
        newHeight = resizeStart.value.height * scale;
        newY = resizeElement.value.position.y + (resizeStart.value.height - newHeight);
        break;
        
      case 'nw': // Northwest - top left
        const nwScaleX = (resizeStart.value.width - deltaX) / resizeStart.value.width;
        const nwScaleY = (resizeStart.value.height - deltaY) / resizeStart.value.height;
        scale = Math.max(minSize / resizeStart.value.width, minSize / resizeStart.value.height, Math.max(nwScaleX, nwScaleY));
        newWidth = resizeStart.value.width * scale;
        newHeight = resizeStart.value.height * scale;
        newX = resizeElement.value.position.x + (resizeStart.value.width - newWidth);
        newY = resizeElement.value.position.y + (resizeStart.value.height - newHeight);
        break;
    }
    
    // Constrain to page bounds
    newX = Math.max(0, Math.min(newX, trimWidthPx.value - newWidth));
    newY = Math.max(0, Math.min(newY, trimHeightPx.value - newHeight));
    
    if (newX + newWidth > trimWidthPx.value) {
      newWidth = trimWidthPx.value - newX;
    }
    if (newY + newHeight > trimHeightPx.value) {
      newHeight = trimHeightPx.value - newY;
    }
    
    const updatedElement = {
      ...resizeElement.value,
      position: { x: newX, y: newY },
      dimensions: { width: newWidth, height: newHeight }
    };
    
    emit('update-element', updatedElement);
  }
};

const handleMouseUp = () => {
  isDragging.value = false;
  isResizing.value = false;
  draggedElement.value = null;
  resizeElement.value = null;
  resizeDirection.value = '';
};
</script>

<style scoped>
.page-composer {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: #e0e0e0;
  min-height: 600px;
}

.page-canvas {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  background: white;
}

.element-interactive {
  cursor: pointer;
  transition: opacity 0.2s;
}

.element-interactive:hover {
  opacity: 0.9;
}

.resize-handle {
  cursor: pointer;
  transition: opacity 0.2s;
}

.resize-handle:hover {
  opacity: 0.8;
}
</style>