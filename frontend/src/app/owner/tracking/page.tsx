"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { useAuthStore } from "@/features/auth/authStore";
import apiClient from "@/lib/axios";
import {
  Satellite,
  Radio,
  MapPin,
  Zap,
  Battery,
  Signal,
  AlertTriangle,
  Play,
  Pause,
  RefreshCw,
  Clock,
  Package,
  Navigation,
  ShieldAlert,
  CheckCircle2,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface TrackedSession {
  booking_id: string;
  product_title: string;
  tracker_id: string;
  status: string;
  current_lat: number | null;
  current_lng: number | null;
  current_speed_kmh: number | null;
  battery_pct: number | null;
  signal_strength: number | null;
  geofence_active: boolean;
  geofence_radius_km: number;
  home_lat: number | null;
  home_lng: number | null;
  started_at: string;
  renter_name?: string;
}

interface TelemetryPoint {
  lat: number;
  lng: number;
  timestamp: string;
  speed_kmh: number;
}

interface GpsAlert {
  id: string;
  type: "geofence_breach" | "speed_alert" | "low_battery" | "signal_lost";
  message: string;
  timestamp: string;
  booking_id: string;
}

// ─── Bangladesh bounding box for canvas mapping ───────────────────────────────
const BD_BOUNDS = { minLat: 20.5, maxLat: 26.7, minLng: 88.0, maxLng: 92.7 };

function latLngToCanvas(
  lat: number,
  lng: number,
  width: number,
  height: number
): [number, number] {
  const x =
    ((lng - BD_BOUNDS.minLng) / (BD_BOUNDS.maxLng - BD_BOUNDS.minLng)) * width;
  const y =
    height -
    ((lat - BD_BOUNDS.minLat) / (BD_BOUNDS.maxLat - BD_BOUNDS.minLat)) * height;
  return [x, y];
}

// ─── Map Canvas ──────────────────────────────────────────────────────────────

function GpsMapCanvas({
  sessions,
  trails,
  selectedId,
  onSelect,
}: {
  sessions: TrackedSession[];
  trails: Record<string, TelemetryPoint[]>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Background — Bangladesh map silhouette (simplified gradient)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#e8f4f8");
    bg.addColorStop(1, "#d4e9f7");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = "rgba(100,160,200,0.15)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo((W / 10) * i, 0);
      ctx.lineTo((W / 10) * i, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (H / 10) * i);
      ctx.lineTo(W, (H / 10) * i);
      ctx.stroke();
    }

    // City labels
    const cities: [string, number, number][] = [
      ["Dhaka", 23.81, 90.41],
      ["Chittagong", 22.33, 91.84],
      ["Sylhet", 24.9, 91.87],
      ["Khulna", 22.84, 89.56],
      ["Rajshahi", 24.37, 88.59],
      ["Barisal", 22.70, 90.37],
    ];
    cities.forEach(([name, lat, lng]) => {
      const [cx, cy] = latLngToCanvas(lat, lng, W, H);
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(100,130,180,0.5)";
      ctx.fill();
      ctx.fillStyle = "rgba(60,80,120,0.7)";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(name, cx + 6, cy + 4);
    });

    // Draw each session
    sessions.forEach((session) => {
      if (!session.current_lat || !session.current_lng) return;
      const isSelected = session.booking_id === selectedId;
      const color = isSelected ? "#7c3aed" : "#6366f1";

      // Trail
      const trail = trails[session.booking_id] || [];
      if (trail.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = isSelected
          ? "rgba(124,58,237,0.6)"
          : "rgba(99,102,241,0.3)";
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.setLineDash([]);
        trail.forEach((pt, i) => {
          const [tx, ty] = latLngToCanvas(pt.lat, pt.lng, W, H);
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        });
        ctx.stroke();
      }

      // Geofence circle
      if (session.geofence_active && session.home_lat && session.home_lng) {
        const [hx, hy] = latLngToCanvas(session.home_lat, session.home_lng, W, H);
        // Convert km to canvas pixels approximately
        const radiusPx =
          (session.geofence_radius_km / (BD_BOUNDS.maxLng - BD_BOUNDS.minLng)) *
          W *
          0.9;
        ctx.beginPath();
        ctx.arc(hx, hy, radiusPx, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected
          ? "rgba(239,68,68,0.5)"
          : "rgba(239,68,68,0.2)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isSelected
          ? "rgba(239,68,68,0.06)"
          : "rgba(239,68,68,0.03)";
        ctx.fill();
      }

      // Current position marker
      const [px, py] = latLngToCanvas(
        session.current_lat,
        session.current_lng,
        W,
        H
      );

      // Pulse ring
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(px, py, 18, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(124,58,237,0.12)";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(px, py, isSelected ? 9 : 7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = isSelected ? "#4c1d95" : "#312e81";
      ctx.font = `bold ${isSelected ? 11 : 10}px sans-serif`;
      const label =
        session.product_title.length > 16
          ? session.product_title.slice(0, 15) + "…"
          : session.product_title;
      ctx.fillText(label, px + 11, py - 2);
      ctx.fillStyle = "#6b7280";
      ctx.font = "9px sans-serif";
      ctx.fillText(
        `${(session.current_speed_kmh ?? 0).toFixed(1)} km/h`,
        px + 11,
        py + 10
      );
    });
  }, [sessions, trails, selectedId]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);

    for (const session of sessions) {
      if (!session.current_lat || !session.current_lng) continue;
      const [px, py] = latLngToCanvas(
        session.current_lat,
        session.current_lng,
        canvas.width,
        canvas.height
      );
      if (Math.hypot(mx - px, my - py) < 14) {
        onSelect(session.booking_id);
        return;
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={500}
      onClick={handleClick}
      className="w-full h-full rounded-2xl cursor-crosshair"
      style={{ background: "#e8f4f8" }}
    />
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

function OwnerGpsTrackingContent() {
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const targetBookingId = searchParams.get("booking_id");

  const [sessions, setSessions] = useState<TrackedSession[]>([]);
  const [trails, setTrails] = useState<Record<string, TelemetryPoint[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(targetBookingId);
  const [alerts, setAlerts] = useState<GpsAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState<Record<string, boolean>>({});
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const wsRef = useRef<WebSocket | null>(null);

  // ── Fetch active sessions ─────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    try {
      const res = await apiClient.get("/gps/owner/active");
      const raw = res.data;
      const rawList: any[] = Array.isArray(raw) ? raw : (raw?.items || []);
      const data: TrackedSession[] = rawList.map((item: any) => ({
        booking_id: item.booking_id || item.id,
        product_title: item.product_title || "Rental Item",
        tracker_id: item.tracker_id || `TRK-${(item.booking_id || item.id || "").slice(0, 8)}`,
        status: item.status || "active",
        current_lat: item.current_lat ?? item.origin_lat,
        current_lng: item.current_lng ?? item.origin_lng,
        current_speed_kmh: item.speed_kmh ?? item.current_speed_kmh ?? 0,
        battery_pct: item.battery_pct ?? 95,
        signal_strength: typeof item.signal_strength === "number" ? item.signal_strength : 4,
        geofence_active: !item.is_outside_geofence,
        geofence_radius_km: item.geofence_radius_km || 10,
        home_lat: item.origin_lat ?? item.home_lat ?? 23.8103,
        home_lng: item.origin_lng ?? item.home_lng ?? 90.4125,
        started_at: item.started_at || new Date().toISOString(),
        renter_name: item.renter_name || "Customer",
      }));
      setSessions(data);
      setLastRefresh(new Date());

      if (data.length > 0) {
        if (targetBookingId && data.some((d) => d.booking_id === targetBookingId)) {
          setSelectedId(targetBookingId);
        } else if (!selectedId) {
          setSelectedId(data[0].booking_id);
        }
      }
    } catch {
      // silent — may 404 if no active sessions
    } finally {
      setLoading(false);
    }
  }, [selectedId, targetBookingId]);

  // ── Fetch trail for selected session ──────────────────────────────────────
  const fetchTrail = useCallback(async (bookingId: string) => {
    try {
      const res = await apiClient.get(`/gps/bookings/${bookingId}`);
      const rawTelemetry = res.data?.telemetry || res.data?.logs || [];
      const telemetry: TelemetryPoint[] = rawTelemetry.map((p: any) => ({
        lat: p.lat ?? p.latitude ?? 23.81,
        lng: p.lng ?? p.longitude ?? 90.41,
        speed_kmh: p.speed_kmh ?? 0,
        timestamp: p.recorded_at ?? p.timestamp ?? new Date().toISOString(),
      }));
      setTrails((prev) => ({ ...prev, [bookingId]: telemetry.slice(-50) }));
    } catch {
      // silent
    }
  }, []);

  // ── WebSocket ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const wsUrl = apiBase.replace(/^http/, "ws") + `/api/v1/ws?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === "GPS_LOCATION_UPDATE") {
          const { booking_id, lat, lng, speed_kmh, battery_pct, signal_strength } = msg.data;
          setSessions((prev) =>
            prev.map((s) =>
              s.booking_id === booking_id
                ? { ...s, current_lat: lat, current_lng: lng, current_speed_kmh: speed_kmh, battery_pct, signal_strength }
                : s
            )
          );
          setTrails((prev) => {
            const existing = prev[booking_id] || [];
            return {
              ...prev,
              [booking_id]: [
                ...existing.slice(-49),
                { lat, lng, speed_kmh, timestamp: new Date().toISOString() },
              ],
            };
          });
        }

        if (msg.type === "GPS_ALERT") {
          const alert: GpsAlert = {
            id: `${Date.now()}`,
            type: msg.data.alert_type,
            message: msg.data.message,
            timestamp: new Date().toISOString(),
            booking_id: msg.data.booking_id,
          };
          setAlerts((prev) => [alert, ...prev.slice(0, 9)]);
        }
      } catch {
        // malformed message — ignore
      }
    };

    return () => {
      ws.close();
    };
  }, []);

  // ── Initial load + poll fallback every 5s ─────────────────────────────────
  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 5000);
    return () => clearInterval(interval);
  }, [fetchSessions]);

  useEffect(() => {
    if (selectedId) fetchTrail(selectedId);
  }, [selectedId, fetchTrail]);

  // ── Trigger simulation ────────────────────────────────────────────────────
  const triggerSimulation = async (bookingId: string) => {
    setSimulating((prev) => ({ ...prev, [bookingId]: true }));
    try {
      await apiClient.post(`/gps/bookings/${bookingId}/simulate`, {
        action: "step",
      });
      await fetchSessions();
      await fetchTrail(bookingId);
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setSimulating((prev) => ({ ...prev, [bookingId]: false })), 1500);
    }
  };

  const selectedSession = sessions.find((s) => s.booking_id === selectedId) ?? null;

  const alertIcon = (type: GpsAlert["type"]) => {
    if (type === "geofence_breach") return <ShieldAlert size={12} className="text-rose-500" />;
    if (type === "low_battery") return <Battery size={12} className="text-amber-500" />;
    if (type === "signal_lost") return <Signal size={12} className="text-slate-400" />;
    return <Zap size={12} className="text-orange-500" />;
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 font-sans text-slate-800 space-y-5 pb-16">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600">
                <Satellite size={18} />
              </div>
              <div>
                <h1 className="text-xl font-black text-slate-900 tracking-tight">Live GPS Tracking</h1>
                <p className="text-xs text-slate-500 font-medium">
                  Real-time fleet view · Simulated Bangladesh routes
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock size={12} />
            <span>Last refresh: {lastRefresh.toLocaleTimeString()}</span>
            <button
              onClick={fetchSessions}
              className="ml-1 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={13} className="text-slate-500" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <div className="w-10 h-10 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
              <span className="text-sm font-medium">Loading GPS sessions…</span>
            </div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-400">
            <div className="w-16 h-16 bg-violet-50 rounded-2xl flex items-center justify-center">
              <Satellite size={28} className="text-violet-300" />
            </div>
            <div className="text-center">
              <p className="font-bold text-slate-600">No active GPS tracking sessions</p>
              <p className="text-xs mt-1 max-w-xs">
                GPS sessions start automatically when a GPS-enabled booking is approved and the renter completes payment.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">

            {/* ── Map Canvas (3/4 width) ── */}
            <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden" style={{ minHeight: 420 }}>
              <div className="relative w-full h-full" style={{ minHeight: 420 }}>
                <GpsMapCanvas
                  sessions={sessions}
                  trails={trails}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />

                {/* Map Legend */}
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm rounded-xl px-3 py-2 text-[10px] font-semibold text-slate-600 border border-slate-100 shadow-sm space-y-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-violet-600" />
                    <span>Selected asset</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-indigo-500" />
                    <span>Other assets</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-0.5 border-dashed border-t-2 border-rose-400" />
                    <span>Geofence boundary</span>
                  </div>
                </div>

                {/* Asset count badge */}
                <div className="absolute top-3 right-3 bg-violet-600 text-white px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 shadow">
                  <Radio size={11} className="animate-pulse" />
                  {sessions.length} Tracked
                </div>
              </div>
            </div>

            {/* ── Right sidebar ── */}
            <div className="xl:col-span-1 space-y-4">

              {/* Fleet list */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Fleet</h3>
                  <span className="text-[10px] text-slate-400 font-medium">{sessions.length} items</span>
                </div>
                <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
                  {sessions.map((session) => (
                    <button
                      key={session.booking_id}
                      onClick={() => setSelectedId(session.booking_id)}
                      className={`w-full px-4 py-3 text-left flex items-start gap-2.5 transition-colors hover:bg-slate-50 ${selectedId === session.booking_id ? "bg-violet-50" : ""}`}
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${session.status === "active" ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{session.product_title}</p>
                        <p className="text-[10px] text-slate-400">
                          {(session.current_speed_kmh ?? 0).toFixed(1)} km/h
                          {session.battery_pct != null && ` · 🔋${session.battery_pct}%`}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Telemetry HUD for selected session */}
              {selectedSession && (
                <div className="bg-white rounded-2xl border border-violet-100 shadow-xs overflow-hidden">
                  <div className="px-4 py-3 bg-violet-50 border-b border-violet-100">
                    <p className="text-[10px] font-bold text-violet-600 uppercase tracking-wider">Live Telemetry</p>
                    <p className="text-xs font-black text-violet-900 truncate mt-0.5">{selectedSession.product_title}</p>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { icon: <Zap size={12} className="text-amber-500" />, label: "Speed", value: `${(selectedSession.current_speed_kmh ?? 0).toFixed(1)} km/h` },
                        { icon: <Battery size={12} className="text-emerald-500" />, label: "Battery", value: `${selectedSession.battery_pct ?? "—"}%` },
                        { icon: <Signal size={12} className="text-blue-500" />, label: "Signal", value: `${selectedSession.signal_strength ?? "—"}/5` },
                        { icon: <Navigation size={12} className="text-violet-500" />, label: "Geofence", value: `${selectedSession.geofence_radius_km} km` },
                      ].map((item) => (
                        <div key={item.label} className="bg-slate-50 rounded-xl p-2.5">
                          <div className="flex items-center gap-1 mb-0.5">
                            {item.icon}
                            <span className="text-[9px] font-bold text-slate-400 uppercase">{item.label}</span>
                          </div>
                          <p className="text-xs font-black text-slate-800">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    {selectedSession.current_lat && (
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                        <MapPin size={10} />
                        {selectedSession.current_lat.toFixed(4)}°N, {selectedSession.current_lng?.toFixed(4)}°E
                      </div>
                    )}

                    <button
                      onClick={() => triggerSimulation(selectedSession.booking_id)}
                      disabled={!!simulating[selectedSession.booking_id]}
                      className="w-full py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {simulating[selectedSession.booking_id] ? (
                        <><div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Simulating…</>
                      ) : (
                        <><Play size={12} /> Simulate Movement</>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Alerts feed */}
              {alerts.length > 0 && (
                <div className="bg-white rounded-2xl border border-rose-100 shadow-xs overflow-hidden">
                  <div className="px-4 py-3 border-b border-rose-50 flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-rose-500" />
                    <h3 className="text-xs font-bold text-rose-700">Recent Alerts</h3>
                    <span className="ml-auto bg-rose-100 text-rose-600 text-[10px] font-black px-1.5 py-0.5 rounded-full">{alerts.length}</span>
                  </div>
                  <div className="divide-y divide-slate-50 max-h-48 overflow-y-auto">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="px-4 py-2.5 flex items-start gap-2">
                        {alertIcon(alert.type)}
                        <div>
                          <p className="text-[11px] font-semibold text-slate-700">{alert.message}</p>
                          <p className="text-[10px] text-slate-400">{new Date(alert.timestamp).toLocaleTimeString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Info banner ── */}
        <div className="p-4 bg-gradient-to-r from-violet-50 to-indigo-50 rounded-2xl border border-violet-100 flex items-start gap-3 text-xs text-violet-800">
          <Satellite size={16} className="text-violet-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Simulation Mode Active:</span> GPS coordinates are algorithmically generated along real Bangladesh city waypoints (Dhaka, Chittagong, Sylhet, etc.).
            The system is hardware-ready — point a real GPS tracker at{" "}
            <code className="bg-violet-100 px-1 py-0.5 rounded text-[10px] font-mono">
              POST /api/v1/gps/webhook/&#123;tracker_id&#125;
            </code>{" "}
            to switch to live tracking instantly.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function OwnerGpsTrackingPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="p-12 text-center text-slate-500 font-sans min-h-screen bg-[#F8FAFC]">
            <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            Loading live GPS tracking fleet...
          </div>
        </AppShell>
      }
    >
      <OwnerGpsTrackingContent />
    </Suspense>
  );
}
