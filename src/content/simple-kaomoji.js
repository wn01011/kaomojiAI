/**
 * simple-kaomoji.js - Simplified working version with fixed corner position
 */

console.log('[KaomojiAI] Script starting...');

// Simple kaomoji data
const KAOMOJIS = [
  '(◕‿◕)', '(≧▽≦)', '(＾▽＾)', 'ヽ(´▽`)/', '(´∀｀)♡',
  '(T_T)', '(╥﹏╥)', '(；′⌒`)', '¯\\_(ツ)_/¯', '(╬ಠ益ಠ)',
  '(°o°)', '(・_・?)', '(◡ ω ◡)', '(⌐■_■)', '⊂(´･◡･⊂ )',
  '♪┏(･o･)┛♪', '(－ω－) zzZ', '(b^_^)b', '(ง •̀_•́)ง', 'm(_ _)m'
];

let activeInput = null;
let panel = null;
let isPanelMinimized = false;
let focusedIndex = 0; // For Tab navigation within panel

// Create fixed corner panel
function createPanel() {
  console.log('[KaomojiAI] Creating panel...');
  
  // Remove existing panel if any
  const existing = document.getElementById('kaomoji-simple-panel');
  if (existing) existing.remove();
  
  // Create panel element
  panel = document.createElement('div');
  panel.id = 'kaomoji-simple-panel';
  panel.style.cssText = `
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    height: 44px !important;
    background: #ffffff !important;
    border-top: 1px solid #e0e0e0 !important;
    box-shadow: 0 -2px 10px rgba(0,0,0,0.06) !important;
    z-index: 999999999 !important;
    display: none;
    font-family: -apple-system, BlinkMacSystemFont, Arial, sans-serif !important;
  `;
  
  // Bar UI has no header/controls; only the emoji list container below
  
  // Removed input display for minimal bar UI
  
  // Add kaomoji container
  const container = document.createElement('div');
  container.id = 'kaomoji-container';
  container.style.cssText = `
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    height: 44px !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    white-space: nowrap !important;
    padding: 0 8px !important;
  `;
  
  // Add kaomojis
  KAOMOJIS.forEach(kaomoji => {
    const item = document.createElement('button');
    item.style.cssText = `
      background: transparent !important;
      border: none !important;
      border-radius: 6px !important;
      padding: 4px 6px !important;
      cursor: pointer !important;
      font-size: 16px !important;
      min-width: 36px !important;
      text-align: center !important;
    `;
    item.textContent = kaomoji;
    
    // Hover effect
    item.onmouseenter = () => {
      item.style.background = '#f1f3f5 !important';
      item.style.transform = 'scale(1.05)';
    };
    item.onmouseleave = () => {
      item.style.background = 'transparent !important';
      item.style.transform = 'scale(1)';
    };
    
    // Click to insert
    item.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      insertKaomoji(kaomoji);
      hidePanel();
    };
    
    container.appendChild(item);
  });
  
  panel.appendChild(container);
  
  // Removed footer for minimal bar UI
  
  document.body.appendChild(panel);
  
  console.log('[KaomojiAI] Panel created');
}

// Toggle minimize
function toggleMinimize() {
  if (!panel) return;
  
  isPanelMinimized = !isPanelMinimized;
  const container = panel.querySelector('#kaomoji-container');
  const inputDisplay = panel.querySelector('#kaomoji-input-display');
  const footer = panel.querySelector('div:last-child');
  
  if (isPanelMinimized) {
    panel.style.width = '200px !important';
    container.style.display = 'none';
    inputDisplay.style.display = 'none';
    footer.style.display = 'none';
  } else {
    panel.style.width = '320px !important';
    container.style.display = 'flex';
    inputDisplay.style.display = 'block';
    footer.style.display = 'block';
  }
}

// Show panel
function showPanel(input) {
  if (!panel) createPanel();
  
  panel.style.display = 'block';
  
  // Note: do not steal focus on show; only show visually
  
  // Update input display
  const inputDisplay = panel.querySelector('#kaomoji-input-display');
  if (inputDisplay && input) {
    const inputText = input.placeholder || input.name || input.id || '텍스트 입력 중...';
    inputDisplay.textContent = `📝 ${inputText}`;
  }
  
  console.log('[KaomojiAI] Panel shown');
}

// Hide panel
function hidePanel() {
  if (panel) {
    panel.style.display = 'none';
  }
  activeInput = null;
}

// Insert kaomoji into input
function insertKaomoji(kaomoji) {
  if (!activeInput) {
    console.log('[KaomojiAI] No active input');
    return;
  }
  
  if (activeInput.tagName === 'INPUT' || activeInput.tagName === 'TEXTAREA') {
    const start = activeInput.selectionStart || 0;
    const end = activeInput.selectionEnd || 0;
    const text = activeInput.value;
    
    activeInput.value = text.slice(0, start) + kaomoji + ' ' + text.slice(end);
    activeInput.selectionStart = activeInput.selectionEnd = start + kaomoji.length + 1;
    
    // Trigger events
    activeInput.dispatchEvent(new Event('input', { bubbles: true }));
    activeInput.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (activeInput.contentEditable === 'true') {
    // ContentEditable
    document.execCommand('insertText', false, kaomoji + ' ');
  }
  
  activeInput.focus();
  console.log('[KaomojiAI] Inserted:', kaomoji);
  
  // Flash effect
  if (panel) {
    panel.style.border = '2px solid #28a745 !important';
    setTimeout(() => {
      panel.style.border = '2px solid #667eea !important';
    }, 200);
  }
}

// Check if element is input
function isInputElement(element) {
  if (!element) return false;
  
  const tag = element.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
  if (element.contentEditable === 'true') return true;
  if (element.getAttribute('role') === 'textbox') return true;
  
  return false;
}

// Setup event listeners
function setupListeners() {
  console.log('[KaomojiAI] Setting up listeners...');
  
  // Focus listener
  document.addEventListener('focusin', (e) => {
    if (isInputElement(e.target)) {
      console.log('[KaomojiAI] Input focused:', e.target);
      activeInput = e.target;
      showPanel(e.target);
    }
  }, true);
  
  // Show panel again when user starts typing
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (isInputElement(el)) {
      if (panel && panel.style.display === 'none') {
        showPanel(el);
      }
    }
  }, true);
  
  // Keep panel visible when clicking on it
  document.addEventListener('mousedown', (e) => {
    if (panel && panel.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Close when clicking outside the panel
    if (panel && panel.style.display !== 'none') {
      hidePanel();
    }
  }, true);
  
  // Keyboard navigation while panel is open
  document.addEventListener('keydown', (e) => {
    if (!panel || panel.style.display === 'none') return;
    
    const items = panel.querySelectorAll('#kaomoji-container button');
    
    // Tab to navigate inside bar
    if (e.key === 'Tab') {
      if (items.length === 0) return;
      e.preventDefault();
      if (e.shiftKey) {
        focusedIndex = (focusedIndex - 1 + items.length) % items.length;
      } else {
        focusedIndex = (focusedIndex + 1) % items.length;
      }
      items[focusedIndex].focus();
      return;
    }
    
    // Arrow keys to navigate inside bar
    if (e.key === 'ArrowRight') {
      if (items.length === 0) return;
      e.preventDefault();
      focusedIndex = (focusedIndex + 1) % items.length;
      items[focusedIndex].focus();
      return;
    }
    if (e.key === 'ArrowLeft') {
      if (items.length === 0) return;
      e.preventDefault();
      focusedIndex = (focusedIndex - 1 + items.length) % items.length;
      items[focusedIndex].focus();
      return;
    }
    
    // Enter to click focused item and close panel
    if (e.key === 'Enter' && document.activeElement && panel.contains(document.activeElement)) {
      if (document.activeElement.tagName === 'BUTTON') {
        e.preventDefault();
        document.activeElement.click();
        hidePanel();
        return;
      }
    }
    
    // ESC to close
    if (e.key === 'Escape') {
      hidePanel();
    }
  }, true);
  
  console.log('[KaomojiAI] Listeners ready');
}

// Initialize
function initialize() {
  console.log('[KaomojiAI] Initializing...');
  createPanel();
  setupListeners();
  console.log('[KaomojiAI] Ready!');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

console.log('[KaomojiAI] Script loaded');