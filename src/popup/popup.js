/**
 * popup.js - Extension popup functionality
 */

let kaomojiData = null;
let userPreferences = null;
let currentCategory = 'all';
let currentEmotion = null;
let searchQuery = '';

// DOM Elements
const elements = {
  searchInput: null,
  kaomojiGrid: null,
  statusText: null,
  settingsPanel: null,
  helpPanel: null,
  actionButtons: null,
  emotionButtons: null
};

/**
 * Initialize popup
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('[KaomojiAI] Popup initialized');
  
  // Cache DOM elements
  cacheElements();
  
  // Load data
  await loadData();
  
  // Setup event listeners
  setupEventListeners();
  
  // Display kaomojis
  displayKaomojis();
});

/**
 * Cache DOM elements
 */
function cacheElements() {
  elements.searchInput = document.getElementById('search-input');
  elements.kaomojiGrid = document.getElementById('kaomoji-grid');
  elements.statusText = document.getElementById('status-text');
  elements.settingsPanel = document.getElementById('settings-panel');
  elements.helpPanel = document.getElementById('help-panel');
  elements.actionButtons = document.querySelectorAll('.action-btn');
  elements.emotionButtons = document.querySelectorAll('.emotion-btn');
}

/**
 * Load kaomoji data and preferences
 */
async function loadData() {
  try {
    // Get kaomoji data
    const response = await chrome.runtime.sendMessage({ action: 'getKaomojiData' });
    kaomojiData = response.data;
    
    // Get user preferences
    const prefsResponse = await chrome.runtime.sendMessage({ action: 'getUserPreferences' });
    userPreferences = prefsResponse.preferences;
    
    console.log('[KaomojiAI] Data loaded:', kaomojiData?.kaomojis?.length, 'kaomojis');
  } catch (error) {
    console.error('[KaomojiAI] Failed to load data:', error);
    showError('Failed to load kaomojis');
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Search input
  elements.searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    displayKaomojis();
  });
  
  // Category buttons
  elements.actionButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      currentCategory = e.target.dataset.category;
      updateActiveButton(elements.actionButtons, e.target);
      displayKaomojis();
    });
  });
  
  // Emotion buttons
  elements.emotionButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const emotion = e.target.dataset.emotion;
      
      if (currentEmotion === emotion) {
        currentEmotion = null;
        e.target.classList.remove('active');
      } else {
        currentEmotion = emotion;
        updateActiveButton(elements.emotionButtons, e.target);
      }
      
      displayKaomojis();
    });
  });
  
  // Settings button
  document.getElementById('settings-btn').addEventListener('click', () => {
    elements.settingsPanel.classList.remove('hidden');
  });
  
  // Close settings
  document.getElementById('close-settings').addEventListener('click', () => {
    elements.settingsPanel.classList.add('hidden');
  });
  
  // Help button
  document.getElementById('help-btn').addEventListener('click', () => {
    elements.helpPanel.classList.remove('hidden');
  });
  
  // Close help
  document.getElementById('close-help').addEventListener('click', () => {
    elements.helpPanel.classList.add('hidden');
  });
  
  // Shortcuts button
  document.getElementById('shortcuts-btn').addEventListener('click', () => {
    showShortcutsReference();
  });
  
  // Settings checkboxes
  document.getElementById('auto-close').addEventListener('change', (e) => {
    saveSettings({ autoClose: e.target.checked });
  });
  
  document.getElementById('show-notifications').addEventListener('change', (e) => {
    saveSettings({ showNotifications: e.target.checked });
  });
  
  document.getElementById('enable-shortcuts').addEventListener('change', (e) => {
    saveSettings({ enableShortcuts: e.target.checked });
  });
  
  // Clear history button
  document.getElementById('clear-history').addEventListener('click', async () => {
    if (confirm('Clear all usage history?')) {
      await chrome.storage.local.set({ usageHistory: {} });
      userPreferences.usageHistory = {};
      showToast('History cleared');
    }
  });
  
  // Reset preferences button
  document.getElementById('reset-preferences').addEventListener('click', async () => {
    if (confirm('Reset all preferences to default?')) {
      await chrome.storage.local.clear();
      userPreferences = { usageHistory: {}, favorites: [], customShortcuts: {} };
      displayKaomojis();
      showToast('Preferences reset');
    }
  });
}

/**
 * Display kaomojis based on filters
 */
function displayKaomojis() {
  if (!kaomojiData) {
    elements.kaomojiGrid.innerHTML = '<div class="loading">Loading kaomojis</div>';
    return;
  }
  
  let kaomojis = [...kaomojiData.kaomojis];
  
  // Filter by category
  switch (currentCategory) {
    case 'favorites':
      kaomojis = kaomojis.filter(k => userPreferences.favorites.includes(k.id));
      break;
      
    case 'recent':
      kaomojis = kaomojis.filter(k => userPreferences.usageHistory[k.id])
        .sort((a, b) => (userPreferences.usageHistory[b.id] || 0) - (userPreferences.usageHistory[a.id] || 0));
      break;
      
    case 'popular':
      kaomojis.sort((a, b) => b.popularity - a.popularity);
      kaomojis = kaomojis.slice(0, 20);
      break;
  }
  
  // Filter by emotion
  if (currentEmotion) {
    kaomojis = kaomojis.filter(k => k.emotion === currentEmotion);
  }
  
  // Filter by search
  if (searchQuery) {
    kaomojis = kaomojis.filter(k => {
      return k.kaomoji.includes(searchQuery) ||
             k.emotion.includes(searchQuery) ||
             k.tags.some(tag => tag.includes(searchQuery)) ||
             k.keywords.some(keyword => keyword.toLowerCase().includes(searchQuery));
    });
  }
  
  // Clear grid
  elements.kaomojiGrid.innerHTML = '';
  
  // Show empty state
  if (kaomojis.length === 0) {
    elements.kaomojiGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-text">No kaomojis found</div>
      </div>
    `;
    return;
  }
  
  // Render kaomojis
  kaomojis.forEach(kaomoji => {
    const item = createKaomojiItem(kaomoji);
    elements.kaomojiGrid.appendChild(item);
  });
}

/**
 * Create kaomoji item element
 */
function createKaomojiItem(kaomoji) {
  const div = document.createElement('div');
  div.className = 'kaomoji-item';
  
  if (userPreferences.favorites.includes(kaomoji.id)) {
    div.classList.add('favorite');
  }
  
  div.textContent = kaomoji.kaomoji;
  div.title = `${kaomoji.emotion} - Click to copy`;
  
  // Click to copy
  div.addEventListener('click', async () => {
    await copyKaomoji(kaomoji);
    
    // Visual feedback
    div.classList.add('copied');
    setTimeout(() => {
      div.classList.remove('copied');
    }, 500);
  });
  
  // Right-click to toggle favorite
  div.addEventListener('contextmenu', async (e) => {
    e.preventDefault();
    await toggleFavorite(kaomoji);
    div.classList.toggle('favorite');
  });
  
  return div;
}

/**
 * Copy kaomoji to clipboard
 */
async function copyKaomoji(kaomoji) {
  try {
    // Copy to clipboard
    await navigator.clipboard.writeText(kaomoji.kaomoji);
    
    // Track usage
    chrome.runtime.sendMessage({ 
      action: 'trackUsage', 
      kaomoji: kaomoji.kaomoji 
    });
    
    // Update local usage history
    userPreferences.usageHistory[kaomoji.id] = (userPreferences.usageHistory[kaomoji.id] || 0) + 1;
    
    // Show status
    elements.statusText.textContent = `Copied: ${kaomoji.kaomoji}`;
    
    // Get settings
    const settings = await chrome.storage.local.get(['autoClose', 'showNotifications']);
    
    // Show notification if enabled
    if (settings.showNotifications !== false) {
      showToast(`Copied: ${kaomoji.kaomoji}`);
    }
    
    // Auto-close if enabled
    if (settings.autoClose !== false) {
      setTimeout(() => {
        window.close();
      }, 500);
    }
  } catch (error) {
    console.error('[KaomojiAI] Failed to copy:', error);
    showError('Failed to copy kaomoji');
  }
}

/**
 * Toggle favorite
 */
async function toggleFavorite(kaomoji) {
  const index = userPreferences.favorites.indexOf(kaomoji.id);
  
  if (index > -1) {
    userPreferences.favorites.splice(index, 1);
    chrome.runtime.sendMessage({ 
      action: 'removeFavorite', 
      id: kaomoji.id 
    });
    showToast('Removed from favorites');
  } else {
    userPreferences.favorites.push(kaomoji.id);
    chrome.runtime.sendMessage({ 
      action: 'addFavorite', 
      id: kaomoji.id 
    });
    showToast('Added to favorites');
  }
}

/**
 * Update active button
 */
function updateActiveButton(buttons, activeButton) {
  buttons.forEach(btn => btn.classList.remove('active'));
  activeButton.classList.add('active');
}

/**
 * Show shortcuts reference
 */
function showShortcutsReference() {
  const shortcuts = kaomojiData?.shortcuts || {};
  const customShortcuts = userPreferences?.customShortcuts || {};
  
  const allShortcuts = { ...shortcuts, ...customShortcuts };
  
  let content = '<h3>Text Shortcuts</h3><ul>';
  for (const [shortcut, kaomoji] of Object.entries(allShortcuts)) {
    content += `<li><code>${shortcut}</code> → ${kaomoji}</li>`;
  }
  content += '</ul>';
  
  // Show in help panel
  document.querySelector('.help-content').innerHTML = content;
  elements.helpPanel.classList.remove('hidden');
}

/**
 * Save settings
 */
async function saveSettings(settings) {
  await chrome.storage.local.set(settings);
  showToast('Settings saved');
}

/**
 * Show toast notification
 */
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.remove();
  }, 2000);
}

/**
 * Show error message
 */
function showError(message) {
  elements.statusText.textContent = message;
  elements.statusText.style.color = '#dc3545';
  
  setTimeout(() => {
    elements.statusText.textContent = 'Click any kaomoji to copy!';
    elements.statusText.style.color = '';
  }, 3000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + F to focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
    e.preventDefault();
    elements.searchInput.focus();
  }
  
  // Escape to close panels
  if (e.key === 'Escape') {
    elements.settingsPanel.classList.add('hidden');
    elements.helpPanel.classList.add('hidden');
  }
});
