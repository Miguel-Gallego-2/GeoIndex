import type { ISpatialIndex, Point, Region, IndexStats, VisualNode, SearchResult } from './interfaces';

interface REntry {
    mbr: Region;
    child?: RNode;
    point?: Point;
}

class RNode {
    entries: REntry[] = [];
    isLeaf: boolean;
    parent: RNode | null = null;

    constructor(isLeaf: boolean) {
        this.isLeaf = isLeaf;
    }
}

export class RTree implements ISpatialIndex {
    private root: RNode;
    private maxEntries: number;
    private count: number = 0;

    constructor(maxEntries: number = 4) {
        this.maxEntries = maxEntries;
        this.root = new RNode(true);
    }

    insert(point: Point): void {
        const entry: REntry = {
            mbr: { x: point.x, y: point.y, width: 0, height: 0 },
            point: point
        };
        const leaf = this.chooseLeaf(this.root, entry);
        this.addEntry(leaf, entry);
        this.count++;
    }

    private chooseLeaf(node: RNode, entry: REntry): RNode {
        if (node.isLeaf) {
            return node;
        }

        let bestChild: RNode | null = null;
        let minEnlargement = Infinity;

        for (const childEntry of node.entries) {
            const enlargement = this.calculateEnlargement(childEntry.mbr, entry.mbr);
            if (enlargement < minEnlargement) {
                minEnlargement = enlargement;
                bestChild = childEntry.child!;
            } else if (enlargement === minEnlargement) {
                // Tie-breaker: choose one with smallest area (simplified)
                bestChild = childEntry.child!;
            }
        }

        return this.chooseLeaf(bestChild!, entry);
    }

    private calculateEnlargement(r1: Region, r2: Region): number {
        const union = this.union(r1, r2);
        const area1 = r1.width * r1.height;
        const areaUnion = union.width * union.height;
        return areaUnion - area1;
    }

    private union(r1: Region, r2: Region): Region {
        const minX = Math.min(r1.x, r2.x);
        const minY = Math.min(r1.y, r2.y);
        const maxX = Math.max(r1.x + r1.width, r2.x + r2.width);
        const maxY = Math.max(r1.y + r1.height, r2.y + r2.height);
        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    private addEntry(node: RNode, entry: REntry): void {
        node.entries.push(entry);
        if (node.entries.length > this.maxEntries) {
            this.splitNode(node);
        } else {
            this.adjustTree(node);
        }
    }

    private splitNode(node: RNode): void {
        // Linear Split
        // 1. Pick two seeds (entries furthest apart)
        const [seed1, seed2] = this.pickSeeds(node.entries);

        const group1: REntry[] = [seed1];
        const group2: REntry[] = [seed2];

        const remaining = node.entries.filter(e => e !== seed1 && e !== seed2);

        // 2. Distribute remaining
        for (const entry of remaining) {
            const mbr1 = this.calculateMBR(group1);
            const mbr2 = this.calculateMBR(group2);

            const d1 = this.calculateEnlargement(mbr1, entry.mbr);
            const d2 = this.calculateEnlargement(mbr2, entry.mbr);

            if (d1 < d2) {
                group1.push(entry);
            } else {
                group2.push(entry);
            }
        }

        // Create new node for group2
        const newNode = new RNode(node.isLeaf);
        newNode.entries = group2;

        // If not leaf, update parent pointers for children in new node
        if (!node.isLeaf) {
            newNode.entries.forEach(entry => {
                if (entry.child) {
                    entry.child.parent = newNode;
                }
            });
        }

        // Update original node
        node.entries = group1;

        // Update parents
        if (node === this.root) {
            const newRoot = new RNode(false);
            newRoot.entries.push({ mbr: this.calculateMBR(node.entries), child: node });
            newRoot.entries.push({ mbr: this.calculateMBR(newNode.entries), child: newNode });
            node.parent = newRoot;
            newNode.parent = newRoot;
            this.root = newRoot;
        } else {
            const parent = node.parent!;
            // Update MBR for node in parent
            const nodeEntry = parent.entries.find(e => e.child === node)!;
            nodeEntry.mbr = this.calculateMBR(node.entries);

            // Add new node to parent
            newNode.parent = parent;
            this.addEntry(parent, { mbr: this.calculateMBR(newNode.entries), child: newNode });
        }
    }

    private pickSeeds(entries: REntry[]): [REntry, REntry] {
        // Simplified: Just pick first and last for now (Linear split usually finds furthest)
        // Better linear split: Find extreme points in each dimension.
        // For this demo, let's just pick index 0 and index length-1, or random.
        // To make it slightly better, let's find the pair with max combined MBR area? No that's quadratic.
        // Let's just take 0 and 1.
        return [entries[0], entries[entries.length - 1]];
    }

    private calculateMBR(entries: REntry[]): Region {
        if (entries.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
        let r = entries[0].mbr;
        for (let i = 1; i < entries.length; i++) {
            r = this.union(r, entries[i].mbr);
        }
        return r;
    }

    private adjustTree(node: RNode): void {
        if (node === this.root) return;

        const parent = node.parent!;
        const entry = parent.entries.find(e => e.child === node)!;
        entry.mbr = this.calculateMBR(node.entries);

        this.adjustTree(parent);
    }

    search(region: Region): SearchResult {
        const results: Point[] = [];
        let visitedNodes = 0;

        const searchRec = (node: RNode) => {
            visitedNodes++;
            if (node.isLeaf) {
                for (const entry of node.entries) {
                    if (this.intersects(entry.mbr, region)) { // Point MBR is just the point
                        if (entry.point) results.push(entry.point);
                    }
                }
            } else {
                for (const entry of node.entries) {
                    if (this.intersects(entry.mbr, region)) {
                        searchRec(entry.child!);
                    }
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
            if (node.isLeaf) {
                node.entries.forEach(e => { if (e.point) points.push(e.point) });
            }
        });
        return points;
    }

    private traverse(node: RNode, callback: (node: RNode) => void): void {
        callback(node);
        if (!node.isLeaf) {
            for (const entry of node.entries) {
                this.traverse(entry.child!, callback);
            }
        }
    }

    getVisualizationData(): VisualNode[] {
        const visuals: VisualNode[] = [];
        this.traverse(this.root, (node) => {
            // We want to visualize the MBR of the node itself.
            // But the node doesn't store its own MBR, its parent does.
            // Or we can calculate it.
            const mbr = this.calculateMBR(node.entries);
            visuals.push({
                id: `rtree-${Math.random()}`, // Unique ID
                x: mbr.x,
                y: mbr.y,
                width: mbr.width,
                height: mbr.height,
                type: node.isLeaf ? 'leaf' : 'node',
                depth: 0, // We could track depth if needed
                points: node.isLeaf ? node.entries.map(e => e.point!) : undefined
            });
        });
        return visuals;
    }

    getStats(): IndexStats {
        let nodeCount = 0;
        let height = 0;
        // Calculate height
        let curr = this.root;
        while (!curr.isLeaf) {
            height++;
            curr = curr.entries[0].child!;
        }

        let totalEntries = 0;
        let totalCapacity = 0;

        this.traverse(this.root, (node) => {
            nodeCount++;
            totalEntries += node.entries.length;
            totalCapacity += this.maxEntries;
        });

        return {
            name: 'R-Tree',
            height: height,
            nodeCount: nodeCount,
            pointCount: this.count,
            loadFactor: totalCapacity > 0 ? totalEntries / totalCapacity : 0
        };
    }

    clear(): void {
        this.root = new RNode(true);
        this.count = 0;
    }
}
