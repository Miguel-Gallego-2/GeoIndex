import type { ISpatialIndex, Point, Region, IndexStats, VisualNode, SearchResult } from './interfaces';

interface Bucket {
    id: string;
    points: Point[];
    capacity: number;
    region: Region; // The bounding box this bucket covers
}

export class GridFile implements ISpatialIndex {
    private xScales: number[]; // Split points on X axis
    private yScales: number[]; // Split points on Y axis
    private grid: string[][]; // 2D array of Bucket IDs [xIndex][yIndex]
    private buckets: Map<string, Bucket>;
    private capacity: number;
    private bounds: Region;
    private count: number = 0;

    constructor(bounds: Region, capacity: number = 4) {
        this.bounds = bounds;
        this.capacity = capacity;
        this.xScales = [bounds.x, bounds.x + bounds.width];
        this.yScales = [bounds.y, bounds.y + bounds.height];

        const initialBucketId = 'bucket-0';
        const initialBucket: Bucket = {
            id: initialBucketId,
            points: [],
            capacity: capacity,
            region: { ...bounds }
        };

        this.buckets = new Map();
        this.buckets.set(initialBucketId, initialBucket);

        this.grid = [['bucket-0']];
    }

    insert(point: Point): void {
        const xIndex = this.findIndex(point.x, this.xScales);
        const yIndex = this.findIndex(point.y, this.yScales);

        // Handle edge case where point is exactly on the max boundary
        const safeX = xIndex >= this.grid.length ? this.grid.length - 1 : xIndex;
        const safeY = yIndex >= this.grid[0].length ? this.grid[0].length - 1 : yIndex;

        const bucketId = this.grid[safeX][safeY];
        const bucket = this.buckets.get(bucketId)!;

        if (bucket.points.length < this.capacity) {
            bucket.points.push(point);
            this.count++;
        } else {
            this.splitBucket(bucket, point);
        }
    }

    private findIndex(val: number, scales: number[]): number {
        // scales has N+1 elements for N intervals
        // returns index 0 to N-1
        for (let i = 0; i < scales.length - 1; i++) {
            if (val >= scales[i] && val < scales[i + 1]) {
                return i;
            }
        }
        return scales.length - 2; // Last interval
    }

    private splitBucket(bucket: Bucket, pendingPoint: Point): void {
        // Check if we need to add a grid line or just split the bucket
        // Simplified logic: Always split the bucket in half along the longer dimension of its region
        // If the grid resolution is already fine enough (bucket spans multiple cells), we just update pointers.
        // If bucket is 1x1 cell, we MUST add a grid line.

        // Find all grid cells pointing to this bucket
        const cells: { x: number, y: number }[] = [];
        for (let x = 0; x < this.grid.length; x++) {
            for (let y = 0; y < this.grid[0].length; y++) {
                if (this.grid[x][y] === bucket.id) {
                    cells.push({ x, y });
                }
            }
        }

        // Determine split axis
        const region = bucket.region;
        const splitAxis = region.width > region.height ? 'x' : 'y';
        const mid = splitAxis === 'x' ? region.x + region.width / 2 : region.y + region.height / 2;

        // Check if we need to introduce a new scale line
        // We need a new line if the split line 'mid' is not already in xScales/yScales
        // OR if the bucket spans only one interval in the split direction.

        if (splitAxis === 'x') {
            if (!this.xScales.includes(mid)) {
                this.addScaleX(mid);
            }
        } else {
            if (!this.yScales.includes(mid)) {
                this.addScaleY(mid);
            }
        }

        // Create new bucket
        const newBucketId = `bucket-${this.buckets.size}`;
        const newBucket: Bucket = {
            id: newBucketId,
            points: [],
            capacity: this.capacity,
            region: { ...bucket.region } // Will be updated
        };
        this.buckets.set(newBucketId, newBucket);

        // Update regions
        if (splitAxis === 'x') {
            newBucket.region.x = mid;
            newBucket.region.width = (bucket.region.x + bucket.region.width) - mid;
            bucket.region.width = mid - bucket.region.x;
        } else {
            newBucket.region.y = mid;
            newBucket.region.height = (bucket.region.y + bucket.region.height) - mid;
            bucket.region.height = mid - bucket.region.y;
        }

        // Redistribute points
        const allPoints = [...bucket.points, pendingPoint];
        bucket.points = [];

        for (const p of allPoints) {
            if (this.contains(bucket.region, p)) {
                bucket.points.push(p);
            } else {
                newBucket.points.push(p);
            }
        }
        this.count++; // We added pendingPoint

        // Update Grid Pointers
        // We need to re-scan the grid to assign correct buckets
        // This is expensive but accurate for simulation
        for (let x = 0; x < this.grid.length; x++) {
            for (let y = 0; y < this.grid[0].length; y++) {
                const cellMidX = (this.xScales[x] + this.xScales[x + 1]) / 2;
                const cellMidY = (this.yScales[y] + this.yScales[y + 1]) / 2;
                const testPoint = { x: cellMidX, y: cellMidY, id: 'test' };

                if (this.contains(bucket.region, testPoint)) {
                    this.grid[x][y] = bucket.id;
                } else if (this.contains(newBucket.region, testPoint)) {
                    this.grid[x][y] = newBucket.id;
                }
            }
        }
    }

    private addScaleX(val: number): void {
        // Insert val into xScales and duplicate the column in grid
        let index = 0;
        while (index < this.xScales.length && this.xScales[index] < val) index++;

        this.xScales.splice(index, 0, val);

        // Duplicate row in grid at index-1 (since index is the new upper bound)
        // Wait, if we insert at index, the interval is split at index-1.
        const splitColIndex = index - 1;

        const newGrid: string[][] = [];
        for (let x = 0; x < this.grid.length; x++) {
            newGrid.push([...this.grid[x]]);
            if (x === splitColIndex) {
                newGrid.push([...this.grid[x]]); // Duplicate column
            }
        }
        this.grid = newGrid;
    }

    private addScaleY(val: number): void {
        let index = 0;
        while (index < this.yScales.length && this.yScales[index] < val) index++;

        this.yScales.splice(index, 0, val);

        const splitRowIndex = index - 1;

        for (let x = 0; x < this.grid.length; x++) {
            this.grid[x].splice(splitRowIndex, 0, this.grid[x][splitRowIndex]);
        }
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
        const checkedBuckets = new Set<string>();
        let visitedNodes = 0; // Count buckets checked

        // Find range of grid cells to check
        const startX = this.findIndex(region.x, this.xScales);
        const endX = this.findIndex(region.x + region.width, this.xScales);
        const startY = this.findIndex(region.y, this.yScales);
        const endY = this.findIndex(region.y + region.height, this.yScales);

        for (let x = startX; x <= endX; x++) {
            if (x >= this.grid.length) continue;
            for (let y = startY; y <= endY; y++) {
                if (y >= this.grid[0].length) continue;

                const bucketId = this.grid[x][y];
                if (!checkedBuckets.has(bucketId)) {
                    checkedBuckets.add(bucketId);
                    visitedNodes++;
                    const bucket = this.buckets.get(bucketId)!;

                    // Check intersection of bucket region with query region
                    if (this.intersects(bucket.region, region)) {
                        for (const p of bucket.points) {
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
                    }
                }
            }
        }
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
        for (const bucket of this.buckets.values()) {
            points.push(...bucket.points);
        }
        return points;
    }

    getVisualizationData(): VisualNode[] {
        const visuals: VisualNode[] = [];

        // Visualize Grid Lines
        // We can return nodes representing the buckets
        for (const bucket of this.buckets.values()) {
            visuals.push({
                id: bucket.id,
                x: bucket.region.x,
                y: bucket.region.y,
                width: bucket.region.width,
                height: bucket.region.height,
                type: 'leaf', // Buckets are leaves
                depth: 1,
                points: bucket.points
            });
        }
        return visuals;
    }

    getStats(): IndexStats {
        return {
            name: 'Grid File',
            height: 1, // Flat structure
            nodeCount: this.buckets.size,
            pointCount: this.count,
            loadFactor: this.count / (this.buckets.size * this.capacity)
        };
    }

    clear(): void {
        this.buckets.clear();
        this.count = 0;
        this.xScales = [this.bounds.x, this.bounds.x + this.bounds.width];
        this.yScales = [this.bounds.y, this.bounds.y + this.bounds.height];
        this.grid = [['bucket-0']];

        const initialBucket: Bucket = {
            id: 'bucket-0',
            points: [],
            capacity: this.capacity,
            region: { ...this.bounds }
        };
        this.buckets.set('bucket-0', initialBucket);
    }
}
