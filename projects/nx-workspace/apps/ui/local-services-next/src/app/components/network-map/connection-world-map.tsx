'use client';

import 'leaflet/dist/leaflet.css';
import { Fragment, useEffect, useMemo } from 'react';
import { divIcon } from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Pane,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import {
  CONNECTION_DIRECTION,
  ConnectionDirection,
  ConnectionMapResponse,
} from '../../constants/network-monitor';
import {
  Destination,
  LatLng,
  SPEED_TIER_COUNT,
  activeMovements,
  dominantDirection,
  formatBytes,
  formatRate,
  speedTier,
  formatPlace,
  greatCircleArc,
  seamCopies,
} from './network-map.utils';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// OSM has no keyless dark style (CARTO's now needs an API key), so the light
// tiles are inverted to keep the arcs readable. Set on the pane directly rather
// than via Tailwind so it doesn't depend on Next's CSS cache picking it up.
const TILE_PANE = 'tilePane';
const TILE_FILTER =
  'invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.9)';
// DB-IP Lite is CC BY 4.0, which requires this attribution wherever its data
// is shown.
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://db-ip.com">IP Geolocation by DB-IP</a>';
// Alaska's western tip to just past New Zealand, and southern Chile to the
// Arctic coast: the Americas sit left and Europe, Africa, Asia and Australia
// right, with no Pacific seam. Longitude 190 is past the antimeridian on
// purpose so the fit spans one continuous strip.
const WORLD_BOUNDS: [LatLng, LatLng] = [
  [-58, -170],
  [78, 190],
];
const MIN_ZOOM = 1;
// Fractional zoom lets the fit match the card exactly instead of snapping to
// the next whole level, which would crop the poles or leave wide margins.
const ZOOM_SNAP = 0.1;
const HOME_COLOR = '#4ade80';
const HOME_LABEL = 'This machine';
const HOME_RADIUS = 6;
const MAX_TOOLTIP_PROCESSES = 6;
const ACTIVE_OPACITY = 0.9;
const MIN_IDLE_OPACITY = 0.15;
const MAX_IDLE_OPACITY = 0.5;
const DIMMED_OPACITY = 0.06;

// Arcs run from this machine to the peer, so a decreasing dash offset moves
// dashes outward and an increasing one moves them home; each speed tier gets a
// shorter cycle. Injected as a <style> rather than Tailwind so Next's CSS
// cache can't drop the keyframes.
const FLOW_DASH = 4;
const FLOW_GAP = 14;
const FLOW_CYCLE = FLOW_DASH + FLOW_GAP;
const FLOW_DURATIONS_S = [2.4, 1.4, 0.9, 0.5, 0.25];
const FLOW_KEYFRAMES: Record<ConnectionDirection, string> = {
  [CONNECTION_DIRECTION.OUTBOUND]: 'connection-flow-out',
  [CONNECTION_DIRECTION.INBOUND]: 'connection-flow-in',
};
const FLOW_OFFSET: Record<ConnectionDirection, number> = {
  [CONNECTION_DIRECTION.OUTBOUND]: -FLOW_CYCLE,
  [CONNECTION_DIRECTION.INBOUND]: FLOW_CYCLE,
};
// Glow is HTML (divIcon markers), not SVG: CSS blur and transform animations
// on Leaflet's SVG paths render inconsistently across browsers, so a halo
// drawn that way looked static. The pane sits between the tiles (200) and
// the arcs and points (overlayPane, 400), so the glow stays underneath them.
const GLOW_PANE = 'connection-glow-pane';
const GLOW_PANE_Z_INDEX = 390;
const GLOW_ICON_CLASS = 'connection-glow-icon';
const GLOW_CLASS = 'connection-glow';
const GLOW_RADIUS_SCALE = 3;
const GLOW_OPACITY = 1;
const BREATHE_CLASS = 'connection-breathe';
const BREATHE_DURATION_S = 3;
const PULSE_CLASS = 'connection-pulse';
const PULSE_DURATION_S = 2;
const PULSE_SCALE = 3;
const flowClass = (direction: ConnectionDirection, tier: number) =>
  `${FLOW_KEYFRAMES[direction]}-${tier}`;
const FLOW_ANIMATION_CSS = Object.values(CONNECTION_DIRECTION)
  .map(direction =>
    [
      `@keyframes ${FLOW_KEYFRAMES[direction]} { to { stroke-dashoffset: ${FLOW_OFFSET[direction]}; } }`,
      ...Array.from(
        { length: SPEED_TIER_COUNT },
        (_, tier) =>
          `.${flowClass(direction, tier)} { animation: ${FLOW_KEYFRAMES[direction]} ${FLOW_DURATIONS_S[tier]}s linear infinite; }`,
      ),
    ].join('\n'),
  )
  .concat(
    // Every point gets a breathing radial halo; points with traffic flowing
    // also emit a ring that grows and fades. --glow carries each point's colour.
    // No `position` here: Leaflet's .leaflet-marker-icon is absolute, and
    // overriding it stacks the icons in flow, shifting each glow off its point.
    `.${GLOW_ICON_CLASS} { pointer-events: none; }`,
    `.${GLOW_CLASS} { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle, var(--glow) 0%, transparent 70%); }`,
    `.${BREATHE_CLASS} { animation: ${BREATHE_CLASS} ${BREATHE_DURATION_S}s ease-in-out infinite; }`,
    `@keyframes ${BREATHE_CLASS} { 0%, 100% { transform: scale(0.75); opacity: 0.6; } 50% { transform: scale(1.1); opacity: 1; } }`,
    `.${PULSE_CLASS} { position: absolute; left: 50%; top: 50%; border-radius: 50%; border: 2px solid var(--glow); box-shadow: 0 0 6px var(--glow); animation: ${PULSE_CLASS} ${PULSE_DURATION_S}s ease-out infinite; }`,
    `@keyframes ${PULSE_CLASS} { from { transform: translate(-50%, -50%) scale(1); opacity: 0.9; } to { transform: translate(-50%, -50%) scale(${PULSE_SCALE}); opacity: 0; } }`,
    `@media (prefers-reduced-motion: reduce) { [class*="connection-flow-"], .${BREATHE_CLASS}, .${PULSE_CLASS} { animation: none; } }`,
  )
  .join('\n');

const DIRECTION_COLOR: Record<ConnectionDirection, string> = {
  [CONNECTION_DIRECTION.OUTBOUND]: '#38bdf8',
  [CONNECTION_DIRECTION.INBOUND]: '#fb923c',
};

interface PointGlowProps {
  center: LatLng;
  radius: number;
  color: string;
  opacity: number;
  pulsing: boolean;
}

// The icon is memoised on colour, size and pulsing only: a new icon replaces
// the DOM node and restarts the animations, and the map re-renders on every
// poll. Fading goes through the Marker's opacity instead, which Leaflet
// applies to the existing node.
const PointGlow = ({
  center,
  radius,
  color,
  opacity,
  pulsing,
}: PointGlowProps) => {
  const icon = useMemo(() => {
    const size = Math.round(radius * 2 * GLOW_RADIUS_SCALE);
    const ringSize = radius * 2;
    const ring = pulsing
      ? `<span class="${PULSE_CLASS}" style="width:${ringSize}px;height:${ringSize}px"></span>`
      : '';
    return divIcon({
      className: GLOW_ICON_CLASS,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      html: `<div style="--glow:${color};position:absolute;inset:0"><span class="${GLOW_CLASS} ${BREATHE_CLASS}"></span>${ring}</div>`,
    });
  }, [radius, color, pulsing]);

  return (
    <Marker
      position={center}
      icon={icon}
      pane={GLOW_PANE}
      interactive={false}
      keyboard={false}
      opacity={opacity * GLOW_OPACITY}
    />
  );
};

const destinationOpacity = (
  d: Destination,
  now: number,
  fadeWindowMs: number,
) => {
  if (d.activeSockets > 0) return ACTIVE_OPACITY;
  const ageRatio = Math.min(1, (now - d.lastSeen) / fadeWindowMs);
  return MAX_IDLE_OPACITY - ageRatio * (MAX_IDLE_OPACITY - MIN_IDLE_OPACITY);
};

const pointStyle = (
  d: Destination,
  highlightedKeys: Set<string> | null,
  now: number,
  fadeWindowMs: number,
) => {
  const dimmed = highlightedKeys !== null && !highlightedKeys.has(d.key);
  return {
    dimmed,
    opacity: dimmed ? DIMMED_OPACITY : destinationOpacity(d, now, fadeWindowMs),
    color: DIRECTION_COLOR[dominantDirection(d)],
    point: [d.location.lat, d.location.lng] as LatLng,
    radius: 3 + Math.sqrt(d.flows.length) * 2,
  };
};

const DestinationTooltip = ({ destination }: { destination: Destination }) => {
  const processes = [...new Set(destination.flows.map(f => f.process))];
  const ips = [...new Set(destination.flows.map(f => f.remoteIp))];
  return (
    <div className="flex flex-col gap-0.5 text-xs">
      <span className="font-semibold">{formatPlace(destination.location)}</span>
      <span>
        {processes.slice(0, MAX_TOOLTIP_PROCESSES).join(', ')}
        {processes.length > MAX_TOOLTIP_PROCESSES &&
          ` +${processes.length - MAX_TOOLTIP_PROCESSES}`}
      </span>
      <span className="font-mono opacity-70">
        {ips.length === 1 ? ips[0] : `${ips.length} IPs`} ·{' '}
        {destination.flows.length} flow
        {destination.flows.length === 1 ? '' : 's'} ·{' '}
        {formatBytes(destination.totalBytes)}
      </span>
      {activeMovements(destination)
        .filter(m => m.rate > 0)
        .map(m => (
          <span key={m.direction} className="font-mono">
            {m.direction === CONNECTION_DIRECTION.OUTBOUND ? '↑' : '↓'}{' '}
            {formatRate(m.rate)}
          </span>
        ))}
    </div>
  );
};

// Also re-measures and refits on resize: Leaflet sizes its container once at
// init, and the card can mount before its layout settles, leaving no tiles
// requested and the world fitted to the wrong size.
const MapSetup = () => {
  const map = useMap();
  useEffect(() => {
    const tilePane = map.getPane(TILE_PANE);
    if (tilePane) tilePane.style.filter = TILE_FILTER;
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      map.fitBounds(WORLD_BOUNDS, { animate: false });
    });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
};

interface ConnectionWorldMapProps {
  home: ConnectionMapResponse['home'];
  destinations: Destination[];
  highlightedKeys: Set<string> | null;
  now: number;
  fadeWindowMs: number;
}

export const ConnectionWorldMap = ({
  home,
  destinations,
  highlightedKeys,
  now,
  fadeWindowMs,
}: ConnectionWorldMapProps) => {
  const homePoint: LatLng | null = home ? [home.lat, home.lng] : null;

  return (
    <>
      <style>{FLOW_ANIMATION_CSS}</style>
      <MapContainer
        bounds={WORLD_BOUNDS}
        minZoom={MIN_ZOOM}
        zoomSnap={ZOOM_SNAP}
        worldCopyJump
        style={{ height: '100%', width: '100%', borderRadius: '8px' }}
      >
        <MapSetup />
        <TileLayer attribution={ATTRIBUTION} url={TILE_URL} />
        {/* Glow markers are the Pane's children so they land in it: a
            sibling layer can be added before the pane exists. */}
        <Pane name={GLOW_PANE} style={{ zIndex: GLOW_PANE_Z_INDEX }}>
          {/* Only open connections glow: an idle destination's arc has faded
              to near-invisible, and a halo there reads as a point with no
              edge. */}
          {destinations.map(d => {
            if (d.activeSockets === 0) return null;
            const { dimmed, opacity, color, point, radius } = pointStyle(
              d,
              highlightedKeys,
              now,
              fadeWindowMs,
            );
            return (
              <PointGlow
                key={d.key}
                center={point}
                radius={radius}
                color={color}
                opacity={opacity}
                pulsing={!dimmed && activeMovements(d).length > 0}
              />
            );
          })}
          {homePoint && (
            <PointGlow
              center={homePoint}
              radius={HOME_RADIUS}
              color={HOME_COLOR}
              opacity={1}
              pulsing
            />
          )}
        </Pane>
        {destinations.map(d => {
          const { dimmed, opacity, color, point, radius } = pointStyle(
            d,
            highlightedKeys,
            now,
            fadeWindowMs,
          );
          const arc = homePoint
            ? seamCopies(
                greatCircleArc(homePoint, point),
                WORLD_BOUNDS[0][1],
                WORLD_BOUNDS[1][1],
              )
            : null;
          const weight = 1 + Math.log10(1 + d.totalBytes) / 2;
          return (
            <Fragment key={d.key}>
              {arc && (
                <Polyline
                  positions={arc}
                  pathOptions={{ color, opacity, weight }}
                />
              )}
              {arc &&
                !dimmed &&
                activeMovements(d).map(({ direction, rate }) => (
                  <Polyline
                    key={`${direction}-${speedTier(rate)}`}
                    positions={arc}
                    interactive={false}
                    pathOptions={{
                      color,
                      weight: weight + 1.5,
                      opacity: 1,
                      lineCap: 'round',
                      dashArray: `${FLOW_DASH} ${FLOW_GAP}`,
                      className: flowClass(direction, speedTier(rate)),
                    }}
                  />
                ))}
              <CircleMarker
                center={point}
                radius={radius}
                pathOptions={{
                  color,
                  fillColor: color,
                  opacity,
                  fillOpacity: opacity * 0.6,
                  weight: 1,
                }}
              >
                <Tooltip>
                  <DestinationTooltip destination={d} />
                </Tooltip>
              </CircleMarker>
            </Fragment>
          );
        })}
        {homePoint && home && (
          <CircleMarker
            center={homePoint}
            radius={HOME_RADIUS}
            pathOptions={{
              color: HOME_COLOR,
              fillColor: HOME_COLOR,
              fillOpacity: 0.9,
            }}
          >
            <Tooltip>
              <div className="flex flex-col text-xs">
                <span className="font-semibold">{HOME_LABEL}</span>
                <span>{formatPlace(home)}</span>
                <span className="font-mono opacity-70">{home.ip}</span>
              </div>
            </Tooltip>
          </CircleMarker>
        )}
      </MapContainer>
    </>
  );
};
