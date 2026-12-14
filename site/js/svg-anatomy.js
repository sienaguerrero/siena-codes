(() => {
  const NS = "http://www.w3.org/2000/svg";
  const HOT = "#ff00cc";

  const TAGS = {
    svg: "The wrapper. Everything inside it is the drawing.",
    rect: "A rectangle.",
    path: "A shape drawn with pen instructions.",
    circle: "A circle.",
  };
  const ATTRS = {
    xmlns: "The name tag that says these are SVG tags.",
    viewBox: "The graph paper: left, top, width, height.",
    width: "How wide, in squares.",
    height: "How tall, in squares.",
    rx: "The corner radius, in squares.",
    fill: "The color poured inside.",
    d: "The pen instructions.",
    cx: "The center, measured from the left.",
    cy: "The center, measured from the top.",
    r: "The radius, in squares.",
  };
  const NAMES = { rect: "rectangle", circle: "circle", path: "path" };

  const el = (tag, attrs = {}, ...kids) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    node.append(...kids);
    return node;
  };
  const svgEl = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  };

  const readViewBox = (root) => {
    const n = (root.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (n.length !== 4 || !n.every(Number.isFinite) || n[2] <= 0 || n[3] <= 0) return null;
    return { x: n[0], y: n[1], w: n[2], h: n[3] };
  };

  const picture = (root, vb, size, kids = [...root.children], label = "") => {
    const pic = document.importNode(root, false);
    kids.forEach((k) => pic.append(document.importNode(k, true)));
    pic.setAttribute("width", size);
    pic.setAttribute("height", (size * vb.h) / vb.w);
    pic.setAttribute("class", "anatomy-pic");
    pic.setAttribute("role", "img");
    pic.setAttribute("aria-label", label);
    return pic;
  };

  const grid = (vb) => {
    const g = svgEl("g", { stroke: "#fff", "pointer-events": "none", style: "mix-blend-mode: difference" });
    const rule = (a, i) => {
      a["stroke-width"] = vb.w / 400;
      a["stroke-opacity"] = i % 4 === 0 ? 0.55 : 0.22;
      g.append(svgEl("line", a));
    };
    for (let i = 0; i <= vb.w; i++) rule({ x1: vb.x + i, x2: vb.x + i, y1: vb.y, y2: vb.y + vb.h }, i);
    for (let i = 0; i <= vb.h; i++) rule({ y1: vb.y + i, y2: vb.y + i, x1: vb.x, x2: vb.x + vb.w }, i);
    return g;
  };

  const attrText = (node) => [...node.attributes].map((a) => ` ${a.name}="${a.value}"`).join("");
  const sourceText = (root, kids) =>
    [`<${root.localName}${attrText(root)}>`, ...kids.map((k) => `  <${k.localName}${attrText(k)}/>`), `</${root.localName}>`].join("\n");

  const sourceLine = (node, key, indent, close) => {
    const btn = el("button", { type: "button", class: "src-line", "data-key": key, "aria-pressed": "false" });
    btn.append(indent + "<", el("b", {}, node.localName));
    [...node.attributes].forEach((a) => {
      btn.append(" ", el("span", { class: "attr" }, a.name), '="', el("span", { class: "val" }, a.value), '"');
    });
    btn.append(close);
    return btn;
  };

  const describe = (node) => {
    const dl = el("dl");
    [...node.attributes].forEach((a) => {
      const dd = el("dd");
      if (a.name === "fill") {
        const sw = el("span", { class: "swatch" });
        sw.style.background = a.value;
        dd.append(sw);
      }
      dd.append(ATTRS[a.name] || "");
      dl.append(el("dt", {}, `${a.name}="${a.value}"`), dd);
    });
    return [el("h3", {}, `<${node.localName}>`), el("p", {}, TAGS[node.localName] || ""), dl];
  };

  const buildWhole = (root, vb) => {
    const demo = document.getElementById("whole-demo");
    const pre = document.getElementById("whole-source");
    if (!demo || !pre) return;
    const kids = [...root.children];
    const alt = demo.querySelector("img")?.alt || "";
    const pic = picture(root, vb, 160, kids, alt);
    const shapes = [...pic.children];
    const paper = grid(vb);
    paper.setAttribute("visibility", "hidden");
    const outline = svgEl("g", { "pointer-events": "none" });
    pic.append(paper, outline);

    const readout = el("div", { "aria-live": "polite" },
      el("p", {}, "Pick a line of the file, or a shape in the picture, to see what it does."));
    const sizers = [root, ...kids].map((k) => el("div", { class: "readout-sizer", "aria-hidden": "true" }, ...describe(k)));
    const panel = el("div", { class: "readout readout-steady" }, ...sizers, readout);
    const lines = [sourceLine(root, "root", "", ">"), ...kids.map((k, i) => sourceLine(k, String(i), "  ", "/>"))];
    const code = el("code", {}, ...lines, el("span", { class: "src-end" }, `</${root.localName}>`));

    const select = (key) => {
      lines.forEach((b) => {
        const on = b.dataset.key === key;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      shapes.forEach((s, i) => s.classList.toggle("dim", key !== "root" && String(i) !== key));
      paper.setAttribute("visibility", key === "root" ? "visible" : "hidden");
      outline.replaceChildren();
      if (key !== "root") {
        const ring = shapes[Number(key)].cloneNode(false);
        ring.removeAttribute("class");
        Object.entries({ fill: "none", stroke: HOT, "stroke-width": 3, "vector-effect": "non-scaling-stroke" })
          .forEach(([k, v]) => ring.setAttribute(k, v));
        outline.append(ring);
      }
      readout.replaceChildren(...describe(key === "root" ? root : kids[Number(key)]));
    };

    lines.forEach((b) => ["click", "mouseenter", "focus"].forEach((ev) => b.addEventListener(ev, () => select(b.dataset.key))));
    shapes.forEach((s, i) => ["click", "mouseenter"].forEach((ev) => s.addEventListener(ev, () => select(String(i)))));

    demo.replaceChildren(pic, panel);
    pre.replaceChildren(code);
  };

  const buildGrid = (root, vb) => {
    const sizes = document.getElementById("grid-demo");
    if (!sizes) return;
    const pic = picture(root, vb, 224, [...root.children], "The star icon with graph paper drawn over it");
    const dot = svgEl("circle", { r: vb.w / 50, fill: HOT, stroke: "#fff", "stroke-width": vb.w / 160, visibility: "hidden", "pointer-events": "none" });
    pic.append(grid(vb), dot);
    const reading = (x, y) => [
      el("h3", {}, `${x}, ${y}`),
      el("p", {}, `${x - vb.x} from the left edge and ${y - vb.y} down from the top.`),
    ];
    const out = el("div", {}, el("p", {}, "Move over the picture to read the graph paper."));
    const sizer = el("div", { class: "readout-sizer", "aria-hidden": "true" }, ...reading(vb.x + vb.w, vb.y + vb.h));
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const read = (e) => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(pic.getScreenCTM().inverse());
      const x = clamp(Math.round(p.x), vb.x, vb.x + vb.w);
      const y = clamp(Math.round(p.y), vb.y, vb.y + vb.h);
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("visibility", "visible");
      out.replaceChildren(...reading(x, y));
    };
    pic.addEventListener("pointermove", read);
    pic.addEventListener("pointerdown", read);
    sizes.before(el("div", { class: "demo" }, pic, el("div", { class: "readout readout-steady" }, sizer, out)));
  };

  const parsePath = (d) => {
    const groups = [];
    for (const m of d.matchAll(/([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g)) {
      if (m[1]) groups.push({ cmd: m[1], nums: [] });
      else if (groups.length) groups[groups.length - 1].nums.push(Number(m[2]));
      else return null;
    }
    const segs = [];
    let cur = [0, 0];
    let start = [0, 0];
    for (const { cmd, nums } of groups) {
      const rel = cmd === cmd.toLowerCase();
      const c = cmd.toLowerCase();
      if (c === "z") {
        if (nums.length) return null;
        cur = start;
        segs.push({ type: "close", to: cur });
      } else if (c === "m" || c === "l") {
        if (!nums.length || nums.length % 2) return null;
        for (let i = 0; i < nums.length; i += 2) {
          cur = rel ? [cur[0] + nums[i], cur[1] + nums[i + 1]] : [nums[i], nums[i + 1]];
          const move = c === "m" && i === 0;
          if (move) start = cur;
          segs.push({ type: move ? "move" : "line", to: cur });
        }
      } else if (c === "h" || c === "v") {
        if (!nums.length) return null;
        for (const n of nums) {
          cur = c === "h" ? [rel ? cur[0] + n : n, cur[1]] : [cur[0], rel ? cur[1] + n : n];
          segs.push({ type: "line", to: cur });
        }
      } else return null;
    }
    return segs;
  };

  const buildPath = (root, vb) => {
    const list = document.getElementById("path-steps");
    const path = root.querySelector("path");
    if (!list || !path) return;
    const segs = parsePath(path.getAttribute("d") || "");
    const items = [...list.children];
    if (!segs || !segs.length || segs.length !== items.length || segs[0].type !== "move") return;

    const kids = [...root.children];
    const pic = picture(root, vb, 192, kids.slice(0, kids.indexOf(path)), "The star being drawn one line at a time");
    const unit = vb.w / 32;
    const done = svgEl("path", { fill: "none", stroke: path.getAttribute("fill") || "#fff", "stroke-width": 0.6 * unit, "stroke-linejoin": "round", "stroke-linecap": "round" });
    const now = svgEl("line", { stroke: HOT, "stroke-width": unit, "stroke-linecap": "round" });
    const pen = svgEl("circle", { r: 0.9 * unit, fill: "#fff", stroke: HOT, "stroke-width": 0.35 * unit });
    pic.append(grid(vb), done, now, pen);

    const status = el("span", { class: "step-status", "aria-live": "polite" });
    const back = el("button", { type: "button", class: "y2k-btn" }, "◂ Back");
    const next = el("button", { type: "button", class: "y2k-btn" }, "Next ▸");
    let k = 0;
    const go = (n) => {
      k = (n + segs.length) % segs.length;
      const seg = segs[k];
      done.setAttribute("d", segs.slice(0, k).map((s, i) => `${i ? "L" : "M"}${s.to[0]} ${s.to[1]}`).join(""));
      if (seg.type === "move") now.setAttribute("visibility", "hidden");
      else {
        const from = segs[k - 1].to;
        Object.entries({ x1: from[0], y1: from[1], x2: seg.to[0], y2: seg.to[1], visibility: "visible" })
          .forEach(([a, v]) => now.setAttribute(a, v));
      }
      pen.setAttribute("cx", seg.to[0]);
      pen.setAttribute("cy", seg.to[1]);
      items.forEach((li, i) => {
        li.classList.toggle("on", i === k);
        if (i === k) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      status.textContent = `Step ${k + 1} of ${segs.length}: pen at ${seg.to[0]}, ${seg.to[1]}`;
    };
    back.addEventListener("click", () => go(k - 1));
    next.addEventListener("click", () => go(k + 1));
    items.forEach((li, i) => ["click", "mouseenter"].forEach((ev) => li.addEventListener(ev, () => go(i))));
    list.classList.add("live");
    list.before(el("div", { class: "demo" }, pic, el("div", { class: "step-ctl" }, status, el("div", {}, back, " ", next))));
    go(0);
  };

  const buildPaint = (root, vb) => {
    const section = document.getElementById("paint");
    const kids = [...root.children];
    if (!section || kids.length < 2) return;
    const name = NAMES[kids[0].localName] || "first shape";
    const btn = el("button", { type: "button", class: "y2k-btn" });
    const demo = el("div", { class: "demo" });
    const code = el("code");
    let last = false;
    const render = () => {
      const order = last ? [...kids.slice(1), kids[0]] : kids;
      const label = last ? `The ${name} painted last, covering everything else` : "The star icon in its normal order";
      demo.replaceChildren(picture(root, vb, 128, order, label), btn);
      code.textContent = sourceText(root, order);
      btn.textContent = last ? `Put the ${name} back first` : `Paint the ${name} last`;
    };
    btn.addEventListener("click", () => {
      last = !last;
      render();
      btn.focus();
    });
    render();
    section.append(demo, el("pre", {}, code));
  };

  fetch("favicon.svg")
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
    .then((text) => {
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const root = doc.documentElement;
      if (doc.querySelector("parsererror") || root.localName !== "svg") return;
      const vb = readViewBox(root);
      if (!vb) return;
      [buildWhole, buildGrid, buildPath, buildPaint].forEach((build) => build(root, vb));
    })
    .catch(() => {});
})();
