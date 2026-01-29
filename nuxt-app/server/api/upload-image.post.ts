import { promises as fs } from 'fs';
import { join } from 'path';
import { nanoid } from 'nanoid';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    
    if (!body.image || !body.filename) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Image data and filename are required'
      });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'public', 'uploads');
    try {
      await fs.access(uploadsDir);
    } catch {
      await fs.mkdir(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const ext = body.filename.split('.').pop() || 'png';
    const uniqueFilename = `${nanoid()}.${ext}`;
    const filePath = join(uploadsDir, uniqueFilename);

    // Convert base64 to buffer and save
    const base64Data = body.image.replace(/^data:image\/[a-z]+;base64,/, '');
    const imageBuffer = Buffer.from(base64Data, 'base64');
    
    await fs.writeFile(filePath, imageBuffer);

    // Return the public URL
    const publicUrl = `/uploads/${uniqueFilename}`;
    
    return {
      success: true,
      url: publicUrl,
      filename: uniqueFilename
    };
  } catch (error) {
    console.error('Image upload error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to upload image'
    });
  }
});