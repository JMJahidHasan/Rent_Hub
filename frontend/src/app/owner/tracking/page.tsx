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
import { getCategoryDefaultScenario } from "@/features/tracking/simulation/demoRoutes";
import apiClient from "@/lib/axios";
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
  const targetCategory = searchParams.get("category");
  const targetTitle = searchParams.get("title");

  const providerRef = useRef<SimulationTrackingProvider | null>(null);
  if (!providerRef.current) {
    providerRef.current = SimulationTrackingProvider.getInstance();
  }
  const provider = providerRef.current;

  // Fleet state
  const [fleet, setFleet] = useState<TrackingSessionItem[]>(() => provider.getAllSessions());
  const [selectedId, setSelectedId] = useState<string>(() => fleet[0]?.id || "session-fashion-lehenga");
  const [rentedItems, setRentedItems] = useState<TrackingSessionItem[]>([]);
  const [showDemoFleet, setShowDemoFleet] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"live" | "history" | "geofence">("live");
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<0.5 | 1 | 2 | 5 | 10>(1);
  const [movementMode, setMovementMode] = useState<"realistic" | "fast_demo">("realistic");
  const [customTrailScrub, setCustomTrailScrub] = useState<LatLng[] | undefined>(undefined);

  // Active selected session
  const activeSession = fleet.find((s) => s.id === selectedId) || fleet[0];
  const isRunning = provider.isRunning(activeSession.id);

  // Load owner's actual rented items from bookings API
  useEffect(() => {
    async function loadOwnerRentedBookings() {
      try {
        const res = await apiClient.get("/bookings", {
          params: { owner_id: user?.id, limit: 100 },
        });
        const list = Array.isArray(res.data) ? res.data : [];
        const approved = list.filter((b: any) =>
          ["approved", "active", "accepted"].includes(b.status?.toLowerCase())
        );

        if (approved.length > 0) {
          const mappedSessions: TrackingSessionItem[] = approved.map((b: any) => {
            const p = b.product;
            const title = (p?.title || "").toLowerCase();
            const isFashion =
              title.includes("lehenga") ||
              title.includes("saree") ||
              title.includes("dress") ||
              title.includes("bridal") ||
              title.includes("fashion") ||
              title.includes("apparel") ||
              title.includes("tuxedo") ||
              title.includes("suit") ||
              title.includes("cloth");
            const isBike =
              title.includes("cbr") ||
              title.includes("cb150") ||
              title.includes("bike") ||
              title.includes("motorcycle") ||
              title.includes("racer") ||
              title.includes("streetster") ||
              title.includes("yamaha") ||
              title.includes("scooter");
            const isCamera =
              title.includes("camera") ||
              title.includes("sony") ||
              title.includes("canon") ||
              title.includes("lens") ||
              title.includes("drone") ||
              title.includes("cinema");
            const isElectronics =
              title.includes("macbook") ||
              title.includes("laptop") ||
              title.includes("ipad") ||
              title.includes("playstation") ||
              title.includes("ps5") ||
              title.includes("quest");

            const cat = isFashion
              ? "fashion"
              : isBike
              ? "motorcycles"
              : isCamera
              ? "cameras"
              : isElectronics
              ? "electronics"
              : "vehicles";

            const defaultScenario = getCategoryDefaultScenario(cat);
            const template =
              provider.getAllSessions().find((s) => s.category === cat) ||
              provider.getAllSessions()[0];

            const sessionItem: TrackingSessionItem = {
              ...template,
              id: `booking-${b.id}`,
              booking_id: b.id,
              product_id: p?.id || b.product_id,
              product_title: p?.title || template.product_title,
              product_image: p?.image_url || template.product_image,
              category: cat,
              renter_name: b.renter ? `${b.renter.first_name} ${b.renter.last_name}` : template.renter_name,
              rental_period: b.start_date && b.end_date ? `${b.start_date} – ${b.end_date}` : template.rental_period,
              scenario_id: defaultScenario,
            };

            provider.registerSession(sessionItem);
            return sessionItem;
          });

          setRentedItems(mappedSessions);
          setFleet(mappedSessions);

          // Select matching booking or first rented item
          if (targetBookingId) {
            const match = mappedSessions.find(
              (s) => s.booking_id === targetBookingId || s.id === `booking-${targetBookingId}`
            );
            if (match) setSelectedId(match.id);
            else setSelectedId(mappedSessions[0].id);
          } else {
            setSelectedId(mappedSessions[0].id);
          }
        } else {
          // If no active bookings in DB, show the category demo fleet
          const allDemos = provider.getAllSessions();
          setFleet(allDemos);
          if (targetBookingId) {
            const match = allDemos.find((s) => s.booking_id === targetBookingId || s.id === targetBookingId);
            if (match) setSelectedId(match.id);
            else setSelectedId(allDemos[0].id);
          } else {
            setSelectedId(allDemos[0].id);
          }
        }
      } catch (err) {
        console.warn("Could not fetch owner bookings, falling back to demo fleet:", err);
      }
    }

    loadOwnerRentedBookings();
  }, [user?.id, targetBookingId]);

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

  // Handle URL query target & dynamic category matching
  useEffect(() => {
    if (!targetBookingId && !targetCategory && !targetTitle) return;

    // 1. Direct match by booking_id or id in current fleet
    const match = fleet.find((s) => s.booking_id === targetBookingId || s.id === targetBookingId);
    if (match) {
      setSelectedId(match.id);
      return;
    }

    // 2. Check if this is a fashion booking (via param or title keywords)
    const isFashion =
      targetCategory === "fashion" ||
      (targetTitle &&
        (targetTitle.toLowerCase().includes("lehenga") ||
          targetTitle.toLowerCase().includes("saree") ||
          targetTitle.toLowerCase().includes("dress") ||
          targetTitle.toLowerCase().includes("bridal") ||
          targetTitle.toLowerCase().includes("fashion") ||
          targetTitle.toLowerCase().includes("apparel")));

    if (isFashion) {
      const fashionSession = fleet.find((s) => s.category === "fashion") || fleet[3];
      if (fashionSession) {
        if (targetBookingId) fashionSession.booking_id = targetBookingId;
        if (targetTitle) fashionSession.product_title = targetTitle;
        setSelectedId(fashionSession.id);
        return;
      }
    }

    // 3. Try fetching the real booking from API to dynamically link it
    if (targetBookingId) {
      apiClient
        .get(`/bookings/${targetBookingId}`)
        .then((res) => {
          const b = res.data;
          if (!b) return;
          const p = b.product;
          const pTitle = (p?.title || "").toLowerCase();
          const pIsFashion =
            pTitle.includes("lehenga") ||
            pTitle.includes("saree") ||
            pTitle.includes("dress") ||
            pTitle.includes("bridal") ||
            pTitle.includes("fashion") ||
            pTitle.includes("apparel");

          const matchingSession = fleet.find((s) =>
            pIsFashion ? s.category === "fashion" : s.category === "vehicles"
          );

          if (matchingSession) {
            matchingSession.booking_id = targetBookingId;
            if (p?.title) matchingSession.product_title = p.title;
            if (p?.image_url) matchingSession.product_image = p.image_url;
            if (b.renter) matchingSession.renter_name = `${b.renter.first_name} ${b.renter.last_name}`;
            if (b.start_date && b.end_date) matchingSession.rental_period = `${b.start_date} – ${b.end_date}`;
            setSelectedId(matchingSession.id);
          }
        })
        .catch(() => {
          // Fallback gracefully
        });
    }
  }, [targetBookingId, targetCategory, targetTitle, fleet]);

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

        {/* ── Fleet Item Switcher Pill Bar (Only shows items currently in rent) ── */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full scrollbar-thin">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1.5">
            {rentedItems.length > 0 && !showDemoFleet ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Rented Items ({rentedItems.length}):
              </>
            ) : (
              <>
                <Sparkles size={12} className="text-violet-500" />
                Category Demos ({fleet.length}):
              </>
            )}
          </span>

          {fleet.map((item) => {
            const isSelected = item.id === selectedId;
            const categoryEmoji =
              item.category === "fashion"
                ? "👗"
                : item.category === "motorcycles"
                ? "🏍️"
                : item.category === "cameras"
                ? "📸"
                : item.category === "electronics"
                ? "💻"
                : "🚗";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCustomTrailScrub(undefined);
                  setSelectedId(item.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 flex items-center gap-2 border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-200"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span className="text-sm">{categoryEmoji}</span>
                <span className="max-w-[170px] truncate">{item.product_title}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase ${
                    isSelected ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {item.category === "fashion" ? "Fashion" : item.category === "motorcycles" ? "Bike" : item.category === "cameras" ? "Camera" : item.category === "electronics" ? "Tech" : "Vehicle"}
                </span>
              </button>
            );
          })}

          {/* Toggle between owner's rented items and explore category demos */}
          {rentedItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (showDemoFleet) {
                  setFleet(rentedItems);
                  setSelectedId(rentedItems[0].id);
                  setShowDemoFleet(false);
                } else {
                  const allDemos = provider.getAllSessions();
                  setFleet(allDemos);
                  setShowDemoFleet(true);
                }
              }}
              className="ml-auto px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles size={13} />
              {showDemoFleet ? "Show Rented Items Only" : "Explore Category Demos"}
            </button>
          )}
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
