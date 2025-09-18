// Simple test to verify content script is loading
console.log('[KaomojiAI Test] Content script loaded at:', window.location.href);

// Try to expose to page context
const script = document.createElement('script');
script.textContent = `
  console.log('[KaomojiAI Test] Injected script running');
  window.KAOMOJI_AI_LOADED = true;
`;
document.head.appendChild(script);

// Also set in content script context
window.KAOMOJI_AI_LOADED_CONTENT = true;