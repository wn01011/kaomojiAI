/**
 * service-worker.js - Background service worker for Chrome Extension
 * Handles AI recommendations and data management
 */

// Kaomoji data cache
let kaomojiData = null;
let userPreferences = {
  usageHistory: {},
  favorites: [],
  customShortcuts: {}
};

/**
 * Initialize service worker
 */
chrome.runtime.onInstalled.addListener(async () => {
  console.log('[KaomojiAI] Extension installed');
  
  // Load kaomoji data
  await loadKaomojiData();
  
  // Load user preferences
  await loadUserPreferences();
  
  // Set default storage values
  chrome.storage.local.set({
    installed: true,
    installDate: new Date().toISOString(),
    version: chrome.runtime.getManifest().version
  });
});

/**
 * Load kaomoji data
 */
async function loadKaomojiData() {
  try {
    const response = await fetch(chrome.runtime.getURL('src/data/kaomoji.json'));
    kaomojiData = await response.json();
    console.log('[KaomojiAI] Loaded kaomoji data:', kaomojiData.kaomojis.length, 'kaomojis');
  } catch (error) {
    console.error('[KaomojiAI] Failed to load kaomoji data:', error);
  }
}

/**
 * Load user preferences from storage
 */
async function loadUserPreferences() {
  try {
    const stored = await chrome.storage.local.get(['usageHistory', 'favorites', 'customShortcuts']);
    if (stored.usageHistory) userPreferences.usageHistory = stored.usageHistory;
    if (stored.favorites) userPreferences.favorites = stored.favorites;
    if (stored.customShortcuts) userPreferences.customShortcuts = stored.customShortcuts;
  } catch (error) {
    console.error('[KaomojiAI] Failed to load preferences:', error);
  }
}

/**
 * Save user preferences to storage
 */
async function saveUserPreferences() {
  try {
    await chrome.storage.local.set(userPreferences);
  } catch (error) {
    console.error('[KaomojiAI] Failed to save preferences:', error);
  }
}

/**
 * Message handler
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[KaomojiAI] Received message:', request.action);
  
  switch (request.action) {
    case 'getRecommendations':
      handleGetRecommendations(request, sendResponse);
      return true; // Keep channel open for async response
      
    case 'trackUsage':
      handleTrackUsage(request);
      sendResponse({ success: true });
      break;
      
    case 'togglePanel':
      handleTogglePanel(sender.tab);
      sendResponse({ success: true });
      break;
      
    case 'getKaomojiData':
      sendResponse({ data: kaomojiData });
      break;
      
    case 'getUserPreferences':
      sendResponse({ preferences: userPreferences });
      break;
      
    case 'addFavorite':
      handleAddFavorite(request);
      sendResponse({ success: true });
      break;
      
    case 'removeFavorite':
      handleRemoveFavorite(request);
      sendResponse({ success: true });
      break;
      
    case 'addCustomShortcut':
      handleAddCustomShortcut(request);
      sendResponse({ success: true });
      break;
      
    default:
      console.warn('[KaomojiAI] Unknown action:', request.action);
      sendResponse({ error: 'Unknown action' });
  }
});

/**
 * Get kaomoji recommendations based on text
 */
async function handleGetRecommendations(request, sendResponse) {
  const text = request.text || '';
  
  if (!kaomojiData) {
    await loadKaomojiData();
  }
  
  if (!kaomojiData) {
    sendResponse({ recommendations: [] });
    return;
  }
  
  // Simple emotion detection (in real app, use AI model)
  const emotions = detectEmotion(text);
  const keywords = extractKeywords(text);
  
  // Score each kaomoji
  const scored = kaomojiData.kaomojis.map(kaomoji => {
    let score = 0;
    
    // Emotion matching
    if (emotions.includes(kaomoji.emotion)) {
      score += 50;
    }
    
    // Keyword matching
    kaomoji.keywords.forEach(keyword => {
      if (text.toLowerCase().includes(keyword.toLowerCase())) {
        score += 30;
      }
    });
    
    // Tag matching
    kaomoji.tags.forEach(tag => {
      keywords.forEach(keyword => {
        if (tag.toLowerCase().includes(keyword.toLowerCase())) {
          score += 10;
        }
      });
    });
    
    // Boost based on usage history
    const usageCount = userPreferences.usageHistory[kaomoji.id] || 0;
    score += Math.min(usageCount * 5, 50); // Cap at 50
    
    // Boost favorites
    if (userPreferences.favorites.includes(kaomoji.id)) {
      score += 100;
    }
    
    // Add popularity
    score += kaomoji.popularity * 0.5;
    
    return { ...kaomoji, score };
  });
  
  // Sort by score and take top 5
  const recommendations = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  
  // If no good matches, return popular ones
  if (recommendations[0].score < 20) {
    const popular = kaomojiData.kaomojis
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 5);
    sendResponse({ recommendations: popular });
  } else {
    sendResponse({ recommendations });
  }
}

/**
 * Simple emotion detection (placeholder for AI model)
 */
function detectEmotion(text) {
  const emotions = [];
  const lowerText = text.toLowerCase();
  
  // Happy
  if (/happy|joy|glad|good|great|awesome|excited|yay|wow|love|like/.test(lowerText) ||
      /좋|기뻐|신나|사랑|대박|짱|최고/.test(text)) {
    emotions.push('happy', 'love', 'excited');
  }
  
  // Sad
  if (/sad|cry|tear|sorry|bad|terrible|awful|disappointed/.test(lowerText) ||
      /슬프|울|미안|아쉬|힘들/.test(text)) {
    emotions.push('sad', 'apologetic');
  }
  
  // Angry
  if (/angry|mad|rage|hate|annoyed|frustrated/.test(lowerText) ||
      /화나|빡치|짜증/.test(text)) {
    emotions.push('angry');
  }
  
  // Surprised
  if (/surprise|shock|wow|omg|what|really/.test(lowerText) ||
      /헉|대박|헐|뭐|진짜/.test(text)) {
    emotions.push('surprised');
  }
  
  // Confused
  if (/confused|huh|what|idk|dunno/.test(lowerText) ||
      /뭐지|어|몰라|글쎄/.test(text)) {
    emotions.push('confused', 'neutral');
  }
  
  // Tired
  if (/tired|sleep|exhaust|zzz/.test(lowerText) ||
      /피곤|졸려|잠/.test(text)) {
    emotions.push('tired');
  }
  
  // Determined
  if (/fight|がんばって|do it|let's go|determined/.test(lowerText) ||
      /화이팅|파이팅|힘내|가자/.test(text)) {
    emotions.push('determined');
  }
  
  // Default to happy if no emotion detected
  if (emotions.length === 0) {
    emotions.push('happy', 'neutral');
  }
  
  return emotions;
}

/**
 * Extract keywords from text
 */
function extractKeywords(text) {
  // Simple keyword extraction
  const words = text.toLowerCase().split(/\s+/);
  const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for'];
  
  return words
    .filter(word => word.length > 2 && !stopWords.includes(word))
    .slice(0, 5);
}

/**
 * Track kaomoji usage
 */
function handleTrackUsage(request) {
  const kaomoji = request.kaomoji;
  
  // Find kaomoji ID
  const kaomojiItem = kaomojiData.kaomojis.find(k => k.kaomoji === kaomoji);
  if (kaomojiItem) {
    const id = kaomojiItem.id;
    userPreferences.usageHistory[id] = (userPreferences.usageHistory[id] || 0) + 1;
    saveUserPreferences();
  }
}

/**
 * Toggle panel visibility
 */
function handleTogglePanel(tab) {
  chrome.tabs.sendMessage(tab.id, { action: 'togglePanel' });
}

/**
 * Add kaomoji to favorites
 */
function handleAddFavorite(request) {
  const id = request.id;
  if (!userPreferences.favorites.includes(id)) {
    userPreferences.favorites.push(id);
    saveUserPreferences();
  }
}

/**
 * Remove kaomoji from favorites
 */
function handleRemoveFavorite(request) {
  const id = request.id;
  const index = userPreferences.favorites.indexOf(id);
  if (index > -1) {
    userPreferences.favorites.splice(index, 1);
    saveUserPreferences();
  }
}

/**
 * Add custom shortcut
 */
function handleAddCustomShortcut(request) {
  const { shortcut, kaomoji } = request;
  userPreferences.customShortcuts[shortcut] = kaomoji;
  saveUserPreferences();
}

// Startup
console.log('[KaomojiAI] Service worker started');
