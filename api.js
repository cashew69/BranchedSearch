/**
 * Gemini API Client - Handles communication with Google Gemini API
 */
class GeminiAPI {
    constructor() {
        this.apiKey = localStorage.getItem('geminiApiKey') || '';
        this.model = localStorage.getItem('geminiModel') || 'gemini-1.5-flash';
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
    }

    /**
     * Set API key
     */
    setApiKey(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('geminiApiKey', apiKey);
    }

    /**
     * Get API key
     */
    getApiKey() {
        return this.apiKey;
    }

    /**
     * Set model
     */
    setModel(model) {
        this.model = model;
        localStorage.setItem('geminiModel', model);
    }

    /**
     * Get model
     */
    getModel() {
        return this.model;
    }

    /**
     * Check if API key is set
     */
    hasApiKey() {
        return this.apiKey && this.apiKey.length > 0;
    }

    /**
     * Build context-aware prompt
     */
    buildPrompt(query, contextChain) {
        let prompt = '';

        if (contextChain && contextChain.length > 1) {
            // Include previous conversation context (excluding root)
            prompt += 'Previous conversation context:\n';
            contextChain.slice(1).forEach((item, index) => {
                if (item.query) {
                    prompt += `\nQ${index + 1}: ${item.query}`;
                }
                if (item.response) {
                    prompt += `\nA${index + 1}: ${item.response}\n`;
                }
            });
            prompt += '\n---\n\n';
        }

        prompt += `Current question: ${query}\n\n`;
        prompt += 'Please provide a comprehensive and well-structured answer. ';
        prompt += 'If this is a follow-up question, take the previous context into account.';

        return prompt;
    }

    /**
     * Generate content using Gemini API
     */
    async generateContent(query, contextChain = []) {
        if (!this.hasApiKey()) {
            throw new Error('API key not set. Please configure your Gemini API key in settings.');
        }

        const prompt = this.buildPrompt(query, contextChain);
        const url = `${this.baseUrl}/${this.model}:generateContent?key=${this.apiKey}`;

        const requestBody = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048,
            },
            safetySettings: [
                {
                    category: 'HARM_CATEGORY_HARASSMENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_HATE_SPEECH',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                }
            ]
        };

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));

                if (response.status === 400) {
                    throw new Error('Invalid API request. Please check your API key and try again.');
                } else if (response.status === 401 || response.status === 403) {
                    throw new Error('Invalid API key. Please check your Gemini API key in settings.');
                } else if (response.status === 429) {
                    throw new Error('Rate limit exceeded. Please wait a moment and try again.');
                } else if (response.status === 500) {
                    throw new Error('Gemini API server error. Please try again later.');
                } else {
                    throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
                }
            }

            const data = await response.json();

            // Extract text from response
            if (data.candidates && data.candidates.length > 0) {
                const candidate = data.candidates[0];
                if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
                    return candidate.content.parts[0].text;
                }
            }

            // Check for safety blocks
            if (data.promptFeedback && data.promptFeedback.blockReason) {
                throw new Error(`Content blocked: ${data.promptFeedback.blockReason}`);
            }

            throw new Error('No response generated. Please try again.');

        } catch (error) {
            if (error.message) {
                throw error;
            } else if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
                throw new Error('Network error. Please check your internet connection.');
            } else {
                throw new Error('An unexpected error occurred. Please try again.');
            }
        }
    }

    /**
     * Test API connection
     */
    async testConnection() {
        try {
            await this.generateContent('Hello! Please respond with "API connection successful."', []);
            return { success: true, message: 'API connection successful!' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Stream generate content (for future implementation)
     * Currently returns promise that resolves with full text
     */
    async streamGenerateContent(query, contextChain = [], onChunk) {
        // For now, just use regular generate and call onChunk once
        // Future implementation could use SSE for actual streaming
        try {
            const response = await this.generateContent(query, contextChain);
            if (onChunk) {
                onChunk(response);
            }
            return response;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get available models (static list for now)
     */
    static getAvailableModels() {
        return [
            {
                id: 'gemini-1.5-flash',
                name: 'Gemini 1.5 Flash',
                description: 'Fast and efficient model for most tasks'
            },
            {
                id: 'gemini-1.5-flash-8b',
                name: 'Gemini 1.5 Flash-8B',
                description: 'Smaller, faster model for simpler queries'
            },
            {
                id: 'gemini-1.5-pro',
                name: 'Gemini 1.5 Pro',
                description: 'Most capable model for complex reasoning'
            }
        ];
    }
}

/**
 * Search Engine - Combines tree navigation with AI search
 */
class SearchEngine {
    constructor(tree, api) {
        this.tree = tree;
        this.api = api;
    }

    /**
     * Perform a search query from the current selected node
     */
    async search(query) {
        if (!query || query.trim().length === 0) {
            throw new Error('Please enter a search query.');
        }

        if (!this.api.hasApiKey()) {
            throw new Error('Please configure your Gemini API key in settings.');
        }

        // Get context from current node
        const contextChain = this.tree.selectedNode.getContextChain();

        // Generate response
        const response = await this.api.generateContent(query, contextChain);

        // Add new node to tree
        const newNode = this.tree.addNode(query, response);
        this.tree.selectNode(newNode.id);

        return {
            node: newNode,
            response: response
        };
    }

    /**
     * Branch from a specific node
     */
    async branchFrom(nodeId, query) {
        const node = this.tree.getNode(nodeId);
        if (!node) {
            throw new Error('Node not found.');
        }

        // Temporarily select the node
        const previousSelection = this.tree.selectedNode;
        this.tree.selectNode(nodeId);

        try {
            const result = await this.search(query);
            return result;
        } catch (error) {
            // Restore previous selection on error
            this.tree.selectNode(previousSelection.id);
            throw error;
        }
    }

    /**
     * Get search statistics
     */
    getStats() {
        return this.tree.getStats();
    }
}
