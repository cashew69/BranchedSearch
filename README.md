# 🌳 Branched Search Engine

A revolutionary search engine that allows you to explore multiple conversation paths simultaneously. Built with pure vanilla JavaScript, HTML, and CSS, powered by Google's Gemini Flash API.

## ✨ Features

### 🌿 Branched Conversations
- **Multi-path Exploration**: Branch off from any point in your conversation to explore different topics or perspectives
- **Visual Whiteboard**: See your entire conversation tree at a glance with an interactive canvas
- **Context Awareness**: Each branch maintains full awareness of its conversation history
- **Context Divergence**: Different branches can explore completely different directions without affecting each other

### 🎨 Visual Interface
- **Interactive Canvas**: Pan, zoom, and navigate your conversation tree
- **Node Visualization**: Each conversation node is represented visually with connections showing relationships
- **Hover Previews**: Quick preview of queries when hovering over nodes
- **Branch Indicators**: See how many child branches each node has at a glance

### 🧠 AI-Powered Search
- **Gemini Flash Integration**: Powered by Google's fast and efficient Gemini 1.5 Flash model
- **Multiple Models**: Support for Gemini 1.5 Flash, Flash-8B, and Pro models
- **Context-Aware Responses**: AI takes into account the full conversation history for each branch
- **Smart Prompting**: Automatically builds context-aware prompts for better responses

### 💾 Data Persistence
- **Auto-save**: Your conversation tree is automatically saved to local storage
- **Resume Sessions**: Pick up right where you left off, even after closing the browser
- **Export/Import**: Save and load your conversation trees (via localStorage)

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

### Installation

1. **Clone or download this repository**
   ```bash
   git clone https://github.com/yourusername/BranchedSearch.git
   cd BranchedSearch
   ```

2. **Open in browser**
   - Simply open `index.html` in your web browser
   - No build process or server required!

3. **Configure API Key**
   - Click the ⚙️ Settings button in the top right
   - Enter your Gemini API key
   - Select your preferred model (Gemini 1.5 Flash recommended)
   - Click Save

### Getting a Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Get API Key" or "Create API Key"
4. Copy the generated API key
5. Paste it into the Branched Search Engine settings

**Note**: The API key is stored locally in your browser and never sent anywhere except directly to Google's Gemini API.

## 📖 How to Use

### Basic Search

1. **Start at the Root**: You begin at the root node of your conversation tree
2. **Enter a Query**: Type your search query or question in the sidebar
3. **Search**: Click "🔍 Search" or press `Ctrl/Cmd + Enter`
4. **View Response**: The AI response appears as a new node connected to your current position

### Branching

1. **Select a Node**: Click on any node in the canvas to select it
2. **Enter New Query**: Type a different question or follow-up
3. **Create Branch**: Click "🌿 Branch from Selected"
4. **Explore**: The new branch maintains the context of its parent but can diverge in any direction

### Navigation

- **Pan**: Click and drag on empty canvas space to move around
- **Zoom**: Use mouse wheel or the +/- buttons to zoom in/out
- **Select Node**: Click on any node to select it and see its details
- **View Details**: Double-click on a node to see full query, response, and context
- **Reset View**: Click the ⊙ button to reset camera position
- **Fit View**: Click the ⤢ button to fit the entire tree in view

### Managing Your Tree

- **Delete Node**: Open node details (double-click) and click "🗑️ Delete Node"
- **Reset Tree**: Click "Reset Tree" in the header to start fresh
- **Auto-save**: Your tree is automatically saved every 30 seconds and when you close the page

## 🎯 Use Cases

### Research & Learning
- Explore multiple aspects of a topic simultaneously
- Compare different perspectives on the same question
- Build a comprehensive knowledge tree on any subject

### Problem Solving
- Explore different solution approaches in parallel
- Branch off to investigate specific details without losing your main thread
- Maintain context while diving deep into subtopics

### Creative Writing
- Develop multiple plot directions
- Explore character motivations from different angles
- Build interconnected story ideas

### Decision Making
- Evaluate multiple options side by side
- Explore consequences of different choices
- Maintain separate analysis threads

## 🛠️ Technical Details

### Architecture

```
BranchedSearch/
├── index.html          # Main HTML structure
├── styles.css          # Styling and layout
├── tree.js            # Tree data structure (TreeNode, ConversationTree)
├── canvas.js          # Canvas rendering (CanvasRenderer)
├── api.js             # Gemini API client (GeminiAPI, SearchEngine)
└── app.js             # Main application logic (BranchedSearchApp)
```

### Key Components

**TreeNode**: Represents a single conversation node
- Stores query, response, parent, and children
- Calculates context chains for AI prompting
- Manages node position for visualization

**ConversationTree**: Manages the entire tree structure
- Handles node creation, deletion, and selection
- Calculates layout using modified Reingold-Tilford algorithm
- Provides persistence to localStorage

**CanvasRenderer**: Renders the visual tree
- Interactive canvas with pan and zoom
- Node highlighting and hover effects
- Connection visualization between nodes

**GeminiAPI**: Interfaces with Google Gemini API
- Builds context-aware prompts
- Handles API authentication and requests
- Error handling and rate limiting

**SearchEngine**: Combines tree navigation with AI
- Performs context-aware searches
- Creates new nodes from responses
- Manages branching logic

### Data Structure

Each node in the tree contains:
```javascript
{
  id: "unique_identifier",
  query: "User's question",
  response: "AI's response",
  parent: TreeNode | null,
  children: [TreeNode],
  timestamp: Date,
  x: number,  // Visual position
  y: number   // Visual position
}
```

### Context Management

The branched search engine maintains context awareness through:

1. **Context Chains**: Each node can trace its path back to the root
2. **Contextual Prompting**: AI receives the full conversation history for each branch
3. **Independent Branches**: Different branches maintain separate contexts
4. **Context Visualization**: UI shows the context chain for the selected node

## 🔒 Privacy & Security

- **Local Storage**: All data is stored locally in your browser
- **API Key Security**: Your API key is stored in localStorage and only sent to Google's API
- **No Server**: This is a client-side only application with no backend server
- **No Tracking**: We don't track your usage or collect any data

## 🎨 Customization

### Changing Colors

Edit the CSS variables in `styles.css`:

```css
:root {
    --primary-color: #6366f1;      /* Main accent color */
    --node-color: #3b82f6;         /* Normal node color */
    --node-selected: #22c55e;      /* Selected node color */
    --node-root: #8b5cf6;          /* Root node color */
    /* ... more colors ... */
}
```

### Adjusting Layout

Modify spacing in `tree.js`:

```javascript
const HORIZONTAL_SPACING = 200;  // Space between siblings
const VERTICAL_SPACING = 150;    // Space between levels
```

### Node Appearance

Adjust node size in `canvas.js`:

```javascript
this.NODE_RADIUS = 30;  // Radius of each node circle
```

## 🐛 Troubleshooting

### API Key Issues
- **Error: "Invalid API key"**: Double-check your API key in settings
- **Error: "Rate limit exceeded"**: Wait a moment before making more requests
- **Error: "Network error"**: Check your internet connection

### Visual Issues
- **Canvas not rendering**: Try refreshing the page
- **Nodes overlapping**: Click "Fit View" (⤢) to recalculate layout
- **Can't see tree**: Use zoom out (-) or "Fit View"

### Performance Issues
- **Slow with many nodes**: Try resetting the tree or zooming in to a specific area
- **Browser lag**: Close other tabs or use a lighter browser

## 🤝 Contributing

This is a pure vanilla JavaScript project with no build process. To contribute:

1. Fork the repository
2. Make your changes to the source files
3. Test in your browser
4. Submit a pull request

## 📝 License

MIT License - feel free to use this project for any purpose.

## 🙏 Acknowledgments

- Powered by [Google Gemini API](https://ai.google.dev/)
- Inspired by [Perplexity AI](https://www.perplexity.ai/) and [ChatGPT](https://chat.openai.com/)
- Tree layout algorithm based on Reingold-Tilford

## 🔮 Future Enhancements

- [ ] Export conversation trees as JSON/PDF
- [ ] Share branches via URL
- [ ] Collaborative branching (multi-user)
- [ ] Streaming responses for real-time feedback
- [ ] Search within tree nodes
- [ ] Undo/redo functionality
- [ ] Keyboard shortcuts for power users
- [ ] Dark/light theme toggle
- [ ] Mobile app version

## 📧 Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Read the troubleshooting section above

---

**Happy Branching! 🌳✨**

Start exploring multiple conversation paths and never lose track of your thoughts again!
