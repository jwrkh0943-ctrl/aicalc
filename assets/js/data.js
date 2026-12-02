/* ============================================================
   AI Calc Lab — pricing data
   Every figure below was read from the vendor's own pricing page
   on 2026-11-30 (Asia/Seoul), except the Make ladder, which comes
   from Make's own price feed read on 2026-12-02. Prices change; the
   calculators stay honest only while these constants are re-checked.
   ============================================================ */
(function (root) {
  "use strict";

  var LAST_CHECKED = "2026-11-30";
  var CHECKED_LABEL = "November 30, 2026";

  var SOURCES = {
    elevenlabs: "https://elevenlabs.io/pricing",
    elevenlabsApi: "https://elevenlabs.io/pricing/api",
    murf: "https://murf.ai/pricing",
    openaiPricing: "https://developers.openai.com/api/docs/pricing",
    opusclip: "https://www.opus.pro/pricing",
    opusclipHelp: "https://help.opus.pro/docs/article/how-are-credits-consumed",
    vizard: "https://vizard.ai/pricing",
    klap: "https://klap.app/pricing",
    runway: "https://runwayml.com/pricing",
    kling: "https://app.klingai.com/global/membership/membership",
    gemini: "https://ai.google.dev/gemini-api/docs/pricing",
    anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
    soraRetired: "https://developers.openai.com/api/docs/guides/video-generation"
  };

  /* ---------- Voice / dubbing ---------- */
  var ELEVENLABS_PLANS = [
    { name: "Free", monthly: 0, yearlyMonthly: 0, credits: 10000, note: "No commercial licence" },
    { name: "Starter", monthly: 6, yearlyMonthly: 5, credits: 30000, note: "Commercial licence" },
    { name: "Creator", monthly: 22, yearlyMonthly: 18.33, credits: 121000, note: "First month $11" },
    { name: "Pro", monthly: 99, yearlyMonthly: 82.5, credits: 600000, note: "44.1 kHz PCM via API" },
    { name: "Scale", monthly: 299, yearlyMonthly: 249.17, credits: 1800000, note: "3 seats" },
    { name: "Business", monthly: 990, yearlyMonthly: 825, credits: 6000000, note: "10 seats" }
  ];

  var MURF_PLANS = [
    { name: "Free", monthly: 0, yearlyMonthly: 0, minutes: 10, oneTime: true, note: "10 minutes total, no downloads" },
    { name: "Creator", monthly: 29, yearlyMonthly: 19, minutes: 120, note: "2 h/month, commercial rights" },
    { name: "Business", monthly: 99, yearlyMonthly: 66, minutes: 480, note: "8 h/month, business licence" }
  ];

  var VOICE = {
    eleven: {
      creditsPerChar: 1,            // web app + API v4 / v3 / multilingual v2
      creditsPerCharTurbo: 0.5,     // API Turbo / Flash / v3 Conversational
      apiPer1kStandard: 0.08,       // USD per 1,000 characters (v4, v3, v2 multilingual)
      apiPer1kTurbo: 0.04,          // USD per 1,000 characters (v4 Turbo)
      dubbingPerMinute: 0.33,       // Dubbing v1 API, per source minute per target language
      dubbingPerMinuteV2: 2.20,     // Dubbing v2 API
      plans: ELEVENLABS_PLANS
    },
    murf: {
      apiPer1kStudio: 0.03,         // Gen2 studio voices
      apiPer1kFast: 0.01,           // Falcon 2.1 conversational
      plans: MURF_PLANS,
      charsPerMinute: 950
    },
    openai: {
      tts1Per1mChars: 15,           // tts-1
      tts1HdPer1mChars: 30,         // tts-1-hd
      miniTtsTextPer1m: 0.60,       // gpt-4o-mini-tts input text tokens
      miniTtsAudioPer1m: 12.00      // gpt-4o-mini-tts audio output tokens
    },
    defaultCharsPerMinute: 950,
    defaultCharsPerMinuteRange: [700, 1200]
  };

  /* ---------- Shorts clipping ---------- */
  var CLIP_PER_BLOCK = { opusclip: 60, vizard: 60, klap: 60 };

  var CLIPPERS = {
    opusclip: {
      label: "OpusClip",
      billing: "source minutes",
      creditNote: "1 credit = 1 minute of source video imported",
      plans: [
        { name: "Free", monthly: 0, yearlyMonthly: 0, credits: 60, note: "watermark, 3-day storage" },
        { name: "Starter", monthly: 15, yearlyMonthly: 15, credits: 150, note: "monthly billing only" },
        { name: "Pro", monthly: 29, yearlyMonthly: 14.5, credits: 300, note: "$174 billed yearly (3,600 credits)" }
      ],
      extraPackCredits: 300,
      extraPackPrice: 29,
      xPostCredits: 3
    },
    vizard: {
      label: "Vizard",
      billing: "source minutes",
      creditNote: "1 credit = 1 minute of video analysed",
      plans: [
        { name: "Free", monthly: 0, yearlyMonthly: 0, credits: 60, note: "720p, watermark" },
        { name: "Creator", monthly: 29, yearlyMonthly: 14.5, credits: 600, note: "4K export" },
        { name: "Business", monthly: 39, yearlyMonthly: 19.5, credits: 600, note: "team workspace" },
        { name: "Creator 6,200", monthly: 295, yearlyMonthly: 147.5, credits: 6200, note: "top Creator tier" }
      ],
      extraPackCredits: 0,
      extraPackPrice: 0
    },
    klap: {
      label: "Klap",
      billing: "finished clips",
      creditNote: "1 clip = 1 short produced; source video length is not metered (up to 3 h)",
      plans: [
        { name: "Basic", monthly: 29, yearlyMonthly: 14.5, credits: 100, note: "100 clips/month" },
        { name: "Pro", monthly: 79, yearlyMonthly: 39.5, credits: 300, note: "300 clips/month" },
        { name: "Pro+", monthly: 189, yearlyMonthly: 94.5, credits: 1000, note: "1,000 clips/month" }
      ],
      extraPackCredits: 0,
      extraPackPrice: 0
    }
  };

  /* ---------- AI video generation ---------- */
  var VIDEO = {
    runway: {
      label: "Runway",
      plans: [
        { name: "Standard", monthly: 12, yearlyMonthly: 8.4, credits: 625 },
        { name: "Pro", monthly: 28, yearlyMonthly: 19.6, credits: 2250 },
        { name: "Max", monthly: 76, yearlyMonthly: 53.2, credits: 9500 }
      ],
      models: [
        { id: "gen45", label: "Gen-4.5", creditsPerSecond: 12, note: "60 credits / 5 s" },
        { id: "aleph", label: "Aleph 2.0 (editing)", creditsPerSecond: 28, note: "140 credits / 5 s" }
      ]
    },
    kling: {
      label: "Kling AI",
      plans: [
        { name: "Standard", monthly: 8.8, yearlyMonthly: 6.6, credits: 660 },
        { name: "Pro", monthly: 32.56, yearlyMonthly: 24.42, credits: 3000 },
        { name: "Premier 8K", monthly: 80.96, yearlyMonthly: 60.72, credits: 8000 },
        { name: "Premier 18K", monthly: 181.99, yearlyMonthly: 136.67, credits: 18000 },
        { name: "Ultra+", monthly: 544.99, yearlyMonthly: 408.58, credits: 57000 }
      ],
      rates: {
        "720": { silent: 6, audio: 9 },
        "1080": { silent: 8, audio: 12 },
        "4k": { silent: 30, audio: 30 }
      }
    },
    google: {
      label: "Google Gemini Omni 1.2 Flash",
      perSecond: { "360": 0.023, "720": 0.07, "1080": 0.104, "4k": 0.209 },
      maxSeconds: 15,
      note: "Priced per output video token at $12 / 1M tokens (5,792 tokens per second of 720p)"
    },
    sora: {
      label: "Sora 2 (retired)",
      retiredOn: "2026-09-24",
      perSecond: { "720": 0.10, "1080": 0.70 },
      proPerSecond: { "720": 0.30, "1024": 0.50, "1080": 0.70 }
    }
  };

  /* ---------- LLM API ---------- */
  var LLM_MODELS = [
    { vendor: "OpenAI", name: "gpt-6.2-sol", input: 2.0, output: 10.0, cached: 0.20, note: "Long context $4 / $15" },
    { vendor: "OpenAI", name: "gpt-6-luna", input: 0.10, output: 0.50, cached: 0.01 },
    { vendor: "OpenAI", name: "gpt-5.6-terra", input: 2.0, output: 12.0, cached: 0.20 },
    { vendor: "OpenAI", name: "gpt-5.1", input: 1.25, output: 10.0, cached: 0.125 },
    { vendor: "OpenAI", name: "gpt-5-mini", input: 0.25, output: 2.0, cached: 0.025 },
    { vendor: "OpenAI", name: "gpt-4o-mini", input: 0.15, output: 0.60, cached: 0.075 },

    { vendor: "Anthropic", name: "Claude Fable 5.2", input: 8.0, output: 40.0, cached: 0.20 },
    { vendor: "Anthropic", name: "Claude Opus 5.5", input: 4.0, output: 20.0, cached: 0.20 },
    { vendor: "Anthropic", name: "Claude Sonnet 5.5", input: 2.0, output: 10.0, cached: 0.10 },
    { vendor: "Anthropic", name: "Claude Sonnet 4.6", input: 3.0, output: 15.0, cached: 0.30 },
    { vendor: "Anthropic", name: "Claude Haiku 5.5", input: 0.10, output: 0.50, cached: 0.01, note: "Rate for prompts up to 100K tokens" },
    { vendor: "Anthropic", name: "Claude Haiku 4.5", input: 1.0, output: 5.0, cached: 0.10 },

    { vendor: "Google", name: "Gemini 4 Carbon", input: 2.0, output: 10.0, cached: 0.10, note: "Doubles to $4 / $20 on Dec 1, 2026" },
    { vendor: "Google", name: "Gemini 4 Argon", input: 2.0, output: 10.0, cached: 0.10, note: "Doubles to $4 / $20 on Dec 1, 2026" },
    { vendor: "Google", name: "Gemini 3.6 Flash", input: 0.75, output: 3.75, cached: 0.075, note: "Rises to $1.50 / $7.50 on Jan 1, 2027" },
    { vendor: "Google", name: "Gemini 3.5 Flash-Lite", input: 0.30, output: 2.50, cached: 0.03 },
    { vendor: "Google", name: "Gemini 3.1 Flash-Lite", input: 0.25, output: 1.50, cached: 0.025 }
  ];

  /* ---------- Workflow automation ROI (Make) ----------
     Make's price ladder comes from its own product feed
     (make.com/api/cashier/public/products?type=PLAN) read on
     2026-12-02, and matches the cards on make.com/pricing.
     Yearly figures are the amount billed once for 12 months. */
  var MAKE_PLAN_TIERS = {
    core: [
      { credits: 10000, monthly: 10.59, yearly: 108 },
      { credits: 20000, monthly: 18.82, yearly: 192 },
      { credits: 40000, monthly: 34.12, yearly: 348 },
      { credits: 80000, monthly: 64.71, yearly: 660 },
      { credits: 150000, monthly: 116.47, yearly: 1188 },
      { credits: 300000, monthly: 214.31, yearly: 2185.92 }
    ],
    pro: [
      { credits: 10000, monthly: 18.82, yearly: 192 },
      { credits: 20000, monthly: 34.12, yearly: 348 },
      { credits: 40000, monthly: 62.35, yearly: 636 },
      { credits: 80000, monthly: 107.06, yearly: 1092 },
      { credits: 150000, monthly: 180.53, yearly: 1841.40 },
      { credits: 300000, monthly: 315.93, yearly: 3222.45 }
    ],
    teams: [
      { credits: 10000, monthly: 34.12, yearly: 348 },
      { credits: 20000, monthly: 62.35, yearly: 636 },
      { credits: 40000, monthly: 116.47, yearly: 1188 },
      { credits: 80000, monthly: 203.41, yearly: 2074.80 },
      { credits: 150000, monthly: 343.01, yearly: 3498.72 },
      { credits: 300000, monthly: 600.26, yearly: 6122.64 }
    ]
  };

  var MAKE = {
    label: "Make",
    source: "https://www.make.com/pricing",
    feed: "https://www.make.com/api/cashier/public/products?type=PLAN",
    affiliate: "https://www.make.com/en/register?pc=rkh0943",
    freeCredits: 1000,
    plans: [
      { id: "core", name: "Core", note: "Two- to four-step workflows, one owner", tiers: MAKE_PLAN_TIERS.core },
      { id: "pro", name: "Pro", note: "Multi-step workflows with AI steps and branching", tiers: MAKE_PLAN_TIERS.pro },
      { id: "teams", name: "Teams", note: "Shared scenarios, roles and templates across a team", tiers: MAKE_PLAN_TIERS.teams }
    ]
  };

  /* minutesPerTask and modulesPerTask are planning assumptions, not
     vendor figures: how long one item takes by hand, and how many
     Make modules a run of it needs (trigger included). coverage is the
     share of that work a workflow realistically absorbs on day one. */
  var ROI_PROCESSES = [
    {
      id: "support", label: "Customer support & inbox triage",
      minutesPerTask: 6, modulesPerTask: 4, coverage: 60,
      task: "One inbound email or chat ticket read, answered from a template and logged",
      keeps: "Refunds, angry customers and anything needing judgement still reach a person."
    },
    {
      id: "leads", label: "Lead capture & CRM follow-up",
      minutesPerTask: 9, modulesPerTask: 5, coverage: 70,
      task: "One form fill or DM turned into a CRM record with an owner and a follow-up",
      keeps: "Qualifying calls and negotiation stay with sales."
    },
    {
      id: "data", label: "Data entry & system sync",
      minutesPerTask: 4, modulesPerTask: 3, coverage: 85,
      task: "One record copied, matched or reconciled between two systems",
      keeps: "Records that fail to match need someone to decide which side is right."
    },
    {
      id: "marketing", label: "Marketing & social publishing",
      minutesPerTask: 12, modulesPerTask: 4, coverage: 60,
      task: "One post or campaign asset prepared, scheduled across channels and logged",
      keeps: "Strategy, offers and the final approval stay human."
    }
  ];

  /* ---------- price watch (hub) ---------- */
  var PRICE_WATCH = [
    {
      date: "Dec 1, 2026",
      tag: "Rising",
      title: "Gemini 4 Carbon and 4 Argon double",
      body: "Google's page lists $2 / $10 per 1M tokens through November 30, 2026, then $4 / $20 from December 1. A workload budgeted at $500/month becomes about $1,000."
    },
    {
      date: "Dec 1, 2026",
      tag: "Ending",
      title: "ElevenLabs Black Friday ends",
      body: "Creator annual is $99 for the first year (was $220) and Pro annual is 55% off for new subscribers until 11:59pm ET on December 1. After that, $22 and $99 a month, or $18.33 and $82.50 billed yearly."
    },
    {
      date: "Nov 30, 2026",
      tag: "Ending",
      title: "Runway's Kling 4.0 discount ends",
      body: "Runway lists Kling 4.0 at 89 credits per 5 seconds instead of 118, a 25% cut, through November 30."
    },
    {
      date: "Sep 24, 2026",
      tag: "Gone",
      title: "Sora 2 left the API",
      body: "OpenAI shut down every Sora 2 model and the Videos API on September 24, 2026 with no one-to-one replacement. Its last prices are kept in the video calculator for reference only."
    }
  ];

  var DATA = {
    LAST_CHECKED: LAST_CHECKED,
    CHECKED_LABEL: CHECKED_LABEL,
    SOURCES: SOURCES,
    VOICE: VOICE,
    CLIPPERS: CLIPPERS,
    VIDEO: VIDEO,
    LLM_MODELS: LLM_MODELS,
    MAKE: MAKE,
    ROI_PROCESSES: ROI_PROCESSES,
    PRICE_WATCH: PRICE_WATCH
  };

  root.AICALC_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) { module.exports = DATA; }
})(typeof window !== "undefined" ? window : globalThis);
