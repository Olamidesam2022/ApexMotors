"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { brand, cars, faqs, stats, steps, testimonials } from "../content";

const MODELS = [["concept", "Concept coupe"], ["sport", "Future sport"], ["p911", "Porsche 911"]];
const PAINTS = [["#b3121d", "Racing red"], ["#0b0c10", "Black"], ["#5d636b", "Graphite"], ["#0c2f7a", "Deep blue"], ["#c46a12", "Burnt orange"]];
const PROMISES = [
  ["150-point inspection", "Every car is checked before it reaches the floor."],
  ["Straightforward pricing", "The number you see is the number we discuss."],
  ["Finance that fits", "Flexible options with clear terms from the start."],
  ["12-month warranty", "Standard on certified pre-owned vehicles."],
  ["Delivered to your door", "Free delivery anywhere in Lagos."],
];
// Seconds a text takes to arrive and to leave. Raise them for slower switches.
const TEXT_IN = 2.4;
const TEXT_OUT = 1.5;

const naira = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function Stock() {
  const [slug, setSlug] = useState(cars[0].slug);
  const car = cars.find((c) => c.slug === slug);
  const spec = Object.fromEntries(car.specs);
  return <>
    <div className="hw-list" role="group" aria-label="Cars for sale">
      {cars.map((c) => <button type="button" key={c.slug} aria-pressed={c.slug === slug} onClick={() => setSlug(c.slug)}><b>{c.name}</b><span>{c.priceLabel}</span></button>)}
    </div>
    <div className="hw-spec" aria-live="polite">
      <p>{car.year} {car.category}, {car.mileage}. {spec.Engine}, {spec.Power}, {spec.Drive.toLowerCase()}, {spec.Seats} seats.</p>
      <span className="hw-extra">{car.features.join(", ")}.</span>
      <Link className="hw-link" href={`/inventory/${car.slug}`}>See the {car.name}</Link>
    </div>
  </>;
}

function Finance() {
  const [price, setPrice] = useState(48000000);
  const [deposit, setDeposit] = useState(12000000);
  const [months, setMonths] = useState(36);
  const maxDeposit = price - 1000000;
  const down = Math.min(deposit, maxDeposit);
  const rate = 0.18 / 12;
  const monthly = (price - down) * rate / (1 - Math.pow(1 + rate, -months));
  const fill = (v, min, max) => ({ "--f": `${(v - min) / (max - min) * 100}%` });
  return <>
    <div className="hw-calc">
      <label>Vehicle price<output>{naira(price)}</output><input type="range" min="10000000" max="120000000" step="1000000" value={price} style={fill(price, 10000000, 120000000)} onChange={(e) => setPrice(+e.target.value)} /></label>
      <label>Down payment<output>{naira(down)}</output><input type="range" min="0" max={maxDeposit} step="500000" value={down} style={fill(down, 0, maxDeposit)} onChange={(e) => setDeposit(+e.target.value)} /></label>
      <label>Payment period<output>{months} months</output><input type="range" min="12" max="60" step="12" value={months} style={fill(months, 12, 60)} onChange={(e) => setMonths(+e.target.value)} /></label>
    </div>
    <p className="hw-pay"><strong>{naira(monthly)}</strong> a month</p>
    <p className="hw-fine">Estimate at 18% APR. Final terms are subject to approval.</p>
  </>;
}

function Questions() {
  const [open, setOpen] = useState(0);
  return <div className="hw-qa">
    {faqs.map(([question, answer], i) => <div key={question}>
      <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span>{question}</span><span aria-hidden="true">{open === i ? "−" : "+"}</span></button>
      <p hidden={open !== i}>{answer}</p>
    </div>)}
  </div>;
}

const Rows = ({ items }) => <ul className="hw-rows">{items.map(([title, text]) => <li key={title}><b>{title}<small>{text}</small></b></li>)}</ul>;

export default function HighwayHome() {
  const root = useRef(null);
  const canvas = useRef(null);
  const marksBox = useRef(null);
  const road = useRef(null);
  const [model, setModel] = useState("concept");
  const [paint, setPaint] = useState(PAINTS[0][0]);
  const [status, setStatus] = useState("Loading the car");
  const [flat, setFlat] = useState(false); // plain page: reduced motion, or no 3D available
  const [noCar, setNoCar] = useState(false);

  useEffect(() => {
    const box = root.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) setFlat(true);
    let gone = false;
    let onScroll;

    import("./highway-scene").then(({ createRoad, STOPS, stopAt, TIME }) => {
      if (gone) return;
      const half = (TIME.last - TIME.first) / STOPS.length / 2;
      const where = () => clamp(-box.getBoundingClientRect().top / (box.offsetHeight - canvas.current.offsetHeight));

      // The first two texts belong to the parked car, then there is one text per stop.
      const els = [...box.querySelectorAll(".hw-panel")];
      const panels = els.map((el, i) => {
        if (i === 0) return { el, from: -1, to: 0.02, t: 1, o: 0 };
        if (i === 1) return { el, from: 0.032, to: 0.115, t: 0, o: 0 };
        const c = stopAt(i - 2);
        return { el, from: c - half, to: i === els.length - 1 ? 2 : c + half, t: 0, o: 0 };
      });
      let current = panels[0];
      let clock = performance.now();

      const onFrame = (p, horizon, marks, show) => {
        const layer = marksBox.current;
        if (still || !layer) return;
        layer.style.opacity = show;
        if (marks.length) {
          while (layer.children.length < marks.length) { const s = document.createElement("span"); s.append(document.createElement("i")); layer.append(s); }
          [...layer.children].forEach((s, i) => {
            const m = marks[i];
            s.hidden = !m;
            if (!m) return;
            s.className = m.dir < 0 ? "is-down" : "";
            s.firstChild.textContent = m.text;
            s.style.transform = `translate(${m.x}px,${m.y}px)`;
          });
        }

        // Text has its own clock, so fast scrolling never makes it snap. One leaves fully before the next arrives.
        const now = performance.now();
        const dt = Math.min(0.25, (now - clock) / 1000);
        clock = now;
        const at = where();
        const want = panels.find((x) => at >= x.from && at <= x.to) || null;
        if (current && current !== want) {
          current.o += dt / TEXT_OUT;
          if (current.o >= 1) { current.el.style.visibility = "hidden"; current = null; }
        } else if (current) {
          current.o = Math.max(0, current.o - dt / TEXT_OUT);
          current.t = Math.min(1, current.t + dt / TEXT_IN);
        } else if (want) { current = want; current.t = 0; current.o = 0; }
        if (!current) return;

        const { el } = current;
        const wide = window.innerWidth > 820;
        const i = 1 - Math.pow(1 - ease(0, 1, current.t), 1.6);
        const o = ease(0, 1, current.o);
        const k = (1 - i) * (1 - i);
        const cx = el.offsetLeft + el.offsetWidth / 2;
        const cy = el.offsetTop + (wide ? 0 : el.offsetHeight / 2);
        el.style.visibility = "visible";
        el.style.opacity = ease(0, 0.85, i) * (1 - o);
        el.style.transform = `translate(${(horizon.x - cx) * k * 0.55 + (cx - horizon.x) * o * 0.12}px,${(horizon.y - cy) * k * 0.55 - o * 16}px) ${wide ? "translateY(-50%)" : ""} scale(${0.5 + 0.5 * i + o * 0.07})`;
      };

      road.current = createRoad(canvas.current, {
        base: "/models/highway/",
        still,
        lite: window.innerWidth < 700,
        onLoad: () => setStatus(""),
        onError: () => { setStatus(""); setNoCar(true); setFlat(true); },
        onFrame,
      });
      if (!still) {
        onScroll = () => road.current?.setProgress(where());
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
    }).catch(() => { if (!gone) { setStatus(""); setNoCar(true); setFlat(true); } });

    return () => {
      gone = true;
      if (onScroll) window.removeEventListener("scroll", onScroll);
      road.current?.dispose();
      road.current = null;
    };
  }, []);

  const chooseModel = (id, name) => { setModel(id); setStatus(`Loading ${name}`); road.current?.setCar(id); };
  const choosePaint = (color) => { setPaint(color); road.current?.setColor(color); };

  return <><main className={`hw ${flat ? "is-flat" : ""} ${noCar ? "no-car" : ""}`} ref={root}>
    <div className="hw-stage">
      <canvas ref={canvas} role="img" aria-label="A sports car that builds itself from its parts, then drives along a highway at night" />
      <div className="hw-marks" ref={marksBox} aria-hidden="true" />

      <section className="hw-panel"><h1>Drive the extraordinary<b>.</b></h1><p>{brand.description} In Lagos since 2011.</p><Link className="hw-go" href="/inventory">Explore inventory</Link></section>
      <section className="hw-panel"><h2>150 points, checked by hand.</h2><p>Every vehicle earns its place on our floor. Our technicians go through it part by part before you ever take the wheel.</p></section>

      {/* From here: one section per camera stop, in the same order as STOPS in highway-scene.js */}
      <section className="hw-panel"><h2>Built on trust. Driven by you.</h2><p>Apex Motors began with a simple idea: buying a premium car should be built on clarity, care and genuine expertise.</p><p>From our home on Victoria Island, we help drivers across Nigeria find vehicles that fit the way they live. Honest advice, never pressure. And we stay with you after the keys change hands.</p><Link className="hw-link" href="/about">More about Apex</Link></section>
      <section className="hw-panel is-right"><h2>More than a decade of good miles.</h2><ul className="hw-stats">{stats.map((s) => <li key={s.label}><b>{s.value.toLocaleString("en-NG")}{s.suffix}</b><span>{s.label}</span></li>)}</ul></section>
      <section className="hw-panel is-right"><h2>Your shortlist.</h2><Stock /></section>
      <section className="hw-panel"><h2>What we won’t compromise.</h2><Rows items={PROMISES} /></section>
      <section className="hw-panel is-right"><h2>Within reach.</h2><p>Clear terms and no pressure. Try an estimate, then talk it through with us.</p><Finance /></section>
      <section className="hw-panel"><h2>From “what if” to “let’s go”.</h2><Rows items={steps.map(([, title, text]) => [title, text])} /></section>
      <section className="hw-panel is-right"><h2>Your current car could take you there.</h2><p>Tell us about it and we’ll arrange a free valuation within 24 hours. You can put its value towards any vehicle in our showroom.</p><Link className="hw-go" href="/contact">Get my free valuation</Link></section>
      <section className="hw-panel"><h2>Good stories travel far.</h2><div className="hw-said">{testimonials.map(([quote, name, city]) => <blockquote key={name}>{quote}<cite>{name}, {city}</cite></blockquote>)}</div></section>
      <section className="hw-panel is-right"><h2>A few good questions.</h2><Questions /></section>
      <section className="hw-panel"><h2>Meet your next drive.</h2><dl><div><dt>Showroom</dt><dd>{brand.address}</dd></div><div><dt>Open</dt><dd>{brand.hours}</dd></div><div><dt>Phone</dt><dd><a href={`tel:${brand.phone.replaceAll(" ", "")}`}>{brand.phone}</a></dd></div><div><dt>Email</dt><dd><a href={`mailto:${brand.email}`}>{brand.email}</a></dd></div></dl><Link className="hw-go" href="/contact">Book a test drive</Link></section>

      <p className="hw-status" role="status">{status}</p>
      <div className="hw-pick">
        <div className="hw-models" role="group" aria-label="Car model">{MODELS.map(([id, name]) => <button type="button" key={id} aria-pressed={model === id} onClick={() => chooseModel(id, name)}>{name}</button>)}</div>
        <div className="hw-paints" role="group" aria-label="Paint colour">{PAINTS.map(([color, name]) => <button type="button" key={color} aria-label={name} title={name} aria-pressed={paint === color} onClick={() => choosePaint(color)}><i style={{ background: color }} /></button>)}</div>
      </div>
    </div>
  </main>
  <p className="hw-credit">3D cars, adapted: <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a> by Eric Chadwick, Darmstadt Graphics Group, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. <a href="https://sketchfab.com/3d-models/concept-sport-car-566075bdb499404b908895a5f4dc6aa0">Concept Sport Car</a> by KTKR, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. <a href="https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf">Porsche 911 Carrera 4S</a> by Karol Miklas, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
  </>;
}
