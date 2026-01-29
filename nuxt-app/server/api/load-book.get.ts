import { promises as fs } from 'fs';
import { join } from 'path';
import type { BookDocument } from '~/types/document';

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event);
    const bookId = query.id as string;
    
    if (!bookId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Book ID is required'
      });
    }

    const booksDir = join(process.cwd(), 'storage', 'books');
    const filePath = join(booksDir, `${bookId}.json`);
    
    try {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      const book: BookDocument = JSON.parse(fileContent);
      
      return {
        success: true,
        book
      };
    } catch (error) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Book not found'
      });
    }
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    console.error('Book load error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to load book'
    });
  }
});