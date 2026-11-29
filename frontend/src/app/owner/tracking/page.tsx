"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { useAuthStore } from "@/features/auth/authStore";
import apiClient from "@/lib/axios";
import LiveGpsMap, { MapSessionItem, GpsLocationWaypoint } from "@/components/gps/LiveGpsMap";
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
  Tag,
  ShieldCheck,
  FastForward,
  RotateCcw,
  Check,
  Building,
  Camera,
  Shirt,
  CarFront,
  Monitor,
} from "lucide-react";

// ─── Demo Fleet with Realistic Dhaka Street Waypoints ─────────────────────────

const DEMO_SESSIONS: MapSessionItem[] = [
  {
    booking_id: "demo-fashion-lehenga",
    product_title: "Handcrafted Bridal Zardosi Silk Lehenga (Emerald Green & Gold)",
    category: "fashion",
    tracker_id: "TAG-FASH-9042",
    status: "active",
    current_lat: 23.7538,
    current_lng: 90.3762,
    current_address: "White Hall Convention Center, Road 27, Dhanmondi, Dhaka",
    current_speed_kmh: 0,
    battery_pct: 94,
    battery_label: "CR2032 Micro Asset Tag",
    signal_strength: 5,
    geofence_active: true,
    geofence_radius_km: 10,
    home_lat: 23.7512,
    home_lng: 90.3745,
    home_address: "Dhanmondi 27 Hub, Dhaka",
    renter_name: "Shohidul Islam",
    movement_state: "At Wedding Reception Venue",
    security_state: "Inside Safe Zone · Tamper Seal Intact",
    waypoints: [
      {
        lat: 23.7538,
        lng: 90.3762,
        address: "White Hall Convention Center, Road 27, Dhanmondi, Dhaka",
        speed_kmh: 0,
        landmark: "Wedding Hall · Dhanmondi 27",
      },
      {
        lat: 23.7512,
        lng: 90.3745,
        address: "Satmasjid Road near Shimanto Square, Dhanmondi, Dhaka",
        speed_kmh: 12.4,
        landmark: "Satmasjid Main Corridor",
      },
      {
        lat: 23.7485,
        lng: 90.3769,
        address: "Dhanmondi Lake Walkway (near Road 32 bridge), Dhaka",
        speed_kmh: 5.2,
        landmark: "Lake Promenade",
      },
      {
        lat: 23.7441,
        lng: 90.3728,
        address: "Abahani Field VIP Gate, Road 19, Dhanmondi, Dhaka",
        speed_kmh: 0,
        landmark: "Reception Hall Enclosure",
      },
      {
        lat: 23.7496,
        lng: 90.3812,
        address: "Mirpur Road crossing near LabAid Hospital, Dhanmondi, Dhaka",
        speed_kmh: 16.5,
        landmark: "Mirpur Rd Transit Corridor",
      },
      {
        lat: 23.7538,
        lng: 90.3762,
        address: "White Hall Convention Center, Road 27, Dhanmondi, Dhaka",
        speed_kmh: 0,
        landmark: "Safely Returned to Venue Suite",
      },
    ],
  },
  {
    booking_id: "demo-vehicle-premio",
    product_title: "Toyota Premio F Package (2021) — Pearl White",
    category: "vehicles",
    tracker_id: "GPS-VEH-7721",
    status: "active",
    current_lat: 23.8223,
    current_lng: 90.4187,
    current_address: "Airport Road Expressway approaching Banani Flyover, Dhaka",
    current_speed_kmh: 46.5,
    battery_pct: 99,
    battery_label: "12V Onboard Hardwire + Battery",
    signal_strength: 5,
    geofence_active: true,
    geofence_radius_km: 25,
    home_lat: 23.8152,
    home_lng: 90.4101,
    home_address: "Kuril Flyover Terminal, Dhaka",
    renter_name: "Tanvir Hossain",
    movement_state: "Cruising Southward (Expressway)",
    security_state: "Ignition ON · Moving in Corridor",
    waypoints: [
      {
        lat: 23.8223,
        lng: 90.4187,
        address: "Airport Road Expressway approaching Banani Flyover, Dhaka",
        speed_kmh: 46.5,
        landmark: "Airport Road Corridor",
      },
      {
        lat: 23.8152,
        lng: 90.4101,
        address: "Kuril Interchange southbound ramp, Dhaka",
        speed_kmh: 52.0,
        landmark: "Kuril Flyover Ramp",
      },
      {
        lat: 23.7937,
        lng: 90.4048,
        address: "Kemal Ataturk Avenue near Banani 11, Dhaka",
        speed_kmh: 38.5,
        landmark: "Banani Commercial Entry",
      },
      {
        lat: 23.7785,
        lng: 90.4072,
        address: "Mohakhali Flyover corridor heading to Gulshan, Dhaka",
        speed_kmh: 41.2,
        landmark: "Mohakhali Transit",
      },
      {
        lat: 23.7924,
        lng: 90.4168,
        address: "Gulshan 2 Circle heading toward North Avenue, Dhaka",
        speed_kmh: 28.0,
        landmark: "Gulshan 2 Roundabout",
      },
    ],
  },
  {
    booking_id: "demo-camera-sony",
    product_title: "Sony Alpha A7 IV Cinema Camera + 24-70mm G Master",
    category: "cameras",
    tracker_id: "TAG-CAM-3108",
    status: "active",
    current_lat: 23.7937,
    current_lng: 90.4048,
    current_address: "Studio 9, Road 11, Block D, Banani, Dhaka",
    current_speed_kmh: 0,
    battery_pct: 88,
    battery_label: "Pelican Case Cellular Sensor",
    signal_strength: 4,
    geofence_active: true,
    geofence_radius_km: 15,
    home_lat: 23.7937,
    home_lng: 90.4048,
    home_address: "Banani Production House, Dhaka",
    renter_name: "Nusrat Jahan",
    movement_state: "On Production Set (Studio)",
    security_state: "Safe Inside Studio Geofence",
    waypoints: [
      {
        lat: 23.7937,
        lng: 90.4048,
        address: "Studio 9, Road 11, Block D, Banani, Dhaka",
        speed_kmh: 0,
        landmark: "Commercial Video Studio",
      },
      {
        lat: 23.7915,
        lng: 90.4082,
        address: "Road 12 junction near Banani DOHS Gate, Dhaka",
        speed_kmh: 15.0,
        landmark: "Production Van Movement",
      },
      {
        lat: 23.7852,
        lng: 90.4124,
        address: "Gulshan 1 Shooting Floor near Navana Tower, Dhaka",
        speed_kmh: 0,
        landmark: "Indoor Soundstage",
      },
      {
        lat: 23.7774,
        lng: 90.4192,
        address: "Hatirjheel Amphitheater Lake Overlook, Dhaka",
        speed_kmh: 0,
        landmark: "Outdoor Shoot Setup",
      },
    ],
  },
  {
    booking_id: "demo-tech-macbook",
    product_title: "Apple MacBook Pro 16\" M3 Max (36GB RAM, 1TB SSD)",
    category: "electronics",
    tracker_id: "BEAC-TECH-5519",
    status: "active",
    current_lat: 23.7788,
    current_lng: 90.4165,
    current_address: "Silicon Tower, South Avenue, Gulshan 1, Dhaka",
    current_speed_kmh: 0,
    battery_pct: 96,
    battery_label: "Hardware Encrypted Beacon",
    signal_strength: 5,
    geofence_active: true,
    geofence_radius_km: 10,
    home_lat: 23.7788,
    home_lng: 90.4165,
    home_address: "Gulshan Tech Zone, Dhaka",
    renter_name: "Asif Karim",
    movement_state: "Stationary at Office Suite",
    security_state: "Verified Workspace Location",
    waypoints: [
      {
        lat: 23.7788,
        lng: 90.4165,
        address: "Silicon Tower, South Avenue, Gulshan 1, Dhaka",
        speed_kmh: 0,
        landmark: "Tech Co-Working Suite",
      },
      {
        lat: 23.7805,
        lng: 90.4190,
        address: "Police Plaza Concord Corporate Floor, Gulshan 1, Dhaka",
        speed_kmh: 0,
        landmark: "Client Conference Room",
      },
      {
        lat: 23.7842,
        lng: 90.4140,
        address: "Gulshan Avenue Tech Park, Road 134, Dhaka",
        speed_kmh: 0,
        landmark: "Software Lab",
      },
    ],
  },
];

// ─── Main Content Component ───────────────────────────────────────────────────

function OwnerGpsTrackingContent() {
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const targetBookingId = searchParams.get("booking_id");

  // Fleet state initialized with demo sessions
  const [sessions, setSessions] = useState<MapSessionItem[]>(DEMO_SESSIONS);
  const [selectedId, setSelectedId] = useState<string>(
    targetBookingId || DEMO_SESSIONS[0].booking_id
  );
  const [trails, setTrails] = useState<Record<string, { lat: number; lng: number }[]>>({});
  const [waypointIndices, setWaypointIndices] = useState<Record<string, number>>({
    [DEMO_SESSIONS[0].booking_id]: 0,
    [DEMO_SESSIONS[1].booking_id]: 0,
    [DEMO_SESSIONS[2].booking_id]: 0,
    [DEMO_SESSIONS[3].booking_id]: 0,
  });

  // Continuous auto-run movement simulation
  const [isAutoRunning, setIsAutoRunning] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1); // 1x, 2x, 5x
  const [lastPingTime, setLastPingTime] = useState<Date>(new Date());

  // If a booking_id was passed from booking requests page, bind to it or create active session
  useEffect(() => {
    if (targetBookingId) {
      // Check if targetBookingId is in demo
      const exists = sessions.find((s) => s.booking_id === targetBookingId);
      if (exists) {
        setSelectedId(targetBookingId);
      } else {
        // Fetch or create matching session from backend
        apiClient
          .get(`/gps/bookings/${targetBookingId}`)
          .then((res) => {
            const rawSession = res.data?.session;
            if (rawSession) {
              const newSession: MapSessionItem = {
                booking_id: targetBookingId,
                product_title: rawSession.product_title || "Tracked Rental Item",
                category: (rawSession.category || "fashion") as any,
                tracker_id: rawSession.tracker_id || `TRK-${targetBookingId.slice(0, 6)}`,
                status: "active",
                current_lat: rawSession.current_lat || 23.7538,
                current_lng: rawSession.current_lng || 90.3762,
                current_address: "Road 27, Dhanmondi, Dhaka",
                current_speed_kmh: rawSession.speed_kmh || 0,
                battery_pct: rawSession.battery_pct || 94,
                battery_label: "Encrypted Smart Tag",
                signal_strength: 5,
                geofence_active: true,
                geofence_radius_km: rawSession.geofence_radius_km || 10,
                home_lat: rawSession.origin_lat || 23.7538,
                home_lng: rawSession.origin_lng || 90.3762,
                renter_name: rawSession.renter_name || "Shohidul Islam",
                movement_state: "At Renter Destination",
                security_state: "Inside Geofence Zone",
                waypoints: DEMO_SESSIONS[0].waypoints,
              };
              setSessions((prev) => [newSession, ...prev]);
              setSelectedId(targetBookingId);
            }
          })
          .catch(() => {
            // Default to first demo session
            setSelectedId(DEMO_SESSIONS[0].booking_id);
          });
      }
    }
  }, [targetBookingId]);

  // Current active session
  const activeSession = sessions.find((s) => s.booking_id === selectedId) || sessions[0];

  // Advance simulation one step for the active item
  const stepMovement = useCallback(() => {
    if (!activeSession) return;

    setSessions((prev) => {
      return prev.map((s) => {
        if (s.booking_id !== activeSession.booking_id) return s;

        const wps = s.waypoints;
        if (!wps || wps.length === 0) return s;

        const currentIdx = waypointIndices[s.booking_id] || 0;
        const nextIdx = (currentIdx + 1) % wps.length;
        const nextWp = wps[nextIdx];

        // Update waypoint index tracker
        setWaypointIndices((idxPrev) => ({ ...idxPrev, [s.booking_id]: nextIdx }));

        // Append to trail
        setTrails((tPrev) => {
          const curTrail = tPrev[s.booking_id] || [];
          return {
            ...tPrev,
            [s.booking_id]: [...curTrail.slice(-40), { lat: nextWp.lat, lng: nextWp.lng }],
          };
        });

        // Determine dynamic movement status
        let movementState = s.movement_state;
        if (s.category === "fashion") {
          movementState = nextWp.speed_kmh && nextWp.speed_kmh > 0
            ? "In Transit (Courier Delivery)"
            : "Stationary at Event Hall";
        } else if (s.category === "vehicles") {
          movementState = nextWp.speed_kmh && nextWp.speed_kmh > 0
            ? `Cruising at ${nextWp.speed_kmh} km/h`
            : "Parked at Destination";
        } else {
          movementState = nextWp.speed_kmh && nextWp.speed_kmh > 0 ? "In Transit" : "On Location Set";
        }

        return {
          ...s,
          current_lat: nextWp.lat,
          current_lng: nextWp.lng,
          current_address: nextWp.address,
          current_speed_kmh: nextWp.speed_kmh ?? s.current_speed_kmh,
          movement_state: movementState,
        };
      });
    });

    setLastPingTime(new Date());
  }, [activeSession, waypointIndices]);

  // Continuous live running timer
  useEffect(() => {
    if (!isAutoRunning) return;

    const intervalMs = Math.max(800, 2400 / simSpeed);
    const timer = setInterval(() => {
      stepMovement();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isAutoRunning, simSpeed, stepMovement]);

  // Reset route for the active session
  const resetRoute = () => {
    if (!activeSession) return;
    const initialWp = activeSession.waypoints[0];
    setWaypointIndices((prev) => ({ ...prev, [activeSession.booking_id]: 0 }));
    setTrails((prev) => ({ ...prev, [activeSession.booking_id]: [] }));
    setSessions((prev) =>
      prev.map((s) =>
        s.booking_id === activeSession.booking_id
          ? {
              ...s,
              current_lat: initialWp.lat,
              current_lng: initialWp.lng,
              current_address: initialWp.address,
              current_speed_kmh: initialWp.speed_kmh || 0,
            }
          : s
      )
    );
  };

  // Helper for category icon
  const renderCategoryIcon = (category: string) => {
    switch (category) {
      case "fashion":
        return <Shirt size={15} className="text-violet-600" />;
      case "vehicles":
        return <CarFront size={15} className="text-indigo-600" />;
      case "cameras":
        return <Camera size={15} className="text-sky-600" />;
      case "electronics":
        return <Monitor size={15} className="text-emerald-600" />;
      default:
        return <Package size={15} className="text-slate-600" />;
    }
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 font-sans text-slate-800 space-y-5 pb-20">

        {/* ── Top Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-violet-200">
              <Satellite size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Live GPS Tracking</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-800 border border-violet-200">
                  Dhaka Metro Map
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Real-time street location · Simulated continuous movement · Anti-theft geofence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Simulation Status Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{isAutoRunning ? "Live Continuous GPS Running" : "Simulation Paused"}</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock size={12} />
              <span>{lastPingTime.toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        {/* ── Main 2-Column Grid: Map + Telemetry Dashboard ── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

          {/* ── Left: Interactive Dhaka Leaflet Map (8 cols) ── */}
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white p-3 rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <LiveGpsMap
                sessions={sessions}
                selectedId={selectedId}
                onSelect={(id) => setSelectedId(id)}
                trail={trails[selectedId] || []}
              />
            </div>

            {/* ── Real-Time Continuous Simulation Controls ── */}
            <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAutoRunning(!isAutoRunning)}
                  className={`px-5 py-2.5 rounded-2xl font-black text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                    isAutoRunning
                      ? "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200"
                  }`}
                >
                  {isAutoRunning ? (
                    <>
                      <Pause size={15} /> Pause Movement
                    </>
                  ) : (
                    <>
                      <Play size={15} /> Start Continuous Tracking
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={stepMovement}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Manually step to next waypoint"
                >
                  <FastForward size={14} /> Step Forward
                </button>

                <button
                  type="button"
                  onClick={resetRoute}
                  className="p-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                  title="Reset route to starting point"
                >
                  <RotateCcw size={15} />
                </button>
              </div>

              {/* Speed Multiplier Presets */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">Simulation Speed:</span>
                {[1, 2, 5].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSimSpeed(spd)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      simSpeed === spd
                        ? "bg-violet-600 text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right: Category-Smart Telemetry & Fleet (4 cols) ── */}
          <div className="xl:col-span-4 space-y-4">

            {/* ── Active Tracked Item Address & Status Card ── */}
            {activeSession && (
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-violet-50 flex items-center justify-center">
                      {renderCategoryIcon(activeSession.category)}
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 block">
                        {activeSession.category.toUpperCase()} ASSET TRACKER
                      </span>
                      <h2 className="text-xs font-black text-slate-900 line-clamp-1">
                        {activeSession.product_title}
                      </h2>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
                    Live
                  </span>
                </div>

                {/* Exact Street Address Banner */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-1.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-violet-300 flex items-center gap-1">
                      <MapPin size={11} className="text-rose-400" /> Current Exact Location
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 font-mono">
                      {activeSession.current_lat.toFixed(4)}°N, {activeSession.current_lng.toFixed(4)}°E
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-white leading-snug">
                    {activeSession.current_address}
                  </p>
                  <div className="text-[10px] text-slate-300 font-medium pt-1 border-t border-slate-700/60 flex items-center justify-between">
                    <span>👤 Renter: <b>{activeSession.renter_name || "Shohidul Islam"}</b></span>
                    <span className="text-emerald-400 font-bold">● Signal: {activeSession.signal_strength}/5</span>
                  </div>
                </div>

                {/* ── Category-Smart Telemetry Tiles ── */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Metric 1 */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      {activeSession.category === "fashion" ? (
                        <ShieldCheck size={13} className="text-violet-600" />
                      ) : (
                        <Zap size={13} className="text-amber-500" />
                      )}
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        {activeSession.category === "fashion" ? "Security Status" : "Live Speed"}
                      </span>
                    </div>
                    <p className="text-xs font-black text-slate-900">
                      {activeSession.category === "fashion"
                        ? "Tamper Seal Intact"
                        : `${activeSession.current_speed_kmh.toFixed(1)} km/h`}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {activeSession.category === "fashion" ? "Anti-Theft Active" : "In Corridor"}
                    </p>
                  </div>

                  {/* Metric 2: Asset Tracker Battery */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Battery size={13} className="text-emerald-500" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        {activeSession.category === "fashion" ? "Smart Tag Battery" : "Tracker Power"}
                      </span>
                    </div>
                    <p className="text-xs font-black text-slate-900">
                      {activeSession.battery_pct}%
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium truncate">
                      {activeSession.battery_label || "Lithium Cell"}
                    </p>
                  </div>

                  {/* Metric 3: Movement State */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Tag size={13} className="text-blue-500" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        Status / Venue
                      </span>
                    </div>
                    <p className="text-xs font-black text-slate-900 truncate">
                      {activeSession.movement_state || "Active Set"}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {activeSession.category === "fashion" ? "Dhanmondi Ward 15" : "Dhaka Metro"}
                    </p>
                  </div>

                  {/* Metric 4: Geofence Safe Radius */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Navigation size={13} className="text-violet-500" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        Geofence
                      </span>
                    </div>
                    <p className="text-xs font-black text-slate-900">
                      {activeSession.geofence_radius_km} km Radius
                    </p>
                    <p className="text-[10px] text-emerald-600 font-bold">
                      ✓ Safe in Boundary
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Fleet Switcher List ── */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                    Demo Fleet Items
                  </h3>
                  <p className="text-[10px] text-slate-400">Click any item to view on Dhaka map</p>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {sessions.length} tracked
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {sessions.map((s) => {
                  const isSelected = s.booking_id === selectedId;
                  return (
                    <button
                      key={s.booking_id}
                      type="button"
                      onClick={() => setSelectedId(s.booking_id)}
                      className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-violet-50/80 border-l-4 border-violet-600"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-xs">
                        {renderCategoryIcon(s.category)}
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs font-bold truncate ${isSelected ? "text-violet-900 font-extrabold" : "text-slate-800"}`}>
                            {s.product_title}
                          </p>
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-violet-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-1">
                          📍 {s.current_address}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                          <span>{s.category === "fashion" ? `🔋 Tag: ${s.battery_pct}%` : `🚗 ${s.current_speed_kmh.toFixed(0)} km/h`}</span>
                          <span>•</span>
                          <span>{s.renter_name}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Hardware Integration Note ── */}
            <div className="p-4 bg-gradient-to-r from-violet-50 to-indigo-50 rounded-2xl border border-violet-100 text-xs text-violet-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-violet-800">
                <Satellite size={14} className="text-violet-600" />
                <span>Simulated Micro-Beacon & Telemetry</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                For fashion & luxury items, tracking simulates discreet encrypted smart tags (Apple AirTag / SmartTag BLE mesh). For vehicles, it simulates OBD/12V GPS telemetry. Hardware webhooks ready at <code className="bg-white/80 px-1 py-0.5 rounded text-[10px] font-mono text-violet-700">/api/v1/gps/webhook</code>.
              </p>
            </div>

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
            Loading live Dhaka GPS tracking map...
          </div>
        </AppShell>
      }
    >
      <OwnerGpsTrackingContent />
    </Suspense>
  );
}
