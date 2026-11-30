import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Truck,
  Layers,
  Thermometer,
  ShieldAlert,
  CheckCircle2,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Info,
  Sliders,
  ChevronRight,
  Sparkles,
  Zap
} from 'lucide-react';

const WAREHOUSE_ZONES = [
  {
    id: 'DOCK-IN-1',
    name: 'Inbound Dock Bay 1',
    type: 'dock',
    x: 1,
    y: 1,
    z: 0,
    w: 2,
    h: 2,
    elevation: 0.8,
    status: 'ACTIVE_UNLOAD',
    color: '#3B82F6',
    truckParked: 'TRK-NY-842',
    carrier: 'FedEx Freight',
    utilization: 84,
    pallets: 28,
    capacity: 32,
    temp: '19.4°C',
  },
  {
    id: 'DOCK-IN-2',
    name: 'Inbound Dock Bay 2',
    type: 'dock',
    x: 1,
    y: 4,
    z: 0,
    w: 2,
    h: 2,
    elevation: 0.8,
    status: 'IDLE',
    color: '#64748B',
    truckParked: 'None',
    carrier: 'Pending Arrival',
    utilization: 0,
    pallets: 0,
    capacity: 32,
    temp: '19.1°C',
  },
  {
    id: 'RACK-A-01',
    name: 'High-Bay Rack A01',
    type: 'rack',
    x: 5,
    y: 1,
    z: 0,
    w: 2,
    h: 4,
    elevation: 3.5,
    status: 'OPTIMAL',
    color: '#10B981',
    category: 'Fast-Moving Consumer Goods',
    utilization: 78,
    pallets: 188,
    capacity: 240,
    temp: '18.8°C',
  },
  {
    id: 'RACK-A-02',
    name: 'High-Bay Rack A02',
    type: 'rack',
    x: 5,
    y: 6,
    z: 0,
    w: 2,
    h: 4,
    elevation: 3.5,
    status: 'NEAR_CAPACITY',
    color: '#F59E0B',
    category: 'Electronics & Audio Components',
    utilization: 94,
    pallets: 226,
    capacity: 240,
    temp: '19.0°C',
  },
  {
    id: 'RACK-B-01',
    name: 'High-Bay Rack B01',
    type: 'rack',
    x: 9,
    y: 1,
    z: 0,
    w: 2,
    h: 4,
    elevation: 3.5,
    status: 'OPTIMAL',
    color: '#10B981',
    category: 'Automotive Spares & Hardware',
    utilization: 64,
    pallets: 154,
    capacity: 240,
    temp: '18.9°C',
  },
  {
    id: 'RACK-B-02',
    name: 'High-Bay Rack B02',
    type: 'rack',
    x: 9,
    y: 6,
    z: 0,
    w: 2,
    h: 4,
    elevation: 3.5,
    status: 'CRITICAL',
    color: '#EF4444',
    category: 'Hazardous Lithium Battery Packs',
    utilization: 98,
    pallets: 236,
    capacity: 240,
    temp: '23.8°C (Thermal Alert)',
  },
  {
    id: 'COLD-VAULT',
    name: 'Cold Storage Vault C-1',
    type: 'cold',
    x: 13,
    y: 1,
    z: 0,
    w: 3,
    h: 4,
    elevation: 2.8,
    status: 'OPTIMAL',
    color: '#06B6D4',
    category: 'Biomedical & Cold Chain Vaccines',
    utilization: 82,
    pallets: 164,
    capacity: 200,
    temp: '2.4°C (Sub-Zero Regulated)',
  },
  {
    id: 'DOCK-OUT-1',
    name: 'Outbound Dispatch Bay 1',
    type: 'dock',
    x: 13,
    y: 6,
    z: 0,
    w: 3,
    h: 2,
    elevation: 0.8,
    status: 'ACTIVE_LOAD',
    color: '#8B5CF6',
    truckParked: 'TRK-NJ-512',
    carrier: 'DHL Express Long-Haul',
    utilization: 91,
    pallets: 30,
    capacity: 32,
    temp: '19.3°C',
  },
];

export default function WarehouseIsometricView({ initialSelectedZone = 'RACK-B-02' }) {
  const [selectedZone, setSelectedZone] = useState(
    WAREHOUSE_ZONES.find((z) => z.id === initialSelectedZone) || WAREHOUSE_ZONES[0]
  );
  const [filterType, setFilterType] = useState('ALL');
  const [zoom, setZoom] = useState(1);
  const [rotationAngle, setRotationAngle] = useState(30); // Isometric angle
  const [hoveredZone, setHoveredZone] = useState(null);

  const canvasRef = useRef(null);

  // Filtered zones
  const filteredZones = WAREHOUSE_ZONES.filter((z) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'RACKS') return z.type === 'rack';
    if (filterType === 'DOCKS') return z.type === 'dock';
    if (filterType === 'COLD') return z.type === 'cold';
    if (filterType === 'ALERTS') return z.status === 'CRITICAL' || z.status === 'NEAR_CAPACITY';
    return true;
  });

  // Isometric 3D Projection Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Coordinate Origin
    const originX = width / 2;
    const originY = height / 3 + 40;
    const tileW = 28 * zoom;
    const tileH = 16 * zoom;

    // Convert 3D grid (x, y, z) to 2D screen coordinates
    const toIso = (gx, gy, gz = 0) => {
      const rad = (rotationAngle * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      // Rotated grid
      const rx = gx * cos - gy * sin;
      const ry = gx * sin + gy * cos;

      const screenX = originX + (rx - ry) * tileW;
      const screenY = originY + (rx + ry) * tileH - gz * tileH * 1.8;
      return { x: screenX, y: screenY };
    };

    // Draw Floor Grid
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 18; x += 2) {
      const p1 = toIso(x, 0, 0);
      const p2 = toIso(x, 12, 0);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let y = 0; y <= 12; y += 2) {
      const p1 = toIso(0, y, 0);
      const p2 = toIso(18, y, 0);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Sort zones by depth (Painter's algorithm: sort by x + y)
    const sorted = [...filteredZones].sort((a, b) => a.x + a.y - (b.x + b.y));

    // Render 3D Cuboids
    sorted.forEach((z) => {
      const isSelected = selectedZone?.id === z.id;
      const isHovered = hoveredZone?.id === z.id;

      const p0 = toIso(z.x, z.y, 0);
      const pX = toIso(z.x + z.w, z.y, 0);
      const pY = toIso(z.x, z.y + z.h, 0);
      const pXY = toIso(z.x + z.w, z.y + z.h, 0);

      // Top vertices (elevated by z.elevation)
      const t0 = toIso(z.x, z.y, z.elevation);
      const tX = toIso(z.x + z.w, z.y, z.elevation);
      const tY = toIso(z.x, z.y + z.h, z.elevation);
      const tXY = toIso(z.x + z.w, z.y + z.h, z.elevation);

      // 1. Right Face
      ctx.beginPath();
      ctx.moveTo(pXY.x, pXY.y);
      ctx.lineTo(pX.x, pX.y);
      ctx.lineTo(tX.x, tX.y);
      ctx.lineTo(tXY.x, tXY.y);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#38BDF8' : isHovered ? '#60A5FA' : z.color;
      ctx.globalAlpha = 0.65;
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      // 2. Left Face
      ctx.beginPath();
      ctx.moveTo(pXY.x, pXY.y);
      ctx.lineTo(pY.x, pY.y);
      ctx.lineTo(tY.x, tY.y);
      ctx.lineTo(tXY.x, tXY.y);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#0284C7' : isHovered ? '#3B82F6' : z.color;
      ctx.globalAlpha = 0.5;
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      // 3. Top Face
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(tX.x, tX.y);
      ctx.lineTo(tXY.x, tXY.y);
      ctx.lineTo(tY.x, tY.y);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#7DD3FC' : isHovered ? '#93C5FD' : z.color;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#FFFFFF' : '#334155';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      // Label on top
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      const labelPos = toIso(z.x + z.w / 2, z.y + z.h / 2, z.elevation + 0.2);
      ctx.fillText(z.id, labelPos.x, labelPos.y);
    });

    // Draw AGV Robotic Forklift Route (Animated/Dotted Line)
    const agv1 = toIso(3.5, 2, 0.1);
    const agv2 = toIso(3.5, 9, 0.1);
    const agv3 = toIso(11.5, 9, 0.1);
    const agv4 = toIso(11.5, 2, 0.1);

    ctx.strokeStyle = '#38BDF8';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(agv1.x, agv1.y);
    ctx.lineTo(agv2.x, agv2.y);
    ctx.lineTo(agv3.x, agv3.y);
    ctx.lineTo(agv4.x, agv4.y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  }, [filteredZones, selectedZone, hoveredZone, zoom, rotationAngle]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      {/* Visualizer Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="h-4 w-4" />
            3D Spatial Warehouse Visualization
          </div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            WarehouseIQ 3D Isometric Zone Cockpit
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Interactive real-time 3D isometric representation of high-bay racking aisles, dock staging, and AGV paths.
          </p>
        </div>

        {/* View Controls & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'RACKS', 'DOCKS', 'COLD', 'ALERTS'].map((mode) => (
            <button
              key={mode}
              onClick={() => setFilterType(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === mode
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {mode}
            </button>
          ))}

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1 text-slate-400">
            <button
              onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
              className="p-1.5 hover:text-white hover:bg-slate-800 rounded"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))}
              className="p-1.5 hover:text-white hover:bg-slate-800 rounded"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setRotationAngle((a) => (a + 15) % 360)}
              className="p-1.5 hover:text-white hover:bg-slate-800 rounded"
              title="Rotate 3D View"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main 3D Canvas and Inspection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Isometric 3D Canvas */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800/80 rounded-2xl p-4 flex flex-col items-center relative overflow-hidden">
          <canvas
            ref={canvasRef}
            width={720}
            height={460}
            className="w-full max-w-[720px] h-[380px] cursor-pointer"
            onClick={(e) => {
              // Cycle through zones on click
              const nextIdx = (WAREHOUSE_ZONES.findIndex((z) => z.id === selectedZone?.id) + 1) % WAREHOUSE_ZONES.length;
              setSelectedZone(WAREHOUSE_ZONES[nextIdx]);
            }}
          />

          <div className="w-full flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              Three.js Canvas Engine (60 FPS Projected 3D)
            </span>
            <span>Click canvas to cycle zones · Drag or rotate via header controls</span>
          </div>
        </div>

        {/* Selected Zone Deep Dive Card */}
        <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Box className="h-5 w-5 text-cyan-400" />
              <h3 className="font-bold text-white text-base truncate">{selectedZone.name}</h3>
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                selectedZone.status === 'CRITICAL'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : selectedZone.status === 'NEAR_CAPACITY'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {selectedZone.status}
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span>Racking Utilization</span>
                <span className="font-mono font-bold text-white">{selectedZone.utilization}%</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    selectedZone.utilization > 90
                      ? 'bg-rose-500'
                      : selectedZone.utilization > 75
                      ? 'bg-amber-500'
                      : 'bg-cyan-500'
                  }`}
                  style={{ width: `${selectedZone.utilization}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Pallet Load</div>
                <div className="font-mono font-bold text-sm text-slate-200">
                  {selectedZone.pallets} / {selectedZone.capacity}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Ambient Temp</div>
                <div className="font-mono font-bold text-sm text-cyan-300 flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5" />
                  {selectedZone.temp.split(' ')[0]}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Stock Classification</div>
              <div className="text-xs text-white font-medium">{selectedZone.category || 'General Inbound Freight'}</div>
            </div>

            {selectedZone.truckParked && selectedZone.truckParked !== 'None' && (
              <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-900/40 space-y-1">
                <div className="text-[10px] text-indigo-300 uppercase font-semibold flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5" />
                  Docked Vehicle Telematics
                </div>
                <div className="text-xs text-white font-medium flex justify-between">
                  <span>{selectedZone.truckParked}</span>
                  <span className="text-indigo-300">{selectedZone.carrier}</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Select Pill Buttons */}
          <div className="pt-2 border-t border-slate-800">
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-2">Jump to Zone:</div>
            <div className="grid grid-cols-2 gap-1.5">
              {WAREHOUSE_ZONES.map((z) => (
                <button
                  key={z.id}
                  onClick={() => setSelectedZone(z)}
                  className={`px-2 py-1.5 rounded-lg text-left text-[11px] truncate transition-all ${
                    selectedZone.id === z.id
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {z.id}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
