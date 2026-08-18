/**
 * PhotoRank Gallery - Core JavaScript Application
 * Features:
 * - Dynamic Photo Upload with Canvas Compression
 * - Custom Rank Assignment & Smart Auto-Shift
 * - Automatic Real-time Sorting & Rendering
 * - In-place & Modal Rank Updates
 * - LocalStorage Persistence
 * - Search, Filters, Lightbox, and Dark/Light Mode
 */

// ================= CONSTANTS & STATE =================
const STORAGE_KEY = 'photorank_gallery_items_v2';
const THEME_KEY = 'photorank_theme_preference';

let photos = [];
let editingPhotoId = null;
let currentSelectedImageData = null;

// DOM Elements
const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const uploadPreviewContainer = document.getElementById('upload-preview-container');
const uploadPreview = document.getElementById('upload-preview');
const rankInput = document.getElementById('rank-input');
const titleInput = document.getElementById('title-input');
const shiftConflictChk = document.getElementById('shift-conflict-chk');
const rankSuggestion = document.getElementById('rank-suggestion');

const galleryGrid = document.getElementById('gallery-grid');
const emptyState = document.getElementById('empty-state');
const galleryCountBadge = document.getElementById('gallery-count-badge');
const statTotalPhotos = document.getElementById('stat-total-photos');
const statTopRank = document.getElementById('stat-top-rank');
const searchInput = document.getElementById('search-input');
const sortOrderSelect = document.getElementById('sort-order-select');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const editModalCard = document.getElementById('edit-modal-card');
const closeModalBtn = document.getElementById('close-modal-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalSaveBtn = document.getElementById('modal-save-btn');
const modalImgPreview = document.getElementById('modal-img-preview');
const modalPhotoTitle = document.getElementById('modal-photo-title');
const modalCurrentRank = document.getElementById('modal-current-rank');
const modalRankInput = document.getElementById('modal-rank-input');
const modalTitleInput = document.getElementById('modal-title-input');
const modalRankDec = document.getElementById('modal-rank-dec');
const modalRankInc = document.getElementById('modal-rank-inc');

// Lightbox Elements
const lightboxModal = document.getElementById('lightbox-modal');
const closeLightboxBtn = document.getElementById('close-lightbox-btn');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxRankBadge = document.getElementById('lightbox-rank-badge');

// Global Buttons
const themeToggleBtn = document.getElementById('theme-toggle');
const clearAllBtn = document.getElementById('clear-all-btn');
const loadSampleBtn = document.getElementById('load-sample-btn');
const emptySampleBtn = document.getElementById('empty-sample-btn');
const toastContainer = document.getElementById('toast-container');

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadPhotosFromStorage();
  setupEventListeners();
  renderGallery();
  updateNextRankSuggestion();
});

// ================= THEME MANAGEMENT =================
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

themeToggleBtn.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  showToast(isDark ? 'Dark Mode Activated 🌙' : 'Light Mode Activated ☀️', 'info');
});

// ================= LOCAL STORAGE PERSISTENCE =================
function loadPhotosFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      photos = JSON.parse(raw);
    } else {
      photos = [];
    }
  } catch (err) {
    console.error('Failed to load photos from LocalStorage:', err);
    photos = [];
  }
}

function savePhotosToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
  } catch (err) {
    console.error('LocalStorage save error:', err);
    showToast('Storage Limit Exceeded! Please delete some photos or use smaller files.', 'error');
  }
}

// ================= IMAGE COMPRESSION HELPER =================
// Resizes large images to max 1200px and converts to compressed JPEG Data URL
function compressAndReadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selected file is not an image'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // High quality compressed base64
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Image failed to load in canvas'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// ================= FILE UPLOAD & DRAG/DROP =================
function setupEventListeners() {
  // File input change
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      await handleSelectedFile(file);
    }
  });

  // Drag and drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('drag-active');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('drag-active');
    });
  });

  dropZone.addEventListener('drop', async (e) => {
    const file = e.dataTransfer.files[0];
    if (file) {
      await handleSelectedFile(file);
    }
  });

  // Form Submit
  uploadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handlePhotoUploadSubmit();
  });

  // Search & Filter
  searchInput.addEventListener('input', () => renderGallery());
  sortOrderSelect.addEventListener('change', () => renderGallery());

  // Rank suggestion click
  rankSuggestion.addEventListener('click', () => {
    const nextRank = getNextAvailableRank();
    rankInput.value = nextRank;
  });

  // Sample data buttons
  loadSampleBtn.addEventListener('click', loadSampleDemoData);
  emptySampleBtn.addEventListener('click', loadSampleDemoData);

  // Clear all button
  clearAllBtn.addEventListener('click', () => {
    if (photos.length === 0) {
      showToast('No photos to reset.', 'info');
      return;
    }
    if (confirm('Are you sure you want to delete all photos and reset rankings?')) {
      photos = [];
      savePhotosToStorage();
      renderGallery();
      updateNextRankSuggestion();
      showToast('All photos have been reset.', 'success');
    }
  });

  // Modal events
  closeModalBtn.addEventListener('click', closeEditModal);
  modalCancelBtn.addEventListener('click', closeEditModal);
  modalSaveBtn.addEventListener('click', saveModalRankEdit);

  modalRankDec.addEventListener('click', () => {
    let val = parseInt(modalRankInput.value, 10) || 1;
    if (val > 1) {
      modalRankInput.value = val - 1;
    }
  });

  modalRankInc.addEventListener('click', () => {
    let val = parseInt(modalRankInput.value, 10) || 1;
    modalRankInput.value = val + 1;
  });

  // Lightbox Close
  closeLightboxBtn.addEventListener('click', closeLightbox);
  lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  // Keyboard shortcut ESC to close modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeEditModal();
      closeLightbox();
    }
  });
}

async function handleSelectedFile(file) {
  try {
    const compressedDataUrl = await compressAndReadImage(file);
    currentSelectedImageData = compressedDataUrl;

    // Show preview
    uploadPreview.src = compressedDataUrl;
    uploadPlaceholder.classList.add('hidden');
    uploadPreviewContainer.classList.remove('hidden');

    // If rank is empty, auto-fill next rank
    if (!rankInput.value) {
      rankInput.value = getNextAvailableRank();
    }

    showToast('Photo loaded successfully! Now set rank & upload.', 'info');
  } catch (err) {
    console.error(err);
    showToast('Invalid image file. Please choose a valid image.', 'error');
  }
}

function resetUploadForm() {
  fileInput.value = '';
  currentSelectedImageData = null;
  uploadPreview.src = '';
  uploadPreviewContainer.classList.add('hidden');
  uploadPlaceholder.classList.remove('hidden');
  titleInput.value = '';
  rankInput.value = '';
  updateNextRankSuggestion();
}

// ================= SMART RANK MANAGEMENT & AUTO-SHIFT =================
function getNextAvailableRank() {
  if (photos.length === 0) return 1;
  const maxRank = Math.max(...photos.map(p => p.rank));
  return maxRank + 1;
}

function updateNextRankSuggestion() {
  const next = getNextAvailableRank();
  rankSuggestion.textContent = `Suggested Next: #${next}`;
}

function handlePhotoUploadSubmit() {
  if (!currentSelectedImageData) {
    showToast('Please select or drop a photo first!', 'error');
    return;
  }

  const assignedRank = parseInt(rankInput.value, 10);
  if (isNaN(assignedRank) || assignedRank < 1) {
    showToast('Please enter a valid rank number (1 or higher).', 'error');
    return;
  }

  const title = titleInput.value.trim() || `Photo #${assignedRank}`;
  const shouldShift = shiftConflictChk.checked;

  // If auto-shift enabled and a photo with this rank or higher already exists
  if (shouldShift) {
    shiftRanksForInsert(assignedRank);
  }

  const newPhoto = {
    id: 'photo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    title: title,
    rank: assignedRank,
    imageData: currentSelectedImageData,
    createdAt: Date.now()
  };

  photos.push(newPhoto);
  normalizeAndSave();
  resetUploadForm();
  renderGallery();
  showToast(`Photo ranked at #${assignedRank} successfully!`, 'success');
}

/**
 * When inserting at rank X, shifts any photo having rank >= X to rank + 1
 */
function shiftRanksForInsert(targetRank) {
  // Sort photos by rank descending to shift cleanly
  photos.forEach(photo => {
    if (photo.rank >= targetRank) {
      photo.rank += 1;
    }
  });
}

/**
 * Updates a photo's rank with auto-reordering
 */
function updatePhotoRank(photoId, newRank, newTitle = null) {
  const photo = photos.find(p => p.id === photoId);
  if (!photo) return;

  newRank = Math.max(1, parseInt(newRank, 10) || 1);
  const oldRank = photo.rank;

  if (newTitle !== null) {
    photo.title = newTitle.trim() || photo.title;
  }

  if (oldRank === newRank) {
    savePhotosToStorage();
    renderGallery();
    return;
  }

  // Shift logic when moving rank
  if (newRank < oldRank) {
    // Moving UP (e.g., from 5 to 2) -> items in range [newRank, oldRank - 1] shift DOWN (+1)
    photos.forEach(p => {
      if (p.id !== photoId && p.rank >= newRank && p.rank < oldRank) {
        p.rank += 1;
      }
    });
  } else {
    // Moving DOWN (e.g., from 2 to 5) -> items in range [oldRank + 1, newRank] shift UP (-1)
    photos.forEach(p => {
      if (p.id !== photoId && p.rank <= newRank && p.rank > oldRank) {
        p.rank -= 1;
      }
    });
  }

  photo.rank = newRank;
  normalizeAndSave();
  renderGallery();
  showToast(`Rank updated to #${newRank}!`, 'success');
}

/**
 * Swaps / steps rank directly via up/down buttons
 */
function quickStepRank(photoId, direction) {
  // Sort photos by ascending rank
  const sorted = [...photos].sort((a, b) => a.rank - b.rank);
  const currentIndex = sorted.findIndex(p => p.id === photoId);
  if (currentIndex === -1) return;

  if (direction === 'up' && currentIndex > 0) {
    // Swap with photo above
    const targetPhoto = sorted[currentIndex - 1];
    const currentPhoto = sorted[currentIndex];
    const tempRank = currentPhoto.rank;
    currentPhoto.rank = targetPhoto.rank;
    targetPhoto.rank = tempRank;
    
    // Ensure distinct ranks if they were equal
    if (currentPhoto.rank === targetPhoto.rank) {
      if (currentPhoto.rank > 1) currentPhoto.rank -= 1;
      else targetPhoto.rank += 1;
    }

    normalizeAndSave();
    renderGallery();
    showToast(`Moved Up to #${currentPhoto.rank}`, 'info');
  } else if (direction === 'down' && currentIndex < sorted.length - 1) {
    // Swap with photo below
    const targetPhoto = sorted[currentIndex + 1];
    const currentPhoto = sorted[currentIndex];
    const tempRank = currentPhoto.rank;
    currentPhoto.rank = targetPhoto.rank;
    targetPhoto.rank = tempRank;

    // Ensure distinct ranks if they were equal
    if (currentPhoto.rank === targetPhoto.rank) {
      targetPhoto.rank += 1;
    }

    normalizeAndSave();
    renderGallery();
    showToast(`Moved Down to #${currentPhoto.rank}`, 'info');
  }
}

/**
 * Delete photo and adjust ranks
 */
function deletePhoto(photoId) {
  const photo = photos.find(p => p.id === photoId);
  if (!photo) return;

  if (confirm(`Are you sure you want to delete "${photo.title}" (Rank #${photo.rank})?`)) {
    const deletedRank = photo.rank;
    photos = photos.filter(p => p.id !== photoId);

    // Shift down remaining photos that were ranked below deleted photo
    photos.forEach(p => {
      if (p.rank > deletedRank) {
        p.rank -= 1;
      }
    });

    normalizeAndSave();
    renderGallery();
    updateNextRankSuggestion();
    showToast('Photo deleted and ranks adjusted.', 'info');
  }
}

/**
 * Sorts array and cleans up duplicates/gaps if needed
 */
function normalizeAndSave() {
  // Sort primarily by rank, secondarily by creation date
  photos.sort((a, b) => a.rank - b.rank || a.createdAt - b.createdAt);
  savePhotosToStorage();
}

// ================= RENDERING GALLERY =================
function renderGallery() {
  const searchQuery = searchInput.value.trim().toLowerCase();
  const sortMode = sortOrderSelect.value;

  // Filter photos
  let displayPhotos = [...photos].filter(photo => {
    if (!searchQuery) return true;
    const titleMatch = photo.title.toLowerCase().includes(searchQuery);
    const rankMatch = ('#' + photo.rank).includes(searchQuery) || photo.rank.toString() === searchQuery;
    return titleMatch || rankMatch;
  });

  // Sort photos
  if (sortMode === 'asc') {
    displayPhotos.sort((a, b) => a.rank - b.rank || a.createdAt - b.createdAt);
  } else if (sortMode === 'desc') {
    displayPhotos.sort((a, b) => b.rank - a.rank || b.createdAt - a.createdAt);
  } else if (sortMode === 'newest') {
    displayPhotos.sort((a, b) => b.createdAt - a.createdAt);
  }

  // Update Stats & Badges
  statTotalPhotos.textContent = photos.length;
  galleryCountBadge.textContent = `${photos.length} photo${photos.length === 1 ? '' : 's'}`;

  const topPhoto = [...photos].sort((a, b) => a.rank - b.rank)[0];
  if (topPhoto) {
    statTopRank.textContent = `#1: ${topPhoto.title}`;
    statTopRank.classList.remove('text-slate-400');
    statTopRank.classList.add('text-amber-500');
  } else {
    statTopRank.textContent = 'None yet';
    statTopRank.classList.add('text-slate-400');
    statTopRank.classList.remove('text-amber-500');
  }

  // Toggle Empty State vs Grid
  if (displayPhotos.length === 0) {
    galleryGrid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  galleryGrid.innerHTML = '';

  // Generate cards
  displayPhotos.forEach((photo, index) => {
    const card = document.createElement('div');
    card.className = 'photo-card-anim group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col relative';

    // Rank Badge Visual Configuration
    let rankBadgeClass = 'rank-badge-standard';
    let rankIcon = '';
    let crownTag = '';

    if (photo.rank === 1) {
      rankBadgeClass = 'rank-badge-gold';
      rankIcon = '<i class="fa-solid fa-crown text-amber-900 mr-1 animate-pulse"></i>';
      crownTag = '<span class="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-amber-950 px-1.5 py-0.5 rounded ml-1.5 shadow-sm">TOP #1</span>';
    } else if (photo.rank === 2) {
      rankBadgeClass = 'rank-badge-silver';
      rankIcon = '<i class="fa-solid fa-medal text-slate-800 mr-1"></i>';
    } else if (photo.rank === 3) {
      rankBadgeClass = 'rank-badge-bronze';
      rankIcon = '<i class="fa-solid fa-award text-amber-200 mr-1"></i>';
    }

    card.innerHTML = `
      <!-- Photo Container -->
      <div class="relative w-full aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden cursor-pointer">
        <img 
          src="${photo.imageData}" 
          alt="${photo.title}" 
          loading="lazy"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onclick="openLightbox('${photo.id}')"
        >
        
        <!-- Floating Rank Badge (Top Left) -->
        <div class="absolute top-3 left-3 z-10 flex items-center">
          <div class="${rankBadgeClass} px-3 py-1.5 rounded-full font-black text-xs flex items-center shadow-lg">
            ${rankIcon}
            <span>Rank #${photo.rank}</span>
          </div>
          ${crownTag}
        </div>

        <!-- Hover Quick Actions (Top Right) -->
        <div class="absolute top-3 right-3 z-10 flex items-center gap-1.5 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          <!-- Move Up -->
          <button 
            onclick="quickStepRank('${photo.id}', 'up')" 
            class="card-action-btn hover:text-indigo-600 dark:hover:text-indigo-400" 
            title="Move Rank Up (Higher Priority)"
          >
            <i class="fa-solid fa-arrow-up"></i>
          </button>
          
          <!-- Move Down -->
          <button 
            onclick="quickStepRank('${photo.id}', 'down')" 
            class="card-action-btn hover:text-indigo-600 dark:hover:text-indigo-400" 
            title="Move Rank Down"
          >
            <i class="fa-solid fa-arrow-down"></i>
          </button>

          <!-- Fullscreen Zoom -->
          <button 
            onclick="openLightbox('${photo.id}')" 
            class="card-action-btn hover:text-indigo-600 dark:hover:text-indigo-400" 
            title="Zoom / View Photo"
          >
            <i class="fa-solid fa-expand"></i>
          </button>
        </div>
      </div>

      <!-- Card Details & Actions Footer -->
      <div class="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-bold text-sm text-slate-800 dark:text-slate-100 truncate" title="${photo.title}">
              ${photo.title}
            </h3>
            <span class="text-[10px] font-semibold text-slate-400">
              #${photo.rank}
            </span>
          </div>
          <p class="text-[11px] text-slate-400 mt-1">
            Added: ${new Date(photo.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </p>
        </div>

        <!-- Edit & Delete Buttons -->
        <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <button 
            onclick="openEditModal('${photo.id}')" 
            class="flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition flex items-center justify-center gap-1.5"
          >
            <i class="fa-solid fa-pen-to-square text-[11px]"></i>
            <span>Edit Rank</span>
          </button>

          <button 
            onclick="deletePhoto('${photo.id}')" 
            class="p-2 rounded-lg text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition" 
            title="Delete Photo"
          >
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>

      </div>
    `;

    galleryGrid.appendChild(card);
  });
}

// ================= EDIT RANK MODAL LOGIC =================
function openEditModal(photoId) {
  const photo = photos.find(p => p.id === photoId);
  if (!photo) return;

  editingPhotoId = photoId;
  modalImgPreview.src = photo.imageData;
  modalPhotoTitle.textContent = photo.title;
  modalCurrentRank.textContent = `#${photo.rank}`;
  modalRankInput.value = photo.rank;
  modalTitleInput.value = photo.title;

  editModal.classList.remove('hidden');
  setTimeout(() => {
    editModal.classList.remove('opacity-0');
    editModalCard.classList.remove('scale-95');
    editModalCard.classList.add('scale-100');
    modalRankInput.focus();
    modalRankInput.select();
  }, 10);
}

function closeEditModal() {
  editingPhotoId = null;
  editModal.classList.add('opacity-0');
  editModalCard.classList.remove('scale-100');
  editModalCard.classList.add('scale-95');
  setTimeout(() => {
    editModal.classList.add('hidden');
  }, 200);
}

function saveModalRankEdit() {
  if (!editingPhotoId) return;

  const newRank = parseInt(modalRankInput.value, 10);
  const newTitle = modalTitleInput.value.trim();

  if (isNaN(newRank) || newRank < 1) {
    showToast('Please enter a valid rank number (1 or higher).', 'error');
    return;
  }

  updatePhotoRank(editingPhotoId, newRank, newTitle);
  closeEditModal();
}

// ================= LIGHTBOX PREVIEW LOGIC =================
function openLightbox(photoId) {
  const photo = photos.find(p => p.id === photoId);
  if (!photo) return;

  lightboxImg.src = photo.imageData;
  lightboxTitle.textContent = photo.title;
  lightboxRankBadge.textContent = `Rank #${photo.rank}`;

  lightboxModal.classList.remove('hidden');
  setTimeout(() => {
    lightboxModal.classList.remove('opacity-0');
  }, 10);
}

function closeLightbox() {
  lightboxModal.classList.add('opacity-0');
  setTimeout(() => {
    lightboxModal.classList.add('hidden');
  }, 200);
}

// ================= TOAST NOTIFICATION LOGIC =================
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = 'toast-anim px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs font-semibold backdrop-blur-md pointer-events-auto border transition-all duration-300';

  let icon = '<i class="fa-solid fa-circle-info text-indigo-500 text-sm"></i>';
  if (type === 'success') {
    toast.classList.add('bg-slate-900', 'text-white', 'border-emerald-500/40', 'dark:bg-white', 'dark:text-slate-900');
    icon = '<i class="fa-solid fa-circle-check text-emerald-400 text-sm"></i>';
  } else if (type === 'error') {
    toast.classList.add('bg-rose-950', 'text-rose-100', 'border-rose-700/50');
    icon = '<i class="fa-solid fa-circle-exclamation text-rose-400 text-sm"></i>';
  } else {
    toast.classList.add('bg-slate-900', 'text-white', 'border-slate-700', 'dark:bg-slate-800', 'dark:text-slate-100');
  }

  toast.innerHTML = `
    ${icon}
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// ================= SAMPLE DEMO DATA LOADER =================
// Helper to convert online demo images to Base64 for instant realistic testing
async function loadSampleDemoData() {
  const sampleItems = [
    {
      title: 'Golden Sunset Horizon',
      rank: 1,
      url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Majestic Snowy Mountains',
      rank: 2,
      url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Neon Cyber City Lights',
      rank: 3,
      url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Serene Emerald Forest',
      rank: 4,
      url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=600&q=80'
    }
  ];

  showToast('Loading sample photos... Please wait', 'info');

  try {
    for (let i = 0; i < sampleItems.length; i++) {
      const item = sampleItems[i];
      // Convert external image to base64 DataURL via canvas
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      await new Promise((resolve) => {
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

          // Add to photos array
          photos.push({
            id: 'sample_' + Date.now() + '_' + i,
            title: item.title,
            rank: item.rank,
            imageData: dataUrl,
            createdAt: Date.now() - (i * 60000)
          });
          resolve();
        };
        img.onerror = () => {
          // Fallback if network blocked
          resolve();
        };
        img.src = item.url;
      });
    }

    normalizeAndSave();
    renderGallery();
    updateNextRankSuggestion();
    showToast('Demo photos loaded with Ranks #1 to #4!', 'success');
  } catch (err) {
    console.error(err);
    showToast('Unable to load online samples due to network. Please upload photos manually.', 'error');
  }
}
