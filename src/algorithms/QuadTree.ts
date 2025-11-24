import type { ISpatialIndex, Point, Region, IndexStats, VisualNode, SearchResult } from './interfaces';

class QuadNode {
    bounds: Region;
    points: Point[] = [];
    children: QuadNode[] | null = null; // [NW, NE, SW, SE]
    depth: number;

    constructor(bounds: Region, depth: number) {
        this.bounds = bounds;
        this.depth = depth;
    }

    isLeaf(): boolean {
        return this.children === null;
    }
}

export class QuadTree implements ISpatialIndex {
    private root: QuadNode;
    private capacity: number;
    private count: number = 0;

    constructor(bounds: Region, capacity: number = 4) {
        this.root = new QuadNode(bounds, 0);
        this.capacity = capacity;
    }

    insert(point: Point): void {
        this.insertRec(this.root, point);
        this.count++;
    }

    private insertRec(node: QuadNode, point: Point): void {
        if (!this.contains(node.bounds, point)) {
            return; // Should not happen if root bounds are correct
        }

        if (node.isLeaf()) {
            if (node.points.length < this.capacity) {
                node.points.push(point);
            } else {
                this.subdivide(node);
                this.insertRec(node, point); // Re-insert into children
            }
        } else {
            for (const child of node.children!) {
                if (this.contains(child.bounds, point)) {
                    this.insertRec(child, point);
                    return;
                }
            }
        }
    }

    private subdivide(node: QuadNode): void {
        const { x, y, width, height } = node.bounds;
        const halfW = width / 2;
        const halfH = height / 2;

        node.children = [
            new QuadNode({ x: x, y: y, width: halfW, height: halfH }, node.depth + 1), // NW
            new QuadNode({ x: x + halfW, y: y, width: halfW, height: halfH }, node.depth + 1), // NE
            new QuadNode({ x: x, y: y + halfH, width: halfW, height: halfH }, node.depth + 1), // SW
            new QuadNode({ x: x + halfW, y: y + halfH, width: halfW, height: halfH }, node.depth + 1) // SE
        ];

        // Redistribute existing points
        for (const p of node.points) {
            for (const child of node.children) {
                if (this.contains(child.bounds, p)) {
                    child.points.push(p);
                    break;
                }
            }
        }
        node.points = []; // Clear points from internal node
    }

    private contains(region: Region, point: Point): boolean {
        return (
            point.x >= region.x &&
            point.x < region.x + region.width &&
            point.y >= region.y &&
            point.y < region.y + region.height
        );
    }

    search(region: Region): SearchResult {
        const results: Point[] = [];
        let visitedNodes = 0;

        const searchRec = (node: QuadNode) => {
            visitedNodes++;
            if (!this.intersects(node.bounds, region)) {
                return;
            }

            if (node.isLeaf()) {
                for (const p of node.points) {
                    // Use inclusive check for search query
                    if (
                        p.x >= region.x &&
                        p.x <= region.x + region.width &&
                        p.y >= region.y &&
                        p.y <= region.y + region.height
                    ) {
                        results.push(p);
                    }
                }
            } else {
                for (const child of node.children!) {
                    searchRec(child);
                }
            }
        };

        searchRec(this.root);
        return { points: results, visitedNodes };
    }

    private intersects(r1: Region, r2: Region): boolean {
        return !(
            r2.x > r1.x + r1.width ||
            r2.x + r2.width < r1.x ||
            r2.y > r1.y + r1.height ||
            r2.y + r2.height < r1.y
        );
    }

    getAllPoints(): Point[] {
        const points: Point[] = [];
        this.traverse(this.root, (node) => {
            if (node.isLeaf()) {
                points.push(...node.points);
            }
        });
        return points;
    }

    private traverse(node: QuadNode, callback: (node: QuadNode) => void): void {
        callback(node);
        if (!node.isLeaf()) {
            for (const child of node.children!) {
                this.traverse(child, callback);
            }
        }
    }

    getVisualizationData(): VisualNode[] {
        const visuals: VisualNode[] = [];
        this.traverse(this.root, (node) => {
            visuals.push({
                id: `quad-${node.depth}-${node.bounds.x}-${node.bounds.y}`,
                x: node.bounds.x,
                y: node.bounds.y,
                width: node.bounds.width,
                height: node.bounds.height,
                type: node.isLeaf() ? 'leaf' : 'node',
                depth: node.depth,
                points: node.isLeaf() ? node.points : undefined
            });
        });
        return visuals;
    }

    getStats(): IndexStats {
        let maxDepth = 0;
        let nodeCount = 0;
        this.traverse(this.root, (node) => {
            nodeCount++;
            if (node.depth > maxDepth) maxDepth = node.depth;
        });

        return {
            name: 'Quadtree',
            height: maxDepth,
            nodeCount: nodeCount,
            pointCount: this.count,
            loadFactor: this.count / (Math.pow(4, maxDepth) * this.capacity) // Rough approximation
        };
    }

    clear(): void {
        this.root = new QuadNode(this.root.bounds, 0);
        this.count = 0;
    }
}
