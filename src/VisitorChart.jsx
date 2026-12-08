import { useEffect, useRef, useState } from 'react';
import { Box, ChartNoAxesColumn, MoveHorizontal } from 'lucide-react';
import { compactVisitors, signed, yearChange } from './data.js';

const M = 1_000_000;
const TICKS = [0, 5, 10, 15, 20];
const COLORS = ['#70ecd0', '#7d79eb'];

function FlatBars({ rows, years, selected, onSelect }) {
  return <div className="flat-chart" aria-label="Visitor comparison bar chart">
    <div className="flat-axis" aria-hidden="true">{[...TICKS].reverse().map((tick) => <span key={tick}>{tick}M</span>)}</div>
    <div className="flat-plot">
      <div className="flat-grid" aria-hidden="true">{TICKS.map((tick) => <i key={tick} />)}</div>
      {rows.map((row, index) => <div className="flat-group" key={row.month}>
        <div className="flat-pair">
          {[row.current, row.previous].map((value, series) => <button key={series} type="button"
            aria-label={`${row.month} ${years[series]}: ${compactVisitors(value)} visitors`}
            aria-pressed={selected === index} title={`${years[series]} · ${compactVisitors(value)} visitors`}
            style={{ height: `${value / (20 * M) * 100}%`, '--bar-color': COLORS[series] }}
            onClick={() => onSelect(index)} />)}
        </div>
        <span>{row.month === 'Jan' ? 'Jan' : `Jan–${row.month}`}</span>
      </div>)}
    </div>
  </div>;
}

function SpatialBars({ rows, years, selected, onSelect, onUnavailable }) {
  const frameRef = useRef(null);
  const axesRef = useRef(null);
  const labelRef = useRef(null);
  const selectionRef = useRef(selected);
  const sceneRef = useRef(null);
  const [hovered, setHovered] = useState(null);

  useEffect(() => {
    selectionRef.current = selected;
    sceneRef.current?.();
  }, [selected]);

  useEffect(() => {
    const frame = frameRef.current;
    let cancelled = false;
    let dispose;

    import('three').then((THREE) => {
      if (cancelled) return;
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      } catch {
        onUnavailable();
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x0d1624, 0);
      const canvas = renderer.domElement;
      canvas.setAttribute('aria-hidden', 'true');
      frame.prepend(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 80);
      const toHeight = (value) => value / M * 0.19;
      const positions = rows.map((_, index) => (index - (rows.length - 1) / 2) * 2.45);
      const edge = 4.3;

      const gridPoints = [];
      TICKS.forEach((tick) => {
        const y = toHeight(tick * M);
        gridPoints.push(-edge, y, -0.85, edge, y, -0.85, -edge, y, -0.85, -edge, y, 0.9);
      });
      for (let x = -edge; x <= edge + 0.01; x += edge / 5) gridPoints.push(x, 0, -0.85, x, 0, 0.9);
      gridPoints.push(-edge, 0, 0.9, edge, 0, 0.9, -edge, 0, 0, edge, 0, 0);
      const gridGeometry = new THREE.BufferGeometry();
      gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
      scene.add(new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({ color: 0x2b4054, transparent: true, opacity: 0.77 })));

      const bars = [];
      const materialColors = [
        [0x239d8e, 0x45b8a3, 0x9dffe7, 0x1e7b75, 0x67dfc4, 0x4cb5a9],
        [0x4643a4, 0x5e5bc0, 0xa3a0fc, 0x4a44a1, 0x7b75e6, 0x5d58b9],
      ];
      rows.forEach((row, group) => {
        [row.current, row.previous].forEach((value, series) => {
          const height = toHeight(value);
          const geometry = new THREE.BoxGeometry(0.69, height, 0.85);
          const materials = materialColors[series].map((color) => new THREE.MeshBasicMaterial({ color }));
          const bar = new THREE.Mesh(geometry, materials);
          bar.position.set(positions[group] + (series === 0 ? -0.44 : 0.44), height * 0.5, 0);
          const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: COLORS[series], transparent: true }));
          bar.add(outline);
          bar.userData = { group, series, value, outline };
          bars.push(bar);
          scene.add(bar);
        });
      });

      const vector = new THREE.Vector3();
      const pointer = new THREE.Vector2();
      const ray = new THREE.Raycaster();
      let drag;
      let yaw = 0.23;
      let pitch = 0.27;

      function place(element, x, y, z) {
        vector.set(x, y, z).project(camera);
        element.style.left = `${(vector.x + 1) * 50}%`;
        element.style.top = `${(1 - vector.y) * 50}%`;
      }

      function draw() {
        const { clientWidth: width, clientHeight: height } = frame;
        if (!width || !height) return;
        const ratio = width / height;
        const span = Math.max(4.95, 10.7 / ratio);
        camera.left = -span * ratio / 2;
        camera.right = span * ratio / 2;
        camera.top = span / 2;
        camera.bottom = -span / 2;
        camera.position.set(15 * Math.sin(yaw) * Math.cos(pitch), 1.65 + 15 * Math.sin(pitch), 15 * Math.cos(yaw) * Math.cos(pitch));
        camera.lookAt(-0.2, 1.58, 0);
        camera.updateProjectionMatrix();
        bars.forEach((bar) => {
          bar.userData.outline.material.opacity = bar.userData.group === selectionRef.current ? 0.79 : 0.28;
        });
        renderer.render(scene, camera);
        [...axesRef.current.children].forEach((el, index) => place(el, -edge - 0.26, toHeight(TICKS[index] * M), -0.85));
        [...labelRef.current.children].forEach((el, index) => place(el, positions[index], -0.22, 1.11));
      }

      const observer = new ResizeObserver(() => {
        renderer.setSize(frame.clientWidth, frame.clientHeight, false);
        draw();
      });
      observer.observe(frame);
      sceneRef.current = draw;

      function intersect(event) {
        const box = canvas.getBoundingClientRect();
        pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
        ray.setFromCamera(pointer, camera);
        return ray.intersectObjects(bars, false)[0]?.object.userData;
      }

      function start(event) {
        if (event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
        canvas.setPointerCapture(event.pointerId);
      }

      function move(event) {
        if (drag) {
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (Math.hypot(dx, dy) < 4 && !drag.moved) return;
          drag.moved = true;
          setHovered(null);
          yaw = THREE.MathUtils.clamp(drag.yaw + dx * 0.007, -0.55, 0.65);
          pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.005, 0.09, 0.55);
          draw();
          return;
        }
        const hit = intersect(event);
        setHovered(hit ?? null);
      }

      function end(event) {
        if (drag && !drag.moved) {
          const hit = intersect(event);
          if (hit) onSelect(hit.group);
        }
        drag = undefined;
      }

      function leave() { setHovered(null); }
      function cancel() { drag = undefined; leave(); }
      function lost(event) { event.preventDefault(); onUnavailable(); }

      canvas.addEventListener('pointerdown', start);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', cancel);
      canvas.addEventListener('pointerleave', leave);
      canvas.addEventListener('webglcontextlost', lost);

      dispose = () => {
        observer.disconnect();
        sceneRef.current = null;
        canvas.removeEventListener('webglcontextlost', lost);
        scene.traverse((object) => {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material?.dispose());
        });
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
    }).catch(() => { if (!cancelled) onUnavailable(); });

    return () => { cancelled = true; dispose?.(); };
  }, [onSelect, onUnavailable, rows]);

  return <div className="spatial-chart" ref={frameRef}>
    <div ref={axesRef} className="spatial-ticks" aria-hidden="true">{TICKS.map((tick) => <span key={tick}>{tick}M</span>)}</div>
    <div ref={labelRef} className="spatial-labels" aria-hidden="true">{rows.map((row) => <span key={row.month}>{row.month === 'Jan' ? 'Jan' : `Jan–${row.month}`}</span>)}</div>
    {hovered && <div className="bar-tooltip" aria-hidden="true">
      {rows[hovered.group].month === 'Jan' ? 'Jan' : `Jan–${rows[hovered.group].month}`} {years[hovered.series]} <strong>{compactVisitors(hovered.value)}</strong>
    </div>}
  </div>;
}

export default function VisitorChart({ period, mode, setMode, selected, setSelected, webgl, disableWebgl }) {
  const { checkpoints, years } = period;
  const row = checkpoints[selected];
  const change = yearChange(row.current, row.previous);
  const use3D = mode === '3D' && webgl;

  return <section className="panel demand-panel" id="visitor-demand" aria-labelledby="visitor-title">
    <div className="panel-heading">
      <div><h3 id="visitor-title">Visitor demand</h3><p>Cumulative international overnight visitors</p></div>
      <div className="mode-switch" role="group" aria-label="Chart view">
        <button type="button" aria-pressed={use3D} disabled={!webgl} onClick={() => setMode('3D')}><Box size={15} /> 3D</button>
        <button type="button" aria-pressed={!use3D} onClick={() => setMode('2D')}><ChartNoAxesColumn size={15} /> 2D</button>
      </div>
    </div>
    <div className="chart-meta"><div className="legend">{years.map((year, index) => <span key={year}><i style={{ background: COLORS[index] }} />{year}</span>)}</div>
      {use3D && <span className="chart-tip"><MoveHorizontal size={14} /> Drag to rotate</span>}
      {!webgl && <span className="chart-tip">2D view · WebGL unavailable</span>}
    </div>
    {use3D ? <SpatialBars rows={checkpoints} years={years} selected={selected} onSelect={setSelected} onUnavailable={disableWebgl} /> :
      <FlatBars rows={checkpoints} years={years} selected={selected} onSelect={setSelected} />}
    <div className="chart-detail">
      <div className="checkpoint-switch" role="group" aria-label="Reporting checkpoint">
        {checkpoints.map((item, index) => <button key={item.month} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.month}</button>)}
      </div>
      <p aria-live="polite"><strong>{compactVisitors(row.current)}</strong> vs {compactVisitors(row.previous)} <span className={change < 0 ? 'negative-text' : 'positive-text'}>{signed(change)}%</span></p>
    </div>
  </section>;
}
