import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { createPlanterRenderer, type PlanterShape } from "@/lib/planter3d";

const forms = [
  { id: "bowl", name: "Bowl", category: "BOWL", preview: "/images/BOWL/WhatsApp Image 2025-11-27 at 15.03.26_3f244b04.jpg" },
  { id: "cylinder", name: "Cylinder", category: "CYLINDER", preview: "/images/CYLINDER/IMG20230204100951.jpg" },
  { id: "urn", name: "Urn", category: "URNS", preview: "/images/URNS/WhatsApp Image 2025-11-27 at 15.02.41_685f11f2.jpg" },
] as const;

const finishes = [
  { name: "Terracotta", swatch: "#ad654a", color: [0.63, 0.32, 0.22] },
  { name: "Sandstone", swatch: "#d7c3a0", color: [0.77, 0.66, 0.52] },
  { name: "Moss", swatch: "#788365", color: [0.41, 0.47, 0.34] },
  { name: "Charcoal", swatch: "#404642", color: [0.24, 0.26, 0.24] },
] as const;

const initialRotation = { yaw: -0.24, pitch: 0.46 };

export default function FormStudio() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createPlanterRenderer>>(null);
  const redraw = useRef<() => void>();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [near, setNear] = useState(false);
  const [form, setForm] = useState<PlanterShape>("bowl");
  const [finish, setFinish] = useState(0);
  const [rotation, setRotation] = useState(initialRotation);
  const start = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const selected = forms.find(({ id }) => id === form)!;

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "320px" });
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!near || !element) return;
    const restore = () => {
      renderer.current = createPlanterRenderer(element);
      setAvailable(Boolean(renderer.current));
    };
    const lose = (event: Event) => {
      event.preventDefault();
      renderer.current = null;
      setAvailable(false);
    };
    restore();
    element.addEventListener("webglcontextlost", lose);
    element.addEventListener("webglcontextrestored", restore);
    return () => {
      element.removeEventListener("webglcontextlost", lose);
      element.removeEventListener("webglcontextrestored", restore);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [near]);

  useEffect(() => {
    if (!available || !canvas.current) return;
    const draw = () => renderer.current?.draw(form, finishes[finish].color, rotation.yaw, rotation.pitch);
    redraw.current = draw;
    draw();
    return () => { redraw.current = undefined; };
  }, [available, form, finish, rotation]);

  useEffect(() => {
    if (!stage.current || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => redraw.current?.());
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  function turn(yaw: number, pitch = 0) {
    setRotation((position) => ({
      yaw: position.yaw + yaw,
      pitch: Math.max(-0.3, Math.min(1.2, position.pitch + pitch)),
    }));
  }

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    if (!start.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const origin = start.current;
    setRotation({
      yaw: origin.yaw + (event.clientX - origin.x) * 0.012,
      pitch: Math.max(-0.3, Math.min(1.2, origin.pitch + (event.clientY - origin.y) * 0.011)),
    });
  }

  return (
    <div className="form-grid">
      <div className="form-copy">
        <p className="eyebrow"><span /> Interactive 3D</p>
        <h2>Make it <em>yours.</em></h2>
        <p>Explore three planter forms and see how a different finish changes the look.</p>
        <div className="form-fields">
          <fieldset>
            <legend>Shape</legend>
            <div className="form-shapes">
              {forms.map(({ id, name }) => <button type="button" key={id} aria-pressed={form === id} onClick={() => { setForm(id); setRotation(initialRotation); }}>{name}</button>)}
            </div>
          </fieldset>
          {available && <fieldset>
            <legend>Finish <span aria-live="polite">{finishes[finish].name}</span></legend>
            <div className="finish-swatches">
              {finishes.map(({ swatch, name }, index) => (
                <button type="button" key={name} aria-pressed={finish === index} aria-label={name} title={name} onClick={() => setFinish(index)}>
                  <span style={{ backgroundColor: swatch }} />
                </button>
              ))}
            </div>
          </fieldset>}
        </div>
        <Link to={`/products?shape=${selected.category}`} className="text-arrow" viewTransition>View this shape <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>

      <div className="form-stage" ref={stage}>
        <div className="form-stage-title"><Box size={16} aria-hidden="true" /> {selected.name} planter</div>
        <canvas ref={canvas} className={available ? "form-canvas" : "form-canvas is-hidden"}
          tabIndex={available ? 0 : -1} aria-label="3D planter. Use arrow keys to rotate and tilt." aria-hidden={!available}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = { x: event.clientX, y: event.clientY, ...rotation };
          }}
          onPointerMove={drag}
          onLostPointerCapture={() => { start.current = null; }}
          onKeyDown={(event) => {
            const steps: Record<string, [number, number]> = {
              ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.14], ArrowDown: [0, -0.14],
            };
            const step = steps[event.key];
            if (!step) return;
            event.preventDefault();
            turn(...step);
          }}
        />
        {available === false && <img className="form-preview" src={selected.preview} alt={`${selected.name} planter`} />}
        {available && <div className="form-stage-controls">
          <span>Drag to rotate</span>
          <div>
            <button type="button" aria-label="Rotate left" onClick={() => turn(-0.25)}><ArrowLeft size={17} aria-hidden="true" /></button>
            <button type="button" aria-label="Reset view" onClick={() => setRotation(initialRotation)}><RotateCcw size={16} aria-hidden="true" /></button>
            <button type="button" aria-label="Rotate right" onClick={() => turn(0.25)}><ArrowRight size={17} aria-hidden="true" /></button>
          </div>
        </div>}
      </div>
    </div>
  );
}
