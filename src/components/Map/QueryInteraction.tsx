import React, { useState } from 'react';
import { useMapEvents, Rectangle, Polygon, CircleMarker } from 'react-leaflet';
import type { Region, Point } from '../../algorithms/interfaces';
import L from 'leaflet';

interface QueryInteractionProps {
    mode: 'none' | 'range' | 'knn' | 'polygon';
    onRangeQuery: (region: Region) => void;
    onKnnQuery: (point: Point) => void;
    onPolygonQuery: (points: Point[]) => void;
}

export const QueryInteraction: React.FC<QueryInteractionProps> = ({
    mode,
    onRangeQuery,
    onKnnQuery,
    onPolygonQuery
}) => {
    const [startPoint, setStartPoint] = useState<L.LatLng | null>(null);
    const [currentPoint, setCurrentPoint] = useState<L.LatLng | null>(null);
    const [polyPoints, setPolyPoints] = useState<L.LatLng[]>([]);

    useMapEvents({
        click(e) {
            if (mode === 'knn') {
                onKnnQuery({ id: 'query', x: e.latlng.lng, y: e.latlng.lat });
            } else if (mode === 'polygon') {
                setPolyPoints(prev => [...prev, e.latlng]);
            }
        },
        mousedown(e) {
            if (mode === 'range') {
                setStartPoint(e.latlng);
                setCurrentPoint(e.latlng);
                // Disable map dragging
                e.target.dragging.disable();
            }
        },
        mousemove(e) {
            if (mode === 'range' && startPoint) {
                setCurrentPoint(e.latlng);
            }
        },
        mouseup(e) {
            if (mode === 'range' && startPoint) {
                const endPoint = e.latlng;
                const minX = Math.min(startPoint.lng, endPoint.lng);
                const maxX = Math.max(startPoint.lng, endPoint.lng);
                const minY = Math.min(startPoint.lat, endPoint.lat);
                const maxY = Math.max(startPoint.lat, endPoint.lat);

                onRangeQuery({
                    x: minX,
                    y: minY,
                    width: maxX - minX,
                    height: maxY - minY
                });

                setStartPoint(null);
                setCurrentPoint(null);
                e.target.dragging.enable();
            }
        },
        dblclick() {
            if (mode === 'polygon' && polyPoints.length > 2) {
                // Finish polygon
                const points = polyPoints.map(p => ({ id: 'poly', x: p.lng, y: p.lat }));
                onPolygonQuery(points);
                setPolyPoints([]);
            }
        }
    });

    return (
        <>
            {mode === 'range' && startPoint && currentPoint && (
                <Rectangle
                    bounds={[[startPoint.lat, startPoint.lng], [currentPoint.lat, currentPoint.lng]]}
                    pathOptions={{ color: 'orange', weight: 1, fillOpacity: 0.2 }}
                />
            )}
            {mode === 'polygon' && polyPoints.length > 0 && (
                <>
                    <Polygon positions={polyPoints} pathOptions={{ color: 'orange' }} />
                    {polyPoints.map((p, i) => (
                        <CircleMarker key={i} center={p} radius={2} pathOptions={{ color: 'orange' }} />
                    ))}
                </>
            )}
        </>
    );
};
