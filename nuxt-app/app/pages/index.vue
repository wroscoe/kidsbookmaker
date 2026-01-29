<template>
  <div class="editor-container">
    <div class="toolbar">
      <h1>Kids Book Maker</h1>
      <div class="toolbar-actions">
        <select v-model="selectedSize" @change="updateDocumentSize">
          <option value="SQUARE_8">8x8 Square</option>
          <option value="US_TRADE">6x9 US Trade</option>
          <option value="US_LETTER">8.5x11 Letter</option>
          <option value="LANDSCAPE_11x8">11x8.5 Landscape</option>
        </select>
        <button @click="addTextElement">Add Text</button>
        <button @click="triggerImageUpload">Add Image</button>
        <button @click="saveBook" class="save-btn">Save Book</button>
        <button @click="showLoadDialog = true" class="load-btn">Load Book</button>
        <input
          ref="imageInput"
          type="file"
          accept="image/*"
          style="display: none"
          @change="handleImageUpload"
        />
        <button @click="previewPDF" class="secondary">Preview PDF</button>
        <button @click="downloadPDF" class="primary">Download PDF</button>
      </div>
    </div>
    
    <div class="editor-main">
      <div class="pages-sidebar">
        <h3>Pages</h3>
        <button @click="addPage" class="add-page-btn">+ Add Page</button>
        <div class="pages-list">
          <div
            v-for="(page, index) in document.pages"
            :key="page.id"
            :class="['page-thumb', { active: currentPageIndex === index }]"
            @click="currentPageIndex = index"
          >
            Page {{ index + 1 }}
          </div>
        </div>
      </div>
      
      <div class="canvas-area">
        <PageComposer
          v-if="currentPage"
          :page="currentPage"
          :document-size="document.size"
          :selected-element="selectedElement"
          @select-element="selectElement"
          @update-element="updateElement"
          @drop-element="handleDrop"
        />
      </div>
      
      <div class="properties-panel">
        <h3>Properties</h3>
        <div v-if="selectedElement" class="element-properties">
          <div v-if="selectedElement.type === 'text'">
            <label>
              Text Content:
              <textarea v-model="selectedElement.content" rows="3"></textarea>
            </label>
            <label>
              Font Size:
              <input type="number" v-model.number="selectedElement.fontSize" />
            </label>
            <label>
              Font Family:
              <select v-model="selectedElement.fontFamily">
                <option value="Arial">Arial</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Comic Sans MS">Comic Sans MS</option>
                <option value="Georgia">Georgia</option>
              </select>
            </label>
            <label>
              Alignment:
              <select v-model="selectedElement.alignment">
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
            <label>
              Color:
              <input type="color" v-model="selectedElement.color" />
            </label>
          </div>
          
          <div v-if="selectedElement.type === 'image'">
            <label>
              Width:
              <input type="number" v-model.number="selectedElement.dimensions.width" />
            </label>
            <label>
              Height:
              <input type="number" v-model.number="selectedElement.dimensions.height" />
            </label>
            <label>
              X Position:
              <input type="number" v-model.number="selectedElement.position.x" />
            </label>
            <label>
              Y Position:
              <input type="number" v-model.number="selectedElement.position.y" />
            </label>
          </div>
          
          <button @click="deleteElement" class="delete-btn">Delete Element</button>
        </div>
        
        <div v-else class="no-selection">
          Select an element to edit its properties
        </div>
      </div>
    </div>
    
    <!-- Load Book Dialog -->
    <div v-if="showLoadDialog" class="modal-overlay" @click="showLoadDialog = false">
      <div class="modal-content" @click.stop>
        <h3>Load Book</h3>
        <div v-if="savedBooks.length === 0" class="no-books">
          No saved books found.
        </div>
        <div v-else class="books-list">
          <div 
            v-for="book in savedBooks" 
            :key="book.id"
            class="book-item"
            @click="loadBook(book.id)"
          >
            <div class="book-title">{{ book.title }}</div>
            <div class="book-meta">
              {{ book.pageCount }} pages • Updated {{ formatDate(book.updatedAt) }}
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button @click="showLoadDialog = false">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { BookDocument, Page, PageElement, TextElement, ImageElement } from '~/types/document';
import { STANDARD_SIZES } from '~/types/document';

const imageInput = ref<HTMLInputElement>();
const currentPageIndex = ref(0);
const selectedElement = ref<PageElement | null>(null);
const selectedSize = ref('SQUARE_8');
const showLoadDialog = ref(false);
const savedBooks = ref<Array<{ id: string; title: string; pageCount: number; createdAt: Date; updatedAt: Date }>>([]);

const document = ref<BookDocument>({
  id: generateId(),
  title: 'My Kids Book',
  size: STANDARD_SIZES.SQUARE_8,
  fonts: ['Arial'],
  pages: [
    {
      id: generateId(),
      elements: []
    }
  ],
  createdAt: new Date(),
  updatedAt: new Date()
});

const currentPage = computed(() => document.value.pages[currentPageIndex.value]);

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function updateDocumentSize() {
  document.value.size = STANDARD_SIZES[selectedSize.value as keyof typeof STANDARD_SIZES];
}

function addPage() {
  const newPage: Page = {
    id: generateId(),
    elements: []
  };
  document.value.pages.push(newPage);
  currentPageIndex.value = document.value.pages.length - 1;
}

function addTextElement() {
  const textElement: TextElement = {
    type: 'text',
    id: generateId(),
    content: 'Enter your text here',
    position: { x: 50, y: 50 },
    dimensions: { width: 300, height: 100 },
    fontSize: 24,
    fontFamily: 'Arial',
    color: '#000000',
    alignment: 'left'
  };
  currentPage.value.elements.push(textElement);
  selectedElement.value = textElement;
}

function triggerImageUpload() {
  imageInput.value?.click();
}

async function handleImageUpload(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  
  try {
    // Convert file to base64 for upload
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        // Upload image to server
        const uploadResponse = await $fetch<{ success: boolean; url: string }>('/api/upload-image', {
          method: 'POST',
          body: {
            image: e.target?.result as string,
            filename: file.name
          }
        });

        if (uploadResponse.success) {
          const imageElement: ImageElement = {
            type: 'image',
            id: generateId(),
            src: uploadResponse.url, // Use server URL instead of data URL
            position: { x: 50, y: 50 },
            dimensions: { width: 200, height: 200 },
            objectFit: 'contain'
          };
          currentPage.value.elements.push(imageElement);
          selectedElement.value = imageElement;
        } else {
          alert('Failed to upload image. Please try again.');
        }
      } catch (error) {
        console.error('Image upload error:', error);
        alert('Failed to upload image. Please try again.');
      }
    };
    reader.readAsDataURL(file);
  } catch (error) {
    console.error('File read error:', error);
    alert('Failed to read image file. Please try again.');
  }
}

function selectElement(element: PageElement) {
  selectedElement.value = element;
}

function updateElement(updatedElement: PageElement) {
  const index = currentPage.value.elements.findIndex(el => el.id === updatedElement.id);
  if (index > -1) {
    currentPage.value.elements[index] = updatedElement;
    if (selectedElement.value?.id === updatedElement.id) {
      selectedElement.value = updatedElement;
    }
  }
}

function deleteElement() {
  if (!selectedElement.value) return;
  const index = currentPage.value.elements.findIndex(el => el.id === selectedElement.value?.id);
  if (index > -1) {
    currentPage.value.elements.splice(index, 1);
    selectedElement.value = null;
  }
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
}

async function generatePDF() {
  try {
    const response = await $fetch<{ success: boolean; data: string; size: number }>('/api/generate-pdf', {
      method: 'POST',
      body: document.value
    });
    return response;
  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('Failed to generate PDF. Please try again.');
    return null;
  }
}

async function previewPDF() {
  const result = await generatePDF();
  if (result && result.success) {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head><title>PDF Preview</title></head>
          <body style="margin:0;">
            <embed src="${result.data}" type="application/pdf" width="100%" height="100%" />
          </body>
        </html>
      `);
    }
  }
}

async function downloadPDF() {
  const result = await generatePDF();
  if (result && result.success) {
    const link = window.document.createElement('a');
    link.href = result.data;
    link.download = `${document.value.title.replace(/\s+/g, '_')}.pdf`;
    link.click();
  }
}

async function saveBook() {
  try {
    const response = await $fetch<{ success: boolean; id: string; message: string }>('/api/save-book', {
      method: 'POST',
      body: document.value
    });
    
    if (response.success) {
      document.value.id = response.id;
      alert('Book saved successfully!');
    } else {
      alert('Failed to save book. Please try again.');
    }
  } catch (error) {
    console.error('Save error:', error);
    alert('Failed to save book. Please try again.');
  }
}

async function loadSavedBooks() {
  try {
    const response = await $fetch<{ success: boolean; books: any[] }>('/api/list-books');
    if (response.success) {
      savedBooks.value = response.books;
    }
  } catch (error) {
    console.error('Load books error:', error);
  }
}

async function loadBook(bookId: string) {
  try {
    const response = await $fetch<{ success: boolean; book: BookDocument }>(`/api/load-book?id=${bookId}`);
    
    if (response.success) {
      document.value = response.book;
      currentPageIndex.value = 0;
      selectedElement.value = null;
      showLoadDialog.value = false;
      alert('Book loaded successfully!');
    } else {
      alert('Failed to load book. Please try again.');
    }
  } catch (error) {
    console.error('Load error:', error);
    alert('Failed to load book. Please try again.');
  }
}

function formatDate(dateStr: string | Date) {
  const date = new Date(dateStr);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Load saved books when the load dialog is opened
watch(showLoadDialog, (newValue) => {
  if (newValue) {
    loadSavedBooks();
  }
});
</script>

<style scoped>
.editor-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.toolbar {
  background: #2c3e50;
  color: white;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toolbar h1 {
  margin: 0;
  font-size: 1.5rem;
}

.toolbar-actions {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.toolbar-actions button,
.toolbar-actions select {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  background: white;
  color: #2c3e50;
  cursor: pointer;
  font-size: 14px;
}

.toolbar-actions button.primary {
  background: #42b883;
  color: white;
}

.toolbar-actions button.secondary {
  background: #3498db;
  color: white;
}

.toolbar-actions button.save-btn {
  background: #f39c12;
  color: white;
}

.toolbar-actions button.load-btn {
  background: #9b59b6;
  color: white;
}

.toolbar-actions button:hover {
  opacity: 0.9;
}

.editor-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.pages-sidebar {
  width: 200px;
  background: #f5f5f5;
  border-right: 1px solid #ddd;
  padding: 1rem;
}

.pages-sidebar h3 {
  margin: 0 0 1rem 0;
}

.add-page-btn {
  width: 100%;
  padding: 0.75rem;
  margin-bottom: 1rem;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.add-page-btn:hover {
  background: #369870;
}

.pages-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.page-thumb {
  padding: 0.75rem;
  background: white;
  border: 2px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  text-align: center;
}

.page-thumb.active {
  background: #42b883;
  color: white;
  border-color: #42b883;
}

.canvas-area {
  flex: 1;
  overflow: auto;
  background: #e0e0e0;
}

.properties-panel {
  width: 300px;
  background: #f5f5f5;
  border-left: 1px solid #ddd;
  padding: 1rem;
}

.properties-panel h3 {
  margin: 0 0 1rem 0;
}

.element-properties {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.element-properties label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 14px;
}

.element-properties input,
.element-properties select,
.element-properties textarea {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.delete-btn {
  padding: 0.5rem 1rem;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.delete-btn:hover {
  opacity: 0.9;
}

.no-selection {
  color: #999;
  text-align: center;
  padding: 2rem;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  padding: 2rem;
  max-width: 500px;
  width: 90%;
  max-height: 70vh;
  overflow-y: auto;
}

.modal-content h3 {
  margin: 0 0 1rem 0;
}

.books-list {
  max-height: 300px;
  overflow-y: auto;
  margin-bottom: 1rem;
}

.book-item {
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-bottom: 0.5rem;
  cursor: pointer;
  transition: background-color 0.2s;
}

.book-item:hover {
  background-color: #f5f5f5;
}

.book-title {
  font-weight: 500;
  margin-bottom: 0.25rem;
}

.book-meta {
  font-size: 0.875rem;
  color: #666;
}

.no-books {
  text-align: center;
  color: #999;
  padding: 2rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.modal-actions button {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
  cursor: pointer;
}

.modal-actions button:hover {
  background: #f5f5f5;
}
</style>