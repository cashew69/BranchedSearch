/**
 * Canvas Renderer - Handles visual rendering of the conversation tree
 */
class CanvasRenderer {
    constructor(canvas, tree) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.tree = tree;

        // View state
        this.offsetX = 0;
        this.offsetY = 0;
        this.scale = 1;
        this.minScale = 0.1;
        this.maxScale = 3;

        // Interaction state
        this.isDragging = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.hoveredNode = null;

        // Node rendering constants
        this.NODE_RADIUS = 30;
        this.NODE_COLORS = {
            root: '#8b5cf6',
            normal: '#3b82f6',
            selected: '#22c55e',
            hovered: '#60a5fa'
        };

        // Initialize
        this.resizeCanvas();
        this.setupEventListeners();
    }

    /**
     * Resize canvas to fill container
     */
    resizeCanvas() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.render();
    }

    /**
     * Setup event listeners for interaction
     */
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.onWheel.bind(this));
        this.canvas.addEventListener('click', this.onClick.bind(this));

        // Touch events for mobile
        this.canvas.addEventListener('touchstart', this.onTouchStart.bind(this));
        this.canvas.addEventListener('touchmove', this.onTouchMove.bind(this));
        this.canvas.addEventListener('touchend', this.onTouchEnd.bind(this));

        // Window resize
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    /**
     * Transform screen coordinates to world coordinates
     */
    screenToWorld(screenX, screenY) {
        return {
            x: (screenX - this.offsetX) / this.scale,
            y: (screenY - this.offsetY) / this.scale
        };
    }

    /**
     * Transform world coordinates to screen coordinates
     */
    worldToScreen(worldX, worldY) {
        return {
            x: worldX * this.scale + this.offsetX,
            y: worldY * this.scale + this.offsetY
        };
    }

    /**
     * Find node at screen coordinates
     */
    findNodeAt(screenX, screenY) {
        const world = this.screenToWorld(screenX, screenY);
        const nodes = this.tree.getAllNodes();

        for (const node of nodes) {
            const dx = world.x - node.x;
            const dy = world.y - node.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance <= this.NODE_RADIUS) {
                return node;
            }
        }

        return null;
    }

    /**
     * Mouse down event handler
     */
    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const node = this.findNodeAt(x, y);
        if (!node) {
            this.isDragging = true;
            this.dragStartX = x - this.offsetX;
            this.dragStartY = y - this.offsetY;
        }
    }

    /**
     * Mouse move event handler
     */
    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (this.isDragging) {
            this.offsetX = x - this.dragStartX;
            this.offsetY = y - this.dragStartY;
            this.render();
        } else {
            const node = this.findNodeAt(x, y);
            if (node !== this.hoveredNode) {
                this.hoveredNode = node;
                this.render();
            }
        }
    }

    /**
     * Mouse up event handler
     */
    onMouseUp(e) {
        this.isDragging = false;
    }

    /**
     * Click event handler
     */
    onClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const node = this.findNodeAt(x, y);
        if (node) {
            this.tree.selectNode(node.id);
            this.render();

            // Dispatch custom event
            this.canvas.dispatchEvent(new CustomEvent('nodeSelected', {
                detail: { node }
            }));
        }
    }

    /**
     * Wheel event handler for zooming
     */
    onWheel(e) {
        e.preventDefault();

        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const worldBefore = this.screenToWorld(mouseX, mouseY);

        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        this.scale *= zoomFactor;
        this.scale = Math.max(this.minScale, Math.min(this.maxScale, this.scale));

        const worldAfter = this.screenToWorld(mouseX, mouseY);

        this.offsetX += (worldAfter.x - worldBefore.x) * this.scale;
        this.offsetY += (worldAfter.y - worldBefore.y) * this.scale;

        this.render();
    }

    /**
     * Touch start event handler
     */
    onTouchStart(e) {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            const node = this.findNodeAt(x, y);
            if (!node) {
                this.isDragging = true;
                this.dragStartX = x - this.offsetX;
                this.dragStartY = y - this.offsetY;
            }
        }
    }

    /**
     * Touch move event handler
     */
    onTouchMove(e) {
        e.preventDefault();
        if (e.touches.length === 1 && this.isDragging) {
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            this.offsetX = x - this.dragStartX;
            this.offsetY = y - this.dragStartY;
            this.render();
        }
    }

    /**
     * Touch end event handler
     */
    onTouchEnd(e) {
        this.isDragging = false;
    }

    /**
     * Zoom in
     */
    zoomIn() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        const worldBefore = this.screenToWorld(centerX, centerY);
        this.scale *= 1.2;
        this.scale = Math.min(this.maxScale, this.scale);
        const worldAfter = this.screenToWorld(centerX, centerY);

        this.offsetX += (worldAfter.x - worldBefore.x) * this.scale;
        this.offsetY += (worldAfter.y - worldBefore.y) * this.scale;

        this.render();
    }

    /**
     * Zoom out
     */
    zoomOut() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        const worldBefore = this.screenToWorld(centerX, centerY);
        this.scale *= 0.8;
        this.scale = Math.max(this.minScale, this.scale);
        const worldAfter = this.screenToWorld(centerX, centerY);

        this.offsetX += (worldAfter.x - worldBefore.x) * this.scale;
        this.offsetY += (worldAfter.y - worldBefore.y) * this.scale;

        this.render();
    }

    /**
     * Reset view to default
     */
    resetView() {
        this.offsetX = this.canvas.width / 2;
        this.offsetY = 100;
        this.scale = 1;
        this.render();
    }

    /**
     * Fit entire tree in view
     */
    fitView() {
        const nodes = this.tree.getAllNodes();
        if (nodes.length === 0) return;

        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;

        nodes.forEach(node => {
            minX = Math.min(minX, node.x);
            maxX = Math.max(maxX, node.x);
            minY = Math.min(minY, node.y);
            maxY = Math.max(maxY, node.y);
        });

        const treeWidth = maxX - minX + this.NODE_RADIUS * 4;
        const treeHeight = maxY - minY + this.NODE_RADIUS * 4;

        const scaleX = this.canvas.width / treeWidth;
        const scaleY = this.canvas.height / treeHeight;
        this.scale = Math.min(scaleX, scaleY, 1) * 0.9;

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        this.offsetX = this.canvas.width / 2 - centerX * this.scale;
        this.offsetY = this.canvas.height / 2 - centerY * this.scale;

        this.render();
    }

    /**
     * Draw connection line between two nodes
     */
    drawConnection(parentNode, childNode) {
        const parent = this.worldToScreen(parentNode.x, parentNode.y);
        const child = this.worldToScreen(childNode.x, childNode.y);

        this.ctx.beginPath();
        this.ctx.moveTo(parent.x, parent.y);

        // Curved line
        const controlY = (parent.y + child.y) / 2;
        this.ctx.bezierCurveTo(
            parent.x, controlY,
            child.x, controlY,
            child.x, child.y
        );

        this.ctx.strokeStyle = '#475569';
        this.ctx.lineWidth = 2 * this.scale;
        this.ctx.stroke();
    }

    /**
     * Draw a single node
     */
    drawNode(node) {
        const screen = this.worldToScreen(node.x, node.y);
        const radius = this.NODE_RADIUS * this.scale;

        // Determine node color
        let color = this.NODE_COLORS.normal;
        if (node === this.tree.root) {
            color = this.NODE_COLORS.root;
        } else if (node === this.tree.selectedNode) {
            color = this.NODE_COLORS.selected;
        } else if (node === this.hoveredNode) {
            color = this.NODE_COLORS.hovered;
        }

        // Draw node circle
        this.ctx.beginPath();
        this.ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
        this.ctx.strokeStyle = '#1e293b';
        this.ctx.lineWidth = 3;
        this.ctx.stroke();

        // Draw node label
        if (this.scale > 0.5) {
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = `${Math.floor(12 * this.scale)}px sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';

            const label = node === this.tree.root ? '🌱' : '💬';
            this.ctx.fillText(label, screen.x, screen.y);
        }

        // Draw child count badge
        if (node.children.length > 0 && this.scale > 0.4) {
            const badgeX = screen.x + radius * 0.6;
            const badgeY = screen.y - radius * 0.6;
            const badgeRadius = 10 * this.scale;

            this.ctx.beginPath();
            this.ctx.arc(badgeX, badgeY, badgeRadius, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ef4444';
            this.ctx.fill();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = `bold ${Math.floor(10 * this.scale)}px sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(node.children.length, badgeX, badgeY);
        }

        // Draw query preview on hover
        if (node === this.hoveredNode && this.scale > 0.6 && node !== this.tree.root) {
            const preview = node.query.substring(0, 50) + (node.query.length > 50 ? '...' : '');
            const padding = 8;
            const fontSize = 12;

            this.ctx.font = `${fontSize}px sans-serif`;
            const textWidth = this.ctx.measureText(preview).width;

            const boxX = screen.x - textWidth / 2 - padding;
            const boxY = screen.y + radius + 10;
            const boxWidth = textWidth + padding * 2;
            const boxHeight = fontSize + padding * 2;

            // Draw tooltip background
            this.ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
            this.ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

            // Draw tooltip text
            this.ctx.fillStyle = '#f1f5f9';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(preview, screen.x, boxY + boxHeight / 2);
        }
    }

    /**
     * Main render function
     */
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#0a0f1e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Calculate layout if needed
        this.tree.calculateLayout();

        // Draw connections first
        const nodes = this.tree.getAllNodes();
        nodes.forEach(node => {
            node.children.forEach(child => {
                this.drawConnection(node, child);
            });
        });

        // Draw nodes
        nodes.forEach(node => {
            this.drawNode(node);
        });

        // Draw stats
        this.drawStats();
    }

    /**
     * Draw statistics overlay
     */
    drawStats() {
        const stats = this.tree.getStats();
        const text = `Nodes: ${stats.totalNodes} | Branches: ${stats.branches} | Max Depth: ${stats.maxDepth}`;

        this.ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
        this.ctx.fillRect(10, 10, 300, 40);

        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.font = '12px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, 20, 30);
    }
}
