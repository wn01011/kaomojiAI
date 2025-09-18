/**
 * ui-injector.js - Inject UI components and handle styles
 */

class UIInjector {
  constructor() {
    this.injectStyles();
    console.log('[KaomojiAI] UI Injector initialized');
  }

  /**
   * Inject global styles
   */
  injectStyles() {
    // Check if styles already injected
    if (document.getElementById('kaomoji-ai-global-styles')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'kaomoji-ai-global-styles';
    style.textContent = `
      /* Global styles for KaomojiAI */
      #kaomoji-ai-panel-container {
        /* Ensure panel is always on top */
        z-index: 2147483647 !important;
      }
      
      /* Prevent selection of panel during text input */
      #kaomoji-ai-panel-container * {
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
      }
      
      /* Animation for kaomoji insertion */
      @keyframes kaomojiInsert {
        0% {
          transform: scale(1.5);
          opacity: 0;
        }
        100% {
          transform: scale(1);
          opacity: 1;
        }
      }
      
      .kaomoji-inserted {
        animation: kaomojiInsert 0.3s ease-out;
      }
      
      /* Highlight active input field */
      input.kaomoji-active,
      textarea.kaomoji-active,
      [contenteditable="true"].kaomoji-active {
        outline: 2px solid #007bff20 !important;
        outline-offset: 2px;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Create floating button (optional feature)
   */
  createFloatingButton() {
    const button = document.createElement('div');
    button.id = 'kaomoji-ai-floating-button';
    button.innerHTML = '(◕‿◕)';
    button.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 2147483646;
      transition: transform 0.2s;
    `;

    button.addEventListener('mouseenter', () => {
      button.style.transform = 'scale(1.1)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'scale(1)';
    });

    button.addEventListener('click', () => {
      // Toggle panel or show options
      chrome.runtime.sendMessage({ action: 'togglePanel' });
    });

    document.body.appendChild(button);
  }

  /**
   * Show notification
   */
  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = 'kaomoji-notification';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      background: ${type === 'success' ? '#28a745' : '#007bff'};
      color: white;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 2147483647;
      animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => {
        notification.remove();
      }, 300);
    }, 3000);
  }

  /**
   * Highlight input field
   */
  highlightInput(element) {
    element.classList.add('kaomoji-active');
  }

  /**
   * Remove highlight from input field
   */
  removeHighlight(element) {
    element.classList.remove('kaomoji-active');
  }
}

// Initialize UI Injector
const uiInjector = new UIInjector();

// Export for other modules
window.kaomojiUIInjector = uiInjector;

console.log('[KaomojiAI] UI Injector loaded');
