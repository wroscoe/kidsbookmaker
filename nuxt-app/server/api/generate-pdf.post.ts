import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';
import type { BookDocument } from '~/types/document';

export default defineEventHandler(async (event) => {
  const body = await readBody<BookDocument>(event);
  
  const DPI = 72;
  const inchesToPoints = (inches: number) => inches * DPI;
  
  const totalWidth = inchesToPoints(body.size.width + (body.size.bleed * 2));
  const totalHeight = inchesToPoints(body.size.height + (body.size.bleed * 2));
  
  const doc = new PDFDocument({
    size: [totalWidth, totalHeight],
    margins: {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0
    }
  });
  
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  
  const bleedOffset = inchesToPoints(body.size.bleed);
  
  for (let i = 0; i < body.pages.length; i++) {
    const page = body.pages[i];
    
    if (i > 0) {
      doc.addPage();
    }
    
    if (page.background) {
      doc.rect(0, 0, totalWidth, totalHeight)
         .fill(page.background);
    }
    
    for (const element of page.elements) {
      const x = element.position.x + bleedOffset;
      const y = element.position.y + bleedOffset;
      
      if (element.type === 'text') {
        // Map common fonts to PDFKit built-in fonts
        const fontMap: { [key: string]: string } = {
          'Arial': 'Helvetica',
          'Times New Roman': 'Times-Roman',
          'Comic Sans MS': 'Helvetica',
          'Georgia': 'Times-Roman',
          'Courier': 'Courier',
          'Courier New': 'Courier'
        };
        
        const pdfFont = fontMap[element.fontFamily] || 'Helvetica';
        
        doc.fontSize(element.fontSize || 12)
           .font(pdfFont)
           .fillColor(element.color || '#000000');
        
        const textOptions: any = {
          width: element.dimensions.width,
          height: element.dimensions.height,
          align: element.alignment || 'left'
        };
        
        doc.text(element.content, x, y, textOptions);
      }
      
      if (element.type === 'image') {
        try {
          if (element.src.startsWith('data:image')) {
            // Handle base64 images (legacy)
            const base64Data = element.src.split(',')[1];
            const imageBuffer = Buffer.from(base64Data, 'base64');
            
            doc.image(imageBuffer, x, y, {
              width: element.dimensions.width,
              height: element.dimensions.height,
              fit: [element.dimensions.width, element.dimensions.height]
            });
          } else if (element.src.startsWith('/uploads/')) {
            // Handle server-stored images
            const { join } = await import('path');
            const { promises: fs } = await import('fs');
            
            const imagePath = join(process.cwd(), 'public', element.src);
            const imageBuffer = await fs.readFile(imagePath);
            
            doc.image(imageBuffer, x, y, {
              width: element.dimensions.width,
              height: element.dimensions.height,
              fit: [element.dimensions.width, element.dimensions.height]
            });
          }
        } catch (error) {
          console.error('Error adding image:', error);
        }
      }
      
      if (element.type === 'svg') {
        try {
          SVGtoPDF(doc, element.content, x, y, {
            width: element.dimensions.width,
            height: element.dimensions.height
          });
        } catch (error) {
          console.error('Error adding SVG:', error);
        }
      }
    }
  }
  
  doc.end();
  
  return new Promise((resolve) => {
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      const base64 = pdfBuffer.toString('base64');
      resolve({
        success: true,
        data: `data:application/pdf;base64,${base64}`,
        size: pdfBuffer.length
      });
    });
  });
});