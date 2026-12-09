// Home-page pan: one chunk per job category, packed in the skillet like pieces
// of food. Click a chunk and that piece zooms to fill the frame, showing the
// jobs inside it. Chunk size follows 2025 employment.
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const CX = 400;
  const CY = 420;
  const RIM = 300;
  const FOOD_R = 268;

  // Darker peach for the biggest chunks, so the pan reads like the sketch.
  const FILLS = [
    "#c4532c",
    "#cf5e34",
    "#d86b3e",
    "#e07a4a",
    "#c86a40",
    "#d48458",
    "#e09268",
    "#cc7548",
    "#e39a72",
    "#b85e38",
    "#d07048",
    "#e8a47e",
    "#c46842",
    "#db8860",
    "#e0a888",
    "#c25e36",
    "#d47c52",
    "#e8b090",
    "#cc7044",
    "#e8b898",
    "#b86a44",
  ];

  const stage = document.getElementById("pan-stage");
  const svg = document.getElementById("pan-svg");
  const bubbleLayer = document.getElementById("bubble-layer");
  const bubbleTitle = document.getElementById("bubble-title");
  const bubbleNote = document.getElementById("bubble-note");
  const bubbleCanvas = document.getElementById("bubble-canvas");
  const detail = document.getElementById("bubble-detail");
  if (!stage || !svg) return;

  let fields = [];
  let snapshot = null;
  let openName = "";
  let openJobs = [];
  let clipPts = [];
  let keepOut = [];

  const num = function (v) {
    const n = parseFloat(String(v == null ? "" : v).replace(/,/g, ""));
    return isNaN(n) ? 0 : n;
  };

  const el = function (name, attrs) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  };

  // Each piece claims the pan around its seed, so the chunks fill the skillet
  // and meet at grout lines instead of sitting in a ring.
  const cellPath = function (circle, circles) {
    const steps = 30;
    const power = function (item, x, y) {
      const dx = x - item.x;
      const dy = y - item.y;
      return dx * dx + dy * dy - item.r * item.r;
    };
    const owns = function (x, y) {
      const dx = x - CX;
      const dy = y - CY;
      if (dx * dx + dy * dy > (FOOD_R - 6) * (FOOD_R - 6)) return false;
      const mine = power(circle, x, y);
      for (let i = 0; i < circles.length; i++) {
        const other = circles[i];
        if (other !== circle && power(other, x, y) < mine - 0.5) return false;
      }
      return true;
    };
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2 + circle.seed * 0.15;
      let low = 0;
      let high = FOOD_R;
      for (let k = 0; k < 12; k++) {
        const mid = (low + high) / 2;
        const x = circle.x + Math.cos(angle) * mid;
        const y = circle.y + Math.sin(angle) * mid;
        if (owns(x, y)) low = mid;
        else high = mid;
      }
      const wob = 1 + 0.035 * Math.sin(angle * 3 + circle.seed);
      const reach = Math.max(12, (low - 7) * wob);
      pts.push([
        circle.x + Math.cos(angle) * reach,
        circle.y + Math.sin(angle) * reach,
      ]);
    }
    // Labels sit on the middle of the piece as drawn, not the seed circle,
    // so a piece its neighbours cut into still shows its whole name.
    let sumX = 0;
    let sumY = 0;
    pts.forEach(function (pt) {
      sumX += pt[0];
      sumY += pt[1];
    });
    circle.lx = sumX / pts.length;
    circle.ly = sumY / pts.length;
    circle.lr = pts.reduce(function (best, pt) {
      const dx = pt[0] - circle.lx;
      const dy = pt[1] - circle.ly;
      return Math.min(best, Math.sqrt(dx * dx + dy * dy));
    }, Infinity);
    let d = "";
    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      const midX = (curr[0] + next[0]) / 2;
      const midY = (curr[1] + next[1]) / 2;
      if (i === 0) d += "M " + midX.toFixed(1) + " " + midY.toFixed(1);
      d +=
        " Q " +
        curr[0].toFixed(1) +
        " " +
        curr[1].toFixed(1) +
        " " +
        midX.toFixed(1) +
        " " +
        midY.toFixed(1);
    }
    return d + " Z";
  };

  const packInPan = function (circles) {
    const placed = [];
    const limit = FOOD_R - 8;
    const gap = 7;
    const hits = function (x, y, r) {
      const dx = x - CX;
      const dy = y - CY;
      if (Math.sqrt(dx * dx + dy * dy) + r > limit) return true;
      for (let i = 0; i < placed.length; i++) {
        const other = placed[i];
        const ddx = other.x - x;
        const ddy = other.y - y;
        const need = other.r + r + gap;
        if (ddx * ddx + ddy * ddy < need * need) return true;
      }
      return false;
    };
    for (let c = 0; c < circles.length; c++) {
      const circle = circles[c];
      if (!placed.length) {
        if (hits(CX, CY, circle.r)) return false;
        circle.x = CX;
        circle.y = CY;
        placed.push(circle);
        continue;
      }
      let best = null;
      let bestD = Infinity;
      for (let p = 0; p < placed.length; p++) {
        const other = placed[p];
        const dist = other.r + circle.r + gap;
        // 24 tries per neighbour missed the gaps the 5 smallest pieces fit in
        // with the live numbers, so every factor failed. 72 finds them.
        for (let k = 0; k < 72; k++) {
          const angle = (k / 72) * Math.PI * 2 + circle.seed;
          const x = other.x + Math.cos(angle) * dist;
          const y = other.y + Math.sin(angle) * dist;
          if (!hits(x, y, circle.r)) {
            const d = (x - CX) * (x - CX) + (y - CY) * (y - CY);
            if (d < bestD) {
              bestD = d;
              best = { x: x, y: y };
            }
          }
        }
      }
      if (!best) return false;
      circle.x = best.x;
      circle.y = best.y;
      placed.push(circle);
    }
    return true;
  };

  const wrapName = function (name, maxChars) {
    const words = String(name).split(" ");
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const next = line ? line + " " + word : word;
      if (line && next.length > maxChars) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    return lines;
  };

  const inkFor = function (fill) {
    const hex = fill.replace("#", "");
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "#6b2c16" : "#fffaf6";
  };

  const drawPan = function (rows) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const ranked = rows
      .map(function (row, index) {
        return { row: row, index: index, emp: num(row.Employment2025) };
      })
      .sort(function (a, b) {
        return b.emp - a.emp;
      });
    const weights = ranked.map(function (item) {
      return Math.sqrt(Math.max(item.emp, 800));
    });
    const weightSum = weights.reduce(function (sum, n) {
      return sum + n;
    }, 0);
    const budget = Math.PI * (FOOD_R - 12) * (FOOD_R - 12) * 0.78;
    const base = Math.sqrt(budget / (Math.PI * weightSum));
    const makeCircles = function (factor) {
      return ranked.map(function (item, rank) {
        const raw = base * Math.sqrt(weights[rank]) * factor;
        return {
          row: item.row,
          emp: item.emp,
          seed: item.index * 1.17 + 0.4,
          fill: FILLS[Math.min(rank, FILLS.length - 1)],
          r: Math.max(42, Math.min(FOOD_R * 0.42, raw)),
        };
      });
    };
    let circles = null;
    let low = 0.45;
    let high = 1.45;
    for (let attempt = 0; attempt < 9; attempt++) {
      const mid = (low + high) / 2;
      const trial = makeCircles(mid);
      if (packInPan(trial)) {
        circles = trial;
        low = mid;
      } else {
        high = mid;
      }
    }
    // If no factor fits every piece, the ones left over had no x and y, drew
    // as NaN and vanished from the pan. Keep shrinking until all of them fit;
    // the grow step below scales the cluster back up to fill the pan.
    let factor = 0.4;
    while (!circles && factor > 0.05) {
      const trial = makeCircles(factor);
      if (packInPan(trial)) circles = trial;
      factor -= 0.05;
    }
    if (!circles) {
      circles = makeCircles(0.1);
      packInPan(circles);
      circles.forEach(function (circle, i) {
        if (circle.x == null) {
          circle.x = CX + Math.cos(i) * (FOOD_R * 0.5);
          circle.y = CY + Math.sin(i) * (FOOD_R * 0.5);
        }
      });
    }
    // Scale the packed cluster until the pieces fill the pan.
    let edge = 1;
    circles.forEach(function (circle) {
      const reach =
        Math.sqrt((circle.x - CX) * (circle.x - CX) + (circle.y - CY) * (circle.y - CY)) +
        circle.r;
      if (reach > edge) edge = reach;
    });
    const growBy = (FOOD_R - 16) / edge;
    if (growBy > 1) {
      circles.forEach(function (circle) {
        circle.x = CX + (circle.x - CX) * growBy;
        circle.y = CY + (circle.y - CY) * growBy;
        circle.r *= growBy;
      });
    }

    const handle = el("path", {
      class: "pan-handle",
      "fill-rule": "evenodd",
      d:
        "M 688 545 C 790 575 900 650 955 735 C 978 770 948 812 890 798 " +
        "C 820 782 790 720 735 675 C 690 640 668 590 688 545 Z " +
        "M 900 748 m -18 0 a 18 18 0 1 0 36 0 a 18 18 0 1 0 -36 0",
    });
    svg.appendChild(handle);
    svg.appendChild(
      el("circle", { class: "pan-rim", cx: CX, cy: CY, r: RIM })
    );
    svg.appendChild(
      el("circle", { class: "pan-well", cx: CX, cy: CY, r: RIM - 28 })
    );
    svg.appendChild(
      el("circle", {
        class: "pan-inner-ring",
        cx: CX,
        cy: CY,
        r: RIM - 18,
      })
    );

    circles.forEach(function (circle) {
      const name = circle.row.Category;
      const jobs = circle.row.Jobs;
      const group = el("g", {
        class: "seg",
        role: "button",
        tabindex: "0",
        "aria-label": name + ", " + jobs + " jobs. Activate to zoom in.",
      });
      group.dataset.name = name;
      group.dataset.cx = String(circle.x);
      group.dataset.cy = String(circle.y);
      group.dataset.r = String(circle.r);
      group.dataset.fill = circle.fill;
      const clipId = "chunk-" + String(circle.seed).replace(".", "");
      const clip = el("clipPath", { id: clipId });
      const shape = el("path", {
        class: "seg-shape",
        d: cellPath(circle, circles),
        fill: circle.fill,
      });
      clip.appendChild(shape.cloneNode());
      group.appendChild(clip);
      group.appendChild(shape);

      const labelR = Math.min(circle.r, circle.lr * 1.15);
      let fontSize = Math.min(26, Math.max(12, labelR * 0.28));
      const charsFor = function (size) {
        return Math.max(6, Math.floor((labelR * 1.55) / (size * 0.5)));
      };
      let lines = wrapName(name, charsFor(fontSize));
      while (
        (lines.length > 3 ||
          lines.some(function (line) {
            return line.length * fontSize * 0.52 > labelR * 1.6;
          })) &&
        fontSize > 10
      ) {
        fontSize -= 1;
        lines = wrapName(name, charsFor(fontSize));
      }
      const text = el("text", {
        class: "seg-label",
        x: circle.lx.toFixed(1),
        y: circle.ly.toFixed(1),
        fill: inkFor(circle.fill),
        "text-anchor": "middle",
        "dominant-baseline": "middle",
        "font-size": fontSize.toFixed(1),
        "clip-path": "url(#" + clipId + ")",
      });
      const lineHeight = fontSize * 1.05;
      const start = -((lines.length - 1) * lineHeight) / 2;
      lines.forEach(function (line, index) {
        const tspan = el("tspan", {
          x: circle.lx.toFixed(1),
          y: (circle.ly + start + index * lineHeight).toFixed(1),
        });
        tspan.textContent = line;
        text.appendChild(tspan);
      });
      group.appendChild(text);

      const title = document.createElementNS(SVG_NS, "title");
      title.textContent = name + " · " + jobs + " jobs · click to zoom in";
      group.appendChild(title);

      const open = function () {
        location.hash = encodeURIComponent(name);
      };
      group.addEventListener("click", open);
      group.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
      svg.appendChild(group);
    });
  };

  const chunkByName = function (name) {
    const groups = svg.querySelectorAll(".seg");
    for (let i = 0; i < groups.length; i++) {
      if (groups[i].dataset.name === name) return groups[i];
    }
    return null;
  };

  const setOrigin = function (name) {
    const group = chunkByName(name);
    if (!group) return;
    svg.querySelectorAll(".seg").forEach(function (node) {
      node.classList.remove("is-chosen");
    });
    group.classList.add("is-chosen");
    const shape = group.querySelector(".seg-shape");
    const box = svg.viewBox.baseVal;
    const width = svg.clientWidth || 1;
    const height = svg.clientHeight || 1;
    const bounds = shape.getBBox();
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;
    const toPx = function (ux, uy) {
      return [
        ((ux - box.x) / box.width) * width,
        ((uy - box.y) / box.height) * height,
      ];
    };
    const center = toPx(cx, cy);
    const pieceW = (bounds.width / box.width) * width;
    const pieceH = (bounds.height / box.height) * height;
    const zoom = Math.min(
      (width * 0.92) / Math.max(pieceW, 1),
      (height * 0.92) / Math.max(pieceH, 1)
    );
    const tx = width / 2 - center[0];
    const ty = height / 2 - center[1];
    svg.style.transformOrigin = (center[0] / width) * 100 + "% " + (center[1] / height) * 100 + "%";
    svg.style.setProperty("--pan-tx", tx.toFixed(1) + "px");
    svg.style.setProperty("--pan-ty", ty.toFixed(1) + "px");
    svg.style.setProperty("--pan-zoom", zoom.toFixed(3));

    const length = shape.getTotalLength();
    const samples = 56;
    const clip = [];
    clipPts = [];
    for (let i = 0; i < samples; i++) {
      const point = shape.getPointAtLength((i / samples) * length);
      const local = toPx(point.x, point.y);
      const zx = tx + center[0] + (local[0] - center[0]) * zoom;
      const zy = ty + center[1] + (local[1] - center[1]) * zoom;
      clipPts.push({ x: zx, y: zy });
      clip.push(zx.toFixed(1) + "px " + zy.toFixed(1) + "px");
    }
    bubbleLayer.style.clipPath = "polygon(" + clip.join(",") + ")";
    bubbleLayer.style.padding = "0";
    bubbleLayer.style.background = group.dataset.fill || "#e07a4a";
    const ink = inkFor(group.dataset.fill || "#e07a4a");
    bubbleTitle.style.color = ink;
    bubbleNote.style.color = ink === "#fffaf6" ? "#fff3ea" : "#6b2c16";
  };

  const shortJob = function (name) {
    let text = String(name)
      .replace(/, all other.*$/i, "")
      .replace(/, except.*$/i, "")
      .replace(/\(.*?\)/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const words = text.split(" ");
    if (words.length > 4) text = words.slice(0, 4).join(" ");
    return text;
  };

  const pointIn = function (x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x;
      const yi = pts[i].y;
      const xj = pts[j].x;
      const yj = pts[j].y;
      const cross = (yi > y) !== (yj > y);
      if (cross && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  const shapeBounds = function () {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let sx = 0;
    let sy = 0;
    clipPts.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      sx += p.x;
      sy += p.y;
    });
    const n = clipPts.length || 1;
    return {
      minX: minX,
      minY: minY,
      maxX: maxX,
      maxY: maxY,
      cx: sx / n,
      cy: sy / n,
    };
  };

  const boxInside = function (x, y, w, h) {
    const samples = [
      [x + 1, y + 1],
      [x + w - 1, y + 1],
      [x + 1, y + h - 1],
      [x + w - 1, y + h - 1],
      [x + w / 2, y + 2],
      [x + w / 2, y + h - 2],
      [x + 2, y + h / 2],
      [x + w - 2, y + h / 2],
    ];
    for (let i = 0; i < samples.length; i++) {
      if (!pointIn(samples[i][0], samples[i][1], clipPts)) return false;
    }
    return true;
  };

  const overlapsBox = function (x, y, w, h, rects) {
    for (let i = 0; i < rects.length; i++) {
      const o = rects[i];
      if (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) {
        return true;
      }
    }
    return false;
  };

  // Walk from a preferred corner toward the middle until the box sits fully
  // inside the chunk and clear of boxes already placed.
  const slideInside = function (x, y, w, h, obstacles) {
    const bounds = shapeBounds();
    const stageW = bubbleLayer.clientWidth || 1;
    const stageH = bubbleLayer.clientHeight || 1;
    for (let step = 0; step <= 56; step++) {
      const t = step / 56;
      let px = x + (bounds.cx - w / 2 - x) * t;
      let py = y + (bounds.cy - h / 2 - y) * t;
      px = Math.max(2, Math.min(px, stageW - w - 2));
      py = Math.max(2, Math.min(py, stageH - h - 2));
      if (boxInside(px, py, w, h) && !overlapsBox(px, py, w, h, obstacles)) {
        return { x: px, y: py };
      }
    }
    return {
      x: Math.max(2, Math.min(bounds.cx - w / 2, stageW - w - 2)),
      y: Math.max(2, Math.min(bounds.cy - h / 2, stageH - h - 2)),
    };
  };

  // Pin the back button to the top-left interior, and the job card (the tag)
  // to the bottom-right interior. Circles are packed around both.
  const placeChrome = function () {
    if (!clipPts.length) return;
    const bounds = shapeBounds();
    const back = document.getElementById("pan-back");
    const bw = back.offsetWidth || 148;
    const bh = back.offsetHeight || 36;
    const placed = [];
    const bpos = slideInside(bounds.minX + 10, bounds.minY + 10, bw, bh, placed);
    back.style.left = bpos.x.toFixed(1) + "px";
    back.style.top = bpos.y.toFixed(1) + "px";
    placed.push({ x: bpos.x, y: bpos.y, w: bw, h: bh });

    const tw = bubbleTitle.offsetWidth || 180;
    const th = bubbleTitle.offsetHeight || 52;
    const tpos = slideInside(bpos.x, bpos.y + bh + 8, tw, th, placed);
    bubbleTitle.style.left = tpos.x.toFixed(1) + "px";
    bubbleTitle.style.top = tpos.y.toFixed(1) + "px";
    placed.push({ x: tpos.x, y: tpos.y, w: tw, h: th });

    const nw = bubbleNote.offsetWidth || 240;
    const nh = bubbleNote.offsetHeight || 52;
    const npos = slideInside(tpos.x, tpos.y + th + 6, nw, nh, placed);
    bubbleNote.style.left = npos.x.toFixed(1) + "px";
    bubbleNote.style.top = npos.y.toFixed(1) + "px";
    placed.push({ x: npos.x, y: npos.y, w: nw, h: nh });

    const gap = 10;
    keepOut = placed.map(function (box) {
      return {
        x: box.x - gap,
        y: box.y - gap,
        w: box.w + gap * 2,
        h: box.h + gap * 2,
      };
    });
    placeDetail();
  };

  // Widest horizontal slice of the open piece at this y.
  const spanAt = function (y) {
    const xs = [];
    for (let i = 0; i < clipPts.length; i++) {
      const a = clipPts[i];
      const b = clipPts[(i + 1) % clipPts.length];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        const t = (y - a.y) / (b.y - a.y);
        xs.push(a.x + t * (b.x - a.x));
      }
    }
    if (xs.length < 2) return null;
    xs.sort(function (p, q) { return p - q; });
    return { left: xs[0], right: xs[xs.length - 1] };
  };

  // Keep the stat cards inside the piece. The lower row is wider, so size
  // from the narrow part of the silhouette instead of the bounding box.
  // Never narrower than 340: at 260 a thin piece (Engineering & Architecture)
  // squeezed three cards into one row and split "Predicted" mid-word. At 340
  // the cards go two to a row (style.css) and may poke past a thin piece,
  // which is fine since an open job no longer clips to the piece.
  const placeDetail = function () {
    if (detail.hidden || !clipPts.length) return;
    const bounds = shapeBounds();
    const back = document.getElementById("pan-back");
    const belowBack =
      (parseFloat(back.style.top) || bounds.minY) + (back.offsetHeight || 36) + 12;
    let dw = Math.min(560, Math.max(340, bounds.maxX - bounds.minX - 80));
    let x = bounds.cx - dw / 2;
    let y = belowBack;
    for (let attempt = 0; attempt < 8; attempt++) {
      detail.style.width = dw.toFixed(0) + "px";
      const dh = detail.offsetHeight || 300;
      y = Math.max(belowBack, Math.min(bounds.cy - dh / 2, bounds.maxY - dh - 18));
      const lower = spanAt(y + dh - 18) || spanAt(y + dh * 0.72);
      const room = lower ? lower.right - lower.left - 36 : dw;
      if (room > 340 && room < dw - 8) {
        dw = room;
        continue;
      }
      x = lower ? (lower.left + lower.right) / 2 - dw / 2 : bounds.cx - dw / 2;
      const pad = 12;
      const inside =
        pointIn(x + pad, y + pad, clipPts) &&
        pointIn(x + dw - pad, y + pad, clipPts) &&
        pointIn(x + pad, y + dh - pad, clipPts) &&
        pointIn(x + dw - pad, y + dh - pad, clipPts);
      if (inside || dw <= 340) break;
      dw = Math.max(340, dw - 36);
    }
    detail.style.width = dw.toFixed(0) + "px";
    // The open stage clips (overflow: hidden), so a panel placed low on a
    // short piece lost the bottom of Median Wage at 1024 wide. Lift it until
    // it fits above the stage's bottom edge.
    const stageH = detail.offsetParent ? detail.offsetParent.clientHeight : 0;
    const lowest = stageH - detail.offsetHeight - 12;
    if (stageH && y > lowest) y = Math.max(8, lowest);
    detail.style.left = x.toFixed(1) + "px";
    detail.style.top = y.toFixed(1) + "px";
    // Shrink each card's number until it fits its card, whatever the word
    // ("Moderate", "$117,860") or the card width. Guessed font sizes left
    // 24 of 831 cards spilling at 1280.
    detail.querySelectorAll(".job-value, .job-label").forEach(function (text) {
      text.style.fontSize = "";
      let size = parseFloat(getComputedStyle(text).fontSize);
      while (size > 9 && text.scrollWidth > text.clientWidth + 1) {
        size -= 1;
        text.style.fontSize = size + "px";
      }
    });
  };

  const closeJob = function () {
    detail.hidden = true;
    detail.innerHTML = "";
    bubbleLayer.classList.remove("is-job");
    bubbleCanvas.querySelectorAll(".job-bubble.is-on").forEach(function (other) {
      other.classList.remove("is-on");
    });
  };

  const showJob = function (job) {
    const change = job.p == null || job.p === "" ? null : num(job.p);
    const changeText =
      change == null
        ? "n/a"
        : (change > 0 ? "+" : "") + change.toFixed(1) + "%";
    const observed = job.o == null || job.o === "" ? null : num(job.o);
    const observedText =
      observed == null ? "n/a" : observed.toFixed(3);
    const wage = num(job.w);
    const level = job.x || "n/a";
    detail.hidden = false;
    detail.classList.remove("is-in");
    void detail.offsetWidth;
    detail.classList.add("is-in");
    detail.innerHTML =
      '<button type="button" class="job-back">All jobs</button>' +
      '<h3 class="job-page-title">' + escapeHtml(job.n) + "</h3>" +
      '<div class="job-board">' +
      '<article class="job-stat"><p class="job-label">Predicted Exposure</p><p class="job-value">' +
      escapeHtml(level).replace(" ", "<br>") +
      "</p></article>" +
      '<article class="job-stat"><p class="job-label">Observed AI-use <small>(rated from 0-1)</small></p><p class="job-value">' +
      escapeHtml(observedText) +
      "</p></article>" +
      '<article class="job-stat"><p class="job-label">Projected Employment Change (%)</p><p class="job-value">' +
      escapeHtml(changeText) +
      "</p></article>" +
      '<article class="job-stat wide"><p class="job-label">Number of Jobs in 2025</p><p class="job-value">' +
      escapeHtml(Math.round(num(job.e) * 1000).toLocaleString("en-US")) +
      "</p></article>" +
      '<article class="job-stat wide"><p class="job-label">Median Wage</p><p class="job-value">' +
      escapeHtml(wage ? "$" + Math.round(wage).toLocaleString("en-US") : "n/a") +
      "</p></article></div>";
    bubbleLayer.classList.add("is-job");
    placeDetail();
  };

  const buildMask = function (width, height, inset) {
    const cell = 4;
    const cols = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const raw = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      const py = y * cell + cell / 2;
      for (let x = 0; x < cols; x++) {
        raw[y * cols + x] = pointIn(x * cell + cell / 2, py, clipPts) ? 1 : 0;
      }
    }
    const rad = inset == null ? 3 : inset;
    const mask = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        let ok = 1;
        for (let dy = -rad; dy <= rad && ok; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (dx * dx + dy * dy > rad * rad) continue;
            const ix = x + dx;
            const iy = y + dy;
            if (
              ix < 0 ||
              iy < 0 ||
              ix >= cols ||
              iy >= rows ||
              !raw[iy * cols + ix]
            ) {
              ok = 0;
              break;
            }
          }
        }
        mask[y * cols + x] = ok;
      }
    }
    return { data: mask, cols: cols, rows: rows, cell: cell };
  };

  const maskHas = function (mask, x, y) {
    const i = Math.floor(x / mask.cell);
    const j = Math.floor(y / mask.cell);
    if (i < 0 || j < 0 || i >= mask.cols || j >= mask.rows) return false;
    return mask.data[j * mask.cols + i] === 1;
  };

  const diskIn = function (mask, x, y, r) {
    if (!maskHas(mask, x, y)) return false;
    const steps = 16;
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      if (!maskHas(mask, x + Math.cos(a) * r, y + Math.sin(a) * r)) return false;
    }
    return true;
  };

  const hitsKeep = function (x, y, r) {
    const need = r + 4;
    for (let i = 0; i < keepOut.length; i++) {
      const rect = keepOut[i];
      const nx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
      const ny = Math.max(rect.y, Math.min(y, rect.y + rect.h));
      const dx = x - nx;
      const dy = y - ny;
      if (dx * dx + dy * dy < need * need) return true;
    }
    return false;
  };

  const tryPack = function (circles, mask, cx, cy, thorough) {
    const placed = [];
    const gap = 5;
    const bucket = 36;
    const grid = new Map();
    const stamp = function (circle) {
      const x0 = Math.floor((circle.x - circle.r) / bucket);
      const x1 = Math.floor((circle.x + circle.r) / bucket);
      const y0 = Math.floor((circle.y - circle.r) / bucket);
      const y1 = Math.floor((circle.y + circle.r) / bucket);
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const key = gx + "," + gy;
          const list = grid.get(key);
          if (list) list.push(circle);
          else grid.set(key, [circle]);
        }
      }
    };
    const hits = function (x, y, r) {
      if (!diskIn(mask, x, y, r)) return true;
      if (hitsKeep(x, y, r)) return true;
      const x0 = Math.floor((x - r) / bucket);
      const x1 = Math.floor((x + r) / bucket);
      const y0 = Math.floor((y - r) / bucket);
      const y1 = Math.floor((y + r) / bucket);
      const needPad = r + gap;
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const list = grid.get(gx + "," + gy);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const other = list[i];
            const dx = other.x - x;
            const dy = other.y - y;
            const need = other.r + needPad;
            if (dx * dx + dy * dy < need * need) return true;
          }
        }
      }
      return false;
    };
    const searchGrid = function (r) {
      const step = Math.max(8, Math.round(r * 0.5));
      const limitX = mask.cols * mask.cell;
      const limitY = mask.rows * mask.cell;
      for (let y = r; y < limitY; y += step) {
        for (let x = r; x < limitX; x += step) {
          if (!hits(x, y, r)) return { x: x, y: y };
        }
      }
      return null;
    };
    for (let index = 0; index < circles.length; index++) {
      const circle = circles[index];
      let best = null;
      let bestD = Infinity;
      if (!placed.length && !hits(cx, cy, circle.r)) best = { x: cx, y: cy };
      for (let p = 0; p < placed.length; p++) {
        const other = placed[p];
        const dist = other.r + circle.r + gap;
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2 + index * 0.17;
          const x = other.x + Math.cos(a) * dist;
          const y = other.y + Math.sin(a) * dist;
          if (hits(x, y, circle.r)) continue;
          const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
          if (d < bestD) {
            bestD = d;
            best = { x: x, y: y };
          }
        }
      }
      if (!best) {
        const reach = Math.max(mask.cols, mask.rows) * mask.cell * 0.72;
        for (let n = 0; n < 700 && !best; n++) {
          const rad = reach * Math.sqrt(n / 700);
          const ang = n * 2.399963;
          const x = cx + Math.cos(ang) * rad;
          const y = cy + Math.sin(ang) * rad;
          if (!hits(x, y, circle.r)) best = { x: x, y: y };
        }
      }
      if (!best && thorough) best = searchGrid(circle.r);
      if (!best) return false;
      circle.x = best.x;
      circle.y = best.y;
      placed.push(circle);
      stamp(circle);
    }
    return true;
  };

  const bubbleFill = function (t) {
    const mix = function (a, b, u) {
      return Math.round(a + (b - a) * u);
    };
    const u = Math.max(0, Math.min(1, t));
    const r = mix(0xd2, 0xf0, u);
    const g = mix(0x6e, 0xb4, u);
    const b = mix(0x48, 0x90, u);
    return "rgb(" + r + "," + g + "," + b + ")";
  };

  let floatId = 0;

  const stopFloat = function () {
    if (floatId) window.cancelAnimationFrame(floatId);
    floatId = 0;
  };

  // Drift the job circles inside the chunk. They bounce off each other,
  // off the chunk edge, and off the back button and the corner tag.
  const startFloat = function (circles, mask, anchor) {
    stopFloat();
    if (!mask || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const bodies = [];
    circles.forEach(function (circle) {
      if (!circle.node || typeof circle.x !== "number") return;
      const angle = Math.random() * Math.PI * 2;
      const speed = 16 + Math.random() * 14;
      bodies.push({
        x: circle.x,
        y: circle.y,
        r: circle.r,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        node: circle.node,
      });
    });
    if (!bodies.length) return;
    const bouncePair = function (a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const min = a.r + b.r + 1.5;
      if (dist >= min) return;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = min - dist;
      a.x -= nx * overlap * 0.5;
      a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5;
      b.y += ny * overlap * 0.5;
      const van = a.vx * nx + a.vy * ny;
      const vbn = b.vx * nx + b.vy * ny;
      if (vbn - van > 0) return;
      a.vx += (vbn - van) * nx;
      a.vy += (vbn - van) * ny;
      b.vx += (van - vbn) * nx;
      b.vy += (van - vbn) * ny;
    };
    const bounceWall = function (body) {
      if (diskIn(mask, body.x, body.y, body.r)) return;
      let nx = 0;
      let ny = 0;
      let hits = 0;
      for (let k = 0; k < 12; k++) {
        const angle = (k / 12) * Math.PI * 2;
        const sx = body.x + Math.cos(angle) * body.r;
        const sy = body.y + Math.sin(angle) * body.r;
        if (maskHas(mask, sx, sy)) continue;
        nx += Math.cos(angle);
        ny += Math.sin(angle);
        hits += 1;
      }
      if (!hits) {
        nx = body.x - anchor.cx;
        ny = body.y - anchor.cy;
      }
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      for (let step = 0; step < 10 && !diskIn(mask, body.x, body.y, body.r); step++) {
        body.x -= nx * 1.5;
        body.y -= ny * 1.5;
      }
      for (let step = 0; step < 14 && !diskIn(mask, body.x, body.y, body.r); step++) {
        body.x += (anchor.cx - body.x) * 0.18;
        body.y += (anchor.cy - body.y) * 0.18;
      }
      const vn = body.vx * nx + body.vy * ny;
      if (vn > 0) {
        body.vx -= 2 * vn * nx;
        body.vy -= 2 * vn * ny;
      }
    };
    const bounceBox = function (body, rect) {
      const closestX = Math.max(rect.x, Math.min(body.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(body.y, rect.y + rect.h));
      let dx = body.x - closestX;
      let dy = body.y - closestY;
      const dist = Math.hypot(dx, dy);
      const limit = body.r + 3;
      if (dist >= limit && dist > 0.01) return;
      if (dist < 0.01) {
        const left = body.x - rect.x;
        const right = rect.x + rect.w - body.x;
        const top = body.y - rect.y;
        const bottom = rect.y + rect.h - body.y;
        const nearest = Math.min(left, right, top, bottom);
        if (nearest === left) dx = -1;
        else if (nearest === right) dx = 1;
        else if (nearest === top) dy = -1;
        else dy = 1;
      }
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      body.x += ux * (limit - dist);
      body.y += uy * (limit - dist);
      const vn = body.vx * ux + body.vy * uy;
      if (vn < 0) {
        body.vx -= 2 * vn * ux;
        body.vy -= 2 * vn * uy;
      }
    };
    const capSpeed = function (body) {
      const speed = Math.hypot(body.vx, body.vy) || 1;
      const maxSpeed = 34;
      const minSpeed = 12;
      if (speed > maxSpeed) {
        body.vx *= maxSpeed / speed;
        body.vy *= maxSpeed / speed;
      } else if (speed < minSpeed) {
        body.vx *= minSpeed / speed;
        body.vy *= minSpeed / speed;
      }
    };
    let last = 0;
    const frame = function (now) {
      if (!stage.classList.contains("is-open")) {
        floatId = 0;
        return;
      }
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
      last = now;
      for (let i = 0; i < bodies.length; i++) {
        bodies[i].x += bodies[i].vx * dt;
        bodies[i].y += bodies[i].vy * dt;
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) bouncePair(bodies[i], bodies[j]);
        }
      }
      for (let i = 0; i < bodies.length; i++) {
        bounceWall(bodies[i]);
        for (let k = 0; k < keepOut.length; k++) bounceBox(bodies[i], keepOut[k]);
      }
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) bouncePair(bodies[i], bodies[j]);
      }
      for (let i = 0; i < bodies.length; i++) {
        capSpeed(bodies[i]);
        bodies[i].node.style.left = bodies[i].x - bodies[i].r + "px";
        bodies[i].node.style.top = bodies[i].y - bodies[i].r + "px";
      }
      floatId = window.requestAnimationFrame(frame);
    };
    floatId = window.requestAnimationFrame(frame);
  };

  const renderBubbles = function (category, jobs) {
    stopFloat();
    bubbleCanvas.innerHTML = "";
    closeJob();
    const width = bubbleLayer.clientWidth || bubbleCanvas.clientWidth || 880;
    const height = bubbleLayer.clientHeight || bubbleCanvas.clientHeight || 640;
    const sorted = jobs.slice().sort(function (a, b) {
      return num(b.e) - num(a.e);
    });
    const weights = sorted.map(function (job) {
      return Math.sqrt(Math.max(num(job.e), 0.35));
    });
    const weightSum = weights.reduce(function (sum, n) {
      return sum + n;
    }, 0);
    let usable = 0;
    const mask = clipPts.length ? buildMask(width, height) : null;
    if (mask) {
      for (let i = 0; i < mask.data.length; i++) if (mask.data[i]) usable += 1;
      usable *= mask.cell * mask.cell;
    } else {
      usable = width * height * 0.5;
    }
    keepOut.forEach(function (rect) {
      usable -= rect.w * rect.h;
    });
    const budget = Math.max(usable, width * 80) * 0.62;
    const scale = Math.sqrt(budget / (Math.PI * Math.max(weightSum, 1)));
    const maxR = Math.min(width, height) * 0.18;
    const minR = sorted.length > 70 ? 12 : sorted.length > 36 ? 15 : 18;
    const base = weights.map(function (weight) {
      return Math.max(minR, Math.min(maxR, scale * Math.sqrt(weight)));
    });
    const bounds = clipPts.length ? shapeBounds() : { cx: width * 0.5, cy: height * 0.5 };
    const sized = function (factor) {
      return sorted.map(function (job, index) {
        return {
          job: job,
          r: Math.max(8, base[index] * factor),
          t: num(job.e),
        };
      });
    };
    let circles = sized(1);
    if (mask) {
      let low = 0.28;
      let high = 1.05;
      let fitted = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const mid = (low + high) / 2;
        const trial = sized(mid);
        trial.sort(function (a, b) {
          return b.r - a.r;
        });
        if (tryPack(trial, mask, bounds.cx, bounds.cy, false)) {
          fitted = trial;
          low = mid;
        } else {
          high = mid;
        }
      }
      circles = fitted || sized(low);
      if (!fitted) {
        circles.sort(function (a, b) {
          return b.r - a.r;
        });
        tryPack(circles, mask, bounds.cx, bounds.cy, true);
      }
    }
    const maxEmp = sorted.length ? num(sorted[0].e) : 1;
    circles.forEach(function (circle) {
      circle.t = maxEmp ? num(circle.job.e) / maxEmp : 0;
    });

    circles.forEach(function (circle) {
      if (typeof circle.x !== "number") return;
      const job = circle.job;
      const node = document.createElement("button");
      node.type = "button";
      node.className = "job-bubble";
      node.style.width = circle.r * 2 + "px";
      node.style.height = circle.r * 2 + "px";
      node.style.left = circle.x - circle.r + "px";
      node.style.top = circle.y - circle.r + "px";
      const fill = bubbleFill(circle.t);
      node.style.background = fill;
      node.style.color = "#6b2c16";
      node.style.fontSize = Math.max(14, Math.min(26, circle.r * 0.24)) + "px";
      const words = shortJob(job.n).split(" ");
      const keep = circle.r > 92 ? 4 : circle.r > 64 ? 3 : 2;
      if (circle.r >= 36) node.textContent = words.slice(0, keep).join(" ");
      const wage = num(job.w);
      const fact =
        job.n +
        ". " +
        Math.round(num(job.e) * 1000).toLocaleString("en-US") +
        " jobs in 2025. " +
        (wage
          ? "Median wage $" + Math.round(wage).toLocaleString("en-US") + ". "
          : "") +
        "AI exposure " +
        (job.x || "unknown") +
        ".";
      node.setAttribute("aria-label", fact);
      node.title = fact;
      circle.node = node;
      node.addEventListener("click", function () {
        bubbleCanvas.querySelectorAll(".job-bubble.is-on").forEach(function (other) {
          other.classList.remove("is-on");
        });
        node.classList.add("is-on");
        showJob(job);
      });
      bubbleCanvas.appendChild(node);
      // A 14px floor let two-word names like "Nurse practitioners" spill out
      // of small circles, and overflow: hidden cut them off (72 bubbles at
      // 1280). Shrink each label until it fits its own circle.
      let size = parseFloat(node.style.fontSize);
      while (
        size > 7 &&
        (node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)
      ) {
        size -= 1;
        node.style.fontSize = size + "px";
      }
    });
    const wall = clipPts.length ? buildMask(width, height, 1) : mask;
    startFloat(circles, wall, bounds);
  };

  const rgbToHex = function (rgb) {
    const parts = rgb.match(/\d+/g).map(Number);
    return (
      "#" +
      parts
        .map(function (n) {
          return n.toString(16).padStart(2, "0");
        })
        .join("")
    );
  };

  const escapeHtml = function (value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  };

  const normalize = function (row) {
    return {
      n: row.Occupation || row.n,
      e: row.Employment2025 != null ? row.Employment2025 : row.e,
      w: row.MedianWage2025 != null ? row.MedianWage2025 : row.w,
      x: row.AIExposure || row.x,
      p: row.EmploymentChangePct != null ? row.EmploymentChangePct : row.p,
      o: row.ObservedExposure != null ? row.ObservedExposure : row.o,
    };
  };

  const rowsHaveObserved = function (rows) {
    return Array.isArray(rows) && rows.some(function (row) {
      return row.ObservedExposure != null && row.ObservedExposure !== "";
    });
  };

  const loadJobs = async function (category) {
    try {
      const response = await fetch(
        "api/jobs.php?field=" + encodeURIComponent(category)
      );
      if (response.ok) {
        const rows = await response.json();
        if (rowsHaveObserved(rows)) return rows.map(normalize);
      }
    } catch (error) {
      /* saved copy below */
    }
    if (!snapshot) {
      try {
        const response = await fetch("jobs.json");
        if (response.ok) snapshot = await response.json();
      } catch (error) {
        snapshot = null;
      }
    }
    if (Array.isArray(snapshot) && snapshot.length && snapshot[0].Category) {
      return snapshot.filter(function (row) {
        return row.Category === category;
      }).map(normalize);
    }
    const response = await fetch("pan-jobs.json");
    const compact = await response.json();
    return compact.filter(function (row) {
      return row.c === category;
    }).map(normalize);
  };

  const showCategory = async function (name) {
    const field = fields.filter(function (row) {
      return row.Category === name;
    })[0];
    if (!field) return;
    openName = name;
    openJobs = [];
    setOrigin(name);
    stage.classList.remove("is-closing");
    stage.classList.add("is-open");
    bubbleLayer.removeAttribute("aria-hidden");
    bubbleTitle.textContent = name;
    bubbleNote.textContent = "Loading jobs…";
    bubbleCanvas.innerHTML = "";
    closeJob();
    requestAnimationFrame(function () {
      if (openName === name) placeChrome();
    });
    try {
      const jobs = await loadJobs(name);
      if (openName !== name) return;
      openJobs = jobs;
      bubbleNote.textContent =
        jobs.length +
        " jobs in " +
        name +
        ". Bigger circles are larger 2025 employment. Click a circle for its live numbers.";
      requestAnimationFrame(function () {
        if (openName !== name) return;
        placeChrome();
        renderBubbles(name, jobs);
        if (document.fonts && document.fonts.status !== "loaded") {
          document.fonts.ready.then(function () {
            if (openName !== name) return;
            placeChrome();
            renderBubbles(name, jobs);
          });
        }
      });
    } catch (error) {
      bubbleNote.textContent = "The jobs for this category could not be loaded.";
      requestAnimationFrame(function () {
        if (openName === name) placeChrome();
      });
    }
  };

  const finishClose = function () {
    stage.classList.remove("is-closing");
    bubbleLayer.style.clipPath = "";
    bubbleLayer.style.padding = "";
    clipPts = [];
    keepOut = [];
    openJobs = [];
    svg.querySelectorAll(".seg").forEach(function (node) {
      node.classList.remove("is-chosen");
    });
  };

  const showPan = function () {
    stopFloat();
    openName = "";
    bubbleLayer.setAttribute("aria-hidden", "true");
    closeJob();
    if (!stage.classList.contains("is-open")) {
      finishClose();
      return;
    }
    // Keep the chosen piece marked until the zoom back ends, so the other
    // pieces do not pop in while they are still scaled up.
    stage.classList.remove("is-open");
    stage.classList.add("is-closing");
    const done = function (event) {
      if (event.propertyName !== "transform") return;
      svg.removeEventListener("transitionend", done);
      if (!stage.classList.contains("is-open")) finishClose();
    };
    svg.addEventListener("transitionend", done);
    window.setTimeout(function () {
      svg.removeEventListener("transitionend", done);
      if (!stage.classList.contains("is-open")) finishClose();
    }, 700);
  };

  const readHash = function () {
    const raw = location.hash.replace(/^#/, "");
    if (raw) {
      try {
        return decodeURIComponent(raw);
      } catch (error) {
        return raw;
      }
    }
    return new URLSearchParams(location.search).get("piece") || "";
  };

  const sync = function () {
    const name = readHash();
    if (!name) showPan();
    else showCategory(name);
  };

  detail.addEventListener("click", function (event) {
    if (event.target.closest(".job-back")) closeJob();
  });
  // Setting location.hash to "" made the browser jump to the top of the page,
  // so All categories threw the reader back above the hero. pushState clears
  // the hash without scrolling, and Back still reopens the category.
  document.getElementById("pan-back").addEventListener("click", function () {
    if (location.hash) {
      history.pushState(null, "", location.pathname + location.search);
    }
    showPan();
  });
  window.addEventListener("hashchange", sync);
  let resizeTick = 0;
  window.addEventListener("resize", function () {
    if (!openName) return;
    window.cancelAnimationFrame(resizeTick);
    resizeTick = window.requestAnimationFrame(function () {
      if (!openName) return;
      const name = openName;
      setOrigin(name);
      placeChrome();
      if (openJobs.length) renderBubbles(name, openJobs);
    });
  });

  const boot = async function () {
    try {
      const live = await fetch("api/fields.php").then(function (response) {
        return response.json();
      });
      if (Array.isArray(live) && live.length) fields = live;
    } catch (error) {
      /* data.json below */
    }
    if (!fields.length) {
      const data = await fetch("data.json").then(function (response) {
        return response.json();
      });
      fields = data.fields || [];
    }
    fields = fields.slice().sort(function (a, b) {
      return num(b.Employment2025) - num(a.Employment2025);
    });
    drawPan(fields);
    sync();
  };

  boot();
})();
