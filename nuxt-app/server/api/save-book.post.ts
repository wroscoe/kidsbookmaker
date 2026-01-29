import { promises as fs } from 'fs';
import { join } from 'path';
import { nanoid } from 'nanoid';
import type { BookDocument } from '~/types/document';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<BookDocument>(event);
    
    if (!body.title || !body.pages) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Book title and pages are required'
      });
    }

    // Create books directory if it doesn't exist
    const booksDir = join(process.cwd(), 'storage', 'books');
    try {
      await fs.access(booksDir);
    } catch {
      await fs.mkdir(booksDir, { recursive: true });
    }

    // Generate unique book ID if it doesn't exist
    if (!body.id) {
      body.id = nanoid();
    }

    // Update timestamps
    body.updatedAt = new Date();
    if (!body.createdAt) {
      body.createdAt = new Date();
    }

    // Save the book as JSON
    const filename = `${body.id}.json`;
    const filePath = join(booksDir, filename);
    
    await fs.writeFile(filePath, JSON.stringify(body, null, 2));

    return {
      success: true,
      id: body.id,
      message: 'Book saved successfully'
    };
  } catch (error) {
    console.error('Book save error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to save book'
    });
  }
});