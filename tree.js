/**
 * Tree Node - Represents a single node in the branched conversation tree
 */
class TreeNode {
    constructor(query, response, parent = null) {
        this.id = this.generateId();
        this.query = query;
        this.response = response;
        this.parent = parent;
        this.children = [];
        this.timestamp = new Date();
        this.x = 0; // Visual position
        this.y = 0; // Visual position
    }

    generateId() {
        return `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Add a child node
     */
    addChild(childNode) {
        childNode.parent = this;
        this.children.push(childNode);
        return childNode;
    }

    /**
     * Remove a child node
     */
    removeChild(childNode) {
        const index = this.children.indexOf(childNode);
        if (index > -1) {
            this.children.splice(index, 1);
        }
    }

    /**
     * Get the context chain from root to this node
     */
    getContextChain() {
        const chain = [];
        let current = this;

        while (current) {
            chain.unshift({
                id: current.id,
                query: current.query,
                response: current.response,
                timestamp: current.timestamp
            });
            current = current.parent;
        }

        return chain;
    }

    /**
     * Get full context as a formatted string for LLM
     */
    getContextString() {
        const chain = this.getContextChain();
        let contextStr = '';

        chain.forEach((item, index) => {
            if (item.query) {
                contextStr += `\n[Query ${index + 1}]: ${item.query}`;
            }
            if (item.response) {
                contextStr += `\n[Response ${index + 1}]: ${item.response}\n`;
            }
        });

        return contextStr;
    }

    /**
     * Get depth of this node
     */
    getDepth() {
        let depth = 0;
        let current = this.parent;

        while (current) {
            depth++;
            current = current.parent;
        }

        return depth;
    }

    /**
     * Check if this node is a leaf
     */
    isLeaf() {
        return this.children.length === 0;
    }

    /**
     * Get all descendants
     */
    getDescendants() {
        const descendants = [];

        const traverse = (node) => {
            node.children.forEach(child => {
                descendants.push(child);
                traverse(child);
            });
        };

        traverse(this);
        return descendants;
    }

    /**
     * Serialize to JSON
     */
    toJSON() {
        return {
            id: this.id,
            query: this.query,
            response: this.response,
            timestamp: this.timestamp,
            x: this.x,
            y: this.y,
            children: this.children.map(child => child.toJSON())
        };
    }
}

/**
 * Conversation Tree - Manages the entire branched conversation structure
 */
class ConversationTree {
    constructor() {
        this.root = new TreeNode('Root', 'Start your search journey', null);
        this.selectedNode = this.root;
        this.nodes = new Map();
        this.nodes.set(this.root.id, this.root);
    }

    /**
     * Add a new node as a child of the specified parent
     */
    addNode(query, response, parentNode = null) {
        const parent = parentNode || this.selectedNode;
        const newNode = new TreeNode(query, response, parent);
        parent.addChild(newNode);
        this.nodes.set(newNode.id, newNode);
        return newNode;
    }

    /**
     * Remove a node and all its descendants
     */
    removeNode(nodeId) {
        const node = this.nodes.get(nodeId);
        if (!node || node === this.root) {
            return false; // Cannot remove root
        }

        // Remove from parent's children
        if (node.parent) {
            node.parent.removeChild(node);
        }

        // Remove node and all descendants from nodes map
        const toRemove = [node, ...node.getDescendants()];
        toRemove.forEach(n => this.nodes.delete(n.id));

        // Update selected node if it was deleted
        if (this.selectedNode === node || toRemove.includes(this.selectedNode)) {
            this.selectedNode = node.parent || this.root;
        }

        return true;
    }

    /**
     * Get a node by ID
     */
    getNode(nodeId) {
        return this.nodes.get(nodeId);
    }

    /**
     * Select a node
     */
    selectNode(nodeId) {
        const node = this.nodes.get(nodeId);
        if (node) {
            this.selectedNode = node;
            return true;
        }
        return false;
    }

    /**
     * Get all nodes as an array
     */
    getAllNodes() {
        return Array.from(this.nodes.values());
    }

    /**
     * Get tree statistics
     */
    getStats() {
        const allNodes = this.getAllNodes();
        const leafNodes = allNodes.filter(node => node.isLeaf());

        let maxDepth = 0;
        allNodes.forEach(node => {
            const depth = node.getDepth();
            if (depth > maxDepth) maxDepth = depth;
        });

        return {
            totalNodes: allNodes.length,
            leafNodes: leafNodes.length,
            branches: allNodes.length - leafNodes.length,
            maxDepth: maxDepth
        };
    }

    /**
     * Calculate layout positions for all nodes (using Reingold-Tilford algorithm)
     */
    calculateLayout() {
        const HORIZONTAL_SPACING = 200;
        const VERTICAL_SPACING = 150;

        // First pass: assign preliminary x-coordinates
        const assignPreliminaryX = (node, depth = 0) => {
            node.y = depth * VERTICAL_SPACING;

            if (node.children.length === 0) {
                // Leaf node: x = position among siblings
                node.x = node.parent ? node.parent.children.indexOf(node) * HORIZONTAL_SPACING : 0;
            } else {
                // Internal node: position children first
                node.children.forEach((child, index) => {
                    assignPreliminaryX(child, depth + 1);
                });

                // Position at midpoint of children
                const leftmost = node.children[0];
                const rightmost = node.children[node.children.length - 1];
                node.x = (leftmost.x + rightmost.x) / 2;
            }
        };

        // Second pass: adjust for absolute coordinates
        const adjustAbsoluteX = (node, modifierSum = 0) => {
            node.x += modifierSum;

            // Calculate modifier for this level
            let modifier = 0;
            if (node.parent) {
                const siblings = node.parent.children;
                const index = siblings.indexOf(node);
                if (index > 0) {
                    modifier = siblings[index - 1].x + HORIZONTAL_SPACING - node.x;
                }
            }

            node.children.forEach(child => {
                adjustAbsoluteX(child, modifierSum + modifier);
            });
        };

        assignPreliminaryX(this.root);
        adjustAbsoluteX(this.root);

        // Center the tree
        const allNodes = this.getAllNodes();
        if (allNodes.length > 1) {
            const minX = Math.min(...allNodes.map(n => n.x));
            const maxX = Math.max(...allNodes.map(n => n.x));
            const offset = -(minX + maxX) / 2;
            allNodes.forEach(node => {
                node.x += offset;
            });
        }
    }

    /**
     * Reset the tree
     */
    reset() {
        this.root = new TreeNode('Root', 'Start your search journey', null);
        this.selectedNode = this.root;
        this.nodes.clear();
        this.nodes.set(this.root.id, this.root);
    }

    /**
     * Serialize tree to JSON
     */
    toJSON() {
        return {
            root: this.root.toJSON(),
            selectedNodeId: this.selectedNode.id,
            timestamp: new Date()
        };
    }

    /**
     * Load tree from JSON
     */
    static fromJSON(data) {
        const tree = new ConversationTree();

        const buildNode = (nodeData, parent = null) => {
            const node = new TreeNode(nodeData.query, nodeData.response, parent);
            node.id = nodeData.id;
            node.timestamp = new Date(nodeData.timestamp);
            node.x = nodeData.x || 0;
            node.y = nodeData.y || 0;

            tree.nodes.set(node.id, node);

            if (nodeData.children) {
                nodeData.children.forEach(childData => {
                    const child = buildNode(childData, node);
                    node.children.push(child);
                });
            }

            return node;
        };

        tree.root = buildNode(data.root);
        tree.selectedNode = tree.nodes.get(data.selectedNodeId) || tree.root;

        return tree;
    }

    /**
     * Save tree to localStorage
     */
    save() {
        try {
            const data = this.toJSON();
            localStorage.setItem('branchedSearchTree', JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Failed to save tree:', e);
            return false;
        }
    }

    /**
     * Load tree from localStorage
     */
    static load() {
        try {
            const data = localStorage.getItem('branchedSearchTree');
            if (data) {
                return ConversationTree.fromJSON(JSON.parse(data));
            }
        } catch (e) {
            console.error('Failed to load tree:', e);
        }
        return new ConversationTree();
    }
}
