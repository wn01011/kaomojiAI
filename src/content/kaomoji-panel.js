/**
 * kaomoji-panel.js - Floating kaomoji recommendation panel
 */

class KaomojiPanel {
  constructor(detector) {
    this.detector = detector;
    this.isVisible = false;
    this.selectedIndex = -1;
    this.recommendations = [];
    this.panelElement = null;
    
    this.createPanel();
    this.loadKaomojiData();
  }

  /**
   * Load kaomoji data from storage
   */
  async loadKaomojiData() {
    try {
      const response = await fetch(chrome.runtime.getURL('src/data/kaomoji.json'));
      const data = await response.json();
      this.kaomojiData = data;
      this.shortcuts = data.shortcuts || {};
      
      // Store shortcuts globally
      window.kaomojiShortcuts = this.shortcuts;
      
      console.log('[KaomojiAI] Loaded kaomoji data:', data.kaomojis.length, 'kaomojis');
    } catch (error) {
      console.error('[KaomojiAI] Failed to load kaomoji data:', error);
    }
  }

  /**
   * Create panel DOM structure using Shadow DOM for isolation
   */
  createPanel() {
    // Create container
    const container = document.createElement('div');
    container.id = 'kaomoji-ai-panel-container';
    container.style.cssText = `
      position: absolute;
      z-index: 2147483647;
      pointer-events: none;
    `;
    
    // Create shadow root for style isolation
    const shadow = container.attachShadow({ mode: 'open' });
    
    // Create panel element
    const panel = document.createElement('div');
    panel.className = 'kaomoji-panel';
    panel.innerHTML = `
      <style>
        :host {
          all: initial;
        }
        
        .kaomoji-panel {
          position: fixed;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          padding: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          display: none;
          pointer-events: all;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          max-width: 320px;
          animation: fadeIn 0.2s ease-out;
        }
        
        .kaomoji-panel.visible {
          display: block;
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .kaomoji-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 8px;
          border-bottom: 1px solid #f0f0f0;
          margin-bottom: 8px;
        }
        
        .kaomoji-logo {
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        }
        
        .kaomoji-title {
          font-size: 12px;
          color: #666;
          font-weight: 500;
        }
        
        .kaomoji-emotion {
          font-size: 11px;
          color: #999;
          margin-left: auto;
          padding: 2px 8px;
          background: #f5f5f5;
          border-radius: 10px;
        }
        
        .kaomoji-list {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        
        .kaomoji-item {
          padding: 8px 12px;
          background: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 18px;
          line-height: 1;
          position: relative;
          user-select: none;
        }
        
        .kaomoji-item:hover {
          background: #e9ecef;
          transform: translateY(-2px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
        
        .kaomoji-item.selected {
          background: #007bff;
          color: white;
          border-color: #007bff;
        }
        
        .kaomoji-item-number {
          position: absolute;
          top: 2px;
          right: 4px;
          font-size: 9px;
          color: #999;
          font-weight: bold;
        }
        
        .kaomoji-item.selected .kaomoji-item-number {
          color: rgba(255, 255, 255, 0.7);
        }
        
        .kaomoji-footer {
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid #f0f0f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 10px;
          color: #999;
        }
        
        .kaomoji-hint {
          display: flex;
          gap: 12px;
        }
        
        .kaomoji-hint-item {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        .kaomoji-key {
          padding: 2px 4px;
          background: #f0f0f0;
          border-radius: 3px;
          font-family: monospace;
          color: #666;
        }
        
        .kaomoji-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          color: #999;
          font-size: 12px;
        }
        
        .kaomoji-empty {
          text-align: center;
          padding: 20px;
          color: #999;
          font-size: 12px;
        }
      </style>
      
      <div class="kaomoji-header">
        <div class="kaomoji-logo">✨</div>
        <div class="kaomoji-title">KaomojiAI</div>
        <div class="kaomoji-emotion" id="emotion-label">Thinking...</div>
      </div>
      
      <div class="kaomoji-content" id="panel-content">
        <div class="kaomoji-loading">Loading kaomojis...</div>
      </div>
      
      <div class="kaomoji-footer">
        <div class="kaomoji-hint">
          <div class="kaomoji-hint-item">
            <span class="kaomoji-key">Tab</span>
            <span>Navigate</span>
          </div>
          <div class="kaomoji-hint-item">
            <span class="kaomoji-key">Enter</span>
            <span>Insert</span>
          </div>
          <div class="kaomoji-hint-item">
            <span class="kaomoji-key">Alt+1-5</span>
            <span>Quick</span>
          </div>
        </div>
      </div>
    `;
    
    shadow.appendChild(panel);
    
    // Store references
    this.container = container;
    this.shadow = shadow;
    this.panelElement = panel;
    
    // Append to body
    document.body.appendChild(container);
    
    // Setup event listeners
    this.setupEventListeners();
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Click on kaomoji items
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
    
    // Prevent panel from losing focus
    this.panelElement.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });
  }

  /**
   * Update recommendations
   */
  updateRecommendations(recommendations) {
    this.recommendations = recommendations;
    this.selectedIndex = -1;
    
    const content = this.shadow.getElementById('panel-content');
    const emotionLabel = this.shadow.getElementById('emotion-label');
    
    if (!recommendations || recommendations.length === 0) {
      content.innerHTML = '<div class="kaomoji-empty">Type something to see recommendations!</div>';
      emotionLabel.textContent = 'Ready';
      return;
    }
    
    // Create kaomoji list
    const list = document.createElement('div');
    list.className = 'kaomoji-list';
    
    recommendations.forEach((item, index) => {
      const element = document.createElement('div');
      element.className = 'kaomoji-item';
      element.dataset.kaomoji = item.kaomoji;
      element.dataset.index = index;
      element.innerHTML = `
        ${item.kaomoji}
        <span class="kaomoji-item-number">${index + 1}</span>
      `;
      
      list.appendChild(element);
    });
    
    content.innerHTML = '';
    content.appendChild(list);
    
    // Update emotion label
    if (recommendations[0]?.emotion) {
      const emotionData = this.kaomojiData?.emotions?.[recommendations[0].emotion];
      emotionLabel.textContent = emotionData?.label || recommendations[0].emotion;
      emotionLabel.style.backgroundColor = emotionData?.color ? `${emotionData.color}20` : '#f5f5f5';
      emotionLabel.style.color = emotionData?.color || '#999';
    }
  }

  /**
   * Show default recommendations
   */
  showDefaultRecommendations() {
    if (!this.kaomojiData) {
      this.updateRecommendations([]);
      return;
    }
    
    // Show popular kaomojis
    const popular = this.kaomojiData.kaomojis
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 5);
    
    this.updateRecommendations(popular);
  }

  /**
   * Select next kaomoji
   */
  selectNext() {
    if (this.recommendations.length === 0) return;
    
    this.selectedIndex = (this.selectedIndex + 1) % this.recommendations.length;
    this.updateSelection();
  }

  /**
   * Select previous kaomoji
   */
  selectPrevious() {
    if (this.recommendations.length === 0) return;
    
    this.selectedIndex = this.selectedIndex <= 0 
      ? this.recommendations.length - 1 
      : this.selectedIndex - 1;
    this.updateSelection();
  }

  /**
   * Update visual selection
   */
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

  /**
   * Check if has selection
   */
  hasSelection() {
    return this.selectedIndex >= 0 && this.selectedIndex < this.recommendations.length;
  }

  /**
   * Insert selected kaomoji
   */
  insertSelected() {
    if (!this.hasSelection()) return;
    
    const kaomoji = this.recommendations[this.selectedIndex].kaomoji;
    this.detector.insertKaomoji(kaomoji);
    this.hide();
  }

  /**
   * Insert by index (for Alt+Number shortcuts)
   */
  insertByIndex(index) {
    if (index >= 0 && index < this.recommendations.length) {
      const kaomoji = this.recommendations[index].kaomoji;
      this.detector.insertKaomoji(kaomoji);
      this.hide();
    }
  }

  /**
   * Set panel position
   */
  setPosition({ top, left }) {
    this.panelElement.style.top = `${top}px`;
    this.panelElement.style.left = `${left}px`;
    
    // Adjust if panel goes off-screen
    const rect = this.panelElement.getBoundingClientRect();
    
    if (rect.right > window.innerWidth) {
      this.panelElement.style.left = `${window.innerWidth - rect.width - 10}px`;
    }
    
    if (rect.bottom > window.innerHeight) {
      this.panelElement.style.top = `${window.innerHeight - rect.height - 10}px`;
    }
  }

  /**
   * Show panel
   */
  show() {
    this.panelElement.classList.add('visible');
    this.isVisible = true;
    this.showDefaultRecommendations();
  }

  /**
   * Hide panel
   */
  hide() {
    this.panelElement.classList.remove('visible');
    this.isVisible = false;
    this.selectedIndex = -1;
  }

  /**
   * Check if element is part of panel
   */
  contains(element) {
    return this.container.contains(element);
  }
}

// Export for detector
window.KaomojiPanel = KaomojiPanel;

console.log('[KaomojiAI] Panel script loaded');
