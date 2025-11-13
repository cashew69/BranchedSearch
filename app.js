/**
 * Main Application
 */
class BranchedSearchApp {
    constructor() {
        // Initialize core components
        this.tree = ConversationTree.load();
        this.api = new GeminiAPI();
        this.searchEngine = new SearchEngine(this.tree, this.api);

        // Get DOM elements
        this.canvas = document.getElementById('whiteboard');
        this.renderer = new CanvasRenderer(this.canvas, this.tree);

        // UI elements
        this.queryInput = document.getElementById('queryInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.branchBtn = document.getElementById('branchBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.settingsModal = document.getElementById('settingsModal');
        this.closeSettings = document.getElementById('closeSettings');
        this.saveSettings = document.getElementById('saveSettings');
        this.apiKeyInput = document.getElementById('apiKeyInput');
        this.modelSelect = document.getElementById('modelSelect');
        this.nodeInfo = document.getElementById('nodeInfo');
        this.contextChain = document.getElementById('contextChain');
        this.searchBtnText = document.getElementById('searchBtnText');
        this.searchBtnLoader = document.getElementById('searchBtnLoader');

        // Canvas controls
        this.zoomInBtn = document.getElementById('zoomIn');
        this.zoomOutBtn = document.getElementById('zoomOut');
        this.resetViewBtn = document.getElementById('resetView');
        this.fitViewBtn = document.getElementById('fitView');

        // Node detail modal
        this.nodeDetailModal = document.getElementById('nodeDetailModal');
        this.closeNodeDetail = document.getElementById('closeNodeDetail');
        this.branchFromDetail = document.getElementById('branchFromDetail');
        this.deleteNode = document.getElementById('deleteNode');
        this.detailQuery = document.getElementById('detailQuery');
        this.detailResponse = document.getElementById('detailResponse');
        this.detailContext = document.getElementById('detailContext');

        this.currentDetailNode = null;

        // Setup
        this.setupEventListeners();
        this.loadSettings();
        this.updateUI();
        this.renderer.fitView();
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Search actions
        this.searchBtn.addEventListener('click', () => this.handleSearch());
        this.branchBtn.addEventListener('click', () => this.handleBranch());
        this.queryInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                this.handleSearch();
            }
        });

        // Tree actions
        this.resetBtn.addEventListener('click', () => this.handleReset());

        // Settings
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeSettings.addEventListener('click', () => this.closeSettingsModal());
        this.saveSettings.addEventListener('click', () => this.handleSaveSettings());

        // Canvas controls
        this.zoomInBtn.addEventListener('click', () => {
            this.renderer.zoomIn();
        });
        this.zoomOutBtn.addEventListener('click', () => {
            this.renderer.zoomOut();
        });
        this.resetViewBtn.addEventListener('click', () => {
            this.renderer.resetView();
        });
        this.fitViewBtn.addEventListener('click', () => {
            this.renderer.fitView();
        });

        // Node selection
        this.canvas.addEventListener('nodeSelected', (e) => {
            this.updateUI();
        });

        // Node double-click for details
        this.canvas.addEventListener('dblclick', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const node = this.renderer.findNodeAt(x, y);
            if (node && node !== this.tree.root) {
                this.showNodeDetail(node);
            }
        });

        // Node detail modal
        this.closeNodeDetail.addEventListener('click', () => this.closeNodeDetailModal());
        this.branchFromDetail.addEventListener('click', () => this.handleBranchFromDetail());
        this.deleteNode.addEventListener('click', () => this.handleDeleteNode());

        // Modal backdrop clicks
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettingsModal();
            }
        });
        this.nodeDetailModal.addEventListener('click', (e) => {
            if (e.target === this.nodeDetailModal) {
                this.closeNodeDetailModal();
            }
        });

        // Auto-save tree periodically
        setInterval(() => {
            this.tree.save();
        }, 30000); // Save every 30 seconds

        // Save before page unload
        window.addEventListener('beforeunload', () => {
            this.tree.save();
        });
    }

    /**
     * Load settings from storage
     */
    loadSettings() {
        this.apiKeyInput.value = this.api.getApiKey();
        this.modelSelect.value = this.api.getModel();
    }

    /**
     * Open settings modal
     */
    openSettings() {
        this.settingsModal.classList.add('active');
    }

    /**
     * Close settings modal
     */
    closeSettingsModal() {
        this.settingsModal.classList.remove('active');
    }

    /**
     * Handle save settings
     */
    async handleSaveSettings() {
        const apiKey = this.apiKeyInput.value.trim();
        const model = this.modelSelect.value;

        if (!apiKey) {
            alert('Please enter an API key.');
            return;
        }

        this.api.setApiKey(apiKey);
        this.api.setModel(model);

        // Test connection
        this.saveSettings.disabled = true;
        this.saveSettings.textContent = 'Testing...';

        const result = await this.api.testConnection();

        if (result.success) {
            alert('Settings saved successfully! API connection verified.');
            this.closeSettingsModal();
        } else {
            alert(`Settings saved, but API test failed: ${result.message}`);
        }

        this.saveSettings.disabled = false;
        this.saveSettings.textContent = 'Save';
    }

    /**
     * Update UI based on current state
     */
    updateUI() {
        const selectedNode = this.tree.selectedNode;

        // Update node info
        if (selectedNode === this.tree.root) {
            this.nodeInfo.innerHTML = '<p class="info-text">Root node - Start your search journey</p>';
            this.branchBtn.disabled = true;
        } else {
            this.nodeInfo.innerHTML = `
                <div style="margin-bottom: 0.5rem;">
                    <strong style="color: var(--primary-color);">Query:</strong>
                    <p style="margin-top: 0.25rem; font-size: 0.875rem;">${this.escapeHtml(selectedNode.query)}</p>
                </div>
                <div>
                    <strong style="color: var(--primary-color);">Response:</strong>
                    <p style="margin-top: 0.25rem; font-size: 0.875rem;">${this.escapeHtml(selectedNode.response.substring(0, 150))}${selectedNode.response.length > 150 ? '...' : ''}</p>
                </div>
                <button onclick="app.showNodeDetail(app.tree.selectedNode)" style="margin-top: 0.5rem; padding: 0.5rem 1rem; background: var(--primary-color); color: white; border: none; border-radius: 0.25rem; cursor: pointer; font-size: 0.75rem;">
                    View Full Details
                </button>
            `;
            this.branchBtn.disabled = false;
        }

        // Update context chain
        const contextChain = selectedNode.getContextChain();
        if (contextChain.length <= 1) {
            this.contextChain.innerHTML = '<p class="info-text">No context yet</p>';
        } else {
            this.contextChain.innerHTML = contextChain
                .slice(1) // Skip root
                .map((item, index) => `
                    <div class="context-item">
                        <strong>Step ${index + 1}</strong>
                        <div style="margin-top: 0.25rem; font-size: 0.875rem;">
                            ${this.escapeHtml(item.query.substring(0, 80))}${item.query.length > 80 ? '...' : ''}
                        </div>
                    </div>
                `).join('');
        }

        // Render canvas
        this.renderer.render();
    }

    /**
     * Handle search action
     */
    async handleSearch() {
        const query = this.queryInput.value.trim();

        if (!query) {
            alert('Please enter a search query.');
            return;
        }

        if (!this.api.hasApiKey()) {
            alert('Please configure your Gemini API key in settings.');
            this.openSettings();
            return;
        }

        // Disable UI during search
        this.setSearching(true);

        try {
            const result = await this.searchEngine.search(query);

            // Clear input
            this.queryInput.value = '';

            // Update UI
            this.updateUI();
            this.renderer.fitView();

            // Save tree
            this.tree.save();

            // Show success feedback
            this.showNotification('Search completed successfully!', 'success');

        } catch (error) {
            console.error('Search error:', error);
            alert(`Search failed: ${error.message}`);
        } finally {
            this.setSearching(false);
        }
    }

    /**
     * Handle branch action
     */
    async handleBranch() {
        const query = this.queryInput.value.trim();

        if (!query) {
            alert('Please enter a search query to branch.');
            return;
        }

        if (this.tree.selectedNode === this.tree.root) {
            alert('Cannot branch from root. Please select a node first.');
            return;
        }

        this.setSearching(true);

        try {
            const result = await this.searchEngine.search(query);
            this.queryInput.value = '';
            this.updateUI();
            this.renderer.fitView();
            this.tree.save();
            this.showNotification('Branch created successfully!', 'success');
        } catch (error) {
            console.error('Branch error:', error);
            alert(`Branch failed: ${error.message}`);
        } finally {
            this.setSearching(false);
        }
    }

    /**
     * Handle reset action
     */
    handleReset() {
        if (confirm('Are you sure you want to reset the entire tree? This cannot be undone.')) {
            this.tree.reset();
            this.updateUI();
            this.renderer.resetView();
            this.tree.save();
            this.showNotification('Tree reset successfully!', 'info');
        }
    }

    /**
     * Set searching state
     */
    setSearching(isSearching) {
        this.searchBtn.disabled = isSearching;
        this.branchBtn.disabled = isSearching;
        this.queryInput.disabled = isSearching;

        if (isSearching) {
            this.searchBtnText.style.display = 'none';
            this.searchBtnLoader.style.display = 'block';
        } else {
            this.searchBtnText.style.display = 'block';
            this.searchBtnLoader.style.display = 'none';
        }
    }

    /**
     * Show node detail modal
     */
    showNodeDetail(node) {
        this.currentDetailNode = node;

        this.detailQuery.textContent = node.query;
        this.detailResponse.textContent = node.response;

        const contextChain = node.getContextChain();
        if (contextChain.length <= 1) {
            this.detailContext.innerHTML = '<p style="color: var(--text-secondary); font-style: italic;">No previous context</p>';
        } else {
            this.detailContext.innerHTML = contextChain
                .slice(0, -1) // Exclude current node
                .slice(1) // Exclude root
                .map((item, index) => `
                    <div style="margin-bottom: 1rem; padding: 0.75rem; background: var(--bg-primary); border-radius: 0.375rem; border-left: 3px solid var(--primary-color);">
                        <strong style="color: var(--primary-color);">Step ${index + 1}</strong>
                        <div style="margin-top: 0.5rem;">
                            <div><strong>Q:</strong> ${this.escapeHtml(item.query)}</div>
                            <div style="margin-top: 0.25rem;"><strong>A:</strong> ${this.escapeHtml(item.response.substring(0, 200))}${item.response.length > 200 ? '...' : ''}</div>
                        </div>
                    </div>
                `).join('');
        }

        this.nodeDetailModal.classList.add('active');
    }

    /**
     * Close node detail modal
     */
    closeNodeDetailModal() {
        this.nodeDetailModal.classList.remove('active');
        this.currentDetailNode = null;
    }

    /**
     * Handle branch from detail modal
     */
    handleBranchFromDetail() {
        if (this.currentDetailNode) {
            this.tree.selectNode(this.currentDetailNode.id);
            this.updateUI();
            this.closeNodeDetailModal();
            this.queryInput.focus();
            this.showNotification('Node selected. Enter your query to branch.', 'info');
        }
    }

    /**
     * Handle delete node
     */
    handleDeleteNode() {
        if (!this.currentDetailNode || this.currentDetailNode === this.tree.root) {
            alert('Cannot delete root node.');
            return;
        }

        if (confirm('Are you sure you want to delete this node and all its descendants?')) {
            const success = this.tree.removeNode(this.currentDetailNode.id);
            if (success) {
                this.closeNodeDetailModal();
                this.updateUI();
                this.tree.save();
                this.showNotification('Node deleted successfully!', 'success');
            }
        }
    }

    /**
     * Show notification (simple implementation)
     */
    showNotification(message, type = 'info') {
        // Simple console log for now
        // Could be enhanced with toast notifications
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new BranchedSearchApp();
    console.log('🌳 Branched Search Engine initialized!');
    console.log('📝 Press Ctrl/Cmd + Enter in the query box to search quickly');
});
