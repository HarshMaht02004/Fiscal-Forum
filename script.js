const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

const compactMoney = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 1,
  notation: "compact",
  compactDisplay: "short"
});

const state = {
  selectedGoal: 50000000,
  motion: true,
  mouse: { x: 0, y: 0 }
};

const els = {
  quickAge: document.getElementById("quickAge"),
  quickSip: document.getElementById("quickSip"),
  quickReturn: document.getElementById("quickReturn"),
  quickStepUp: document.getElementById("quickStepUp"),
  heroCorpus: document.getElementById("heroCorpus"),
  heroDelayedCorpus: document.getElementById("heroDelayedCorpus"),
  heroYear: document.getElementById("heroYear"),
  heroChart: document.getElementById("heroChart"),
  scenarioACorpus: document.getElementById("scenarioACorpus"),
  scenarioAStatus: document.getElementById("scenarioAStatus"),
  scenarioAMultiple: document.getElementById("scenarioAMultiple"),
  scenarioARetire: document.getElementById("scenarioARetire"),
  scenarioAPortfolio: document.getElementById("scenarioAPortfolio"),
  scenarioARetireAge: document.getElementById("scenarioARetireAge"),
  scenarioAHome: document.getElementById("scenarioAHome"),
  scenarioATravel: document.getElementById("scenarioATravel"),
  scenarioBCorpus: document.getElementById("scenarioBCorpus"),
  scenarioBLoss: document.getElementById("scenarioBLoss"),
  scenarioBDelay: document.getElementById("scenarioBDelay"),
  scenarioBPortfolio: document.getElementById("scenarioBPortfolio"),
  scenarioBRetireAge: document.getElementById("scenarioBRetireAge"),
  scenarioBHome: document.getElementById("scenarioBHome"),
  scenarioBTravel: document.getElementById("scenarioBTravel"),
  field: document.getElementById("wealthField"),
  soundToggle: document.getElementById("soundToggle"),
  allocationForm: document.getElementById("allocationForm"),
  allocationPie: document.getElementById("allocationPie"),
  allocationLegend: document.getElementById("allocationLegend"),
  riskAppetite: document.getElementById("riskAppetite"),
  investmentExperience: document.getElementById("investmentExperience"),
  investmentHorizon: document.getElementById("investmentHorizon"),
  financialGoal: document.getElementById("financialGoal"),
  monthlySurplus: document.getElementById("monthlySurplus"),
  incomeStability: document.getElementById("incomeStability"),
  protectionRequirement: document.getElementById("protectionRequirement")
};

const heroChartCtx = els.heroChart.getContext("2d");
const fieldCtx = els.field.getContext("2d");
const noteMarker = new Image();
let processedNote = null; // offscreen canvas with transparent bg + boosted brightness

const quickInputConfig = {
  quickAge: { min: 18, max: 58, step: 1, fallback: 27, decimals: 0 },
  quickSip: { min: 1000, max: Infinity, step: 1000, fallback: 25000, decimals: 0 },
  quickReturn: { min: 0, max: 18, step: .5, fallback: 0, decimals: 1 },
  quickStepUp: { min: 0, max: 20, step: 1, fallback: 8, decimals: 0 }
};

noteMarker.src = "indian_note_.png";
noteMarker.addEventListener("load", () => {
  const oc = document.createElement("canvas");
  oc.width  = noteMarker.naturalWidth;
  oc.height = noteMarker.naturalHeight;
  const ox = oc.getContext("2d");
  ox.drawImage(noteMarker, 0, 0);

  const imageData = ox.getImageData(0, 0, oc.width, oc.height);
  const d    = imageData.data;
  const W    = oc.width;
  const H    = oc.height;

  // --- Step 1: flood-fill from all 4 corners to find background pixels ---
  // Two pixels near a corner define the "background colour"
  // Tolerance: how different a pixel can be from bg colour and still be bg
  const TOLERANCE  = 32;
  const BRIGHTNESS = 1.42;
  const FEATHER    = 18; // alpha feather band (pixels just inside the bg boundary)

  // Sample bg colour from top-left corner pixel
  const bgR = d[0], bgG = d[1], bgB = d[2];

  const isBg = (idx) => {
    const r = d[idx], g = d[idx + 1], b = d[idx + 2];
    return Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB) < TOLERANCE * 3;
  };

  // BFS flood fill from all 4 corners
  const visited  = new Uint8Array(W * H); // 0 = unvisited, 1 = bg, 2 = fg
  const queue    = [];
  const enqueue  = (x, y) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const idx = y * W + x;
    if (visited[idx]) return;
    if (isBg(idx * 4)) {
      visited[idx] = 1; // background
      queue.push(x, y);
    } else {
      visited[idx] = 2; // foreground boundary — stop here
    }
  };

  // Seed from all 4 corners + top/bottom/left/right edges
  for (let x = 0; x < W; x++) { enqueue(x, 0); enqueue(x, H - 1); }
  for (let y = 0; y < H; y++) { enqueue(0, y); enqueue(W - 1, y); }

  let qi = 0;
  while (qi < queue.length) {
    const x = queue[qi++], y = queue[qi++];
    enqueue(x + 1, y); enqueue(x - 1, y);
    enqueue(x, y + 1); enqueue(x, y - 1);
  }

  // --- Step 2: apply transparency + feather + brightness ---
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const pi  = (y * W + x) * 4;
      const idx = y * W + x;

      if (visited[idx] === 1) {
        // Pure background → fully transparent
        d[pi + 3] = 0;
      } else {
        // Check proximity to bg for feathering: scan neighbours
        let nearBg = false;
        for (let dy = -FEATHER; dy <= FEATHER && !nearBg; dy++) {
          for (let dx = -FEATHER; dx <= FEATHER && !nearBg; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
              if (visited[ny * W + nx] === 1) nearBg = true;
            }
          }
        }
        // Boost brightness on foreground pixels
        d[pi]     = Math.min(255, Math.round(d[pi]     * BRIGHTNESS));
        d[pi + 1] = Math.min(255, Math.round(d[pi + 1] * BRIGHTNESS));
        d[pi + 2] = Math.min(255, Math.round(d[pi + 2] * BRIGHTNESS));
        if (nearBg) d[pi + 3] = Math.round(d[pi + 3] * 0.55); // semi-transparent edge
      }
    }
  }

  ox.putImageData(imageData, 0, 0);
  processedNote = oc;
  updateProjection();
});
let particles = [];
let animationFrame = 0;
let chartAnimationId = 0;

const allocationProducts = [
  { key: "equity", label: "EQUITY", color: "#22c55e" },
  { key: "mutualFund", label: "MUTUAL FUND", color: "#2563eb" },
  { key: "fo", label: "F&O", color: "#ef4444" },
  { key: "mtf", label: "MTF", color: "#f97316" },
  { key: "ipo", label: "IPO", color: "#a855f7" },
  { key: "bonds", label: "BONDS", color: "#facc15" },
  { key: "commodities", label: "COMMODITIES", color: "#14b8a6" }
];

const allocationLinkTargets = {
  mutualFund: "https://mf-scree-ner.vercel.app/"
};

function formatCompactRupees(value) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(value >= 100000000 ? 1 : 2)} Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
  return money.format(value);
}

function normalizeQuickValue(input, useFallback = false) {
  const config = quickInputConfig[input.id];
  if (!config) return Number(input.value) || 0;

  let value = Number(input.value);
  if (!Number.isFinite(value)) {
    value = useFallback ? config.fallback : 0;
  }

  value = clamp(value, config.min, config.max);

  if (config.decimals === 0) return Math.round(value);
  return Number(value.toFixed(config.decimals));
}

function setQuickValue(input, value) {
  const config = quickInputConfig[input.id];
  if (!config) return;

  const normalized = clamp(value, config.min, config.max);
  input.value = config.decimals === 0 ? Math.round(normalized) : normalized.toFixed(config.decimals).replace(/\.0$/, "");
}

function getInputs() {
  return {
    age: normalizeQuickValue(els.quickAge, true),
    income: 180000,
    savings: 0,
    sip: normalizeQuickValue(els.quickSip, true),
    returnRate: normalizeQuickValue(els.quickReturn, true),
    stepUp: normalizeQuickValue(els.quickStepUp, true)
  };
}

function calculateProjection(options = {}) {
  const inputs = getInputs();
  const age = options.age ?? inputs.age;
  const years = Math.max(1, 60 - age);
  const monthlyRate = inputs.returnRate / 100 / 12;
  const annualStep = inputs.stepUp / 100;
  let sip = options.sip ?? inputs.sip;
  let corpus = options.savings ?? inputs.savings;
  let invested = corpus;
  const points = [];

  for (let year = 1; year <= years; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      corpus = (corpus + sip) * (1 + monthlyRate);
      invested += sip;
    }
    points.push({ age: age + year, corpus, invested });
    sip *= 1 + annualStep;
  }

  return { ...inputs, age, years, corpus, invested, growth: corpus - invested, points };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function syncOutputs() {
  [els.quickAge, els.quickSip, els.quickReturn, els.quickStepUp].filter(Boolean).forEach(input => {
    setQuickValue(input, normalizeQuickValue(input, true));
  });
}

function getLifestyleLabel(value, target, labels) {
  const ratio = target > 0 ? value / target : 0;
  if (ratio >= 1) return labels.ready;
  if (ratio >= .7) return labels.close;
  return labels.stretch;
}

function renderScenarios(projection) {
  const delayed = calculateProjection({
    age: clamp(projection.age + 10, 18, 59),
    sip: projection.sip,
    savings: projection.savings
  });
  const independenceCorpus = Math.max(state.selectedGoal, projection.income * 12 * 25);
  const independencePoint = projection.points.find(point => point.corpus >= independenceCorpus);
  const delayedPoint = delayed.points.find(point => point.corpus >= independenceCorpus);
  const retireAge = independencePoint ? independencePoint.age : 60;
  const delayedRetireAge = delayedPoint ? delayedPoint.age : 68;
  const opportunityCost = Math.max(0, projection.corpus - delayed.corpus);
  const multiple = projection.invested > 0 ? projection.corpus / projection.invested : 0;
  const isIndependent = projection.corpus >= independenceCorpus;
  const dreamHomeTarget = state.selectedGoal;
  const travelTarget = Math.max(1200000, projection.sip * 48);

  els.scenarioACorpus.textContent = formatCompactRupees(projection.corpus);
  els.scenarioAStatus.textContent = isIndependent ? "Financially independent" : `${formatCompactRupees(independenceCorpus - projection.corpus)} short of independence`;
  els.scenarioAMultiple.textContent = `${multiple.toFixed(1)}x`;
  els.scenarioARetire.textContent = independencePoint ? `Can retire around ${retireAge}` : "Needs a higher SIP for full freedom";
  els.scenarioAPortfolio.textContent = formatCompactRupees(projection.corpus);
  els.scenarioARetireAge.textContent = independencePoint ? retireAge : "60+";
  els.scenarioAHome.textContent = getLifestyleLabel(projection.corpus, dreamHomeTarget, {
    ready: "Ready",
    close: "Close",
    stretch: "Stretch"
  });
  els.scenarioATravel.textContent = getLifestyleLabel(projection.corpus - independenceCorpus, travelTarget, {
    ready: "Flexible",
    close: "Selective",
    stretch: "Limited"
  });
  els.scenarioBCorpus.textContent = formatCompactRupees(delayed.corpus);
  els.scenarioBLoss.textContent = `${formatCompactRupees(opportunityCost)} opportunity cost`;
  els.scenarioBDelay.textContent = `Retirement delayed by ${Math.max(1, delayedRetireAge - retireAge)} years`;
  els.scenarioBPortfolio.textContent = formatCompactRupees(delayed.corpus);
  els.scenarioBRetireAge.textContent = delayedPoint ? delayedRetireAge : "68+";
  els.scenarioBHome.textContent = getLifestyleLabel(delayed.corpus, dreamHomeTarget, {
    ready: "Ready",
    close: "Close",
    stretch: "Stretch"
  });
  els.scenarioBTravel.textContent = getLifestyleLabel(delayed.corpus - independenceCorpus, travelTarget, {
    ready: "Flexible",
    close: "Selective",
    stretch: "Limited"
  });
  if (els.heroDelayedCorpus) els.heroDelayedCorpus.textContent = formatCompactRupees(delayed.corpus);
  return delayed;
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function stockWaveValue(value, index, total, intensity = .095) {
  if (index === 0 || index === total - 1) return value;
  const taper = Math.sin((index / Math.max(1, total - 1)) * Math.PI);
  const wave = Math.sin(index * 1.65) * .62 + (index % 2 === 0 ? .38 : -.42);
  return Math.max(0, value * (1 + wave * intensity * taper));
}

function animateResultCharts(projection, delayed) {
  cancelAnimationFrame(chartAnimationId);
  const startedAt = performance.now();
  const duration = 1200;

  function tick(now) {
    const progress = easeOutCubic(clamp((now - startedAt) / duration, 0, 1));
    drawHeroChart(projection.points, delayed.points, progress);
    if (progress < 1) chartAnimationId = requestAnimationFrame(tick);
  }

  chartAnimationId = requestAnimationFrame(tick);
}

function drawHeroChart(startNowPoints, delayedPoints, progress = 1) {
  const rect = els.heroChart.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  els.heroChart.width = Math.max(1, Math.floor(rect.width * dpr));
  els.heroChart.height = Math.max(1, Math.floor(rect.height * dpr));
  heroChartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const width = rect.width;
  const height = rect.height;
  const padX = width < 640 ? 72 : Math.max(76, width * .08);
  const padTop = width < 640 ? 70 : 42;
  const padBottom = width < 640 ? 104 : 82;
  const plotWidth = width - padX * 2;
  const plotHeight = height - padTop - padBottom;
  const delayedOffset = 10;
  const delayedSeries = delayedPoints.map((point, index) => ({
    ...point,
    yearIndex: index + delayedOffset
  }));
  const nowSeries = startNowPoints.map((point, index) => ({ ...point, yearIndex: index }));
  const maxYearIndex = Math.max(...nowSeries.map(point => point.yearIndex), ...delayedSeries.map(point => point.yearIndex), 1);
  const nowVisual = nowSeries.map((point, index) => ({
    ...point,
    visualCorpus: stockWaveValue(point.corpus, index, nowSeries.length)
  }));
  const delayedVisual = delayedSeries.map((point, index) => ({
    ...point,
    visualCorpus: stockWaveValue(point.corpus, index, delayedSeries.length, .085)
  }));
  const maxCorpus = Math.max(
    ...nowVisual.map(point => point.visualCorpus),
    ...delayedVisual.map(point => point.visualCorpus),
    1
  );

  heroChartCtx.clearRect(0, 0, width, height);
  heroChartCtx.strokeStyle = "rgba(15,23,42,.08)";
  heroChartCtx.lineWidth = 1;

  for (let i = 0; i < 5; i += 1) {
    const y = padTop + (plotHeight / 4) * i;
    heroChartCtx.beginPath();
    heroChartCtx.moveTo(padX, y);
    heroChartCtx.lineTo(width - padX, y);
    heroChartCtx.stroke();
  }

  drawHeroAxes(width, height, padX, padTop, padBottom, startNowPoints[0]?.age || 0, maxCorpus, maxYearIndex);
  drawDelayZone(delayedOffset, maxYearIndex, padX, padTop, plotWidth, plotHeight);
  heroChartCtx.save();
  heroChartCtx.beginPath();
  heroChartCtx.rect(padX, 0, plotWidth * progress, height);
  heroChartCtx.clip();
  drawHeroLine(nowVisual, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, "#2563eb", 4);
  drawHeroLine(delayedVisual, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, "#dc5a47", 3);
  heroChartCtx.restore();
  drawHeroMarker(nowVisual, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, progress, "#2563eb");
  drawHeroMarker(delayedVisual, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, progress, "#dc5a47");
  drawNoteAtStart(nowVisual, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, progress);
  drawLegend(width, padX);
  drawInputAssumptions(width, padX);
}

function drawHeroAxes(width, height, padX, padTop, padBottom, startAge, maxCorpus, maxYearIndex) {
  heroChartCtx.save();
  heroChartCtx.fillStyle = "#64748b";
  heroChartCtx.font = "700 12px Inter, Arial, sans-serif";
  heroChartCtx.textAlign = "center";
  [0, .5, 1].forEach(position => {
    const x = padX + (width - padX * 2) * position;
    const age = Math.round(startAge + maxYearIndex * position);
    heroChartCtx.fillText(`Age ${age}`, x, height - padBottom + 24);
  });
  const tenYearPosition = clamp(10 / maxYearIndex, 0, 1);
  const tenYearX = padX + (width - padX * 2) * tenYearPosition;
  heroChartCtx.fillStyle = "#dc5a47";
  heroChartCtx.fillText(`Delay starts: age ${startAge + 10}`, tenYearX, height - 20);
  heroChartCtx.fillStyle = "#64748b";
  heroChartCtx.fillText("Age / years invested", width / 2, height - 38);
  heroChartCtx.textAlign = "left";
  [0, .5, 1].forEach(position => {
    const y = padTop + (height - padTop - padBottom) * (1 - position);
    heroChartCtx.fillText(formatCompactRupees(maxCorpus * position), padX + 10, y - 8);
  });
  heroChartCtx.textAlign = "left";
  heroChartCtx.translate(24, padTop + (height - padTop - padBottom) / 2 + 74);
  heroChartCtx.rotate(-Math.PI / 2);
  heroChartCtx.fillText("Projected portfolio value", 0, 0);
  heroChartCtx.restore();
}

function drawHeroLine(points, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, color, lineWidth) {
  heroChartCtx.beginPath();
  points.forEach((point, index) => {
    const x = padX + (point.yearIndex / maxYearIndex) * plotWidth;
    const y = padTop + plotHeight - ((point.visualCorpus ?? point.corpus) / maxCorpus) * plotHeight;
    if (index === 0) heroChartCtx.moveTo(x, y);
    else heroChartCtx.lineTo(x, y);
  });
  heroChartCtx.strokeStyle = color;
  heroChartCtx.lineWidth = lineWidth;
  heroChartCtx.lineCap = "round";
  heroChartCtx.lineJoin = "round";
  heroChartCtx.stroke();
}

function drawHeroMarker(points, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, progress, color, useNote = false) {
  if (!points.length) return;
  const targetYear = maxYearIndex * progress;
  if (targetYear < points[0].yearIndex) return;
  const visiblePoints = points.filter(point => point.yearIndex <= targetYear);
  const point = visiblePoints[visiblePoints.length - 1] || points[0];
  const x = padX + (point.yearIndex / maxYearIndex) * plotWidth;
  const y = padTop + plotHeight - ((point.visualCorpus ?? point.corpus) / maxCorpus) * plotHeight;

  // Draw plain dot at the animated tip
  heroChartCtx.fillStyle = "#ffffff";
  heroChartCtx.strokeStyle = color;
  heroChartCtx.lineWidth = 3;
  heroChartCtx.beginPath();
  heroChartCtx.arc(x, y, 6, 0, Math.PI * 2);
  heroChartCtx.fill();
  heroChartCtx.stroke();
}

function drawNoteAtStart(points, maxYearIndex, maxCorpus, padX, padTop, plotWidth, plotHeight, progress) {
  if (!points.length) return;
  if (!processedNote) return;

  // Track the current animated tip of the blue line
  const targetYear = maxYearIndex * progress;
  if (targetYear < points[0].yearIndex) return;
  const visiblePoints = points.filter(point => point.yearIndex <= targetYear);
  const point = visiblePoints[visiblePoints.length - 1] || points[0];
  const x = padX + (point.yearIndex / maxYearIndex) * plotWidth;
  const y = padTop + plotHeight - ((point.visualCorpus ?? point.corpus) / maxCorpus) * plotHeight;

  const markerWidth  = Math.min(widthResponsiveMarker() * 1.1, plotWidth * .22);
  const markerHeight = markerWidth * (processedNote.height / processedNote.width);

  // Gentle floating bob + sway
  const bob  = Math.sin(animationFrame * .10) * 5;
  const sway = Math.sin(animationFrame * .07) * .05;

  heroChartCtx.save();
  heroChartCtx.translate(x, y + bob);
  heroChartCtx.rotate(sway);

  // Soft drop shadow
  heroChartCtx.shadowColor   = "rgba(0,0,0,0.32)";
  heroChartCtx.shadowBlur    = 18;
  heroChartCtx.shadowOffsetY = 8;

  // Draw processed canvas (already transparent bg + boosted brightness)
  heroChartCtx.drawImage(processedNote, -markerWidth * .5, -markerHeight * .9, markerWidth, markerHeight);

  heroChartCtx.restore();
}

function widthResponsiveMarker() {
  return els.heroChart.getBoundingClientRect().width < 640 ? 68 : 88;
}

function drawDelayZone(delayYears, maxYearIndex, padX, padTop, plotWidth, plotHeight) {
  const x = padX + (delayYears / maxYearIndex) * plotWidth;
  heroChartCtx.fillStyle = "rgba(220,90,71,.08)";
  heroChartCtx.fillRect(padX, padTop, Math.max(0, x - padX), plotHeight);
  heroChartCtx.strokeStyle = "rgba(220,90,71,.28)";
  heroChartCtx.setLineDash([6, 7]);
  heroChartCtx.beginPath();
  heroChartCtx.moveTo(x, padTop);
  heroChartCtx.lineTo(x, padTop + plotHeight);
  heroChartCtx.stroke();
  heroChartCtx.setLineDash([]);
}

function drawLegend(width, pad) {
  const items = [
    { label: "Start now", color: "#2563eb" },
    { label: "Delay 10 years", color: "#dc5a47" }
  ];
  let x = pad;
  const y = 20;
  heroChartCtx.font = "700 12px Inter, Arial, sans-serif";
  items.forEach(item => {
    heroChartCtx.fillStyle = item.color;
    heroChartCtx.beginPath();
    heroChartCtx.arc(x + 6, y - 2, 5, 0, Math.PI * 2);
    heroChartCtx.fill();
    heroChartCtx.fillStyle = "#64748b";
    heroChartCtx.fillText(item.label, x + 18, y + 2);
    x += width < 520 ? 110 : 140;
  });
}

function drawInputAssumptions(width, pad) {
  const inputs = getInputs();
  const text = `SIP ${money.format(inputs.sip)}/mo | Return ${inputs.returnRate}% | Step-up ${inputs.stepUp}%`;
  heroChartCtx.fillStyle = "#122033";
  heroChartCtx.font = "800 12px Inter, Arial, sans-serif";
  heroChartCtx.textAlign = width < 640 ? "left" : "right";
  heroChartCtx.fillText(text, width < 640 ? pad : width - pad, width < 640 ? 46 : 22);
  heroChartCtx.textAlign = "left";
}

function updateProjection(shouldSync = true) {
  if (shouldSync) syncOutputs();
  const projection = calculateProjection();

  els.heroCorpus.textContent = formatCompactRupees(projection.corpus);
  els.heroYear.textContent = new Date().getFullYear() + projection.years;

  const delayed = renderScenarios(projection);
  animateResultCharts(projection, delayed);
}

function addAllocation(weights, changes) {
  Object.entries(changes).forEach(([key, value]) => {
    weights[key] = Math.max(0, (weights[key] || 0) + value);
  });
}

function normalizeAllocation(weights) {
  const total = allocationProducts.reduce((sum, product) => sum + Math.max(0, weights[product.key] || 0), 0) || 1;
  const rounded = allocationProducts.map(product => ({
    ...product,
    value: Math.max(0, Math.round(((weights[product.key] || 0) / total) * 100))
  }));
  let drift = 100 - rounded.reduce((sum, item) => sum + item.value, 0);

  while (drift !== 0) {
    const target = drift > 0
      ? rounded.reduce((best, item) => item.value > best.value ? item : best, rounded[0])
      : rounded.reduce((best, item) => item.value > best.value ? item : best, rounded[0]);
    target.value += drift > 0 ? 1 : -1;
    drift += drift > 0 ? -1 : 1;
  }

  return rounded;
}

function getPiePoint(cx, cy, rx, ry, angle) {
  const radians = (angle - 90) * Math.PI / 180;
  return {
    x: cx + Math.cos(radians) * rx,
    y: cy + Math.sin(radians) * ry
  };
}

function getExplodedCenter(cx, cy, angle, distance) {
  const radians = (angle - 90) * Math.PI / 180;
  return {
    x: cx + Math.cos(radians) * distance,
    y: cy + Math.sin(radians) * distance
  };
}

function getSlicePath(cx, cy, rx, ry, startAngle, endAngle) {
  const start = getPiePoint(cx, cy, rx, ry, startAngle);
  const end = getPiePoint(cx, cy, rx, ry, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${rx} ${ry} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function getSliceSidePath(cx, cy, rx, ry, depth, startAngle, endAngle) {
  const start = getPiePoint(cx, cy, rx, ry, startAngle);
  const end = getPiePoint(cx, cy, rx, ry, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${rx} ${ry} 0 ${largeArc} 1 ${end.x} ${end.y} L ${end.x} ${end.y + depth} A ${rx} ${ry} 0 ${largeArc} 0 ${start.x} ${start.y + depth} Z`;
}

function shadeColor(hex, amount) {
  const value = hex.replace("#", "");
  const number = parseInt(value, 16);
  const r = clamp((number >> 16) + amount, 0, 255);
  const g = clamp(((number >> 8) & 255) + amount, 0, 255);
  const b = clamp((number & 255) + amount, 0, 255);
  return `rgb(${r}, ${g}, ${b})`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderPieSvg(allocation) {
  const cx = 310;
  const cy = 260;
  const rx = 200;
  const ry = 200;
  const explode = 10;
  let angle = 0;
  const slices = allocation.map(item => {
    const startAngle = angle;
    const endAngle = angle + item.value * 3.6;
    const midAngle = (startAngle + endAngle) / 2;
    angle = endAngle;
    return { ...item, startAngle, endAngle, midAngle };
  });
  const visibleSlices = slices.filter(item => item.value > 0);

  const gradientDefs = visibleSlices.map(item => {
    const id = `pieGradient-${item.key}`;
    return `
      <radialGradient id="${id}" cx="36%" cy="30%" r="76%">
        <stop offset="0%" stop-color="${shadeColor(item.color, 46)}"></stop>
        <stop offset="62%" stop-color="${item.color}"></stop>
        <stop offset="100%" stop-color="${shadeColor(item.color, -34)}"></stop>
      </radialGradient>
    `;
  }).join("");

  const segments = visibleSlices.map(item => {
    const center = getExplodedCenter(cx, cy, item.midAngle, explode);
    const labelWidth = Math.max(110, Math.min(190, item.label.length * 9 + 52));
    // Position label centred above the pie circle, just above the top edge
    const labelX = cx - labelWidth / 2;
    const labelY = cy - ry - 68; // float above the pie top
    const safeLabel = escapeHtml(item.label);
    const safeValue = escapeHtml(`${item.value}%`);
    return `
      <g class="pie-segment" tabindex="0" role="listitem" aria-label="${safeLabel} ${safeValue}">
        <title>${safeLabel} ${safeValue}</title>
        <path class="pie-slice" d="${getSlicePath(center.x, center.y, rx, ry, item.startAngle, item.endAngle)}" fill="url(#pieGradient-${item.key})"></path>
        <g class="pie-hover-label">
          <rect x="${labelX}" y="${labelY}" width="${labelWidth}" height="42" rx="10"></rect>
          <text x="${labelX + labelWidth / 2}" y="${labelY + 28}" text-anchor="middle">${safeLabel} ${safeValue}</text>
        </g>
      </g>
    `;
  }).join("");

  return `
    <svg class="allocation-pie-svg" viewBox="0 0 620 560" role="img" aria-label="Recommended 2D allocation pie chart">
      <defs>${gradientDefs}</defs>
      <ellipse class="pie-shadow" cx="${cx}" cy="${cy + 195}" rx="180" ry="22"></ellipse>
      <g class="pie-segments" role="list">${segments}</g>
      <ellipse class="pie-sheen" cx="${cx - 48}" cy="${cy - 62}" rx="96" ry="42" transform="rotate(-22 ${cx - 48} ${cy - 62})"></ellipse>
    </svg>
  `;
}

function calculateAllocation() {
  const weights = {
    equity: 24,
    mutualFund: 30,
    fo: 3,
    mtf: 3,
    ipo: 6,
    bonds: 24,
    commodities: 10
  };

  const risk = els.riskAppetite?.value;
  const experience = els.investmentExperience?.value;
  const horizon = els.investmentHorizon?.value;
  const goal = els.financialGoal?.value;
  const surplus = els.monthlySurplus?.value;
  const income = els.incomeStability?.value;
  const protection = els.protectionRequirement?.value;

  if (risk === "Low Risk") addAllocation(weights, { bonds: 18, mutualFund: 8, commodities: 4, equity: -12, fo: -5, mtf: -5, ipo: -4 });
  if (risk === "Moderate Risk") addAllocation(weights, { equity: 5, mutualFund: 7, bonds: -4, fo: -2, mtf: -1 });
  if (risk === "High Risk") addAllocation(weights, { equity: 16, fo: 8, mtf: 7, ipo: 5, bonds: -18, mutualFund: -5 });

  if (experience === "Beginner") addAllocation(weights, { mutualFund: 14, bonds: 8, fo: -6, mtf: -6, ipo: -3, equity: -4 });
  if (experience === "Intermediate") addAllocation(weights, { equity: 5, ipo: 2, mutualFund: 3, bonds: -4 });
  if (experience === "Advanced") addAllocation(weights, { equity: 7, fo: 7, mtf: 6, ipo: 3, bonds: -10 });

  if (horizon === "< 1 Year") addAllocation(weights, { bonds: 26, commodities: 5, mutualFund: 4, equity: -12, fo: -7, mtf: -7, ipo: -6 });
  if (horizon === "1–3 Years") addAllocation(weights, { bonds: 12, mutualFund: 8, commodities: 3, equity: -6, fo: -4, mtf: -4 });
  if (horizon === "3–5 Years") addAllocation(weights, { equity: 7, mutualFund: 8, ipo: 2, bonds: -6 });
  if (horizon === "5+ Years") addAllocation(weights, { equity: 13, mutualFund: 8, ipo: 4, bonds: -12 });

  if (goal === "Wealth Creation") addAllocation(weights, { equity: 12, mutualFund: 8, ipo: 4, bonds: -10 });
  if (goal === "Retirement") addAllocation(weights, { mutualFund: 14, bonds: 12, equity: -4, fo: -5, mtf: -5, ipo: -3 });
  if (goal === "Child Education") addAllocation(weights, { mutualFund: 15, bonds: 10, equity: -4, fo: -5, mtf: -5 });
  if (goal === "Home Purchase") addAllocation(weights, { bonds: 16, mutualFund: 8, commodities: 3, fo: -6, mtf: -6, ipo: -3 });
  if (goal === "Passive Income") addAllocation(weights, { bonds: 20, mutualFund: 6, commodities: 4, equity: -6, fo: -5, mtf: -5 });
  if (goal === "Capital Preservation") addAllocation(weights, { bonds: 30, commodities: 6, mutualFund: 5, equity: -14, fo: -7, mtf: -7, ipo: -5 });
  if (goal === "Trading Income") addAllocation(weights, { fo: 16, mtf: 12, equity: 9, mutualFund: -8, bonds: -15, commodities: -3 });

  if (surplus === "Below ₹5,000") addAllocation(weights, { mutualFund: 16, bonds: 8, fo: -5, mtf: -5, ipo: -3, equity: -4 });
  if (surplus === "₹25,000–₹1 Lakh") addAllocation(weights, { equity: 6, ipo: 3, commodities: 2, bonds: -4 });
  if (surplus === "₹1 Lakh+") addAllocation(weights, { equity: 8, fo: 4, mtf: 5, ipo: 4, commodities: 3, bonds: -9 });

  if (income === "Salaried") addAllocation(weights, { mutualFund: 6, bonds: 6, fo: -3, mtf: -3 });
  if (income === "Self-employed") addAllocation(weights, { bonds: 8, commodities: 3, fo: -3, mtf: -2, ipo: -2 });
  if (income === "Business Owner") addAllocation(weights, { equity: 6, mtf: 4, ipo: 3, bonds: -5 });
  if (income === "Freelancer") addAllocation(weights, { bonds: 12, mutualFund: 5, commodities: 3, fo: -5, mtf: -4, ipo: -3 });

  if (protection === "High") addAllocation(weights, { bonds: 10, mutualFund: 5, fo: -4, mtf: -4, ipo: -2 });
  if (protection === "Medium") addAllocation(weights, { mutualFund: 4, bonds: 3, fo: -2, mtf: -1 });
  if (protection === "Low") addAllocation(weights, { equity: 5, fo: 3, mtf: 3, ipo: 2, bonds: -6 });

  return normalizeAllocation(weights);
}

function renderAllocation() {
  if (!els.allocationPie || !els.allocationLegend) return;
  const allocation = calculateAllocation();
  els.allocationPie.innerHTML = renderPieSvg(allocation);
  els.allocationPie.setAttribute(
    "aria-label",
    `Recommended split: ${allocation.map(item => `${item.label} ${item.value}%`).join(", ")}`
  );
  els.allocationLegend.innerHTML = allocation.map(item => {
    const target = allocationLinkTargets[item.key] || "";
    const linkAttrs = target
      ? ` class="allocation-link-row" tabindex="0" role="link" data-target="${target}" aria-label="Open ${item.label} website"`
      : "";
    return `
    <tr${linkAttrs}>
      <td>
        <span class="allocation-swatch" style="background:${item.color}; color:${item.color}"></span>
        <span>${item.label}</span>
      </td>
      <td class="allocation-percent">${item.value}%</td>
    </tr>
  `;
  }).join("");
}

function openAllocationTarget(row) {
  const target = row?.dataset?.target;
  if (!target) return;
  window.location.href = target;
}

function observeReveals() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, { threshold: .18 });

  document.querySelectorAll(".reveal").forEach(item => observer.observe(item));
}

function resizeField() {
  const dpr = window.devicePixelRatio || 1;
  els.field.width = window.innerWidth * dpr;
  els.field.height = window.innerHeight * dpr;
  fieldCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  particles = Array.from({ length: Math.min(88, Math.floor(window.innerWidth / 18)) }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - .5) * .48,
    vy: (Math.random() - .5) * .48,
    r: Math.random() * 2.2 + .8,
    hue: Math.random() > .68 ? "244,185,66" : "112,240,180"
  }));
}

function animateField() {
  animationFrame += 1;
  fieldCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  particles.forEach((particle, index) => {
    if (state.motion) {
      particle.x += particle.vx + (state.mouse.x - window.innerWidth / 2) * .00008;
      particle.y += particle.vy + (state.mouse.y - window.innerHeight / 2) * .00008;
    }

    if (particle.x < -20) particle.x = window.innerWidth + 20;
    if (particle.x > window.innerWidth + 20) particle.x = -20;
    if (particle.y < -20) particle.y = window.innerHeight + 20;
    if (particle.y > window.innerHeight + 20) particle.y = -20;

    fieldCtx.fillStyle = `rgba(${particle.hue},.52)`;
    fieldCtx.beginPath();
    fieldCtx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    fieldCtx.fill();

    for (let j = index + 1; j < particles.length; j += 1) {
      const other = particles[j];
      const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
      if (distance < 132) {
        fieldCtx.strokeStyle = `rgba(112,240,180,${(1 - distance / 132) * .13})`;
        fieldCtx.lineWidth = 1;
        fieldCtx.beginPath();
        fieldCtx.moveTo(particle.x, particle.y);
        fieldCtx.lineTo(other.x, other.y);
        fieldCtx.stroke();
      }
    }
  });

  requestAnimationFrame(animateField);
}

document.querySelectorAll("[data-scroll]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelector(button.dataset.scroll)?.scrollIntoView({ behavior: "smooth" });
  });
});

[els.quickAge, els.quickSip, els.quickReturn, els.quickStepUp].filter(Boolean).forEach(input => {
  input.addEventListener("input", () => updateProjection(false));
  input.addEventListener("change", updateProjection);
  input.addEventListener("blur", updateProjection);
});

document.querySelectorAll("[data-stepper]").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.input);
    const config = quickInputConfig[input?.id];
    if (!input || !config) return;

    const direction = button.dataset.stepper === "up" ? 1 : -1;
    const currentValue = Number.isFinite(Number(input.value)) ? Number(input.value) : config.fallback;
    setQuickValue(input, currentValue + config.step * direction);
    updateProjection();
    input.focus();
  });
});

[els.riskAppetite, els.investmentExperience, els.investmentHorizon, els.financialGoal, els.monthlySurplus, els.incomeStability, els.protectionRequirement]
  .filter(Boolean)
  .forEach(input => {
    input.addEventListener("change", renderAllocation);
  });

els.allocationLegend?.addEventListener("click", event => {
  openAllocationTarget(event.target.closest("[data-target]"));
});

els.allocationLegend?.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest("[data-target]");
  if (!row) return;
  event.preventDefault();
  openAllocationTarget(row);
});

els.soundToggle.addEventListener("click", () => {
  state.motion = !state.motion;
  els.soundToggle.classList.toggle("paused", !state.motion);
});

window.addEventListener("pointermove", event => {
  state.mouse.x = event.clientX;
  state.mouse.y = event.clientY;
});

window.addEventListener("resize", () => {
  resizeField();
  updateProjection();
});

resizeField();
updateProjection();
renderAllocation();
animateField();
observeReveals();
