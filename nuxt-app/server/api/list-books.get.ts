import { promises as fs } from 'fs';
import { join } from 'path';
import type { BookDocument } from '~/types/document';

export default defineEventHandler(async (event) => {
  try {
    const booksDir = join(process.cwd(), 'storage', 'books');
    
    try {
      await fs.access(booksDir);
    } catch {
      // Directory doesn't exist, return empty list
      return {
        success: true,
        books: []
      };
    }

    const files = await fs.readdir(booksDir);
    const jsonFiles = files.filter(file => file.endsWith('.json'));
    
    const books = await Promise.all(
      jsonFiles.map(async (filename) => {
        try {
          const filePath = join(booksDir, filename);
          const fileContent = await fs.readFile(filePath, 'utf-8');
          const book: BookDocument = JSON.parse(fileContent);
          
          // Return just the metadata, not the full content
          return {
            id: book.id,
            title: book.title,
            createdAt: book.createdAt,
            updatedAt: book.updatedAt,
            pageCount: book.pages.length
          };
        } catch (error) {
          console.error(`Error reading book ${filename}:`, error);
          return null;
        }
      })
    );

    // Filter out null values and sort by updated date
    const validBooks = books
      .filter(book => book !== null)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return {
      success: true,
      books: validBooks
    };
  } catch (error) {
    console.error('List books error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to list books'
    });
  }
});