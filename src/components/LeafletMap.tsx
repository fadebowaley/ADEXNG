import React, { useEffect, useRef } from "react";
import L from "leaflet";

interface LeafletMapProps {
  locations: any[];           // General live locations list for admins
  selectedLocation: any | null; // Selected driver/vehicle to focus on
  routePoints?: any[];        // Selected route history trace lines
  onMarkerClick?: (driver: any) => void;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  locations,
  selectedLocation,
  routePoints = [],
  onMarkerClick
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const polylineRef = useRef<L.Polyline | null>(null);
  const startMarkerRef = useRef<L.CircleMarker | null>(null);
  const endMarkerRef = useRef<L.CircleMarker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Standard Lagos startup position
    const map = L.map(containerRef.current, {
      center: [6.5244, 3.3792],
      zoom: 11,
      zoomControl: true,
      fadeAnimation: true,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Dynamic resize handler
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update Markers and Route Lines
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear previous live markers
    Object.values(markersRef.current).forEach((marker: any) => marker.remove());
    markersRef.current = {};

    // Clear previous polylines
    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }
    if (startMarkerRef.current) {
      startMarkerRef.current.remove();
      startMarkerRef.current = null;
    }
    if (endMarkerRef.current) {
      endMarkerRef.current.remove();
      endMarkerRef.current = null;
    }

    // 1) RENDER LIVE VEHICLES/DRIVERS
    if (locations && locations.length > 0) {
      locations.forEach((loc) => {
        if (loc.latitude === undefined || loc.longitude === undefined || loc.latitude === null || loc.longitude === null) return;

        // Custom status pin colors (ADEXNG Rebranded System)
        let pinColor = "#737373"; // Offline gray (Neutral 500)
        const status = (loc.movementStatus || loc.status || "Offline").toLowerCase();

        if (status === "moving" || status === "online") {
          pinColor = "#16a34a"; // Success Green
        } else if (status === "idle") {
          pinColor = "#f59e0b"; // Warning Amber
        } else if (status === "parked") {
          pinColor = "#2563eb"; // Info Blue
        }

        const customIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center" style="width: 32px; height: 32px;">
              <span class="absolute inline-flex h-full w-full rounded-full opacity-35 animate-ping" style="background-color: ${pinColor}; animation-duration: 2s;"></span>
              <div class="relative flex items-center justify-center rounded-full border-2 border-white shadow-md text-white font-bold" style="width: 22px; height: 22px; background-color: ${pinColor};">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2L2 22l10-6 10 6L12 2z" style="transform: rotate(${loc.heading || 0}deg); transform-origin: center;"/>
                </svg>
              </div>
            </div>
          `,
          className: "interactive-vehicle-marker",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -10]
        });

        const m = L.marker([Number(loc.latitude), Number(loc.longitude)], { icon: customIcon }).addTo(map);

        // Bind information popup
        const earningsText = typeof loc.todayEarningsSum === "number" ? `₦${loc.todayEarningsSum.toLocaleString()}` : (typeof loc.todayEarnings === "number" ? `₦${loc.todayEarnings.toLocaleString()}` : "₦0");
        const cashText = typeof loc.todayCashInHand === "number" ? `₦${loc.todayCashInHand.toLocaleString()}` : "₦0";
        const speedVal = Number(loc.speed || 0).toFixed(0);

        const popupHTML = `
          <div class="p-4 font-sans max-w-[240px]">
            <h4 class="font-bold text-neutral-900 text-sm leading-tight m-0 mb-1">${loc.driverName || "Driver"}</h4>
            <div class="text-[10px] font-mono font-bold text-neutral-500 mb-3 uppercase tracking-wider">
              ${loc.vehicleNumber || "N/A"} • ${loc.vehicleModel || "N/A"}
            </div>
            <div class="space-y-1.5 text-xs text-neutral-600 border-t border-neutral-100 pt-2.5 font-medium">
              <div class="flex justify-between"><span>Status:</span><b style="color: ${pinColor}">${loc.movementStatus || loc.status || "Offline"}</b></div>
              <div class="flex justify-between"><span>Speed:</span><b class="text-neutral-950">${speedVal} km/h</b></div>
              <div class="flex justify-between"><span>Earned Today:</span><b style="color: #16a34a">${earningsText}</b></div>
              <div class="flex justify-between"><span>Cash in Pocket:</span><b class="text-neutral-950">${cashText}</b></div>
              <div class="flex justify-between"><span>Current Trip:</span><b class="text-neutral-700">${loc.tripStatus || "Idle"}</b></div>
              <div class="flex justify-between"><span>Last Ping:</span><span class="text-[9px] font-mono text-neutral-400">${loc.lastUpdated ? new Date(loc.lastUpdated).toLocaleTimeString() : "N/A"}</span></div>
            </div>
          </div>
        `;
        m.bindPopup(popupHTML);

        if (onMarkerClick) {
          m.on("click", () => onMarkerClick(loc));
        }

        markersRef.current[loc.driverId] = m;
      });
    }

    // 2) COMPUTE & RENDER HISTORY ROUTE PATHS
    if (routePoints && routePoints.length > 0) {
      const latLngs = routePoints
        .filter((pt) => pt.latitude !== undefined && pt.longitude !== undefined && pt.latitude !== null && pt.longitude !== null)
        .map((pt) => [Number(pt.latitude), Number(pt.longitude)] as [number, number]);

      if (latLngs.length > 0) {
        // Render Polyline path trace (Solid Near Black)
        const poly = L.polyline(latLngs, {
          color: "#171717",
          weight: 4,
          opacity: 0.85,
          lineJoin: "round",
          dashArray: "4, 6"
        }).addTo(map);
        polylineRef.current = poly;

        // Custom start circle (Success green)
        const startPt = latLngs[0];
        startMarkerRef.current = L.circleMarker(startPt, {
          radius: 6,
          fillColor: "#16a34a",
          color: "white",
          weight: 2,
          fillOpacity: 1
        }).addTo(map).bindPopup("<b>Trip Start Point</b>");

        // Custom stop/active circle (Danger red)
        const endPt = latLngs[latLngs.length - 1];
        endMarkerRef.current = L.circleMarker(endPt, {
          radius: 6,
          fillColor: "#dc2626",
          color: "white",
          weight: 2,
          fillOpacity: 1
        }).addTo(map).bindPopup("<b>Last Tracked Location</b>");

        // Center map to encompass route path bounds automatically
        map.fitBounds(poly.getBounds(), { padding: [40, 40] });
      }
    }

    // 3) SYNC SELECTION AND PAN FOCUS
    if (selectedLocation && selectedLocation.latitude !== undefined && selectedLocation.longitude !== undefined && selectedLocation.latitude !== null && selectedLocation.longitude !== null) {
      map.setView([Number(selectedLocation.latitude), Number(selectedLocation.longitude)], 15, {
        animate: true,
        duration: 0.8
      });
      const selectedMarker = markersRef.current[selectedLocation.driverId];
      if (selectedMarker) {
        selectedMarker.openPopup();
      }
    } else if (!routePoints || routePoints.length === 0) {
      // If we have live updates but no active selection, auto-bound viewport
      const validLocs = locations.filter((l) => l.latitude && l.longitude);
      if (validLocs.length > 0 && Object.keys(markersRef.current).length > 0) {
        const group = L.featureGroup(Object.values(markersRef.current));
        map.fitBounds(group.getBounds().pad(0.15));
      }
    }

  }, [locations, selectedLocation, routePoints]);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full min-h-[460px] bg-slate-100 rounded-3xl border border-slate-200 overflow-hidden shadow-inner relative" 
      style={{ minHeight: "460px", zIndex: 1 }}
    />
  );
};
