import React, { useEffect, useMemo, useRef, useState } from "react";
import { TripDashboardTrip, TripDashboardVehicle } from "../types";
import { LeafletMap } from "./LeafletMap";

type GoogleMapsStatus = "idle" | "loading" | "ready" | "error";

interface GoogleTripMapProps {
  apiKey?: string | null;
  vehicles: TripDashboardVehicle[];
  selectedVehicle?: TripDashboardVehicle | null;
  selectedTrip?: TripDashboardTrip | null;
  playbackIndex?: number;
  onMarkerClick?: (vehicle: TripDashboardVehicle) => void;
}

declare global {
  interface Window {
    google?: any;
    __adexGoogleMapsLoader?: Promise<void>;
  }
}

const loadGoogleMaps = (apiKey: string) => {
  if (window.google?.maps) {
    return Promise.resolve();
  }
  if (window.__adexGoogleMapsLoader) {
    return window.__adexGoogleMapsLoader;
  }

  window.__adexGoogleMapsLoader = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });

  return window.__adexGoogleMapsLoader;
};

const formatCurrency = (value: number) => `₦${Number(value || 0).toLocaleString()}`;

export const GoogleTripMap: React.FC<GoogleTripMapProps> = ({
  apiKey,
  vehicles,
  selectedVehicle,
  selectedTrip,
  playbackIndex,
  onMarkerClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const routeLineRef = useRef<any>(null);
  const infoWindowRef = useRef<any>(null);
  const edgeMarkersRef = useRef<any[]>([]);
  const [status, setStatus] = useState<GoogleMapsStatus>(apiKey ? "loading" : "error");

  useEffect(() => {
    if (!apiKey || !containerRef.current) {
      setStatus("error");
      return;
    }

    let cancelled = false;
    setStatus("loading");

    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled || !containerRef.current) return;
        if (!mapRef.current) {
          mapRef.current = new window.google.maps.Map(containerRef.current, {
            center: { lat: 6.5244, lng: 3.3792 },
            zoom: 11,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            styles: [
              { featureType: "poi", stylers: [{ visibility: "off" }] },
              { featureType: "transit", stylers: [{ visibility: "off" }] },
            ],
          });
          infoWindowRef.current = new window.google.maps.InfoWindow();
        }
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  const routePoints = useMemo(() => {
    const allPoints = selectedTrip?.routePoints || [];
    if (typeof playbackIndex === "number" && playbackIndex >= 0) {
      return allPoints.slice(0, Math.min(playbackIndex + 1, allPoints.length));
    }
    return allPoints;
  }, [selectedTrip, playbackIndex]);

  useEffect(() => {
    if (status !== "ready" || !mapRef.current || !window.google?.maps) return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
    edgeMarkersRef.current.forEach((marker) => marker.setMap(null));
    edgeMarkersRef.current = [];
    if (routeLineRef.current) {
      routeLineRef.current.setMap(null);
      routeLineRef.current = null;
    }

    const map = mapRef.current;
    const bounds = new window.google.maps.LatLngBounds();

    vehicles.forEach((vehicle) => {
      if (vehicle.latitude === undefined || vehicle.longitude === undefined) return;

      const position = { lat: Number(vehicle.latitude), lng: Number(vehicle.longitude) };
      const marker = new window.google.maps.Marker({
        position,
        map,
        title: `${vehicle.driverName} • ${vehicle.vehicleNumber}`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          fillColor:
            vehicle.movementStatus === "Moving" || vehicle.movementStatus === "Online"
              ? "#111111"
              : vehicle.movementStatus === "Idle"
              ? "#525252"
              : "#a3a3a3",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
          scale: selectedVehicle?.driverId === vehicle.driverId ? 10 : 8,
        },
      });

      marker.addListener("click", () => {
        if (infoWindowRef.current) {
          infoWindowRef.current.setContent(`
            <div style="padding: 10px 12px; max-width: 240px; font-family: Inter, sans-serif;">
              <div style="font-weight: 800; font-size: 13px; color: #171717;">${vehicle.driverName}</div>
              <div style="font-size: 11px; color: #737373; margin: 2px 0 10px;">${vehicle.vehicleNumber} • ${vehicle.vehicleModel}</div>
              <div style="display: grid; gap: 6px; font-size: 12px; color: #404040;">
                <div style="display:flex;justify-content:space-between;"><span>Status</span><strong>${vehicle.movementStatus}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Trip</span><strong>${vehicle.tripStatus}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Earned today</span><strong>${formatCurrency(vehicle.todayEarningsSum)}</strong></div>
                <div style="display:flex;justify-content:space-between;"><span>Cash pocket</span><strong>${formatCurrency(vehicle.todayCashInHand)}</strong></div>
              </div>
            </div>
          `);
          infoWindowRef.current.open({ anchor: marker, map });
        }
        onMarkerClick?.(vehicle);
      });

      markersRef.current.push(marker);
      bounds.extend(position);
    });

    if (routePoints.length > 0) {
      const path = routePoints.map((point) => ({
        lat: Number(point.latitude),
        lng: Number(point.longitude),
      }));

      routeLineRef.current = new window.google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: "#111111",
        strokeOpacity: 0.92,
        strokeWeight: 4,
        map,
      });

      path.forEach((point) => bounds.extend(point));

      const startMarker = new window.google.maps.Marker({
        position: path[0],
        map,
        label: { text: "S", color: "#ffffff", fontWeight: "700" },
      });
      const endMarker = new window.google.maps.Marker({
        position: path[path.length - 1],
        map,
        label: { text: "E", color: "#ffffff", fontWeight: "700" },
      });
      edgeMarkersRef.current.push(startMarker, endMarker);
    }

    if (selectedVehicle?.latitude !== undefined && selectedVehicle?.longitude !== undefined) {
      map.panTo({ lat: Number(selectedVehicle.latitude), lng: Number(selectedVehicle.longitude) });
      map.setZoom(14);
    } else if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 60);
    }
  }, [status, vehicles, selectedVehicle, routePoints, onMarkerClick]);

  const fallbackMap = (
    <div className="relative h-full min-h-[420px] rounded-[28px] overflow-hidden border border-neutral-200 bg-white">
      <LeafletMap
        locations={vehicles}
        selectedLocation={selectedVehicle || null}
        routePoints={routePoints}
        onMarkerClick={onMarkerClick}
      />
      <div className="absolute left-4 top-4 z-[401] rounded-full border border-neutral-200 bg-white/95 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500 shadow-sm">
        Local Map Fallback
      </div>
      {!apiKey && (
        <div className="absolute bottom-4 left-4 z-[401] max-w-sm rounded-[22px] border border-neutral-200 bg-white/95 px-4 py-3 shadow-sm">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">Google Maps Not Configured</div>
          <div className="text-sm font-bold text-neutral-950 mt-1">Showing the fallback tracking map until `GOOGLE_MAPS_API_KEY` is added.</div>
        </div>
      )}
    </div>
  );

  if (!apiKey) {
    return fallbackMap;
  }

  return (
    <div className="relative h-full min-h-[420px] rounded-[28px] overflow-hidden border border-neutral-200 bg-white">
      {status === "loading" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/90 text-sm font-semibold text-neutral-500">
          Loading Google Maps…
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 z-20">
          {fallbackMap}
        </div>
      )}
      <div ref={containerRef} className="h-full min-h-[420px] w-full" />
    </div>
  );
};
