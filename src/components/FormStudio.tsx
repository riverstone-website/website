import { SiteLink as Link } from "@/content/site";
import { imagePosition, useSite } from "@/content/store";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, RotateCcw } from "lucide-react";
import { HexColorPicker } from "react-colorful";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { createPlanterRenderer, type PlanterShape } from "@/lib/planter3d";

const forms = [
  { id: "bowl", category: "BOWL" },
  { id: "cylinder", category: "CYLINDER" },
  { id: "urn", category: "URNS" },
  { id: "rectangle", category: "RECT" },
] as const;

const sampleColours = ["#ad654a", "#d7c3a0", "#788365", "#404642"];

const initialRotation = { yaw: -0.24, pitch: 0.46 };

export default function FormStudio() {
  const { text, photo } = useSite();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createPlanterRenderer>>(null);
  const redraw = useRef<() => void>();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [near, setNear] = useState(false);
  const [form, setForm] = useState<PlanterShape>("bowl");
  const [colour, setColour] = useState(sampleColours[0]);
  const [rotation, setRotation] = useState(initialRotation);
  const start = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const selected = forms.find(({ id }) => id === form)!;
  const preview = photo("home.viewer", form);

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
    const hex = Number.parseInt(colour.slice(1), 16);
    const rgb = [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255] as const;
    const draw = () => renderer.current?.draw(form, rgb, rotation.yaw, rotation.pitch);
    redraw.current = draw;
    draw();
    return () => { redraw.current = undefined; };
  }, [available, form, colour, rotation]);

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
        <p className="eyebrow"><span />{" " + text("home.viewer", "paragraph")}</p>
        <h2>{text("home.viewer", "heading") + " "}<em>{text("home.viewer", "accent")}</em></h2>
        <p>{text("home.viewer", "paragraph2")}</p>
        <div className="form-fields">
          <fieldset>
            <legend>{text("home.viewer", "label")}</legend>
            <div className="form-shapes">
              {forms.map(({ id }) => <button type="button" key={id} aria-pressed={form === id} onClick={() => { setForm(id); setRotation(initialRotation); }}>{text("home.viewer", id)}</button>)}
            </div>
          </fieldset>
          {available && <fieldset>
            <legend>{text("home.viewer", "label2")}</legend>
            <div className="colour-swatches">
              {sampleColours.map((swatch) => (
                <button type="button" key={swatch} aria-pressed={colour === swatch} aria-label={text("home.viewer", "swatchLabel") + " " + swatch} onClick={() => setColour(swatch)}>
                  <span style={{ backgroundColor: swatch }} />
                </button>
              ))}
              <Popover>
                <PopoverTrigger type="button" className="custom-colour">
                  <span aria-hidden="true" style={sampleColours.includes(colour) ? undefined : { background: colour }} />
                  {text("home.viewer", "label3")}
                </PopoverTrigger>
                <PopoverContent align="start" sideOffset={8} className="studio-colour-picker" aria-label={text("home.viewer", "label3")}>
                  <HexColorPicker color={colour} onChange={setColour} />
                </PopoverContent>
              </Popover>
            </div>
          </fieldset>}
        </div>
        <Link to={`/products?shape=${selected.category}`} className="text-arrow" viewTransition>{text("home.viewer", "button") + " "}<ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>

      <div className="form-stage" ref={stage}>
        <div className="form-stage-title"><Box size={16} aria-hidden="true" /> {text("home.viewer", form)}{" " + text("home.viewer", "text2")}</div>
        <canvas ref={canvas} className={available ? "form-canvas" : "form-canvas is-hidden"}
          tabIndex={available ? 0 : -1} aria-label={text("home.viewer", "accessibleLabel")} aria-hidden={!available}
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
        {available === false && <img className="form-preview" data-shape={form} src={preview.src} alt={preview.alt} style={imagePosition(preview)} />}
        {available && <div className="form-stage-controls">
          <span>{text("home.viewer", "text3")}</span>
          <div>
            <button type="button" aria-label={text("home.viewer", "accessibleLabel2")} onClick={() => turn(-0.25)}><ArrowLeft size={17} aria-hidden="true" /></button>
            <button type="button" aria-label={text("home.viewer", "accessibleLabel3")} onClick={() => setRotation(initialRotation)}><RotateCcw size={16} aria-hidden="true" /></button>
            <button type="button" aria-label={text("home.viewer", "accessibleLabel4")} onClick={() => turn(0.25)}><ArrowRight size={17} aria-hidden="true" /></button>
          </div>
        </div>}
      </div>
    </div>
  );
}
