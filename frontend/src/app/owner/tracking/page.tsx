"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { useAuthStore } from "@/features/auth/authStore";
import {
  MapPin,
  Calendar,
  Radio,
  Info,
  Clock,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";

import { SimulationTrackingProvider } from "@/features/tracking/providers/SimulationTrackingProvider";
import { TrackingSessionItem, LatLng } from "@/features/tracking/types/tracking";
import TrackingSummary from "@/features/tracking/components/TrackingSummary";
import TrackingMap from "@/features/tracking/components/TrackingMap";
import TrackingItemDetails from "@/features/tracking/components/TrackingItemDetails";
import MovementTimeline from "@/features/tracking/components/MovementTimeline";
import SimulationControls from "@/features/tracking/components/SimulationControls";
import HistoryModal from "@/features/tracking/components/HistoryModal";

function OwnerGpsTrackingContent() {
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const targetBookingId = searchParams.get("booking_id");

  const providerRef = useRef<SimulationTrackingProvider | null>(null);
  if (!providerRef.current) {
    providerRef.current = SimulationTrackingProvider.getInstance();
  }
  const provider = providerRef.current;

  // Fleet state
  const [fleet, setFleet] = useState<TrackingSessionItem[]>(() => provider.getAllSessions());
  const [selectedId, setSelectedId] = useState<string>(() => fleet[0]?.id || "session-bmw-m5");
  const [viewMode, setViewMode] = useState<"live" | "history" | "geofence">("live");
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<0.5 | 1 | 2 | 5 | 10>(1);
  const [movementMode, setMovementMode] = useState<"realistic" | "fast_demo">("realistic");
  const [customTrailScrub, setCustomTrailScrub] = useState<LatLng[] | undefined>(undefined);

  // Active selected session
  const activeSession = fleet.find((s) => s.id === selectedId) || fleet[0];
  const isRunning = provider.isRunning(activeSession.id);

  // Subscribe to real-time simulation updates
  useEffect(() => {
    const unsubscribe = provider.subscribe((payload) => {
      setFleet((prev) =>
        prev.map((item) => {
          if (item.id !== payload.session_id) return item;
          return {
            ...item,
            current_lat: payload.latitude,
            current_lng: payload.longitude,
            current_location_name: payload.location_label,
            speed_kmh: payload.speed_kmh,
            heading_deg: payload.heading,
            distance_travelled_km: payload.distance_travelled_km,
            movement_status: payload.movement_status,
            stationary_duration_seconds: payload.stationary_duration_seconds,
            last_updated: payload.last_updated,
            signal_status: payload.signal_status,
            battery_pct: payload.battery_pct ?? item.battery_pct,
          };
        })
      );
    });

    return () => {
      unsubscribe();
    };
  }, [provider]);

  // Handle URL query target
  useEffect(() => {
    if (targetBookingId) {
      const match = fleet.find((s) => s.booking_id === targetBookingId || s.id === targetBookingId);
      if (match) setSelectedId(match.id);
    }
  }, [targetBookingId, fleet]);

  // Control handlers
  const handleTogglePlay = () => {
    if (isRunning) {
      provider.pauseSession(activeSession.id);
    } else {
      provider.resumeSession(activeSession.id);
    }
  };

  const handleStep = () => {
    provider.stepSession(activeSession.id);
  };

  const handleReset = () => {
    setCustomTrailScrub(undefined);
    provider.resetSession(activeSession.id);
  };

  const handleSetSpeed = (spd: 0.5 | 1 | 2 | 5 | 10) => {
    setSpeedMultiplier(spd);
    provider.setSpeedMultiplier(activeSession.id, spd);
  };

  const handleSetMovementMode = (mode: "realistic" | "fast_demo") => {
    setMovementMode(mode);
    provider.setMovementMode(activeSession.id, mode);
  };

  const handleSetScenario = (scenarioId: string) => {
    setCustomTrailScrub(undefined);
    provider.setScenario(activeSession.id, scenarioId);
  };

  const handleScrubHistory = (index: number) => {
    if (index >= 0 && index < activeSession.travelled_path.length) {
      const slice = activeSession.travelled_path.slice(0, index + 1);
      setCustomTrailScrub(slice);
    }
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 lg:p-8 font-sans text-slate-800 space-y-6 max-w-[1600px] mx-auto pb-24">
        {/* ── Top Header Section (Matching reference design) ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg shadow-violet-200 shrink-0">
              <MapPin size={26} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  GPS Tracking
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Know where your rented items are right now
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Simulation Mode Badge */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Simulation Mode</span>
              <Info size={13} className="text-emerald-600 cursor-pointer" />
            </div>

            {/* Date Filter Pill */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold shadow-xs">
              <Calendar size={13} className="text-slate-400" />
              <span>Sep 25 - Oct 2, 2026</span>
            </div>
          </div>
        </div>

        {/* ── Top Summary Metric Cards (4 Cards) ── */}
        <TrackingSummary session={activeSession} />

        {/* ── Main 2-Column Grid: Map + Right Panel ── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column (8 cols): Interactive Map, Timeline, and Controls */}
          <div className="xl:col-span-8 space-y-6">
            {/* Leaflet Dhaka Map */}
            <TrackingMap
              session={activeSession}
              viewMode={viewMode}
              onViewModeChange={(mode) => setViewMode(mode)}
              onOpenHistory={() => setIsHistoryOpen(true)}
              customTrail={customTrailScrub}
            />

            {/* Movement Timeline */}
            <MovementTimeline
              checkpoints={activeSession.timeline}
              category={activeSession.category}
              isMoving={activeSession.movement_status === "MOVING"}
              onSelectLocation={(lat, lng) => {
                // Focus location handled automatically
              }}
            />

            {/* Simulation Controls & Fleet Selector */}
            <SimulationControls
              activeSession={activeSession}
              allSessions={fleet}
              isRunning={isRunning}
              speedMultiplier={speedMultiplier}
              movementMode={movementMode}
              onSelectSession={(id) => {
                setCustomTrailScrub(undefined);
                setSelectedId(id);
              }}
              onTogglePlay={handleTogglePlay}
              onStep={handleStep}
              onReset={handleReset}
              onSetSpeed={handleSetSpeed}
              onSetScenario={handleSetScenario}
              onSetMovementMode={handleSetMovementMode}
            />
          </div>

          {/* Right Column (4 cols): Item Details, Rental Info & Telemetry */}
          <div className="xl:col-span-4 space-y-6">
            <TrackingItemDetails
              session={activeSession}
              isRunning={isRunning}
              onTogglePlay={handleTogglePlay}
              onReset={handleReset}
              onViewHistory={() => setIsHistoryOpen(true)}
            />
          </div>
        </div>

        {/* ── History & Route Playback Modal ── */}
        <HistoryModal
          isOpen={isHistoryOpen}
          onClose={() => {
            setIsHistoryOpen(false);
            setCustomTrailScrub(undefined);
          }}
          session={activeSession}
          onScrubHistory={handleScrubHistory}
        />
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
            Loading GPS Asset Tracking System...
          </div>
        </AppShell>
      }
    >
      <OwnerGpsTrackingContent />
    </Suspense>
  );
}
