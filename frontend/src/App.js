import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import axios from 'axios';
import './App.css';

/* ─── Constants ─────────────────────────────────────────── */
const CLASS_CONFIG = {
  Unripe:   { emoji: '🟢', color: '#4ade80', bg: 'rgba(13,40,24,0.6)',  badge: '#166534' },
  Ripe:     { emoji: '🍌', color: '#fbbf24', bg: 'rgba(42,31,0,0.6)',   badge: '#92400e' },
  Overripe: { emoji: '🟠', color: '#fb923c', bg: 'rgba(42,16,0,0.6)',   badge: '#9a3412' },
  Rotten:   { emoji: '💀', color: '#f87171', bg: 'rgba(42,0,0,0.6)',    badge: '#991b1b' },
};

const RIPENESS_ORDER = ['Unripe', 'Ripe', 'Overripe', 'Rotten'];

const STAGES = [
  {
    key: 'Unripe',
    emoji: '🍌',
    label: 'Unripe',
    color: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.3)',
    bgGrad: 'radial-gradient(ellipse at 50% 50%, rgba(22,101,52,0.3), transparent 70%)',
    title: 'Still Green',
    desc: 'Starch hasn\'t converted to sugar yet. Firm texture, slightly bitter taste.',
    advice: 'Leave at room temperature for 2–4 days to ripen naturally.',
    ring: 0.25,
  },
  {
    key: 'Ripe',
    emoji: '🍌',
    label: 'Ripe',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.3)',
    bgGrad: 'radial-gradient(ellipse at 50% 50%, rgba(146,64,14,0.3), transparent 70%)',
    title: 'Perfect Ripeness',
    desc: 'Peak sweetness! Optimal sugar content and creamy texture.',
    advice: 'Eat now or within 1–2 days for the best experience.',
    ring: 0.5,
  },
  {
    key: 'Overripe',
    emoji: '🍌',
    label: 'Overripe',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.3)',
    bgGrad: 'radial-gradient(ellipse at 50% 50%, rgba(154,52,18,0.25), transparent 70%)',
    title: 'Past Peak',
    desc: 'Very sweet and soft. Brown spots appearing. Still perfectly safe.',
    advice: 'Great for banana bread, smoothies, or baking treats.',
    ring: 0.75,
  },
  {
    key: 'Rotten',
    emoji: '🍌',
    label: 'Rotten',
    color: '#f87171',
    glow: 'rgba(248, 113, 113, 0.3)',
    bgGrad: 'radial-gradient(ellipse at 50% 50%, rgba(153,27,27,0.25), transparent 70%)',
    title: 'Spoiled',
    desc: 'Banana has deteriorated. Mold or fermentation may be present.',
    advice: 'Discard immediately. Compost if possible.',
    ring: 1.0,
  },
];

const DEMO_RESULT = {
  success: true,
  prediction: 'Ripe',
  confidence: 94.7,
  all_probabilities: { Unripe: 1.2, Ripe: 94.7, Overripe: 3.1, Rotten: 1.0 },
  info: {
    emoji: '🍌',
    color: '#FFC107',
    description: 'Perfect ripeness! Sugar content is optimal for eating.',
    advice: 'Best consumed now or within 1–2 days. Ideal for eating fresh.',
    edible: true,
  },
};

/* ─── Hook: scroll-driven stage ─────────────────────────── */
function useScrollStage(ref) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    function onScroll() {
      const rect = el.getBoundingClientRect();
      const sectionH = el.offsetHeight - window.innerHeight;
      if (sectionH <= 0) return;
      const scrolled = -rect.top;
      const p = Math.max(0, Math.min(1, scrolled / sectionH));
      setProgress(p);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [ref]);

  const stageIdx = Math.min(Math.floor(progress * STAGES.length), STAGES.length - 1);
  const stageProgress = (progress * STAGES.length) - stageIdx;

  return { progress, stageIdx, stageProgress };
}

/* ─── Hook: scroll reveal ───────────────────────────────── */
function useScrollReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return [ref, visible];
}

/* ─── Splash Screen ─────────────────────────────────────── */
const SPLASH_PUNS = [
  'Peeling back the layers...',
  'Going bananas! 🍌🍌🍌',
  'This app is bananas, B-A-N-A-N-A-S!',
  'Let\'s split! ...just kidding, stay!',
  'Preparing appealing results...',
  'Un-peel-ievable AI loading...',
];

function SplashScreen({ onDone }) {
  const [fadeOut, setFadeOut] = useState(false);
  const pun = useMemo(() => SPLASH_PUNS[Math.floor(Math.random() * SPLASH_PUNS.length)], []);

  const rainBananas = useMemo(() =>
    Array.from({ length: 35 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: 1.4 + Math.random() * 2.2,
      duration: 1.2 + Math.random() * 1.8,
      delay: Math.random() * 1.5,
      rotate: Math.floor(Math.random() * 360),
    }))
  , []);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadeOut(true), 2400);
    const doneTimer = setTimeout(() => onDone(), 3200);
    return () => { clearTimeout(fadeTimer); clearTimeout(doneTimer); };
  }, [onDone]);

  return (
    <div className={`splash-screen ${fadeOut ? 'splash-fade-out' : ''}`}>
      {/* Banana Rain */}
      {rainBananas.map((b) => (
        <span
          key={b.id}
          className="splash-banana"
          style={{
            left: b.left,
            fontSize: `${b.size}rem`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            '--splash-rotate': `${b.rotate}deg`,
          }}
        >
          🍌
        </span>
      ))}

      {/* Center Content */}
      <div className="splash-center">
        <div className="splash-logo-bounce">🍌</div>
        <h1 className="splash-title">JustBanana</h1>
        <p className="splash-pun">{pun}</p>
        <div className="splash-loader">
          <div className="splash-loader-fill" />
        </div>
      </div>
    </div>
  );
}

/* ─── Floating Bananas ──────────────────────────────────── */
function FloatingBananas() {
  const bananas = useMemo(() =>
    Array.from({ length: 22 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: 1.0 + Math.random() * 1.6,
      duration: 12 + Math.random() * 18,
      delay: Math.random() * 25,
      rotate: Math.floor(Math.random() * 360),
      variant: i % 3 === 0 ? 'float-banana-drift' : 'float-banana',
      emoji: ['🍌', '🍌', '🍌', '🍌', '🍌'][Math.floor(Math.random() * 5)],
    }))
  , []);

  return (
    <div className="floating-bananas">
      {bananas.map((b) => (
        <span
          key={b.id}
          className={b.variant}
          style={{
            left: b.left,
            fontSize: `${b.size}rem`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            '--start-rotate': `${b.rotate}deg`,
          }}
        >
          {b.emoji}
        </span>
      ))}
    </div>
  );
}

/* ─── Stats Dashboard Bar ──────────────────────────────── */
function StatsBar({ history }) {
  const stats = useMemo(() => {
    const total = history.length;
    const ripe = history.filter(h => h.prediction === 'Ripe').length;
    const rotten = history.filter(h => h.prediction === 'Rotten').length;
    const avgConf = total > 0
      ? (history.reduce((sum, h) => sum + h.confidence, 0) / total)
      : 0;
    return { total, ripe, rotten, avgConf };
  }, [history]);

  const cards = [
    { icon: '🍌', label: 'Total Scanned', value: stats.total, color: '#fbbf24' },
    { icon: '✅', label: 'Ripe', value: stats.ripe, color: '#4ade80' },
    { icon: '💀', label: 'Rotten', value: stats.rotten, color: '#f87171' },
    { icon: '📊', label: 'Avg Confidence', value: `${stats.avgConf.toFixed(1)}%`, color: '#38bdf8' },
  ];

  return (
    <div className="stats-bar">
      {cards.map((card) => (
        <div className="stat-card" key={card.label}>
          <span className="stat-icon">{card.icon}</span>
          <div className="stat-info">
            <span className="stat-value" style={{ color: card.color }}>{card.value}</span>
            <span className="stat-label">{card.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Scroll Journey Section ────────────────────────────── */
function RipenessJourney() {
  const sectionRef = useRef(null);
  const { progress, stageIdx } = useScrollStage(sectionRef);
  const stage = STAGES[stageIdx];

  // banana visual filters per stage
  const bananaFilters = [
    'hue-rotate(-40deg) saturate(1.8) brightness(1.1)',   // Unripe: green tint
    'hue-rotate(0deg) saturate(1) brightness(1)',          // Ripe: normal yellow
    'hue-rotate(15deg) saturate(0.8) brightness(0.85)',    // Overripe: brownish
    'hue-rotate(30deg) saturate(0.4) brightness(0.5)',     // Rotten: dark
  ];

  const circumference = 2 * Math.PI * 90;
  const ringOffset = circumference - (progress * circumference);

  return (
    <section className="journey-section" ref={sectionRef}>
      <div className="journey-sticky">
        {/* Animated BG glow */}
        <div
          className="journey-bg-glow"
          style={{ background: stage.bgGrad, opacity: 0.8 }}
        />

        {/* Progress ring + banana */}
        <div className="journey-visual">
          <svg className="journey-ring" viewBox="0 0 200 200">
            <circle className="journey-ring-track" cx="100" cy="100" r="90" />
            <circle
              className="journey-ring-fill"
              cx="100" cy="100" r="90"
              stroke={stage.color}
              strokeDasharray={circumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <div
            className="journey-banana"
            style={{ filter: bananaFilters[stageIdx] }}
          >
            🍌
          </div>
        </div>

        {/* Stage info */}
        <div className="journey-info" key={stageIdx}>
          <div className="journey-stage-num">
            <span style={{ color: stage.color }}>{String(stageIdx + 1).padStart(2, '0')}</span>
            <span className="journey-stage-sep">/</span>
            <span>04</span>
          </div>
          <h3 className="journey-title" style={{ color: stage.color }}>
            {stage.title}
          </h3>
          <p className="journey-label">{stage.label}</p>
          <p className="journey-desc">{stage.desc}</p>
          <div className="journey-advice">
            <span>💡</span> {stage.advice}
          </div>
        </div>

        {/* Stage dots */}
        <div className="journey-dots">
          {STAGES.map((s, i) => (
            <div
              key={s.key}
              className={`journey-dot ${i === stageIdx ? 'active' : ''} ${i < stageIdx ? 'past' : ''}`}
              style={i === stageIdx ? { background: s.color, boxShadow: `0 0 12px ${s.glow}` } : {}}
            />
          ))}
        </div>

        {/* Scroll hint */}
        {progress < 0.05 && (
          <div className="journey-scroll-hint">
            <div className="scroll-arrow" />
            <span>Scroll to explore ripeness stages</span>
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Confidence Gauge (SVG circle) ─────────────────────── */
function ConfidenceGauge({ value, accent }) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="gauge-section">
      <div className="gauge-wrapper">
        <svg className="gauge-svg" viewBox="0 0 140 140">
          <circle className="gauge-track" cx="70" cy="70" r={radius} />
          <circle
            className="gauge-fill"
            cx="70" cy="70" r={radius}
            stroke={accent}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="gauge-center">
          <span className="gauge-value">{value.toFixed(0)}</span>
          <span className="gauge-label">confidence</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Confidence Bar Row ────────────────────────────────── */
function ConfidenceBar({ label, value, isTop, accent }) {
  return (
    <div className="conf-row">
      <span className="conf-label">{label}</span>
      <div className="conf-track">
        <div
          className="conf-fill"
          style={{
            width: `${value}%`,
            background: isTop ? accent : 'rgba(255,255,255,0.1)',
            boxShadow: isTop ? `0 0 14px ${accent}66` : 'none',
          }}
        />
      </div>
      <span className="conf-value" style={{ color: isTop ? accent : '#555' }}>
        {value.toFixed(1)}%
      </span>
    </div>
  );
}

/* ─── Ripeness Timeline ─────────────────────────────────── */
function RipenessTimeline({ prediction }) {
  const idx = RIPENESS_ORDER.indexOf(prediction);
  return (
    <div className="timeline">
      {RIPENESS_ORDER.map((stage, i) => (
        <div
          key={stage}
          className={`timeline-step ${i === idx ? 'active' : ''} ${i < idx ? 'past' : ''}`}
        >
          <div className="timeline-dot" />
          {i < RIPENESS_ORDER.length - 1 && <div className="timeline-line" />}
          <span className="timeline-label">{stage}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Scroll-Reveal Wrapper ─────────────────────────────── */
function Reveal({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'revealed' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ─── History Item ──────────────────────────────────────── */
function HistoryItem({ entry }) {
  const cfg = CLASS_CONFIG[entry.prediction];
  return (
    <div className="history-item" style={{ borderColor: `${cfg?.color}22` }}>
      <span className="history-emoji">{cfg?.emoji}</span>
      <div className="history-info">
        <div className="history-class" style={{ color: cfg?.color }}>{entry.prediction}</div>
        <div className="history-conf">{entry.confidence.toFixed(1)}%</div>
      </div>
      <span className="history-time">{entry.time}</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Main App
   ═══════════════════════════════════════════════════════════ */
export default function App() {
  const [image, setImage]       = useState(null);
  const [preview, setPreview]   = useState(null);
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [dragging, setDragging] = useState(false);
  const [history, setHistory]   = useState([]);
  const [showSplash, setShowSplash] = useState(true);
  const fileRef = useRef();

  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, WebP).');
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const handlePredict = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const form = new FormData();
    form.append('image', image);

    try {
      const { data } = await axios.post('/predict', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      setHistory((h) => [
        { prediction: data.prediction, confidence: data.confidence, time: new Date().toLocaleTimeString() },
        ...h,
      ].slice(0, 10));
    } catch (err) {
      const msg = err.response?.data?.error || 'Server error. Is the Flask backend running?';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setTimeout(() => {
      setResult(DEMO_RESULT);
      setHistory((h) => [
        { prediction: DEMO_RESULT.prediction, confidence: DEMO_RESULT.confidence, time: new Date().toLocaleTimeString() + ' (demo)' },
        ...h,
      ].slice(0, 10));
      setLoading(false);
    }, 1200);
  };

  const clearAll = () => {
    setImage(null);
    setPreview(null);
    setResult(null);
    setError(null);
  };

  const cfg = result ? CLASS_CONFIG[result.prediction] || CLASS_CONFIG.Ripe : null;
  const hasResult = result && cfg;

  return (
    <div className="app" style={cfg ? { '--accent': cfg.color, '--card-bg': cfg.bg } : {}}>
      {/* Splash Screen */}
      {showSplash && <SplashScreen onDone={handleSplashDone} />}

      {/* Background */}
      <div className="bg-layer">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>
      <FloatingBananas />

      {/* ─── Header ─── */}
      <header className="header">
        <div className="header-icon">🍌</div>
        <div>
          <h1 className="header-title">JustBanana</h1>
          <p className="header-sub">Because every banana deserves a second opinion 🍌</p>
        </div>
        <nav className="header-nav">
          <span className="nav-chip">MobileNetV2</span>
          <span className="nav-chip">4 Classes</span>
          <span className="nav-chip">224×224</span>
        </nav>
      </header>

      {/* ─── Stats Dashboard ─── */}
      <StatsBar history={history} />

      <div className="page">
        {/* ─── Hero ─── */}
        <section className="hero">
          <Reveal>
            <div className="hero-badge">
              <span>🔬</span> SCAIS Lab · CHRIST University
            </div>
          </Reveal>
          <Reveal delay={100}>
            <h2>
              Is Your Banana <em>Too Ripe</em>?<br />
              <span className="highlight">Let's Find Out! 🍌</span>
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <p className="hero-desc">
              Snap a pic of your banana and our AI will judge it harder than
              your grandma at Thanksgiving. Unripe? Ripe? Rotten? We'll tell you!
            </p>
          </Reveal>
        </section>

        {/* ─── Scroll-Driven Ripeness Journey ─── */}
        <RipenessJourney />

        {/* ─── How It Works ─── */}
        <section className="how-it-works">
          <Reveal>
            <h3 className="how-title">How It Works</h3>
          </Reveal>
          <div className="steps-row">
            {[
              { num: '01', icon: '📸', name: 'Upload', desc: 'Drag & drop or click to select a banana image' },
              { num: '02', icon: '🧠', name: 'Analyze', desc: 'Our MobileNetV2 CNN processes your image in seconds' },
              { num: '03', icon: '✅', name: 'Results', desc: 'Get ripeness class, confidence gauge, and actionable advice' },
            ].map((step, i) => (
              <Reveal key={step.num} delay={i * 120}>
                <div className="step-card">
                  <span className="step-num">{step.num}</span>
                  <span className="step-icon">{step.icon}</span>
                  <div className="step-name">{step.name}</div>
                  <p className="step-desc">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ─── Main Content ─── */}
        <div className={`content-area ${hasResult ? '' : 'no-result'}`}>
          {/* Upload Card */}
          <Reveal>
            <section className="card upload-card">
              <div className="upload-card-title">
                <span>📤</span> Upload Banana Image
              </div>
              <div
                className={`dropzone ${dragging ? 'dragging' : ''} ${preview ? 'has-image' : ''}`}
                onClick={() => fileRef.current.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                {preview ? (
                  <div className="preview-wrapper">
                    <img src={preview} alt="Selected banana" className="preview-img" />
                  </div>
                ) : (
                  <div className="dropzone-placeholder">
                    <span className="drop-icon">📸</span>
                    <p className="drop-text">Drop a banana image here</p>
                    <p className="drop-sub">or click to browse · JPG / PNG / WebP</p>
                  </div>
                )}
                {dragging && <div className="drag-overlay">Release to upload</div>}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />

              <div className="btn-row">
                {preview && (
                  <button className="btn btn-ghost" onClick={clearAll}>Clear</button>
                )}
                <button
                  className="btn btn-demo"
                  onClick={handleDemo}
                  disabled={loading}
                  title="Simulate a prediction without the backend"
                >
                  🎯 Try Demo
                </button>
                <button
                  className={`btn btn-primary ${loading ? 'loading' : ''}`}
                  onClick={handlePredict}
                  disabled={!image || loading}
                >
                  {loading ? (
                    <><span className="spinner" /> Analysing…</>
                  ) : (
                    <><span>🔬</span> Detect</>
                  )}
                </button>
              </div>

              {error && (
                <div className="error-box" style={{ marginTop: 14 }}>
                  <span>⚠️</span> {error}
                </div>
              )}
            </section>
          </Reveal>

          {/* Result Card */}
          {hasResult && (
            <section
              className="card result-card"
              style={{ '--result-bg': cfg.bg, '--result-accent': cfg.color }}
            >
              <div className="result-hero">
                <span className="result-emoji">{cfg.emoji}</span>
                <div>
                  <div className="result-class">{result.prediction}</div>
                  <div className="result-confidence-text">
                    Confidence: <strong>{result.confidence.toFixed(1)}%</strong>
                  </div>
                </div>
                <div
                  className="edible-badge"
                  style={{
                    background: result.info?.edible ? '#14532d' : '#450a0a',
                    color: result.info?.edible ? '#86efac' : '#fca5a5',
                  }}
                >
                  {result.info?.edible ? '✅ Edible' : '🚫 Discard'}
                </div>
              </div>

              <ConfidenceGauge value={result.confidence} accent={cfg.color} />
              <RipenessTimeline prediction={result.prediction} />

              <div className="info-box">
                <p className="info-desc">{result.info?.description}</p>
                <div className="info-advice">
                  <span>💡</span> {result.info?.advice}
                </div>
              </div>

              <div className="prob-section">
                <h3 className="prob-title">Class Probabilities</h3>
                {RIPENESS_ORDER.map((cls) => (
                  <ConfidenceBar
                    key={cls}
                    label={cls}
                    value={result.all_probabilities[cls] ?? 0}
                    isTop={cls === result.prediction}
                    accent={cfg.color}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* ─── History ─── */}
        {history.length > 0 && (
          <Reveal>
            <section className="history-section">
              <h3 className="history-title">Session History</h3>
              <div className="history-grid">
                {history.map((entry, i) => (
                  <HistoryItem key={i} entry={entry} />
                ))}
              </div>
            </section>
          </Reveal>
        )}
      </div>

      {/* ─── Footer ─── */}
      <footer className="footer">
        Built with TensorFlow · Flask · React&nbsp;|&nbsp;
        CHRIST (Deemed to be University) · Centre for Artificial Intelligence · 2026
      </footer>
    </div>
  );
}
