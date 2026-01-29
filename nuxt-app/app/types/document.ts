export interface DocumentSize {
  width: number;
  height: number;
  bleed: number;
  unit: 'in' | 'mm' | 'pt';
}

export interface Position {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface TextElement {
  type: 'text';
  id: string;
  content: string;
  position: Position;
  dimensions: Dimensions;
  fontSize: number;
  fontFamily: string;
  fontWeight?: string;
  color?: string;
  alignment?: 'left' | 'center' | 'right';
}

export interface ImageElement {
  type: 'image';
  id: string;
  src: string;
  position: Position;
  dimensions: Dimensions;
  objectFit?: 'cover' | 'contain' | 'fill';
}

export interface SVGElement {
  type: 'svg';
  id: string;
  content: string;
  position: Position;
  dimensions: Dimensions;
}

export type PageElement = TextElement | ImageElement | SVGElement;

export interface Page {
  id: string;
  elements: PageElement[];
  background?: string;
}

export interface BookDocument {
  id: string;
  title: string;
  size: DocumentSize;
  fonts: string[];
  pages: Page[];
  createdAt: Date;
  updatedAt: Date;
}

export const STANDARD_SIZES = {
  'US_TRADE': { width: 6, height: 9, bleed: 0.125, unit: 'in' as const },
  'US_LETTER': { width: 8.5, height: 11, bleed: 0.125, unit: 'in' as const },
  'SQUARE_8': { width: 8, height: 8, bleed: 0.125, unit: 'in' as const },
  'LANDSCAPE_11x8': { width: 11, height: 8.5, bleed: 0.125, unit: 'in' as const },
};