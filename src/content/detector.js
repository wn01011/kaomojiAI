/**
 * detector.js - Universal input field detector
 * Detects and monitors all input fields across any website
 */

class UniversalInputDetector {
  constructor() {
    this.activeElement = null;
    this.kaomojiPanel = null;
    this.inputTimeout = null;
    this.observers = new Map();
    this.processedElements = new WeakSet();
    
    // Start detection
    this.init();
  }

  init() {
    console.log('[KaomojiAI] Input detector initializing...');
    console.log('[KaomojiAI] Current URL:', window.location.href);
    console.log('[KaomojiAI] Document ready state:', document.readyState);
    
    // Global event listeners for input detection
    document.addEventListener('focusin', this.handleFocusIn.bind(this), true);
    document.addEventListener('focusout', this.handleFocusOut.bind(this), true);
    document.addEventListener('input', this.handleInput.bind(this), true);
    document.addEventListener('keydown', this.handleKeyDown.bind(this), true);
    
    console.log('[KaomojiAI] Event listeners attached');
    
    // Watch for dynamically added elements (SPA support)
    this.observeDOM();
    
    // Initial scan for existing input fields
    this.scanForInputs();
    
    // Handle iframes
    this.handleIframes();
    
    console.log('[KaomojiAI] Input detector ready! Found elements:', this.processedElements.size);
  }

  /**
   * Check if element is an input field
   */
  isInputElement(element) {
    if (!element || this.processedElements.has(element)) {
      return false;
    }

    // Check for standard input elements
    const tagName = element.tagName?.toLowerCase();
    
    // Standard form inputs
    if (tagName === 'input') {
      const type = element.type?.toLowerCase();
      const validTypes = ['text', 'search', 'email', 'url', 'tel', ''];
      return validTypes.includes(type);
    }
    
    if (tagName === 'textarea') {
      return true;
    }
    
    // ContentEditable elements
    if (element.contentEditable === 'true' || 
        element.getAttribute('contenteditable') === 'true') {
      return true;
    }
    
    // ARIA textbox role
    if (element.getAttribute('role') === 'textbox') {
      return true;
    }
    
    // Common editor classes
    const editorClasses = [
      'editable', 'editor', 'compose', 'message',
      'comment', 'reply', 'post', 'tweet', 'status'
    ];
    
    const classList = element.className?.toString() || '';
    if (editorClasses.some(cls => classList.toLowerCase().includes(cls))) {
      return true;
    }
    
    // Custom editor detection
    return this.isCustomEditor(element);
  }

  /**
   * Detect custom editor implementations
   */
  isCustomEditor(element) {
    const customSelectors = [
      '.ProseMirror',              // Notion, many modern editors
      '.ql-editor',                // Quill
      '.monaco-editor',            // VS Code web
      '.CodeMirror',              // CodeMirror
      '.ace_editor',              // Ace editor
      '[data-slate-editor]',      // Slate
      '.DraftEditor-root',        // Draft.js
      '.tox-edit-area',           // TinyMCE
      '.fr-element',              // Froala
      '.sun-editor-editable',     // SunEditor
      '.ck-editor__editable',     // CKEditor 5
      '.medium-editor-element',   // Medium editor
      '.jodit-wysiwyg',          // Jodit
      '.trumbowyg-editor',       // Trumbowyg
      '.note-editable',          // Summernote
    ];
    
    return customSelectors.some(selector => 
      element.matches?.(selector) || element.closest?.(selector)
    );
  }

  /**
   * Handle focus in event
   */
  handleFocusIn(event) {
    const element = event.target;
    console.log('[KaomojiAI] Focus in:', element);
    console.log('[KaomojiAI] Element type:', element.tagName, element.type);
    console.log('[KaomojiAI] Is input element?', this.isInputElement(element));
    
    if (this.isInputElement(element)) {
      console.log('[KaomojiAI] Valid input focused:', element);
      this.activeElement = element;
      this.processedElements.add(element);
      
      // Create and show kaomoji panel
      if (!this.kaomojiPanel) {
        console.log('[KaomojiAI] Creating kaomoji panel...');
        this.createKaomojiPanel();
      }
      
      if (this.kaomojiPanel) {
        this.positionPanel(element);
        this.showPanel();
        
        // Get initial recommendations
        this.updateRecommendations(this.getElementText(element));
      } else {
        console.error('[KaomojiAI] Failed to create kaomoji panel');
      }
    }
  }

  /**
   * Handle focus out event
   */
  handleFocusOut(event) {
    // Small delay to check if focus moved to panel
    setTimeout(() => {
      if (!this.kaomojiPanel?.contains(document.activeElement)) {
        this.hidePanel();
      }
    }, 200);
  }

  /**
   * Handle input event
   */
  handleInput(event) {
    const element = event.target;
    if (!this.isInputElement(element)) return;
    
    const text = this.getElementText(element);
    
    // Check for shortcuts
    const shortcutResult = this.checkShortcuts(text, element);
    if (shortcutResult) return;
    
    // Debounce recommendations update
    clearTimeout(this.inputTimeout);
    this.inputTimeout = setTimeout(() => {
      this.updateRecommendations(text);
    }, 200);
  }

  /**
   * Handle keyboard shortcuts
   */
  handleKeyDown(event) {
    if (!this.activeElement || !this.kaomojiPanel?.isVisible) return;
    
    // Tab to cycle through recommendations
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      this.kaomojiPanel.selectNext();
    }
    
    // Shift+Tab to cycle backwards
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      this.kaomojiPanel.selectPrevious();
    }
    
    // Enter to insert selected
    if (event.key === 'Enter' && this.kaomojiPanel.hasSelection()) {
      event.preventDefault();
      this.kaomojiPanel.insertSelected();
    }
    
    // Escape to close panel
    if (event.key === 'Escape') {
      this.hidePanel();
    }
    
    // Number keys for quick selection (1-5)
    if (event.key >= '1' && event.key <= '5' && event.altKey) {
      event.preventDefault();
      const index = parseInt(event.key) - 1;
      this.kaomojiPanel.insertByIndex(index);
    }
  }

  /**
   * Check and handle text shortcuts
   */
  checkShortcuts(text, element) {
    // Load shortcuts from storage
    const shortcuts = window.kaomojiShortcuts || {};
    
    for (const [shortcut, kaomoji] of Object.entries(shortcuts)) {
      if (text.includes(shortcut)) {
        // Replace shortcut with kaomoji
        const newText = text.replace(shortcut, kaomoji);
        this.setElementText(element, newText);
        
        // Trigger change events
        this.triggerChangeEvents(element);
        
        return true;
      }
    }
    
    return false;
  }

  /**
   * Get text from various element types
   */
  getElementText(element) {
    if (element.value !== undefined) {
      return element.value;
    } else if (element.textContent !== undefined) {
      return element.textContent;
    } else if (element.innerText !== undefined) {
      return element.innerText;
    }
    return '';
  }

  /**
   * Set text for various element types
   */
  setElementText(element, text) {
    if (element.value !== undefined) {
      element.value = text;
    } else if (element.textContent !== undefined) {
      element.textContent = text;
    }
  }

  /**
   * Insert kaomoji at cursor position
   */
  insertKaomoji(kaomoji, element = this.activeElement) {
    if (!element) return;
    
    console.log('[KaomojiAI] Inserting kaomoji:', kaomoji);
    
    // Standard input/textarea
    if (element.value !== undefined) {
      const start = element.selectionStart || 0;
      const end = element.selectionEnd || 0;
      const text = element.value;
      
      element.value = text.slice(0, start) + kaomoji + ' ' + text.slice(end);
      
      // Restore cursor position
      const newPosition = start + kaomoji.length + 1;
      element.selectionStart = element.selectionEnd = newPosition;
      
      // Focus back to input
      element.focus();
      
    } else if (element.contentEditable === 'true') {
      // ContentEditable element
      const selection = window.getSelection();
      
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        
        const textNode = document.createTextNode(kaomoji + ' ');
        range.insertNode(textNode);
        
        // Move cursor after inserted text
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        // Fallback: append to end
        element.textContent += kaomoji + ' ';
      }
      
      // Focus back to element
      element.focus();
    }
    
    // Trigger change events for framework compatibility
    this.triggerChangeEvents(element);
    
    // Update recommendations
    this.updateRecommendations(this.getElementText(element));
    
    // Track usage
    this.trackUsage(kaomoji);
  }

  /**
   * Trigger change events for framework compatibility
   */
  triggerChangeEvents(element) {
    // Input event (for React, Vue, etc.)
    element.dispatchEvent(new Event('input', { 
      bubbles: true, 
      cancelable: true 
    }));
    
    // Change event
    element.dispatchEvent(new Event('change', { 
      bubbles: true, 
      cancelable: true 
    }));
    
    // For some frameworks that use custom events
    element.dispatchEvent(new CustomEvent('value-changed', {
      detail: { value: this.getElementText(element) },
      bubbles: true
    }));
  }

  /**
   * Observe DOM for dynamically added elements
   */
  observeDOM() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) { // Element node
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

  /**
   * Scan element and its children for input fields
   */
  scanElement(element) {
    if (this.isInputElement(element)) {
      this.setupInputElement(element);
    }
    
    // Check children
    const inputs = element.querySelectorAll([
      'input[type="text"]',
      'input[type="search"]',
      'input[type="email"]',
      'input:not([type])',
      'textarea',
      '[contenteditable="true"]',
      '[role="textbox"]'
    ].join(', '));
    
    inputs.forEach(input => this.setupInputElement(input));
  }

  /**
   * Initial scan for existing inputs
   */
  scanForInputs() {
    console.log('[KaomojiAI] Scanning for input fields...');
    this.scanElement(document.body);
  }

  /**
   * Setup individual input element
   */
  setupInputElement(element) {
    if (this.processedElements.has(element)) return;
    
    this.processedElements.add(element);
    console.log('[KaomojiAI] Setup input element:', element);
  }

  /**
   * Handle iframes
   */
  handleIframes() {
    const iframes = document.querySelectorAll('iframe');
    
    iframes.forEach(iframe => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
        
        if (iframeDoc && iframeDoc.body) {
          // Inject detector into iframe
          const script = iframeDoc.createElement('script');
          script.textContent = '(' + UniversalInputDetector.toString() + ')(); new UniversalInputDetector();';
          iframeDoc.body.appendChild(script);
        }
      } catch (e) {
        // Cross-origin iframe, skip
        console.log('[KaomojiAI] Cannot access iframe:', e.message);
      }
    });
  }

  /**
   * Create kaomoji panel UI
   */
  createKaomojiPanel() {
    console.log('[KaomojiAI] Creating panel, KaomojiPanel available?', !!window.KaomojiPanel);
    
    // This will be implemented in kaomoji-panel.js
    if (window.KaomojiPanel) {
      this.kaomojiPanel = new window.KaomojiPanel(this);
      console.log('[KaomojiAI] Panel created successfully');
    } else {
      console.error('[KaomojiAI] KaomojiPanel class not found! Check if kaomoji-panel.js loaded correctly');
    }
  }

  /**
   * Position panel near input
   */
  positionPanel(element) {
    if (!this.kaomojiPanel) return;
    
    const rect = element.getBoundingClientRect();
    const panelHeight = 80; // Approximate height
    
    // Position below input if space, otherwise above
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    
    if (spaceBelow >= panelHeight || spaceBelow > spaceAbove) {
      // Position below
      this.kaomojiPanel.setPosition({
        top: rect.bottom + window.scrollY + 5,
        left: rect.left + window.scrollX
      });
    } else {
      // Position above
      this.kaomojiPanel.setPosition({
        top: rect.top + window.scrollY - panelHeight - 5,
        left: rect.left + window.scrollX
      });
    }
  }

  /**
   * Show panel
   */
  showPanel() {
    this.kaomojiPanel?.show();
  }

  /**
   * Hide panel
   */
  hidePanel() {
    this.kaomojiPanel?.hide();
  }

  /**
   * Update recommendations based on text
   */
  async updateRecommendations(text) {
    if (!this.kaomojiPanel) return;
    
    // Send message to background script for recommendations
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
      // Fallback to default recommendations
      this.kaomojiPanel.showDefaultRecommendations();
    }
  }

  /**
   * Track kaomoji usage
   */
  trackUsage(kaomoji) {
    chrome.runtime.sendMessage({
      action: 'trackUsage',
      kaomoji: kaomoji
    });
  }
}

// Initialize detector when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[KaomojiAI] DOM loaded, initializing detector...');
    window.kaomojiDetector = new UniversalInputDetector();
  });
} else {
  console.log('[KaomojiAI] DOM already loaded, initializing detector immediately...');
  window.kaomojiDetector = new UniversalInputDetector();
}

console.log('[KaomojiAI] Detector script loaded at:', window.location.href);
