import type { ISpatialIndex, Point, Region, IndexStats, VisualNode, SearchResult } from './interfaces';

class KDNode {
    point: Point;
    left: KDNode | null = null;
    right: KDNode | null = null;
    axis: number; // 0 for x, 1 for y

    constructor(point: Point, axis: number) {
        this.point = point;
        this.axis = axis;
    }
}

export class KDTree implements ISpatialIndex {
    private root: KDNode | null = null;
    private count: number = 0;
    private bounds: Region;

    constructor(bounds: Region) {
        this.bounds = bounds;
    }

    insert(point: Point): void {
        this.root = this.insertRec(this.root, point, 0);
        this.count++;
    }

    private insertRec(node: KDNode | null, point: Point, depth: number): KDNode {
        if (node === null) {
            return new KDNode(point, depth % 2);
        }

        const axis = depth % 2;
        if (axis === 0) { // Compare x
            if (point.x < node.point.x) {
                node.left = this.insertRec(node.left, point, depth + 1);
            } else {
                node.right = this.insertRec(node.right, point, depth + 1);
            }
        } else { // Compare y
            if (point.y < node.point.y) {
                node.left = this.insertRec(node.left, point, depth + 1);
            } else {
                node.right = this.insertRec(node.right, point, depth + 1);
            }
        }

        return node;
    }

    search(region: Region): SearchResult {
        const results: Point[] = [];
        let visitedNodes = 0;

        const searchRec = (node: KDNode | null) => {
            if (node === null) return;
            visitedNodes++;

            // Check if current point is in region
            if (
                node.point.x >= region.x &&
                node.point.x <= region.x + region.width &&
                node.point.y >= region.y &&
                node.point.y <= region.y + region.height
            ) {
                results.push(node.point);
            }

            const axis = node.axis;
            const min = axis === 0 ? region.x : region.y;
            const max = axis === 0 ? region.x + region.width : region.y + region.height;
            const val = axis === 0 ? node.point.x : node.point.y;

            if (min < val) {
                searchRec(node.left);
            }
            if (max >= val) {
                searchRec(node.right);
            }
        };

        searchRec(this.root);
        return { points: results, visitedNodes };
    }

    getAllPoints(): Point[] {
        const points: Point[] = [];
        this.traverse(this.root, (node) => points.push(node.point));
        return points;
    }

    private traverse(node: KDNode | null, callback: (node: KDNode) => void): void {
        if (node === null) return;
        callback(node);
        this.traverse(node.left, callback);
        this.traverse(node.right, callback);
    }

    getVisualizationData(): VisualNode[] {
        const visuals: VisualNode[] = [];
        this.visualizeRec(this.root, this.bounds, visuals, 0);
        return visuals;
    }

    private visualizeRec(node: KDNode | null, bounds: Region, visuals: VisualNode[], depth: number): void {
        if (node === null) return;

        const axis = depth % 2;

        // Create a visual node representing the split
        visuals.push({
            id: node.point.id,
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height,
            type: 'node',
            depth: depth,
            isSplit: true,
            splitAxis: axis === 0 ? 'x' : 'y',
            points: [node.point] // The point causing the split
        });

        // Calculate bounds for children
        let leftBounds: Region;
        let rightBounds: Region;

        if (axis === 0) { // Split X
            const leftWidth = node.point.x - bounds.x;
            leftBounds = { ...bounds, width: leftWidth };
            rightBounds = { ...bounds, x: node.point.x, width: bounds.width - leftWidth };
        } else { // Split Y
            const topHeight = node.point.y - bounds.y;
            leftBounds = { ...bounds, height: topHeight };
            rightBounds = { ...bounds, y: node.point.y, height: bounds.height - topHeight };
        }

        this.visualizeRec(node.left, leftBounds, visuals, depth + 1);
        this.visualizeRec(node.right, rightBounds, visuals, depth + 1);
    }

    getStats(): IndexStats {
        return {
            name: 'KD-Tree',
            height: this.getHeight(this.root),
            nodeCount: this.count,
            pointCount: this.count
        };
    }

    private getHeight(node: KDNode | null): number {
        if (node === null) return 0;
        return 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
    }

    clear(): void {
        this.root = null;
        this.count = 0;
    }
}
