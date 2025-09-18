/**
 * all-in-one.js - KaomojiAI Combined Script
 * All functionality in one file to avoid loading order issues
 */

console.log('[KaomojiAI] Starting all-in-one script...');

// ============================================
// KaomojiPanel Class
// ============================================
class KaomojiPanel {
  constructor(detector) {
    this.detector = detector;
    this.isVisible = false;
    this.selectedIndex = -1;
    this.focusedIndex = -1; // Manage DOM focus within panel
    this.recommendations = [];
    this.panelElement = null;
    this.kaomojiData = null;
    
    console.log('[KaomojiAI] Creating KaomojiPanel...');
    this.createPanel();
    this.loadKaomojiData();
  }

  async loadKaomojiData() {
    try {
      const response = await fetch(chrome.runtime.getURL('src/data/kaomoji.json'));
      const data = await response.json();
      this.kaomojiData = data;
      this.shortcuts = data.shortcuts || {};
      window.kaomojiShortcuts = this.shortcuts;
      console.log('[KaomojiAI] Loaded kaomoji data:', data.kaomojis.length, 'kaomojis');
    } catch (error) {
      console.error('[KaomojiAI] Failed to load kaomoji data:', error);
    }
  }

  createPanel() {
    // Check if panel already exists
    if (document.getElementById('kaomoji-ai-panel-container')) {
      console.log('[KaomojiAI] Panel container already exists, reusing...');
      this.container = document.getElementById('kaomoji-ai-panel-container');
      this.shadow = this.container.shadowRoot;
      this.panelElement = this.shadow.querySelector('.kaomoji-panel');
      return;
    }
    
    const container = document.createElement('div');
    container.id = 'kaomoji-ai-panel-container';
    
    // Use more aggressive positioning for Google
    container.style.cssText = `
      position: fixed !important;
      z-index: 2147483647 !important;
      pointer-events: none !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 0 !important;
    `;
    
    // Try-catch for sites that block Shadow DOM
    let shadow;
    try {
      shadow = container.attachShadow({ mode: 'open' });
    } catch (e) {
      console.log('[KaomojiAI] Shadow DOM blocked, using regular DOM');
      shadow = container;
    }
    
    const panel = document.createElement('div');
    panel.className = 'kaomoji-panel';
    panel.innerHTML = `
      <style>
        :host {
          all: initial;
        }
        
        .kaomoji-panel {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          height: 44px;
          background: #ffffff;
          border-top: 1px solid #e0e0e0;
          display: none;
          pointer-events: all;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.06);
        }
        
        .kaomoji-panel.visible {
          display: block;
        }
        
        .kaomoji-content {
          height: 100%;
          overflow: hidden;
        }
        
        .kaomoji-list {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 100%;
          padding: 0 8px;
          overflow-x: auto;
          overflow-y: hidden;
          white-space: nowrap;
          scrollbar-width: thin;
        }
        
        .kaomoji-item {
          padding: 4px 6px;
          border: none;
          background: transparent;
          border-radius: 6px;
          cursor: pointer;
          font-size: 16px;
          line-height: 1;
          user-select: none;
        }
        
        .kaomoji-item:hover {
          background: #f1f3f5;
        }
        
        .kaomoji-item.selected {
          background: #007bff;
          color: #fff;
        }
        
        .kaomoji-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: #999;
          font-size: 12px;
        }
      </style>
      
      <div class="kaomoji-content" id="panel-content">
        <div class="kaomoji-loading">Loading kaomojis...</div>
      </div>
    `;
    
    shadow.appendChild(panel);
    
    this.container = container;
    this.shadow = shadow;
    this.panelElement = panel;
    
    document.body.appendChild(container);
    
    this.setupEventListeners();
    console.log('[KaomojiAI] Panel DOM created');
  }

  setupEventListeners() {
    this.shadow.addEventListener('click', (e) => {
      const item = e.target.closest('.kaomoji-item');
      if (item) {
        const kaomoji = item.dataset.kaomoji;
        if (kaomoji) {
          this.detector.insertKaomoji(kaomoji);
          this.hide();
        }
      }
    });
    
    this.panelElement.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
    
    // Close when clicking outside the panel
    document.addEventListener('mousedown', (e) => {
      if (!this.isVisible) return;
      const target = e.target;
      const clickedInside = this.contains(target) || this.panelElement.contains(target);
      if (!clickedInside) {
        this.hide();
      }
    }, true);
  }

  updateRecommendations(recommendations) {
    this.recommendations = recommendations;
    this.selectedIndex = -1;
    
    const content = this.shadow.getElementById('panel-content');
    
    if (!recommendations || recommendations.length === 0) {
      content.innerHTML = '<div class="kaomoji-loading">Type something to see recommendations!</div>';
      return;
    }
    
    const list = document.createElement('div');
    list.className = 'kaomoji-list';
    
    recommendations.forEach((item, index) => {
      const element = document.createElement('div');
      element.className = 'kaomoji-item';
      element.dataset.kaomoji = item.kaomoji;
      element.dataset.index = index;
      element.textContent = item.kaomoji;
      element.setAttribute('tabindex', '-1'); // make focusable when navigated
      list.appendChild(element);
    });
    
    content.innerHTML = '';
    content.appendChild(list);
  }

  showDefaultRecommendations() {
    if (!this.kaomojiData) {
      this.updateRecommendations([]);
      return;
    }
    
    const popular = this.kaomojiData.kaomojis
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 5);
    
    this.updateRecommendations(popular);
  }

  setPosition({ top, left }) {
    this.panelElement.style.top = `${top}px`;
    this.panelElement.style.left = `${left}px`;
    
    const rect = this.panelElement.getBoundingClientRect();
    
    if (rect.right > window.innerWidth) {
      this.panelElement.style.left = `${window.innerWidth - rect.width - 10}px`;
    }
    
    if (rect.bottom > window.innerHeight) {
      this.panelElement.style.top = `${window.innerHeight - rect.height - 10}px`;
    }
  }

  show() {
    console.log('[KaomojiAI] Showing panel');
    this.panelElement.classList.add('visible');
    this.panelElement.style.display = 'block';  // Force display
    this.isVisible = true;
    this.focusedIndex = -1; // do not auto-focus any item on show
    this.showDefaultRecommendations();
    
    // Debug: Check actual visibility
    setTimeout(() => {
      const computedStyle = window.getComputedStyle(this.panelElement);
      console.log('[KaomojiAI] Panel display:', computedStyle.display);
      console.log('[KaomojiAI] Panel visibility:', computedStyle.visibility);
      console.log('[KaomojiAI] Panel opacity:', computedStyle.opacity);
    }, 10);
  }

  hide() {
    console.log('[KaomojiAI] Hiding panel (called from:', new Error().stack.split('\n')[2], ')');
    this.panelElement.classList.remove('visible');
    this.panelElement.style.display = 'none';
    this.isVisible = false;
    this.selectedIndex = -1;
  }

  selectNext() {
    if (this.recommendations.length === 0) return;
    this.selectedIndex = (this.selectedIndex + 1) % this.recommendations.length;
    this.updateSelection();
  }

  selectPrevious() {
    if (this.recommendations.length === 0) return;
    this.selectedIndex = this.selectedIndex <= 0 
      ? this.recommendations.length - 1 
      : this.selectedIndex - 1;
    this.updateSelection();
  }

  updateSelection() {
    const items = this.shadow.querySelectorAll('.kaomoji-item');
    items.forEach((item, index) => {
      if (index === this.selectedIndex) {
        item.classList.add('selected');
      } else {
        item.classList.remove('selected');
      }
    });
  }
  
  moveFocusNext() {
    const items = Array.from(this.shadow.querySelectorAll('.kaomoji-item'));
    if (items.length === 0) return;
    this.focusedIndex = (this.focusedIndex + 1 + items.length) % items.length;
    items.forEach(el => el.setAttribute('tabindex', '-1'));
    const target = items[this.focusedIndex];
    target.setAttribute('tabindex', '0');
    target.focus();
    this.selectedIndex = this.focusedIndex;
    this.updateSelection();
  }
  
  moveFocusPrev() {
    const items = Array.from(this.shadow.querySelectorAll('.kaomoji-item'));
    if (items.length === 0) return;
    this.focusedIndex = (this.focusedIndex - 1 + items.length) % items.length;
    items.forEach(el => el.setAttribute('tabindex', '-1'));
    const target = items[this.focusedIndex];
    target.setAttribute('tabindex', '0');
    target.focus();
    this.selectedIndex = this.focusedIndex;
    this.updateSelection();
  }

  hasSelection() {
    return this.selectedIndex >= 0 && this.selectedIndex < this.recommendations.length;
  }

  insertSelected() {
    if (!this.hasSelection()) return;
    const kaomoji = this.recommendations[this.selectedIndex].kaomoji;
    this.detector.insertKaomoji(kaomoji);
    this.hide();
  }

  insertByIndex(index) {
    if (index >= 0 && index < this.recommendations.length) {
      const kaomoji = this.recommendations[index].kaomoji;
      this.detector.insertKaomoji(kaomoji);
      this.hide();
    }
  }

  contains(element) {
    return this.container.contains(element);
  }
}

// ============================================
// UniversalInputDetector Class
// ============================================
class UniversalInputDetector {
  constructor() {
    this.activeElement = null;
    this.kaomojiPanel = null;
    this.inputTimeout = null;
    this.observers = new Map();
    this.processedElements = new WeakSet();
    this._enterInterceptionFlag = false; // prevent form submit after intercepted Enter
    
    console.log('[KaomojiAI] Creating UniversalInputDetector...');
    this.init();
  }

  init() {
    console.log('[KaomojiAI] Initializing detector...');
    
    // Create panel first
    this.createKaomojiPanel();
    
    // Add event listeners
    document.addEventListener('focusin', this.handleFocusIn.bind(this), true);
    document.addEventListener('focusout', this.handleFocusOut.bind(this), true);
    document.addEventListener('input', this.handleInput.bind(this), true);
    document.addEventListener('keydown', this.handleKeyDown.bind(this), true);
    // Also block keypress/keyup for sites that submit on these (e.g., Google)
    document.addEventListener('keypress', (e) => {
      if (!this.kaomojiPanel?.isVisible) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation?.();
        e.returnValue = false;
      }
    }, true);
    document.addEventListener('keyup', (e) => {
      if (!this.kaomojiPanel?.isVisible) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation?.();
        e.returnValue = false;
      }
    }, true);
    
    // As a safety net, block submit right after an intercepted Enter
    document.addEventListener('submit', (e) => {
      if (this._enterInterceptionFlag) {
        e.preventDefault();
        e.stopPropagation();
        this._enterInterceptionFlag = false;
      }
    }, true);
    
    console.log('[KaomojiAI] Event listeners attached');
    
    // Watch for dynamically added elements
    this.observeDOM();
    
    // Initial scan
    this.scanForInputs();
    
    console.log('[KaomojiAI] Detector initialization complete!');
  }

  isInputElement(element) {
    if (!element) {
      return false;
    }

    const tagName = element.tagName?.toLowerCase();
    
    if (tagName === 'input') {
      const type = element.type?.toLowerCase();
      const validTypes = ['text', 'search', 'email', 'url', 'tel', ''];
      return validTypes.includes(type);
    }
    
    if (tagName === 'textarea') {
      return true;
    }
    
    if (element.contentEditable === 'true' || 
        element.getAttribute('contenteditable') === 'true') {
      return true;
    }
    
    if (element.getAttribute('role') === 'textbox') {
      return true;
    }
    
    return false;
  }

  handleFocusIn(event) {
    const element = event.target;
    console.log('[KaomojiAI] Focus event triggered on:', element);
    console.log('[KaomojiAI] Element tagName:', element.tagName);
    console.log('[KaomojiAI] Element type:', element.type);
    console.log('[KaomojiAI] Is input element?', this.isInputElement(element));
    
    if (this.isInputElement(element)) {
      console.log('[KaomojiAI] Valid input focused:', element);
      this.activeElement = element;
      this.processedElements.add(element);
      
      if (this.kaomojiPanel) {
        console.log('[KaomojiAI] Panel exists, showing...');
        this.positionPanel(element);
        this.showPanel();
        this.updateRecommendations(this.getElementText(element));
      } else {
        console.error('[KaomojiAI] Panel not found!');
      }
    }
  }

  handleFocusOut(event) {
    // Don't hide if focusing on the panel itself
    const relatedTarget = event.relatedTarget;
    
    // Check if focus is moving to another input element
    if (relatedTarget && this.isInputElement(relatedTarget)) {
      // Just switch to the new input, don't hide
      return;
    }
    
    // Use longer delay and check if focus is really lost
    setTimeout(() => {
      // Check if any input element has focus
      const activeElement = document.activeElement;
      
      // Don't hide if an input element is still focused
      if (this.isInputElement(activeElement)) {
        return;
      }
      
      // Don't hide if clicking inside the panel
      if (this.kaomojiPanel?.contains(activeElement)) {
        return;
      }
      
      // Only hide if really lost focus
      if (this.activeElement && !this.activeElement.contains(activeElement)) {
        console.log('[KaomojiAI] Focus lost, hiding panel');
        this.hidePanel();
      }
    }, 100);  // Reduced delay for better responsiveness
  }

  handleInput(event) {
    const element = event.target;
    if (!this.isInputElement(element)) return;
    
    const text = this.getElementText(element);
    
    // If user starts typing and panel is hidden, show it near the input
    if (this.kaomojiPanel && !this.kaomojiPanel.isVisible) {
      this.positionPanel(element);
      this.showPanel();
    }
    
    clearTimeout(this.inputTimeout);
    this.inputTimeout = setTimeout(() => {
      this.updateRecommendations(text);
    }, 200);
  }

  handleKeyDown(event) {
    if (!this.kaomojiPanel?.isVisible) return;
    
    // Tab navigation inside bar
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.kaomojiPanel.moveFocusNext();
      return;
    }
    
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.kaomojiPanel.moveFocusPrev();
      return;
    }
    
    // Arrow keys navigation inside bar
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.kaomojiPanel.moveFocusNext();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this.kaomojiPanel.moveFocusPrev();
      return;
    }
    
    // Enter while panel visible: always intercept default and route to panel
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      this._enterInterceptionFlag = true;
      setTimeout(() => { this._enterInterceptionFlag = false; }, 100);
      
      // If focus is on a panel item, click it
      if (this.kaomojiPanel.panelElement.contains(document.activeElement)) {
        const focusedEl = document.activeElement;
        if (focusedEl && focusedEl.classList?.contains('kaomoji-item')) {
          focusedEl.click();
          this.hidePanel();
          return;
        }
      }
      
      // Else if there is a selection, insert it
      if (this.kaomojiPanel.hasSelection()) {
        this.kaomojiPanel.insertSelected();
        return;
      }
      
      // Else do nothing (but we've already blocked default page action)
      return;
    }
    
    if (event.key === 'Escape') {
      this.hidePanel();
      return;
    }
    
    if (event.key >= '1' && event.key <= '5' && event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      const index = parseInt(event.key) - 1;
      this.kaomojiPanel.insertByIndex(index);
      return;
    }
  }

  getElementText(element) {
    if (element.value !== undefined) {
      return element.value;
    } else if (element.textContent !== undefined) {
      return element.textContent;
    }
    return '';
  }

  insertKaomoji(kaomoji, element = this.activeElement) {
    if (!element) return;
    
    console.log('[KaomojiAI] Inserting kaomoji:', kaomoji);
    
    if (element.value !== undefined) {
      const start = element.selectionStart || 0;
      const end = element.selectionEnd || 0;
      const text = element.value;
      
      element.value = text.slice(0, start) + kaomoji + ' ' + text.slice(end);
      
      const newPosition = start + kaomoji.length + 1;
      element.selectionStart = element.selectionEnd = newPosition;
      
      element.focus();
      
    } else if (element.contentEditable === 'true') {
      const selection = window.getSelection();
      
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        
        const textNode = document.createTextNode(kaomoji + ' ');
        range.insertNode(textNode);
        
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      
      element.focus();
    }
    
    this.triggerChangeEvents(element);
    this.updateRecommendations(this.getElementText(element));
    this.trackUsage(kaomoji);
  }

  triggerChangeEvents(element) {
    element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
  }

  observeDOM() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            this.scanElement(node);
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    this.observers.set('main', observer);
  }

  scanElement(element) {
    if (this.isInputElement(element)) {
      this.setupInputElement(element);
    }
    
    const inputs = element.querySelectorAll('input[type="text"], textarea, [contenteditable="true"]');
    inputs.forEach(input => this.setupInputElement(input));
  }

  scanForInputs() {
    console.log('[KaomojiAI] Scanning for input fields...');
    this.scanElement(document.body);
  }

  setupInputElement(element) {
    if (this.processedElements.has(element)) return;
    this.processedElements.add(element);
    console.log('[KaomojiAI] Found input element:', element);
  }

  createKaomojiPanel() {
    console.log('[KaomojiAI] Creating kaomoji panel...');
    this.kaomojiPanel = new KaomojiPanel(this);
  }

  positionPanel(element) {
    if (!this.kaomojiPanel) return;
    
    const rect = element.getBoundingClientRect();
    const panelHeight = 80;
    
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    
    if (spaceBelow >= panelHeight || spaceBelow > spaceAbove) {
      this.kaomojiPanel.setPosition({
        top: rect.bottom + window.scrollY + 5,
        left: rect.left + window.scrollX
      });
    } else {
      this.kaomojiPanel.setPosition({
        top: rect.top + window.scrollY - panelHeight - 5,
        left: rect.left + window.scrollX
      });
    }
  }

  showPanel() {
    this.kaomojiPanel?.show();
  }

  hidePanel() {
    this.kaomojiPanel?.hide();
  }

  async updateRecommendations(text) {
    if (!this.kaomojiPanel) return;
    
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getRecommendations',
        text: text
      });
      
      if (response && response.recommendations) {
        this.kaomojiPanel.updateRecommendations(response.recommendations);
      }
    } catch (error) {
      console.error('[KaomojiAI] Error getting recommendations:', error);
      this.kaomojiPanel.showDefaultRecommendations();
    }
  }

  trackUsage(kaomoji) {
    chrome.runtime.sendMessage({
      action: 'trackUsage',
      kaomoji: kaomoji
    });
  }
}

// ============================================
// Initialize Everything
// ============================================
console.log('[KaomojiAI] Document ready state:', document.readyState);
console.log('[KaomojiAI] Current URL:', window.location.href);

// Make classes globally available IMMEDIATELY
window.KaomojiPanel = KaomojiPanel;
window.UniversalInputDetector = UniversalInputDetector;
console.log('[KaomojiAI] Classes exposed to window');

function initializeKaomojiAI() {
  console.log('[KaomojiAI] Initializing KaomojiAI...');
  
  if (window.kaomojiDetector) {
    console.log('[KaomojiAI] Detector already exists, skipping...');
    return;
  }
  
  try {
    window.kaomojiDetector = new UniversalInputDetector();
    console.log('[KaomojiAI] KaomojiAI initialized successfully!');
    console.log('[KaomojiAI] Detector available at window.kaomojiDetector');
    
    // Verify it's really there
    if (window.kaomojiDetector) {
      console.log('[KaomojiAI] ✅ Detector confirmed in window');
    } else {
      console.error('[KaomojiAI] ❌ Detector NOT in window after creation!');
    }
  } catch (error) {
    console.error('[KaomojiAI] Failed to initialize:', error);
  }
}

// Initialize immediately if possible
initializeKaomojiAI();

// Also try on different events as fallback
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.kaomojiDetector) {
      console.log('[KaomojiAI] DOMContentLoaded initialization');
      initializeKaomojiAI();
    }
  });
}

window.addEventListener('load', () => {
  if (!window.kaomojiDetector) {
    console.log('[KaomojiAI] Window load initialization');
    initializeKaomojiAI();
  }
});

// For debugging - expose initialization function
window.initKaomojiAI = initializeKaomojiAI;

console.log('[KaomojiAI] All-in-one script loaded successfully!');
console.log('[KaomojiAI] Debug: window.kaomojiDetector =', window.kaomojiDetector);
console.log('[KaomojiAI] Debug: window.KaomojiPanel =', window.KaomojiPanel);
