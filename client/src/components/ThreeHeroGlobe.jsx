import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Compass, Sparkles, MapPin, ArrowRight, Users, Navigation, Rotate3d } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Data — coordinates for Indian destinations.                         */
/* (client/src/data/destinationsData.js carries no lat/lng, so the     */
/*  globe keeps its own curated city list; ids/names stay compatible   */
/*  with Home.jsx, which reads DESTINATIONS / POPULAR_ROUTES.)         */
/* ------------------------------------------------------------------ */
export const DESTINATIONS = [
  { id: 'delhi', name: 'Delhi', state: 'NCR', lat: 28.6139, lng: 77.209, travellers: 480, tag: 'Capital Hub', bestTime: 'Oct - Mar' },
  { id: 'manali', name: 'Manali', state: 'Himachal Pradesh', lat: 32.2396, lng: 77.1887, travellers: 320, tag: 'Alpine Gateway', bestTime: 'May - Oct' },
  { id: 'leh', name: 'Leh Ladakh', state: 'Ladakh', lat: 34.1526, lng: 77.5771, travellers: 210, tag: 'High Altitude', bestTime: 'Jun - Sep' },
  { id: 'srinagar', name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973, travellers: 190, tag: 'Paradise Valley', bestTime: 'Apr - Oct' },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676, travellers: 360, tag: 'Yoga & Rafting', bestTime: 'Sep - May' },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, travellers: 290, tag: 'Pink City', bestTime: 'Oct - Mar' },
  { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125, travellers: 240, tag: 'City of Lakes', bestTime: 'Sep - Mar' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, travellers: 540, tag: 'Coastal Megacity', bestTime: 'Nov - Feb' },
  { id: 'goa', name: 'Goa', state: 'Goa', lat: 15.2993, lng: 74.124, travellers: 620, tag: 'Tropical Escape', bestTime: 'Nov - Apr' },
  { id: 'bangalore', name: 'Bangalore', state: 'Karnataka', lat: 12.9716, lng: 77.5946, travellers: 410, tag: 'Southern Hub', bestTime: 'Year-round' },
  { id: 'kerala', name: 'Munnar / Kerala', state: 'Kerala', lat: 10.0889, lng: 77.0595, travellers: 330, tag: 'Backwaters & Tea', bestTime: 'Sep - Mar' },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739, travellers: 280, tag: 'Spiritual Cradle', bestTime: 'Oct - Mar' },
  { id: 'amritsar', name: 'Amritsar', state: 'Punjab', lat: 31.634, lng: 74.8723, travellers: 230, tag: 'Golden Sanctuary', bestTime: 'Oct - Mar' },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, travellers: 260, tag: 'Cultural Capital', bestTime: 'Oct - Mar' },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, travellers: 350, tag: 'Gateway to the South', bestTime: 'Nov - Feb' },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, travellers: 390, tag: 'City of Pearls', bestTime: 'Oct - Feb' },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, travellers: 300, tag: 'Monsoon Hills', bestTime: 'Jul - Feb' },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, travellers: 220, tag: 'Heritage City', bestTime: 'Nov - Feb' },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, travellers: 270, tag: 'Queen of the Arabian Sea', bestTime: 'Oct - Mar' },
  { id: 'guwahati', name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, travellers: 180, tag: 'Gateway to the Northeast', bestTime: 'Oct - Apr' },
  { id: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245, travellers: 170, tag: 'Temple City', bestTime: 'Oct - Mar' },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, travellers: 200, tag: 'Food Capital', bestTime: 'Oct - Mar' },
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, travellers: 210, tag: 'City of Nawabs', bestTime: 'Oct - Mar' },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794, travellers: 240, tag: 'The City Beautiful', bestTime: 'Sep - Mar' },
  { id: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322, travellers: 230, tag: 'Doon Valley', bestTime: 'Mar - Jun' },
  { id: 'mysuru', name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394, travellers: 190, tag: 'Palace City', bestTime: 'Oct - Feb' },
];

export const POPULAR_ROUTES = [
  { id: 'r1', from: 'delhi', to: 'manali', label: 'Delhi → Manali', distance: '540 km', duration: '12h', popularity: '98% Popular', travelMode: 'Volvo / Road' },
  { id: 'r2', from: 'mumbai', to: 'goa', label: 'Mumbai → Goa', distance: '585 km', duration: '10h', popularity: '96% Popular', travelMode: 'Express Train / Drive' },
  { id: 'r3', from: 'delhi', to: 'leh', label: 'Delhi → Leh Ladakh', distance: '980 km', duration: '2 Days', popularity: '94% High Altitude', travelMode: 'Motorcycle / Flight' },
  { id: 'r4', from: 'jaipur', to: 'udaipur', label: 'Jaipur → Udaipur', distance: '395 km', duration: '7h', popularity: '91% Heritage', travelMode: 'Royal Highway' },
  { id: 'r5', from: 'bangalore', to: 'kerala', label: 'Bangalore → Kerala', distance: '475 km', duration: '9h', popularity: '93% Nature', travelMode: 'Scenic Drive' },
  { id: 'r6', from: 'delhi', to: 'rishikesh', label: 'Delhi → Rishikesh', distance: '240 km', duration: '5h', popularity: '95% Adventure', travelMode: 'Train / Highway' },
  { id: 'r7', from: 'delhi', to: 'kolkata', label: 'Delhi → Kolkata', distance: '1,500 km', duration: '17h', popularity: '92% Classic', travelMode: 'Rajdhani Express' },
  { id: 'r8', from: 'mumbai', to: 'bangalore', label: 'Mumbai → Bangalore', distance: '980 km', duration: '16h', popularity: '94% Popular', travelMode: 'Flight / Train' },
];

/* Extra arcs drawn on the globe (not shown as pills) */
const EXTRA_ARCS = [
  ['delhi', 'jaipur'], ['delhi', 'mumbai'], ['kolkata', 'guwahati'],
  ['hyderabad', 'bangalore'], ['chennai', 'kochi'], ['pune', 'goa'],
  ['kolkata', 'bhubaneswar'], ['ahmedabad', 'udaipur'], ['delhi', 'varanasi'],
  ['bangalore', 'chennai'], ['chandigarh', 'manali'], ['indore', 'mumbai'],
];

/* Cities that get a permanent floating label */
const LABELLED = ['delhi', 'mumbai', 'kolkata', 'bangalore', 'chennai', 'goa'];
const LABEL_OFFSET = { delhi: [0, -6], mumbai: [-16, 2], kolkata: [18, -2], bangalore: [-22, 10], chennai: [24, 4], goa: [-18, -4] };

const PINK = '#FF3355';
const DEG = Math.PI / 180;
/* Rotation that centres India (lng ~79E, lat ~22N) facing the camera */
const HOME = { y: -79 * DEG, x: 20 * DEG };

/* ------------------------------------------------------------------ */
/* Simplified continent outlines [lng, lat] — enough for a dotted     */
/* landmass + soft tint. India gets its own detailed polygon.         */
/* ------------------------------------------------------------------ */
const INDIA_POLY = [
  [74.4, 34.6], [76.0, 35.4], [77.6, 35.2], [78.9, 34.2], [79.7, 32.6],
  [78.8, 31.2], [80.3, 30.7], [81.9, 28.4], [84.0, 27.3], [86.5, 27.9],
  [88.1, 27.9], [88.0, 26.6], [89.7, 26.4], [92.0, 27.8], [94.6, 29.2],
  [96.2, 29.4], [97.4, 28.2], [96.1, 27.1], [94.7, 26.6], [94.6, 24.7],
  [93.1, 24.0], [92.3, 21.9], [91.0, 22.4], [89.0, 21.9], [88.1, 21.7],
  [86.5, 20.2], [84.9, 18.3], [82.3, 16.5], [80.3, 15.8], [80.2, 13.4],
  [79.9, 10.3], [78.2, 9.2], [77.5, 8.1], [76.3, 10.0], [74.9, 13.3],
  [73.5, 15.9], [72.9, 18.9], [72.6, 20.1], [72.9, 21.7], [71.3, 21.1],
  [70.9, 20.7], [69.0, 22.2], [68.2, 23.7], [69.6, 24.6], [70.9, 26.8],
  [71.1, 28.2], [72.7, 29.9], [74.4, 31.9], [73.9, 33.7],
];
const LAND_POLYS = [
  /* Eurasia (broad sweep; India polygon overlays its part) */
  [[-9, 43], [-2, 49], [5, 53], [10, 57], [18, 56], [21, 60], [25, 66], [32, 70],
   [50, 69], [68, 72], [90, 75], [110, 74], [130, 72], [155, 70], [178, 66],
   [178, 62], [162, 60], [156, 51], [142, 50], [140, 40], [129, 38], [122, 38],
   [120, 30], [110, 20], [108, 12], [104, 8], [100, 6], [98, 10], [97, 16],
   [94, 17], [92, 21], [89, 22], [86, 20], [80, 13], [77, 8], [73, 19],
   [68, 23], [61, 25], [57, 26], [52, 28], [48, 30], [44, 29], [43, 12],
   [39, 21], [35, 28], [34, 31], [36, 36], [30, 36], [27, 37], [22, 37],
   [19, 40], [15, 38], [12, 44], [7, 44], [3, 43], [-2, 37], [-9, 37]],
  /* Africa */
  [[-6, 35], [10, 37], [20, 32], [32, 31], [35, 24], [38, 20], [43, 12],
   [51, 12], [48, 5], [41, -2], [40, -12], [36, -20], [33, -27], [26, -34],
   [19, -35], [15, -27], [12, -18], [13, -10], [9, -1], [9, 4], [-8, 5],
   [-13, 8], [-17, 15], [-16, 21], [-10, 31]],
  /* Australia */
  [[114, -22], [122, -17], [130, -12], [136, -12], [142, -11], [146, -19],
   [150, -22], [153, -27], [150, -37], [145, -38], [140, -38], [135, -35],
   [129, -32], [124, -33], [118, -35], [115, -34], [113, -26]],
  /* Sri Lanka / Indonesia / Japan / UK blobs */
  [[79.7, 9.8], [81.9, 8.6], [81.6, 6.0], [79.8, 5.9]],
  [[95, 5.5], [103, -3.5], [106, -6], [100, 0], [96, 4]],
  [[109, 1.5], [117, 4], [119, 0], [112, -2.5]],
  [[131, -1], [141, -2.5], [147, -7], [138, -7], [132, -4]],
  [[130, 31], [133, 34], [138, 35], [140, 37], [141, 40], [142, 44], [140, 43], [139, 38], [135, 34], [131, 32]],
  [[-5, 50], [-3, 53], [-5, 56], [-3, 58], [-1, 54], [1, 51]],
  /* Americas (for when the user drags around) */
  [[-168, 66], [-140, 70], [-125, 71], [-110, 68], [-95, 69], [-85, 66],
   [-80, 62], [-78, 58], [-65, 50], [-60, 46], [-70, 42], [-74, 39], [-76, 35],
   [-81, 31], [-81, 26], [-84, 30], [-89, 29], [-94, 29], [-97, 26], [-97, 22],
   [-94, 18], [-90, 21], [-87, 21], [-88, 16], [-83, 9], [-79, 9], [-83, 15],
   [-87, 13], [-92, 15], [-97, 16], [-102, 18], [-105, 20], [-110, 24],
   [-114, 30], [-117, 33], [-122, 37], [-124, 42], [-124, 48], [-130, 55],
   [-145, 60], [-158, 58], [-165, 60]],
  [[-79, 9], [-72, 12], [-64, 10], [-55, 6], [-50, 0], [-44, -3], [-35, -8],
   [-39, -13], [-40, -21], [-48, -26], [-52, -33], [-58, -39], [-65, -41],
   [-65, -45], [-67, -50], [-69, -54], [-71, -54], [-74, -50], [-73, -44],
   [-72, -37], [-71, -30], [-70, -20], [-70, -15], [-75, -10], [-79, -5], [-80, 1], [-77, 4]],
];

function pointInPoly(lng, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inIndia = (lng, lat) => pointInPoly(lng, lat, INDIA_POLY);
const inLand = (lng, lat) => LAND_POLYS.some((p) => pointInPoly(lng, lat, p));

export default function ThreeHeroGlobe({ onSelectRoute, onSelectDestination }) {
  const wrapRef = useRef(null);
  const canvasHostRef = useRef(null);
  const labelRefs = useRef({});
  const [activeNode, setActiveNode] = useState(DESTINATIONS.find((d) => d.id === 'goa'));
  const [activeRoute, setActiveRoute] = useState(POPULAR_ROUTES[0]);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, node: null });
  const [status, setStatus] = useState('idle'); // idle | loading | ready | fallback

  const cbRef = useRef({ onSelectRoute, onSelectDestination });
  cbRef.current = { onSelectRoute, onSelectDestination };
  const rotRef = useRef({ ...HOME });        // target rotation
  const apiRef = useRef(null);               // imperative API from the three scene

  const selectDestination = useCallback((dest, { focus = true } = {}) => {
    setActiveNode(dest);
    if (focus) rotRef.current = { y: -dest.lng * DEG, x: Math.max(-0.15, Math.min(0.85, dest.lat * DEG * 0.85)) };
    cbRef.current.onSelectDestination?.(dest);
  }, []);

  const focusRoute = useCallback((route) => {
    setActiveRoute(route);
    const to = DESTINATIONS.find((d) => d.id === route.to);
    const from = DESTINATIONS.find((d) => d.id === route.from);
    if (to && from) {
      setActiveNode(to);
      rotRef.current = { y: -((to.lng + from.lng) / 2) * DEG, x: ((to.lat + from.lat) / 2) * DEG * 0.85 };
    }
    cbRef.current.onSelectRoute?.(route);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const host = canvasHostRef.current;
    if (!wrap || !host) return undefined;

    let disposed = false;
    let started = false;
    let cleanupScene = null;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const init = async () => {
      if (started || disposed) return;
      started = true;
      setStatus('loading');
      let THREE;
      try {
        THREE = await import('three'); // code-split chunk, not in main bundle
      } catch {
        if (!disposed) setStatus('fallback');
        return;
      }
      if (disposed) return;

      try {
        cleanupScene = buildScene(THREE);
        if (!disposed) setStatus('ready');
      } catch {
        if (!disposed) setStatus('fallback');
      }
    };

    function buildScene(THREE) {
      const isMobile = Math.min(window.innerWidth, wrap.clientWidth) < 640;
      const R = 6.2;
      let raf = null;
      let visible = true;
      let lastT = performance.now();
      const clockStart = lastT;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('no webgl');
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
      renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0.4, 17.2);

      const tilt = new THREE.Group();   // rotation.x
      const spin = new THREE.Group();   // rotation.y
      tilt.add(spin);
      scene.add(tilt);
      tilt.rotation.x = HOME.x;
      spin.rotation.y = HOME.y;

      const disposables = [];
      const track = (o) => { disposables.push(o); return o; };

      const latLng = (lat, lng, r) => new THREE.Vector3(
        r * Math.cos(lat * DEG) * Math.sin(lng * DEG),
        r * Math.sin(lat * DEG),
        r * Math.cos(lat * DEG) * Math.cos(lng * DEG),
      );

      /* ---- soft halo sprite behind the globe (pink/blue glow on light bg) ---- */
      const haloCanvas = document.createElement('canvas');
      haloCanvas.width = haloCanvas.height = 512;
      const hctx = haloCanvas.getContext('2d');
      const hg = hctx.createRadialGradient(256, 256, 60, 256, 256, 256);
      hg.addColorStop(0, 'rgba(255,51,85,0.30)');
      hg.addColorStop(0.45, 'rgba(125,190,255,0.22)');
      hg.addColorStop(0.75, 'rgba(180,220,255,0.10)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      hctx.fillStyle = hg;
      hctx.fillRect(0, 0, 512, 512);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: track(new THREE.CanvasTexture(haloCanvas)), transparent: true, depthWrite: false,
      }));
      halo.scale.setScalar(R * 3.1);
      halo.position.z = -2.5;
      scene.add(halo);

      /* ---- ocean sphere: pale gradient + faint graticule + soft land tint ---- */
      const W = isMobile ? 1024 : 2048;
      const H = W / 2;
      const tex = document.createElement('canvas');
      tex.width = W; tex.height = H;
      const ctx = tex.getContext('2d');
      const og = ctx.createLinearGradient(0, 0, 0, H);
      og.addColorStop(0, '#F4FAFF');
      og.addColorStop(0.5, '#E2F0FF');
      og.addColorStop(1, '#EDF5FF');
      ctx.fillStyle = og;
      ctx.fillRect(0, 0, W, H);
      /* SphereGeometry u = (lng + 90) / 360 for our latLng() mapping */
      const px = (lng) => (((lng + 90) % 360 + 360) % 360) / 360 * W;
      const py = (lat) => (90 - lat) / 180 * H;
      const drawPoly = (poly, fill, stroke) => {
        for (const off of [-W, 0, W]) {
          ctx.beginPath();
          poly.forEach(([lng, lat], i) => {
            const x = px(lng) + off; const y = py(lat);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.closePath();
          if (fill) { ctx.fillStyle = fill; ctx.fill(); }
          if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = W / 1024; ctx.stroke(); }
        }
      };
      LAND_POLYS.forEach((p) => drawPoly(p, 'rgba(125,180,232,0.50)'));
      drawPoly(INDIA_POLY, 'rgba(255,140,165,0.60)', 'rgba(255,51,85,0.70)');
      ctx.strokeStyle = 'rgba(90,150,210,0.16)';
      ctx.lineWidth = 1;
      for (let lng = -180; lng < 180; lng += 20) {
        ctx.beginPath(); ctx.moveTo(px(lng), 0); ctx.lineTo(px(lng), H); ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 20) {
        ctx.beginPath(); ctx.moveTo(0, py(lat)); ctx.lineTo(W, py(lat)); ctx.stroke();
      }
      const oceanTex = track(new THREE.CanvasTexture(tex));
      oceanTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const ocean = new THREE.Mesh(
        track(new THREE.SphereGeometry(R, isMobile ? 48 : 72, isMobile ? 48 : 72)),
        track(new THREE.MeshBasicMaterial({ map: oceanTex })),
      );
      spin.add(ocean);
      const limb = new THREE.Mesh(
        track(new THREE.SphereGeometry(R * 1.002, isMobile ? 48 : 72, isMobile ? 48 : 72)),
        track(new THREE.ShaderMaterial({
          vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `varying vec3 vN; void main(){
            float f = pow(1.0 - abs(dot(vN, vec3(0.0,0.0,1.0))), 4.5);
            gl_FragColor = vec4(vec3(0.40,0.62,0.92), f * 0.20); }`,
          transparent: true, depthWrite: false,
        })),
      );
      spin.add(limb);

      /* ---- dotted landmass (Fibonacci sampling, point-in-polygon) ---- */
      const dotCanvas = document.createElement('canvas');
      dotCanvas.width = dotCanvas.height = 64;
      const dctx = dotCanvas.getContext('2d');
      const dg = dctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      dg.addColorStop(0, 'rgba(255,255,255,1)');
      dg.addColorStop(0.55, 'rgba(255,255,255,0.95)');
      dg.addColorStop(1, 'rgba(255,255,255,0)');
      dctx.fillStyle = dg;
      dctx.fillRect(0, 0, 64, 64);
      const dotTex = track(new THREE.CanvasTexture(dotCanvas));

      const samples = isMobile ? 9000 : 20000;
      const positions = [];
      const colors = [];
      const cLand = new THREE.Color('#4E8CC9');
      const cLand2 = new THREE.Color('#7FB4E4');
      const cIndiaA = new THREE.Color('#FF3355');
      const cIndiaB = new THREE.Color('#FF8A3D');
      const tmpC = new THREE.Color();
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < samples; i++) {
        const y = 1 - (i / (samples - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        const lat = Math.asin(y) / DEG;
        const lng = Math.atan2(Math.cos(theta) * rad, Math.sin(theta) * rad) / DEG;
        const india = inIndia(lng, lat);
        if (!india && !inLand(lng, lat)) continue;
        const p = latLng(lat, lng, R * 1.004);
        positions.push(p.x, p.y, p.z);
        if (india) tmpC.copy(cIndiaB).lerp(cIndiaA, THREE.MathUtils.clamp((lat - 8) / 27, 0, 1));
        else tmpC.copy(cLand).lerp(cLand2, ((i * 37) % 100) / 100);
        colors.push(tmpC.r, tmpC.g, tmpC.b);
      }
      const dotGeo = track(new THREE.BufferGeometry());
      dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      dotGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const dots = new THREE.Points(dotGeo, track(new THREE.PointsMaterial({
        size: isMobile ? 0.10 : 0.09, map: dotTex, vertexColors: true,
        transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true,
      })));
      spin.add(dots);

      /* ---- fresnel atmosphere rim ---- */
      const atmosphere = new THREE.Mesh(
        track(new THREE.SphereGeometry(R * 1.09, isMobile ? 40 : 56, isMobile ? 40 : 56)),
        track(new THREE.ShaderMaterial({
          vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `varying vec3 vN; void main(){
            float f = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 2.6);
            vec3 col = mix(vec3(0.45,0.72,1.0), vec3(1.0,0.35,0.52), 0.35);
            gl_FragColor = vec4(col, f * 0.60); }`,
          side: THREE.BackSide, transparent: true, depthWrite: false,
        })),
      );
      tilt.add(atmosphere);

      /* ---- lights ---- */
      scene.add(new THREE.HemisphereLight(0xffffff, 0xd6e9ff, 1.9));
      scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const sun = new THREE.DirectionalLight(0xffffff, 1.1);
      sun.position.set(8, 6, 10);
      scene.add(sun);
      const rim = new THREE.DirectionalLight(0xff8fab, 0.55);
      rim.position.set(-9, -3, 6);
      scene.add(rim);

      /* ---- destination markers ---- */
      const ringCanvas = document.createElement('canvas');
      ringCanvas.width = ringCanvas.height = 128;
      const rctx = ringCanvas.getContext('2d');
      rctx.strokeStyle = 'rgba(255,51,85,0.95)';
      rctx.lineWidth = 7;
      rctx.beginPath(); rctx.arc(64, 64, 46, 0, Math.PI * 2); rctx.stroke();
      rctx.fillStyle = '#ffffff';
      rctx.beginPath(); rctx.arc(64, 64, 17, 0, Math.PI * 2); rctx.fill();
      rctx.fillStyle = PINK;
      rctx.beginPath(); rctx.arc(64, 64, 10, 0, Math.PI * 2); rctx.fill();
      const ringTex = track(new THREE.CanvasTexture(ringCanvas));

      const markerGroup = new THREE.Group();
      spin.add(markerGroup);
      const hitMeshes = [];
      const markerSprites = new Map();
      const hitGeo = track(new THREE.SphereGeometry(0.42, 10, 10));
      const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
      DESTINATIONS.forEach((dest) => {
        const pos = latLng(dest.lat, dest.lng, R * 1.015);
        const sprite = new THREE.Sprite(track(new THREE.SpriteMaterial({
          map: ringTex, transparent: true, depthWrite: false,
        })));
        sprite.position.copy(pos);
        sprite.scale.setScalar(0.40);
        markerGroup.add(sprite);
        markerSprites.set(dest.id, sprite);
        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.position.copy(pos);
        hit.userData.dest = dest;
        markerGroup.add(hit);
        hitMeshes.push(hit);
      });

      /* ---- arcs + travelling pulses ---- */
      const arcGroup = new THREE.Group();
      spin.add(arcGroup);
      const pulses = [];
      const arcPairs = [
        ...POPULAR_ROUTES.map((r) => [r.from, r.to, true]),
        ...EXTRA_ARCS.map(([a, b]) => [a, b, false]),
      ];
      arcPairs.forEach(([fromId, toId, main], idx) => {
        const a = DESTINATIONS.find((d) => d.id === fromId);
        const b = DESTINATIONS.find((d) => d.id === toId);
        if (!a || !b) return;
        const p1 = latLng(a.lat, a.lng, R * 1.015);
        const p2 = latLng(b.lat, b.lng, R * 1.015);
        const dist = p1.distanceTo(p2);
        const mid = p1.clone().add(p2).multiplyScalar(0.5)
          .normalize().multiplyScalar(R + dist * 0.34);
        const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
        const tubeGeo = track(new THREE.TubeGeometry(curve, isMobile ? 36 : 56, main ? 0.030 : 0.018, 6, false));
        /* pink -> orange gradient along the tube */
        const posAttr = tubeGeo.attributes.position;
        const cols = new Float32Array(posAttr.count * 3);
        const radial = 7; // tubularSegments rows of (radialSegments+1)
        for (let i = 0; i < posAttr.count; i++) {
          const t = Math.floor(i / radial) / (isMobile ? 36 : 56);
          tmpC.copy(cIndiaA).lerp(cIndiaB, t);
          cols[i * 3] = tmpC.r; cols[i * 3 + 1] = tmpC.g; cols[i * 3 + 2] = tmpC.b;
        }
        tubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        const tube = new THREE.Mesh(tubeGeo, track(new THREE.MeshBasicMaterial({
          vertexColors: true, transparent: true, opacity: main ? 0.98 : 0.70,
        })));
        arcGroup.add(tube);

        const pulse = new THREE.Sprite(track(new THREE.SpriteMaterial({
          map: dotTex, color: 0xff3355, transparent: true, depthWrite: false,
        })));
        pulse.scale.setScalar(main ? 0.44 : 0.32);
        arcGroup.add(pulse);
        pulses.push({ curve, pulse, speed: 0.16 + (idx % 5) * 0.025, offset: (idx * 0.37) % 1 });
      });

      /* ---- interaction: drag / hover / tap ---- */
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let dragging = false;
      let downAt = null;
      let moved = 0;
      let lastInteract = performance.now();
      let hoveredId = null;

      const pick = (e) => {
        const rect = wrap.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        /* ignore markers on the far side of the globe */
        for (const h of hits) {
          const world = new THREE.Vector3();
          h.object.getWorldPosition(world);
          if (world.clone().sub(tilt.position).normalize().z > 0.12) return h.object.userData.dest;
        }
        return null;
      };

      const onDown = (e) => {
        dragging = true; moved = 0;
        downAt = { x: e.clientX, y: e.clientY };
        lastInteract = performance.now();
        wrap.setPointerCapture?.(e.pointerId);
      };
      const onMove = (e) => {
        if (dragging && downAt) {
          const dx = e.clientX - downAt.x;
          const dy = e.clientY - downAt.y;
          moved += Math.abs(dx) + Math.abs(dy);
          rotRef.current.y += dx * 0.0052;
          rotRef.current.x = THREE.MathUtils.clamp(rotRef.current.x + dy * 0.0038, -0.25, 1.0);
          downAt = { x: e.clientX, y: e.clientY };
          lastInteract = performance.now();
          setTooltip((t) => (t.visible ? { ...t, visible: false } : t));
          requestRender();
        } else if (e.pointerType === 'mouse') {
          const dest = pick(e);
          hoveredId = dest?.id || null;
          wrap.style.cursor = dest ? 'pointer' : 'grab';
          if (dest) {
            const rect = wrap.getBoundingClientRect();
            setTooltip({ visible: true, x: e.clientX - rect.left, y: e.clientY - rect.top, node: dest });
          } else {
            setTooltip((t) => (t.visible ? { ...t, visible: false } : t));
          }
        }
      };
      const onUp = (e) => {
        const wasDrag = moved > 7;
        dragging = false; downAt = null;
        lastInteract = performance.now();
        if (!wasDrag) {
          const dest = pick(e);
          if (dest) selectDestination(dest);
        }
      };
      const onLeave = () => setTooltip((t) => (t.visible ? { ...t, visible: false } : t));
      wrap.addEventListener('pointerdown', onDown);
      wrap.addEventListener('pointermove', onMove);
      wrap.addEventListener('pointerup', onUp);
      wrap.addEventListener('pointerleave', onLeave);

      /* ---- sizing ---- */
      const resize = () => {
        const w = wrap.clientWidth; const h = wrap.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const fitH = (R / Math.tan(camera.fov * DEG / 2)) * 1.04;
        const fitW = (R / (Math.tan(camera.fov * DEG / 2) * camera.aspect)) * 0.99;
        camera.position.z = Math.max(fitH, fitW);
        tilt.position.x = camera.aspect < 0.85 ? 0.85 : 1.05;
        tilt.position.y = camera.aspect < 0.85 ? 0.95 : 0.15;
        camera.updateProjectionMatrix();
        requestRender();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);
      resize();

      /* ---- labels (manual projection, direct DOM writes) ---- */
      const labelVec = new THREE.Vector3();
      const updateLabels = () => {
        const w = wrap.clientWidth; const h = wrap.clientHeight;
        for (const id of LABELLED) {
          const el = labelRefs.current[id];
          const sprite = markerSprites.get(id);
          if (!el || !sprite) continue;
          sprite.getWorldPosition(labelVec);
          const facing = labelVec.clone().normalize().z;
          labelVec.project(camera);
          const x = (labelVec.x * 0.5 + 0.5) * w;
          const y = (-labelVec.y * 0.5 + 0.5) * h;
          const show = facing > 0.32 && labelVec.z < 1;
          el.style.opacity = show ? String(Math.min(1, (facing - 0.32) * 3)) : '0';
          const [ox, oy] = LABEL_OFFSET[id] || [0, 0];
          el.style.transform = `translate(-50%,-130%) translate(${(x + ox).toFixed(1)}px,${(y + oy).toFixed(1)}px)`;
        }
      };

      /* ---- render loop with visibility / reduced-motion gating ---- */
      function frame(now) {
        raf = null;
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        const t = (now - clockStart) / 1000;

        if (!reducedMotion && !dragging && now - lastInteract > 2600) {
          /* gentle sway around India instead of spinning it away */
          const swayTarget = HOME.y + Math.sin(t * 0.13) * 0.30;
          rotRef.current.y += (swayTarget - rotRef.current.y) * Math.min(1, dt * 0.55);
          rotRef.current.x += (HOME.x - rotRef.current.x) * Math.min(1, dt * 0.4);
        }
        const k = reducedMotion ? 1 : 1 - Math.pow(0.0018, dt); // frame-rate independent damping
        spin.rotation.y += (rotRef.current.y - spin.rotation.y) * k;
        tilt.rotation.x += (rotRef.current.x - tilt.rotation.x) * k;

        if (!reducedMotion) {
          for (const p of pulses) {
            const u = (t * p.speed + p.offset) % 1;
            p.pulse.position.copy(p.curve.getPoint(u));
            const fade = Math.sin(u * Math.PI);
            p.pulse.material.opacity = 0.15 + fade * 0.55;
          }
          const pulseScale = 0.40 + Math.sin(t * 3.2) * 0.04;
          markerSprites.forEach((sprite, id) => {
            sprite.scale.setScalar(id === hoveredId ? 0.62 : pulseScale);
          });
        } else {
          pulses.forEach((p) => p.pulse.position.copy(p.curve.getPoint(0.5)));
        }

        renderer.render(scene, camera);
        updateLabels();

        if (visible && !document.hidden && !reducedMotion) raf = requestAnimationFrame(frame);
      }
      function requestRender() {
        if (raf == null && visible && !document.hidden) {
          lastT = performance.now();
          raf = requestAnimationFrame(frame);
        }
      }
      apiRef.current = { requestRender };

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestRender();
        else if (raf != null) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: 0.02 });
      io.observe(wrap);

      const onVis = () => {
        if (document.hidden) { if (raf != null) { cancelAnimationFrame(raf); raf = null; } }
        else requestRender();
      };
      document.addEventListener('visibilitychange', onVis);
      requestRender();

      return () => {
        if (raf != null) cancelAnimationFrame(raf);
        io.disconnect(); ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        wrap.removeEventListener('pointerdown', onDown);
        wrap.removeEventListener('pointermove', onMove);
        wrap.removeEventListener('pointerup', onUp);
        wrap.removeEventListener('pointerleave', onLeave);
        disposables.forEach((d) => d.dispose?.());
        renderer.dispose();
        renderer.domElement.remove();
        apiRef.current = null;
      };
    }

    /* Lazy-init only when the section approaches the viewport */
    const lazyIo = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { lazyIo.disconnect(); init(); }
    }, { rootMargin: '240px' });
    lazyIo.observe(wrap);

    return () => {
      disposed = true;
      lazyIo.disconnect();
      cleanupScene?.();
    };
  }, [selectDestination]);

  /* Keep the scene rendering while a focus animation settles (reduced-motion) */
  useEffect(() => { apiRef.current?.requestRender(); }, [activeNode, activeRoute]);

  return (
    <div className="relative w-full h-[540px] sm:h-[620px] lg:h-[680px] select-none overflow-hidden bg-[radial-gradient(ellipse_at_50%_38%,#FFFFFF_0%,#F2F8FF_46%,#E4F0FE_78%,#FDEEF2_100%)]">
      {/* dotted world-map style backdrop flecks */}
      <div aria-hidden className="absolute inset-0 opacity-[0.35] bg-[radial-gradient(circle,#B9D6F2_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

      <div ref={wrapRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" role="img"
        aria-label="Interactive 3D globe of India with travel routes between destinations. Drag to rotate, tap a city to select it.">
        <div ref={canvasHostRef} className="absolute inset-0" />

        {/* permanent city labels */}
        {status === 'ready' && LABELLED.map((id) => {
          const dest = DESTINATIONS.find((d) => d.id === id);
          return (
            <span key={id} ref={(el) => { labelRefs.current[id] = el; }}
              className={`${(id === 'goa' || id === 'bangalore') ? 'hidden sm:block' : ''} absolute left-0 top-0 z-10 pointer-events-none whitespace-nowrap rounded-full bg-white/85 backdrop-blur px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#26314A] shadow-sm ring-1 ring-[#FF3355]/25 will-change-transform`}>
              {dest.name}
            </span>
          );
        })}

        {(status === 'idle' || status === 'loading') && (
          <div className="absolute inset-0 grid place-items-center" aria-live="polite">
            <div className="relative h-56 w-56 sm:h-72 sm:w-72 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFFFFF,#CFE6FF_55%,#FFD3DE_100%)] shadow-[0_30px_70px_rgba(70,130,200,0.28)] animate-pulse">
              <span className="absolute inset-0 grid place-items-center text-xs font-semibold text-[#5B7CA6]">
                Loading India globe…
              </span>
            </div>
          </div>
        )}

        {status === 'fallback' && (
          <div className="absolute inset-0 grid place-items-center px-6">
            <div className="max-w-md text-center">
              <div className="mx-auto mb-4 h-40 w-40 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFFFFF,#CFE6FF_55%,#FFD3DE_100%)] shadow-[0_24px_55px_rgba(70,130,200,0.28)] grid place-items-center">
                <MapPin className="h-10 w-10 text-[#FF3355]" />
              </div>
              <p className="text-sm font-semibold text-[#26314A]">3D globe unavailable on this device</p>
              <p className="mt-1 text-xs text-[#5B6575]">WebGL could not start — pick a destination instead:</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {DESTINATIONS.slice(0, 10).map((d) => (
                  <button key={d.id} onClick={() => selectDestination(d, { focus: false })}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#26314A] ring-1 ring-[#E3EAF4] shadow-sm hover:ring-[#FF3355]/50">
                    {d.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* top status / hint pills */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-start justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-md ring-1 ring-[#E3EAF4] px-3.5 py-1.5 shadow-[0_8px_24px_rgba(38,49,74,0.10)] text-xs">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-bold text-[#26314A]">Live Travel Network</span>
          <span className="hidden sm:inline font-semibold text-[#FF3355]">1,480+ explorers active</span>
        </div>
        <div className="hidden md:flex pointer-events-auto items-center gap-1.5 rounded-full bg-white/85 backdrop-blur-md ring-1 ring-[#E3EAF4] px-3.5 py-1.5 shadow-[0_8px_24px_rgba(38,49,74,0.10)] text-xs font-medium text-[#5B6575]">
          <Rotate3d className="h-3.5 w-3.5 text-[#FF3355]" />
          Drag to orbit India · Tap a city
        </div>
      </div>

      {/* active destination card */}
      {activeNode && status !== 'fallback' && (
        <div className="absolute left-3 bottom-[5.25rem] sm:left-6 sm:bottom-24 z-20 w-44 sm:w-64 rounded-2xl bg-white/90 backdrop-blur-xl ring-1 ring-white shadow-[0_18px_45px_rgba(38,49,74,0.16)] p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="whitespace-nowrap rounded-full bg-[#FF3355]/10 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#FF3355] ring-1 ring-[#FF3355]/25">
              {activeNode.tag}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
              <Users className="h-3 w-3" />{activeNode.travellers}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-display font-extrabold leading-tight text-[#14181F]">{activeNode.name}</h3>
          <p className="mt-0.5 text-xs text-[#5B6575]">{activeNode.state}, India · Best: {activeNode.bestTime}</p>
          <button
            onClick={() => cbRef.current.onSelectDestination?.(activeNode)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF3355] px-3 py-2 text-xs font-bold text-white shadow-[0_10px_24px_rgba(255,51,85,0.35)] transition hover:bg-[#F0264A] active:scale-[0.98]">
            Explore {activeNode.name} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* route pills */}
      <div className="absolute bottom-4 sm:bottom-6 left-0 right-0 z-20 flex justify-center px-3 pointer-events-none">
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl bg-white/85 backdrop-blur-xl ring-1 ring-[#E3EAF4] px-2 py-2 shadow-[0_16px_40px_rgba(38,49,74,0.14)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="flex items-center gap-1 whitespace-nowrap px-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#8A94A6]">
            <Sparkles className="h-3 w-3 text-[#FF3355]" /> Routes
          </span>
          {POPULAR_ROUTES.map((route) => (
            <button key={route.id} onClick={() => focusRoute(route)}
              aria-pressed={activeRoute?.id === route.id}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] sm:text-xs font-bold transition active:scale-[0.97] ${
                activeRoute?.id === route.id
                  ? 'bg-[#FF3355] text-white shadow-[0_8px_20px_rgba(255,51,85,0.38)]'
                  : 'bg-[#F2F6FC] text-[#3D4A63] ring-1 ring-[#E3EAF4] hover:bg-[#FFE9EE] hover:text-[#FF3355]'
              }`}>
              <Navigation className="h-3 w-3 rotate-45" />
              {route.label}
              <span className="hidden xl:inline text-[10px] font-semibold opacity-70">{route.duration}</span>
            </button>
          ))}
        </div>
      </div>

      {/* hover tooltip */}
      {tooltip.visible && tooltip.node && (
        <div className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-xl bg-[#14181F]/92 backdrop-blur px-3 py-2 shadow-xl ring-1 ring-white/10"
          style={{ left: tooltip.x, top: tooltip.y }}>
          <div className="flex items-center gap-1.5 text-xs font-bold text-white whitespace-nowrap">
            <MapPin className="h-3.5 w-3.5 text-[#FF7A93]" />{tooltip.node.name}
          </div>
          <p className="whitespace-nowrap text-[10px] text-white/70">
            {tooltip.node.state} · {tooltip.node.travellers} buddies · tap to set search
          </p>
        </div>
      )}

      <span className="sr-only"><Compass /> Interactive globe</span>
    </div>
  );
}
