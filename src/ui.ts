/**
 * Testing UI served at GET /.
 *
 * Security note: RAPIDAPI_PROXY_SECRET is embedded here so the demo UI can
 * call /validate directly.  This is intentional — the secret verifies that
 * requests originated through RapidAPI's gateway; it does not protect
 * sensitive user data.  Anyone who discovers the worker URL directly can
 * already bypass RapidAPI's billing system, so the tradeoff is acceptable
 * for a public testing page.
 */

export function buildUI(proxySecret: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="Test the Email &amp; Domain Intelligence API — real-time email validation, MX verification, disposable detection, SPF/DMARC checks, and quality scoring." />
  <title>Email &amp; Domain Intelligence — API Tester</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --primary:        #2563EB;
      --primary-dark:   #1D4ED8;
      --primary-light:  #DBEAFE;
      --primary-bg:     #EFF6FF;
      --success:        #16A34A;
      --success-bg:     #F0FDF4;
      --success-border: #BBF7D0;
      --error:          #DC2626;
      --error-bg:       #FEF2F2;
      --error-border:   #FECACA;
      --warning:        #D97706;
      --warning-bg:     #FFFBEB;
      --warning-border: #FDE68A;
      --neutral-bg:     #F9FAFB;
      --neutral-border: #E5E7EB;
      --text:           #111827;
      --text-sec:       #6B7280;
      --border:         #E5E7EB;
      --shadow-sm:      0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.05);
      --shadow-md:      0 4px 6px -1px rgba(0,0,0,.08), 0 2px 4px -1px rgba(0,0,0,.05);
      --radius:         12px;
      --radius-sm:      8px;
      --radius-lg:      16px;
    }

    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: linear-gradient(150deg, #EFF6FF 0%, #F0F9FF 55%, #F5F3FF 100%);
      min-height: 100vh;
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    /* ─── Layout ─────────────────────────────────────── */
    .page { display: flex; flex-direction: column; min-height: 100vh; }
    .container { max-width: 700px; margin: 0 auto; padding: 0 20px; width: 100%; }

    /* ─── Header ─────────────────────────────────────── */
    header {
      padding: 44px 0 32px;
      text-align: center;
    }
    .logo-wrap {
      width: 80px; height: 80px;
      margin: 0 auto 18px;
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(37,99,235,.28);
    }
    .logo-wrap svg { display: block; width: 100%; height: 100%; }

    header h1 {
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -.6px;
      background: linear-gradient(135deg, #1E40AF, #3B82F6 60%, #6366F1);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 8px;
    }
    header .subtitle {
      color: var(--text-sec);
      font-size: 15px;
      margin-bottom: 18px;
    }
    .rapidapi-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: white;
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 6px 16px;
      font-size: 13px;
      font-weight: 500;
      color: var(--text-sec);
      text-decoration: none;
      transition: all .18s;
      box-shadow: var(--shadow-sm);
    }
    .rapidapi-link:hover { background: var(--primary-bg); border-color: var(--primary); color: var(--primary); }

    /* ─── Card ───────────────────────────────────────── */
    .card {
      background: white;
      border-radius: var(--radius-lg);
      border: 1px solid rgba(226,232,240,.9);
      box-shadow: var(--shadow-md);
      padding: 28px;
      margin-bottom: 20px;
    }

    /* ─── Input section ──────────────────────────────── */
    .input-label {
      display: block;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .6px;
      color: var(--text-sec);
      margin-bottom: 10px;
    }
    .input-row { display: flex; gap: 10px; }
    .email-input {
      flex: 1;
      padding: 13px 16px;
      border: 2px solid var(--border);
      border-radius: var(--radius-sm);
      font-size: 15px;
      font-family: inherit;
      color: var(--text);
      background: #FAFAFA;
      outline: none;
      transition: border-color .18s, box-shadow .18s, background .18s;
    }
    .email-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(37,99,235,.12); background: white; }
    .email-input::placeholder { color: #9CA3AF; }

    .btn-validate {
      display: flex; align-items: center; gap: 7px;
      padding: 13px 22px;
      background: var(--primary);
      color: white;
      border: none;
      border-radius: var(--radius-sm);
      font-size: 15px; font-weight: 600; font-family: inherit;
      cursor: pointer;
      white-space: nowrap;
      transition: background .18s, transform .12s, box-shadow .18s;
    }
    .btn-validate:hover   { background: var(--primary-dark); transform: translateY(-1px); box-shadow: 0 4px 14px rgba(37,99,235,.32); }
    .btn-validate:active  { transform: translateY(0); }
    .btn-validate:disabled { opacity: .6; cursor: not-allowed; transform: none; box-shadow: none; }

    .examples { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
    .examples-label { font-size: 12px; color: var(--text-sec); font-weight: 500; }
    .chip {
      padding: 4px 13px;
      background: var(--primary-bg);
      color: var(--primary);
      border: 1px solid var(--primary-light);
      border-radius: 20px;
      font-size: 12px;
      font-family: inherit;
      cursor: pointer;
      transition: all .15s;
    }
    .chip:hover { background: var(--primary); color: white; border-color: var(--primary); }

    /* ─── Loading ─────────────────────────────────────── */
    .loading { display: none; text-align: center; padding: 28px 0; }
    .spinner {
      width: 38px; height: 38px;
      border: 3.5px solid var(--primary-light);
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin .75s linear infinite;
      margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .loading-text { font-size: 14px; color: var(--text-sec); }

    /* ─── Error state ─────────────────────────────────── */
    .error-banner {
      display: none;
      align-items: flex-start;
      gap: 12px;
      background: var(--error-bg);
      border: 1px solid var(--error-border);
      border-radius: var(--radius);
      padding: 14px 18px;
      margin-bottom: 20px;
    }
    .error-banner.show { display: flex; }
    .error-banner-icon { font-size: 16px; margin-top: 1px; flex-shrink: 0; }
    .error-banner-msg  { font-size: 14px; color: var(--error); line-height: 1.5; }

    /* ─── Results ─────────────────────────────────────── */
    .results { display: none; }
    .results.show { display: block; }

    /* Score row */
    .score-row {
      display: flex; align-items: center; gap: 22px;
      padding-bottom: 22px;
      margin-bottom: 22px;
      border-bottom: 1px solid var(--border);
    }
    .score-circle {
      flex-shrink: 0; width: 100px; height: 100px;
      border-radius: 50%;
      border: 5px solid var(--border);
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      transition: border-color .4s, background .4s;
    }
    .score-circle.excellent { border-color: var(--success);  background: var(--success-bg); }
    .score-circle.good      { border-color: #84CC16;         background: #F7FEE7; }
    .score-circle.fair      { border-color: var(--warning);  background: var(--warning-bg); }
    .score-circle.poor      { border-color: var(--error);    background: var(--error-bg); }

    .score-pct {
      font-size: 24px; font-weight: 800; line-height: 1;
      color: var(--text);
    }
    .score-circle.excellent .score-pct { color: var(--success); }
    .score-circle.good      .score-pct { color: #65A30D; }
    .score-circle.fair      .score-pct { color: var(--warning); }
    .score-circle.poor      .score-pct { color: var(--error); }

    .score-sub {
      font-size: 9.5px; font-weight: 600; text-transform: uppercase;
      letter-spacing: .5px; color: var(--text-sec); margin-top: 3px;
    }

    .score-info { flex: 1; min-width: 0; }
    .result-email { font-size: 17px; font-weight: 700; word-break: break-all; margin-bottom: 10px; }
    .badges { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 10px; }
    .badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 10px; border-radius: 20px;
      font-size: 12px; font-weight: 600;
    }
    .badge-valid   { background: var(--success-bg); color: var(--success); border: 1px solid var(--success-border); }
    .badge-invalid { background: var(--error-bg);   color: var(--error);   border: 1px solid var(--error-border); }
    .badge-cached  { background: var(--primary-bg); color: var(--primary); border: 1px solid var(--primary-light); }
    .grade {
      display: inline-block;
      padding: 2px 9px; border-radius: 5px;
      font-size: 12px; font-weight: 700;
    }
    .grade.excellent { background: var(--success-bg); color: var(--success); }
    .grade.good      { background: #F7FEE7;           color: #65A30D; }
    .grade.fair      { background: var(--warning-bg); color: var(--warning); }
    .grade.poor      { background: var(--error-bg);   color: var(--error); }

    /* Props grid */
    .section-label {
      font-size: 11px; font-weight: 700; text-transform: uppercase;
      letter-spacing: .6px; color: var(--text-sec);
      margin-bottom: 10px;
    }
    .props-grid {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 8px; margin-bottom: 20px;
    }
    .prop {
      display: flex; align-items: center; gap: 9px;
      padding: 10px 13px; border-radius: var(--radius-sm);
      font-size: 13px; font-weight: 500;
    }
    .prop.ok   { background: var(--success-bg); border: 1px solid var(--success-border); color: #15803D; }
    .prop.fail { background: var(--error-bg);   border: 1px solid var(--error-border);   color: #B91C1C; }
    .prop.warn { background: var(--warning-bg); border: 1px solid var(--warning-border); color: #92400E; }
    .prop.info { background: var(--primary-bg); border: 1px solid var(--primary-light);  color: #1D4ED8; }
    .prop-icon { font-size: 14px; flex-shrink: 0; }

    /* Provider row */
    .provider-row {
      display: flex; align-items: center; gap: 8px;
      font-size: 13px; margin-bottom: 16px; color: var(--text-sec);
    }
    .provider-name { font-weight: 600; color: var(--text); }

    /* Suggestion */
    .suggestion {
      display: flex; align-items: center; gap: 10px;
      background: var(--warning-bg); border: 1px solid var(--warning-border);
      border-radius: var(--radius-sm);
      padding: 11px 15px; margin-bottom: 18px;
      font-size: 13px;
    }
    .suggestion-label { color: var(--warning); font-weight: 600; white-space: nowrap; }
    .suggestion-btn {
      background: var(--warning); color: white; border: none;
      border-radius: 6px; padding: 4px 12px;
      font-size: 13px; font-weight: 600; font-family: inherit;
      cursor: pointer; transition: background .15s;
    }
    .suggestion-btn:hover { background: #B45309; }

    /* MX Records */
    .mx-section { margin-bottom: 18px; }
    .mx-list { list-style: none; display: flex; flex-direction: column; gap: 6px; }
    .mx-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px;
      background: var(--neutral-bg); border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      font-size: 13px;
    }
    .mx-exchange { font-family: 'Courier New', monospace; color: var(--text); word-break: break-all; }
    .mx-priority {
      flex-shrink: 0; margin-left: 10px;
      padding: 2px 8px; border-radius: 12px;
      background: var(--primary-bg); color: var(--primary);
      font-size: 11px; font-weight: 600;
    }

    /* JSON viewer */
    .json-block { margin-top: 18px; }
    details { border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
    summary {
      padding: 10px 14px; font-size: 13px; font-weight: 600;
      color: var(--text-sec); cursor: pointer; user-select: none;
      background: var(--neutral-bg); list-style: none;
    }
    summary::-webkit-details-marker { display: none; }
    summary::before { content: '▶  '; font-size: 10px; }
    details[open] summary::before { content: '▼  '; }
    summary:hover { background: #F3F4F6; }
    pre {
      margin: 0; padding: 16px;
      font-size: 12.5px; font-family: 'Courier New', monospace;
      line-height: 1.65; overflow-x: auto;
      background: #0F172A; color: #E2E8F0;
    }

    /* ─── Feature strip ──────────────────────────────── */
    .features {
      display: grid; grid-template-columns: repeat(3, 1fr);
      gap: 10px; margin-bottom: 24px;
    }
    .feature {
      background: white; border: 1px solid var(--border);
      border-radius: var(--radius); padding: 16px 12px;
      text-align: center;
    }
    .feature-icon { font-size: 22px; margin-bottom: 6px; }
    .feature-name { font-size: 12px; font-weight: 600; color: var(--text); }
    .feature-desc { font-size: 11px; color: var(--text-sec); margin-top: 3px; line-height: 1.4; }

    /* ─── Footer ─────────────────────────────────────── */
    .spacer { flex: 1; }
    footer {
      border-top: 1px solid var(--border); background: white;
      padding: 18px 20px; margin-top: 40px;
    }
    .footer-inner {
      max-width: 700px; margin: 0 auto;
      display: flex; align-items: center; justify-content: center;
      gap: 18px; font-size: 13px; color: var(--text-sec); flex-wrap: wrap;
    }
    footer a { color: var(--primary); text-decoration: none; font-weight: 500; }
    footer a:hover { text-decoration: underline; }
    .dot { color: var(--border); }

    /* ─── Responsive ─────────────────────────────────── */
    @media (max-width: 580px) {
      header h1     { font-size: 23px; }
      .input-row    { flex-direction: column; }
      .btn-validate { width: 100%; justify-content: center; }
      .props-grid   { grid-template-columns: 1fr; }
      .score-row    { flex-direction: column; align-items: flex-start; }
      .features     { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 380px) {
      .features { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
<div class="page">
  <div class="container">
    <!-- ── Header ── -->
    <header>
      <div class="logo-wrap">
        <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%"   stop-color="#3B82F6"/>
              <stop offset="100%" stop-color="#1E40AF"/>
            </linearGradient>
          </defs>
          <rect width="512" height="512" rx="112" fill="url(#lg)"/>
          <rect x="80" y="176" width="352" height="224" rx="20" fill="white" opacity=".96"/>
          <path d="M80,176 L256,308 L432,176" fill="none" stroke="#BFDBFE" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="80"  y1="400" x2="196" y2="290" stroke="#BFDBFE" stroke-width="4" stroke-linecap="round"/>
          <line x1="432" y1="400" x2="316" y2="290" stroke="#BFDBFE" stroke-width="4" stroke-linecap="round"/>
          <circle cx="392" cy="392" r="72" fill="#10B981"/>
          <path d="M358,392 L381,416 L428,368" fill="none" stroke="white" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <h1>Email &amp; Domain Intelligence</h1>
      <p class="subtitle">Real-time validation · MX lookup · Disposable detection · Quality scoring</p>
      <a class="rapidapi-link" href="https://rapidapi.com/HassanMak29/api/email-and-domain-intelligence" target="_blank" rel="noopener">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        Available on RapidAPI
      </a>
    </header>

    <!-- ── Input card ── -->
    <div class="card">
      <label class="input-label" for="email-input">Email Address</label>
      <div class="input-row">
        <input
          id="email-input"
          type="email"
          class="email-input"
          placeholder="user@example.com"
          autocomplete="email"
          spellcheck="false"
        />
        <button class="btn-validate" id="validate-btn" onclick="doValidate()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          Validate
        </button>
      </div>
      <div class="examples">
        <span class="examples-label">Try:</span>
        <button class="chip" onclick="tryEmail('john@gmail.com')">john@gmail.com</button>
        <button class="chip" onclick="tryEmail('test@mailinator.com')">test@mailinator.com</button>
        <button class="chip" onclick="tryEmail('admin@apple.com')">admin@apple.com</button>
        <button class="chip" onclick="tryEmail('user@notadomain.xyz')">user@notadomain.xyz</button>
      </div>
    </div>

    <!-- ── Loading ── -->
    <div class="loading" id="loading">
      <div class="spinner"></div>
      <div class="loading-text">Analyzing email address&hellip;</div>
    </div>

    <!-- ── Error ── -->
    <div class="error-banner" id="error-banner">
      <span class="error-banner-icon">&#9888;&#65039;</span>
      <span class="error-banner-msg" id="error-msg"></span>
    </div>

    <!-- ── Results ── -->
    <div class="card results" id="results">

      <!-- Score row -->
      <div class="score-row">
        <div class="score-circle" id="score-circle">
          <div class="score-pct" id="score-pct">--</div>
          <div class="score-sub">Quality</div>
        </div>
        <div class="score-info">
          <div class="result-email" id="result-email"></div>
          <div class="badges" id="badges"></div>
          <div class="grade" id="grade"></div>
        </div>
      </div>

      <!-- Props grid -->
      <div class="section-label">Validation Details</div>
      <div class="props-grid" id="props-grid"></div>

      <!-- Provider -->
      <div class="provider-row" id="provider-row" style="display:none">
        <span>🏢</span>
        <span>Email provider:</span>
        <span class="provider-name" id="provider-name"></span>
      </div>

      <!-- Suggestion -->
      <div class="suggestion" id="suggestion" style="display:none">
        <span class="suggestion-label">💡 Did you mean?</span>
        <button class="suggestion-btn" id="suggestion-btn"></button>
      </div>

      <!-- MX Records -->
      <div class="mx-section" id="mx-section" style="display:none">
        <div class="section-label" style="margin-top:4px">MX Records</div>
        <ul class="mx-list" id="mx-list"></ul>
      </div>

      <!-- Raw JSON -->
      <div class="json-block">
        <details id="json-details">
          <summary>View Raw JSON Response</summary>
          <pre id="raw-json"></pre>
        </details>
      </div>
    </div>

    <!-- ── Features strip (before first validation) ── -->
    <div class="features" id="features">
      <div class="feature"><div class="feature-icon">✉️</div><div class="feature-name">Syntax Check</div><div class="feature-desc">RFC 5321/5322 validation</div></div>
      <div class="feature"><div class="feature-icon">🔍</div><div class="feature-name">MX Lookup</div><div class="feature-desc">Live DNS verification</div></div>
      <div class="feature"><div class="feature-icon">🗑️</div><div class="feature-name">Disposable Check</div><div class="feature-desc">5,000+ blocked domains</div></div>
      <div class="feature"><div class="feature-icon">📊</div><div class="feature-name">Quality Score</div><div class="feature-desc">0.0&ndash;1.0 composite score</div></div>
      <div class="feature"><div class="feature-icon">🛡️</div><div class="feature-name">SPF &amp; DMARC</div><div class="feature-desc">Security record checks</div></div>
      <div class="feature"><div class="feature-icon">💡</div><div class="feature-name">Typo Correction</div><div class="feature-desc">Smart autocorrect hints</div></div>
    </div>
  </div>

  <div class="spacer"></div>

  <footer>
    <div class="footer-inner">
      <span>Email &amp; Domain Intelligence API</span>
      <span class="dot">&bull;</span>
      <a href="https://rapidapi.com/HassanMak29/api/email-and-domain-intelligence" target="_blank" rel="noopener">RapidAPI Listing</a>
      <span class="dot">&bull;</span>
      <a href="/health">Health Check</a>
    </div>
  </footer>
</div>

<script>
(function () {
  'use strict';

  var PROXY_SECRET = '${proxySecret}';

  var emailInput   = document.getElementById('email-input');
  var validateBtn  = document.getElementById('validate-btn');
  var loadingEl    = document.getElementById('loading');
  var errorBanner  = document.getElementById('error-banner');
  var errorMsg     = document.getElementById('error-msg');
  var resultsEl    = document.getElementById('results');
  var featuresEl   = document.getElementById('features');

  emailInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doValidate();
  });

  window.tryEmail = function (email) {
    emailInput.value = email;
    doValidate();
  };

  window.doValidate = function () {
    var email = emailInput.value.trim();
    if (!email) { emailInput.focus(); return; }

    setLoading(true);
    hideError();
    hideResults();

    fetch('/validate?email=' + encodeURIComponent(email), {
      headers: { 'X-RapidAPI-Proxy-Secret': PROXY_SECRET }
    })
    .then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data };
      });
    })
    .then(function (r) {
      setLoading(false);
      if (r.status === 422) {
        showResults(r.data, true);
      } else if (r.status >= 400) {
        showError(r.data.message || 'Request failed with status ' + r.status + '.');
      } else {
        showResults(r.data, false);
      }
    })
    .catch(function () {
      setLoading(false);
      showError('Network error — could not reach the API. Please try again.');
    });
  };

  function setLoading(on) {
    validateBtn.disabled = on;
    loadingEl.style.display = on ? 'block' : 'none';
  }

  function hideError() {
    errorBanner.classList.remove('show');
  }

  function showError(msg) {
    errorMsg.textContent = msg;
    errorBanner.classList.add('show');
  }

  function hideResults() {
    resultsEl.classList.remove('show');
  }

  function showResults(data, isFormatError) {
    featuresEl.style.display = 'none';

    // Score circle
    var pct = Math.round((data.quality_score || 0) * 100);
    var gradeInfo = getGrade(data.quality_score || 0);
    document.getElementById('score-pct').textContent = pct + '%';
    var circle = document.getElementById('score-circle');
    circle.className = 'score-circle ' + gradeInfo.cls;

    var gradeEl = document.getElementById('grade');
    gradeEl.className = 'grade ' + gradeInfo.cls;
    gradeEl.textContent = gradeInfo.label;

    // Email
    document.getElementById('result-email').textContent = data.email || '';

    // Badges
    var badgesEl = document.getElementById('badges');
    var badgeHtml = '';
    if (data.is_valid) {
      badgeHtml += '<span class="badge badge-valid">&#x2713; Valid Email</span>';
    } else {
      badgeHtml += '<span class="badge badge-invalid">&#x2717; Invalid Email</span>';
    }
    if (data.cached) {
      badgeHtml += '<span class="badge badge-cached">&#x26A1; Cached</span>';
    }
    badgesEl.innerHTML = badgeHtml;

    // Props grid
    var props = [];
    if (!isFormatError) {
      props = [
        { ok: data.is_format_valid,    okText: 'Valid Format',        failText: 'Invalid Format',        icon: '&#x1F4CB;' },
        { ok: data.is_mx_valid,        okText: 'MX Records Found',    failText: 'No MX Records',         icon: '&#x1F50D;' },
        { ok: !data.is_disposable,     okText: 'Not Disposable',      failText: 'Disposable Email',       icon: '&#x1F5D1;&#xFE0F;' },
        { ok: !data.is_role_account,   okText: 'Personal Account',    failText: 'Role Account (e.g. admin@)', icon: '&#x1F464;' },
        { ok: !data.is_free_email,     okText: 'Custom Domain',       failText: 'Free Email Provider',   icon: '&#x1F4E7;' },
        { ok: data.has_spf,            okText: 'SPF Record Present',  failText: 'No SPF Record',         icon: '&#x1F6E1;&#xFE0F;' },
        { ok: data.has_dmarc,          okText: 'DMARC Record Present', failText: 'No DMARC Record',      icon: '&#x1F512;' }
      ];
    } else {
      props = [
        { ok: false, failText: esc(data.format_error || 'Invalid email format'), icon: '&#x1F4CB;' }
      ];
    }

    var grid = document.getElementById('props-grid');
    grid.innerHTML = props.map(function (p) {
      return '<div class="prop ' + (p.ok ? 'ok' : 'fail') + '">'
        + '<span class="prop-icon">' + p.icon + '</span>'
        + '<span>' + (p.ok ? esc(p.okText) : esc(p.failText)) + '</span>'
        + '</div>';
    }).join('');

    // Provider
    var providerRow = document.getElementById('provider-row');
    if (data.provider_name) {
      document.getElementById('provider-name').textContent = data.provider_name;
      providerRow.style.display = 'flex';
    } else {
      providerRow.style.display = 'none';
    }

    // Suggestion
    var suggestionEl = document.getElementById('suggestion');
    if (data.autocorrect_suggestion) {
      var suggBtn = document.getElementById('suggestion-btn');
      suggBtn.textContent = data.autocorrect_suggestion;
      suggBtn.onclick = function () { tryEmail(data.autocorrect_suggestion); };
      suggestionEl.style.display = 'flex';
    } else {
      suggestionEl.style.display = 'none';
    }

    // MX Records
    var mxSection = document.getElementById('mx-section');
    if (!isFormatError && data.mx_records && data.mx_records.length > 0) {
      var mxList = document.getElementById('mx-list');
      mxList.innerHTML = data.mx_records.map(function (r) {
        return '<li class="mx-item">'
          + '<span class="mx-exchange">' + esc(r.exchange) + '</span>'
          + '<span class="mx-priority">Priority ' + esc(String(r.priority)) + '</span>'
          + '</li>';
      }).join('');
      mxSection.style.display = 'block';
    } else {
      mxSection.style.display = 'none';
    }

    // Raw JSON
    document.getElementById('raw-json').textContent = JSON.stringify(data, null, 2);

    // Show
    resultsEl.classList.add('show');
    resultsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function getGrade(score) {
    if (score >= 0.8) return { cls: 'excellent', label: 'Excellent' };
    if (score >= 0.6) return { cls: 'good',      label: 'Good' };
    if (score >= 0.4) return { cls: 'fair',       label: 'Fair' };
    return                    { cls: 'poor',       label: 'Poor' };
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
})();
</script>
</body>
</html>`;
}
