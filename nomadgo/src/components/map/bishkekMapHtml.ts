import {
  BISHKEK_CENTER,
  BISHKEK_DEFAULT_BEARING,
  BISHKEK_DEFAULT_PITCH,
  BISHKEK_DEFAULT_ZOOM,
} from '../../data/bishkek';

export interface MapQuestPin {
  id: string;
  title: string;
  type: string;
  lat: number;
  lng: number;
  xp: number;
  chaos: boolean;
  urgent?: boolean;
}

const QUEST_COLORS: Record<string, string> = {
  scan: '#5CE1E6',
  trivia: '#4DA3FF',
  photo: '#FF9F43',
  puzzle: '#FF4D6A',
  social: '#B388FF',
  boss: '#F5C842',
};

export function buildBishkekMapHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: #0f1419; }
    .nomad-vignette {
      pointer-events: none;
      position: fixed;
      inset: 0;
      z-index: 2;
      background:
        radial-gradient(ellipse 120% 80% at 50% 100%, rgba(201, 162, 39, 0.12) 0%, transparent 55%),
        linear-gradient(180deg, rgba(15, 20, 25, 0.55) 0%, transparent 28%, rgba(26, 20, 8, 0.45) 100%);
    }
    .nomad-label {
      position: fixed;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 3;
      pointer-events: none;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #e8d5a3;
      text-shadow: 0 1px 8px rgba(0,0,0,0.9);
      text-transform: uppercase;
    }
    .quest-pin {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 3px solid #1a1408;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui, sans-serif;
      font-size: 11px;
      font-weight: 800;
      color: #0f1419;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      transition: transform 0.15s ease;
    }
    .quest-pin:active { transform: scale(0.92); }
    .quest-pin.boss { width: 52px; height: 52px; font-size: 18px; color: #f5c842; border-color: #f5c842; }
    .quest-pin.urgent { border-color: #ff4d6a; box-shadow: 0 0 0 3px rgba(255,77,106,0.45); }
    .quest-pin.chaos { border-style: dashed; }
    .player-pin {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #5ce1e6;
      border: 3px solid #fff;
      box-shadow: 0 0 0 6px rgba(92, 225, 230, 0.25), 0 4px 12px rgba(0,0,0,0.5);
    }
    .maplibregl-ctrl-attrib { font-size: 9px; opacity: 0.6; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="nomad-vignette"></div>
  <div class="nomad-label">Bishkek · Kyrgyz Nomad</div>
  <script>
    const CENTER = [${BISHKEK_CENTER.lng}, ${BISHKEK_CENTER.lat}];
    const COLORS = ${JSON.stringify(QUEST_COLORS)};

    let map;
    let playerMarker = null;
    const questMarkers = new Map();

    function post(obj) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }

    function makeQuestEl(q) {
      const el = document.createElement('div');
      el.className = 'quest-pin' + (q.type === 'boss' ? ' boss' : '') + (q.urgent ? ' urgent' : '') + (q.chaos ? ' chaos' : '');
      el.style.background = COLORS[q.type] || '#c9a227';
      el.textContent = q.type === 'boss' ? '☾' : String(Math.round(q.xp / 10));
      el.title = q.title;
      el.onclick = function(e) {
        e.stopPropagation();
        post({ type: 'quest', id: q.id });
      };
      return el;
    }

    function syncQuests(quests) {
      if (!map) return;
      const ids = new Set(quests.map(function(q) { return q.id; }));
      questMarkers.forEach(function(marker, id) {
        if (!ids.has(id)) {
          marker.remove();
          questMarkers.delete(id);
        }
      });
      quests.forEach(function(q) {
        if (questMarkers.has(q.id)) {
          questMarkers.get(q.id).setLngLat([q.lng, q.lat]);
          return;
        }
        const el = makeQuestEl(q);
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([q.lng, q.lat])
          .addTo(map);
        questMarkers.set(q.id, marker);
      });
    }

    function syncPlayer(lat, lng) {
      if (!map) return;
      if (!playerMarker) {
        const el = document.createElement('div');
        el.className = 'player-pin';
        playerMarker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([lng, lat])
          .addTo(map);
      } else {
        playerMarker.setLngLat([lng, lat]);
      }
    }

    function flyToPlayer(lat, lng) {
      if (!map) return;
      map.flyTo({
        center: [lng, lat],
        zoom: Math.max(map.getZoom(), 15),
        pitch: ${BISHKEK_DEFAULT_PITCH},
        bearing: ${BISHKEK_DEFAULT_BEARING},
        duration: 900,
      });
    }

    window.__nomadMap = {
      syncQuests: syncQuests,
      syncPlayer: syncPlayer,
      flyToPlayer: flyToPlayer,
      recenter: function() {
        map.flyTo({
          center: CENTER,
          zoom: ${BISHKEK_DEFAULT_ZOOM},
          pitch: ${BISHKEK_DEFAULT_PITCH},
          bearing: ${BISHKEK_DEFAULT_BEARING},
          duration: 1100,
        });
      },
    };

    map = new maplibregl.Map({
      container: 'map',
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: CENTER,
      zoom: ${BISHKEK_DEFAULT_ZOOM},
      pitch: ${BISHKEK_DEFAULT_PITCH},
      bearing: ${BISHKEK_DEFAULT_BEARING},
      antialias: true,
      maxPitch: 65,
      minZoom: 11,
      maxZoom: 18,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    map.on('load', function() {
      post({ type: 'ready' });
      try {
        var layers = map.getStyle().layers || [];
        for (var i = 0; i < layers.length; i++) {
          var layer = layers[i];
          if (layer.type === 'fill-extrusion') {
            map.setPaintProperty(layer.id, 'fill-extrusion-color', '#3d3428');
            map.setPaintProperty(layer.id, 'fill-extrusion-opacity', 0.75);
            map.setPaintProperty(layer.id, 'fill-extrusion-height', [
              'interpolate', ['linear'], ['get', 'render_height'],
              0, 0, 200, 80
            ]);
          }
        }
        if (map.setLight) {
          map.setLight({
            anchor: 'viewport',
            color: '#f5e6c8',
            intensity: 0.4,
            position: [1.15, 205, 35],
          });
        }
      } catch (e) {}
    });

    map.on('click', function() {
      post({ type: 'mapPress' });
    });
  </script>
</body>
</html>`;
}

export function scriptSyncMap(
  quests: MapQuestPin[],
  player: { lat: number; lng: number },
): string {
  const payload = JSON.stringify({ quests, player });
  return `(function(){
    if (!window.__nomadMap) return true;
    var d = ${payload};
    window.__nomadMap.syncQuests(d.quests);
    window.__nomadMap.syncPlayer(d.player.lat, d.player.lng);
    return true;
  })();`;
}

export function scriptRecenter(): string {
  return `(function(){
    if (window.__nomadMap) window.__nomadMap.recenter();
    return true;
  })();`;
}

export function scriptFlyToPlayer(lat: number, lng: number): string {
  return `(function(){
    if (window.__nomadMap) window.__nomadMap.flyToPlayer(${lat}, ${lng});
    return true;
  })();`;
}
