# KaomojiAI - Chrome Extension MVP 🎉

AI-powered kaomoji recommendations for every text input!

## 🚀 Quick Start

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Load extension in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `kaomojiAI` folder

3. **Start using!**
   - Click on any text input field
   - See kaomoji recommendations appear
   - Use shortcuts like `:happy:` for quick insertion

## ✨ Features

### Current MVP Features
- ✅ Universal input detection (works on ALL websites)
- ✅ Real-time kaomoji recommendations
- ✅ 30+ kaomojis with emotion categories
- ✅ Text shortcuts (e.g., `:happy:` → `(◕‿◕)`)
- ✅ Keyboard navigation (Tab, Enter, Alt+1-5)
- ✅ Click-to-copy from popup
- ✅ Favorites system
- ✅ Usage tracking for personalization
- ✅ Search and filter kaomojis

### Keyboard Shortcuts
- `Tab` - Navigate through suggestions
- `Enter` - Insert selected kaomoji
- `Alt + 1-5` - Quick insert (1st to 5th suggestion)
- `Esc` - Close suggestion panel

### Text Shortcuts
Type these to auto-replace with kaomojis:
- `:happy:` → `(◕‿◕)`
- `:sad:` → `(T_T)`
- `:love:` → `(♥ω♥)`
- `:shrug:` → `¯\_(ツ)_/¯`
- And many more!

## 🛠️ Development

### Project Structure
```
kaomojiAI/
├── manifest.json           # Extension configuration
├── src/
│   ├── background/        # Service worker
│   ├── content/          # Content scripts
│   ├── popup/           # Extension popup
│   ├── data/           # Kaomoji database
│   └── styles/        # CSS files
└── package.json      # NPM configuration
```

### Key Files
- `detector.js` - Universal input field detection
- `kaomoji-panel.js` - Floating recommendation UI
- `service-worker.js` - Background processing & AI logic
- `kaomoji.json` - Kaomoji database

## 🔄 Next Steps

### Phase 2 - AI Enhancement
- [ ] Integrate TensorFlow.js for better emotion detection
- [ ] Add vector similarity search
- [ ] Implement context awareness
- [ ] Add more kaomojis (500+)

### Phase 3 - Advanced Features
- [ ] Cloud sync across devices
- [ ] Custom kaomoji creation
- [ ] Team/workspace support
- [ ] Multi-language support

## 🐛 Known Issues
- Some websites with complex Shadow DOM may need special handling
- ContentEditable divs in certain frameworks may require additional events

## 📝 Testing Checklist

Test on these popular sites:
- [ ] Gmail
- [ ] Twitter/X
- [ ] Facebook
- [ ] Reddit
- [ ] Discord Web
- [ ] Slack
- [ ] WhatsApp Web
- [ ] Google Docs
- [ ] Notion
- [ ] GitHub

## 🎯 Performance Goals
- Response time: < 100ms
- Memory usage: < 50MB
- CPU usage: < 1%

## 📄 License
MIT

## 🤝 Contributing
Feel free to submit issues and pull requests!

---

**"Every text deserves emotion"** - KaomojiAI ✨

ㅇㅅㅇ
