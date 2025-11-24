import { describe, it, expect, beforeEach } from 'vitest';
import { KDTree } from './KDTree';
import { QuadTree } from './QuadTree';
import { GridFile } from './GridFile';
import { RTree } from './RTree';
import type { Point, Region } from './interfaces';

const bounds: Region = { x: 0, y: 0, width: 100, height: 100 };
const points: Point[] = [
    { id: '1', x: 10, y: 10 },
    { id: '2', x: 90, y: 90 },
    { id: '3', x: 20, y: 80 },
    { id: '4', x: 80, y: 20 },
    { id: '5', x: 50, y: 50 },
];

const algorithms = [
    { name: 'KD-Tree', Class: KDTree },
    { name: 'Quadtree', Class: QuadTree },
    { name: 'Grid File', Class: GridFile },
    { name: 'R-Tree', Class: RTree },
];

describe('Spatial Algorithms', () => {
    algorithms.forEach(({ name, Class }) => {
        describe(name, () => {
            let index: any;

            beforeEach(() => {
                if (name === 'R-Tree') {
                    index = new (Class as any)(2, 4);
                } else {
                    index = new (Class as any)(bounds);
                }
            });

            it('should insert points correctly', () => {
                points.forEach(p => index.insert(p));
                const allPoints = index.getAllPoints();
                expect(allPoints.length).toBe(points.length);
            });

            it('should find points in range', () => {
                points.forEach(p => index.insert(p));
                const query: Region = { x: 0, y: 0, width: 50, height: 50 };
                const results = index.search(query);
                // Should find (10,10) and (50,50) is on edge (inclusive usually)
                // My implementations use <= for max, so 50 is included.
                // Points: 10,10 (in), 90,90 (out), 20,80 (out), 80,20 (out), 50,50 (in)
                const ids = results.map((p: Point) => p.id).sort();
                expect(ids).toContain('1');
                expect(ids).toContain('5');
                expect(ids).not.toContain('2');
            });

            it('should handle empty search', () => {
                points.forEach(p => index.insert(p));
                const query: Region = { x: 200, y: 200, width: 10, height: 10 };
                const results = index.search(query);
                expect(results.length).toBe(0);
            });
        });
    });
});
