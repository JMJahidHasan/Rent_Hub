"use client";

import React, { useState } from "react";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Clock,
  MapPin,
  Gauge,
  Compass,
  Calendar,
  Sliders,
  CheckCircle2,
} from "lucide-react";
import { TrackingSessionItem } from "../types/tracking";

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: TrackingSessionItem;
  onScrubHistory?: (index: number) => void;
}

export default function HistoryModal({
  isOpen,
  onClose,
  session,
  onScrubHistory,
}: HistoryModalProps) {
  const [filter, setFilter] = useState<string>("all");
  const [playbackIndex, setPlaybackIndex] = useState<number>(
    session.travelled_path.length - 1
  );
  const [isPlaybackRunning, setIsPlaybackRunning] = useState<boolean>(false);

  if (!isOpen) return null;

  const totalPoints = session.travelled_path.length;

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    setPlaybackIndex(idx);
    onScrubHistory?.(idx);
  };

  const handleReplay = () => {
    setPlaybackIndex(0);
    setIsPlaybackRunning(true);
    let cur = 0;
    const interval = setInterval(() => {
      cur += 1;
      if (cur >= totalPoints) {
        clearInterval(interval);
        setIsPlaybackRunning(false);
      } else {
        setPlaybackIndex(cur);
        onScrubHistory?.(cur);
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900">
                Tracking History & Route Playback
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-800">
                {session.product_title}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Playback recorded movement without exposing destination data
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-200/60 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Playback Scrubber Control Bar */}
        <div className="p-5 bg-gradient-to-r from-violet-50 via-indigo-50 to-slate-50 border-b border-indigo-100 space-y-3">
          <div className="flex items-center justify-between text-xs font-black text-slate-700">
            <span className="flex items-center gap-1.5 text-violet-700">
              <Clock size={14} /> Historical Playback Scrubber
            </span>
            <span className="font-mono text-slate-500">
              Point {playbackIndex + 1} of {totalPoints} ({Math.round(((playbackIndex + 1) / Math.max(1, totalPoints)) * 100)}%)
            </span>
          </div>

          {/* Range Slider */}
          <input
            type="range"
            min={0}
            max={Math.max(0, totalPoints - 1)}
            value={playbackIndex}
            onChange={handleSliderChange}
            className="w-full accent-violet-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReplay}
                disabled={isPlaybackRunning || totalPoints <= 1}
                className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Play size={13} /> Replay Route
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlaybackIndex(totalPoints - 1);
                  onScrubHistory?.(totalPoints - 1);
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200 transition-colors cursor-pointer"
              >
                Jump to Latest
              </button>
            </div>

            <span className="text-[11px] text-slate-400 font-medium">
              Start: {session.start_location_name}
            </span>
          </div>
        </div>

        {/* Location History Logs */}
        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Recorded Breadcrumb History ({session.travelled_path.length} coordinates)
            </h3>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <span>Status:</span>
              <span className="text-emerald-600 font-extrabold">{session.movement_status}</span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-xs">
            {session.travelled_path.map((pt, i) => {
              const isSelected = i === playbackIndex;
              return (
                <div
                  key={i}
                  onClick={() => {
                    setPlaybackIndex(i);
                    onScrubHistory?.(i);
                  }}
                  className={`p-3 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                    isSelected ? "bg-violet-50 text-violet-900 font-bold" : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-mono text-slate-600 font-black">
                      {i + 1}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {pt.lat.toFixed(5)}°N, {pt.lng.toFixed(5)}°E
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {i === 0 && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800">
                        Start Point
                      </span>
                    )}
                    {i === session.travelled_path.length - 1 && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-violet-100 text-violet-800">
                        Latest
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            Total distance recorded: <b>{session.distance_travelled_km.toFixed(1)} km</b>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
