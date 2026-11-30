/* ============================================================
   AI Calc Lab — calculation engines (pure functions)
   No DOM access here: every function takes numbers and returns
   numbers, so the same code runs on the page and in dev-tests.
   ============================================================ */
(function (root) {
  "use strict";

  var D = root.AICALC_DATA;

  function clamp(n, min, max) {
    n = Number(n);
    if (!isFinite(n)) n = min;
    return Math.min(max, Math.max(min, n));
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function ceilTo(n, step) { return step > 0 ? Math.ceil(n / step) * step : n; }

  /* Pick the smallest plan whose allowance covers `need`.
     Returns { plan, index, capacity, extra, monthly, overflow } */
  function choosePlan(plans, need, capacityKey) {
    var sorted = plans.slice().sort(function (a, b) { return a[capacityKey] - b[capacityKey]; });
    for (var i = 0; i < sorted.length; i++) {
      if (sorted[i][capacityKey] >= need) {
        return {
          plan: sorted[i], index: i, capacity: sorted[i][capacityKey],
          extra: 0, monthly: sorted[i].monthly, overflow: false
        };
      }
    }
    var top = sorted[sorted.length - 1];
    return {
      plan: top, index: sorted.length - 1, capacity: top[capacityKey],
      extra: need - top[capacityKey], monthly: top.monthly, overflow: true
    };
  }

  /* ------------------------------------------------------------
     VOICE / DUBBING
     ------------------------------------------------------------ */
  function voiceEstimate(o) {
    var opts = o || {};
    var charsPerMinute = clamp(opts.charsPerMinute || D.VOICE.defaultCharsPerMinute, 400, 1600);
    var minutes = clamp(opts.minutes, 0, 100000);
    var useChars = !!opts.useCharacters;
    var characters = useChars
      ? clamp(opts.characters, 0, 100000000)
      : Math.round(minutes * charsPerMinute);
    if (useChars) minutes = characters / charsPerMinute;

    var videos = clamp(opts.videos || 0, 0, 100000);
    var dubbing = clamp(opts.dubbingLanguages || 0, 0, 40);

    var el = D.VOICE.eleven;
    var elPick = choosePlan(el.plans, characters, "credits");
    var elCost = elPick.monthly;
    if (elPick.overflow) {
      elCost += (elPick.extra / 1000) * el.apiPer1kStandard;
    }

    var murfPick = choosePlan(D.VOICE.murf.plans, minutes, "minutes");
    var murfCost = murfPick.monthly;
    var murfOverflow = murfPick.overflow;
    if (murfOverflow) {
      // beyond the Business allowance: continue at Murf's pay-as-you-go API rate
      murfCost += ((murfPick.extra * charsPerMinute) / 1000) * D.VOICE.murf.apiPer1kStudio;
    }
    var murfIsFreeMinutes = minutes <= 10;

    var murfApiCost = (characters / 1000) * D.VOICE.murf.apiPer1kStudio;
    var murfApiFast = (characters / 1000) * D.VOICE.murf.apiPer1kFast;
    var openaiHd = (characters / 1e6) * D.VOICE.openai.tts1HdPer1mChars;
    var openaiStd = (characters / 1e6) * D.VOICE.openai.tts1Per1mChars;

    var rows = [
      {
        id: "eleven", vendor: "ElevenLabs", kind: "plan",
        planName: elPick.plan.name + (elPick.overflow ? " + API top-up" : ""),
        monthly: round2(elCost),
        capacity: elPick.capacity, need: characters, unit: "credits",
        note: elPick.overflow
          ? "Needs " + fmtInt(elPick.extra) + " credits beyond Business, billed at $0.08 / 1K characters"
          : elPick.plan.note,
        overflow: elPick.overflow, recommendable: true,
        quality: "Voice cloning, dubbing, 90+ languages"
      },
      {
        id: "murf", vendor: "Murf AI", kind: "plan",
        planName: murfPick.plan.name + (murfOverflow ? " + API" : ""),
        monthly: round2(murfCost),
        capacity: murfPick.capacity, need: Math.round(minutes), unit: "minutes",
        note: murfIsFreeMinutes
          ? "Free plan is 10 minutes lifetime and exports no audio"
          : (murfOverflow ? "Beyond Business, extra minutes at $0.03 / 1K characters" : murfPick.plan.note),
        overflow: murfOverflow, recommendable: !murfIsFreeMinutes,
        quality: "Studio editor, 200+ voices, 30+ languages"
      },
      {
        id: "murf-api", vendor: "Murf AI API", kind: "api",
        planName: "Pay as you go (Gen2)",
        monthly: round2(murfApiCost),
        capacity: characters, need: characters, unit: "characters",
        note: "$0.03 / 1K characters, no editor, $10 free credit",
        overflow: false, recommendable: true,
        quality: "Cheapest per character, needs a script to call"
      },
      {
        id: "openai-hd", vendor: "OpenAI TTS", kind: "api",
        planName: "tts-1-hd",
        monthly: round2(openaiHd),
        capacity: characters, need: characters, unit: "characters",
        note: "$30 / 1M characters, no voice cloning",
        overflow: false, recommendable: true,
        quality: "Simple API, limited emotion control"
      },
      {
        id: "openai", vendor: "OpenAI TTS", kind: "api",
        planName: "tts-1",
        monthly: round2(openaiStd),
        capacity: characters, need: characters, unit: "characters",
        note: "$15 / 1M characters, lower fidelity",
        overflow: false, recommendable: true,
        quality: "Lowest cost, flat voices"
      }
    ];

    var dubbingCost = dubbing > 0 ? round2(dubbing * minutes * el.dubbingPerMinute) : 0;
    var dubbingCostV2 = dubbing > 0 ? round2(dubbing * minutes * el.dubbingPerMinuteV2) : 0;

    var priced = rows.filter(function (r) { return r.recommendable; });
    priced.sort(function (a, b) { return a.monthly - b.monthly; });
    var cheapest = priced[0];

    rows.forEach(function (r) {
      r.perMinute = minutes > 0 ? round2(r.monthly / minutes) : 0;
      r.perVideo = videos > 0 ? round2(r.monthly / videos) : 0;
      r.coverage = r.capacity > 0 ? Math.min(1, r.need / r.capacity) : 1;
      r.total = round2(r.monthly + (r.id === "eleven" ? dubbingCost : 0));
    });

    return {
      characters: characters,
      minutes: round2(minutes),
      videos: videos,
      dubbingLanguages: dubbing,
      dubbingCost: dubbingCost,
      dubbingCostV2: dubbingCostV2,
      rows: rows,
      cheapestId: cheapest ? cheapest.id : null,
      cheapestMonthly: cheapest ? cheapest.monthly : 0,
      recommendedElevenPlan: elPick.plan.name,
      charsPerMinute: charsPerMinute
    };
  }

  /* ------------------------------------------------------------
     SHORTS CLIPPING
     ------------------------------------------------------------ */
  function clipperEstimate(o) {
    var opts = o || {};
    var hours = clamp(opts.hoursPerMonth, 0, 10000);
    var minutes = hours * 60;
    var videos = clamp(opts.videosPerMonth || 0, 0, 100000);
    var clipsPerVideo = clamp(opts.clipsPerVideo || 0, 0, 200);
    var clips = videos * clipsPerVideo;

    var rows = [];

    // OpusClip — credits track source minutes; Pro packs add 300 credits for $29
    var oc = D.CLIPPERS.opusclip;
    var ocNeed = ceilTo(Math.max(minutes, 0), 1);
    var ocPick = choosePlan(oc.plans, ocNeed, "credits");
    var ocCost = ocPick.monthly;
    if (ocPick.overflow) {
      ocCost += Math.ceil(ocPick.extra / oc.extraPackCredits) * oc.extraPackPrice;
    }
    rows.push({
      id: "opusclip", vendor: oc.label, billing: oc.billing,
      planName: ocPick.plan.name + (ocPick.overflow
        ? " + " + Math.ceil(ocPick.extra / oc.extraPackCredits) + " pack" + (Math.ceil(ocPick.extra / oc.extraPackCredits) > 1 ? "s" : "")
        : ""),
      monthly: round2(ocCost), need: ocNeed, capacity: ocPick.capacity, unit: "min",
      note: oc.creditNote, overflow: ocPick.overflow
    });

    // Vizard — credits track analysed minutes; top tier 6,200
    var vz = D.CLIPPERS.vizard;
    var vzNeed = Math.ceil(Math.max(minutes, 0));
    var vzPick = choosePlan(vz.plans, vzNeed, "credits");
    var vzCost = vzPick.monthly;
    if (vzPick.overflow) {
      var top = vz.plans[vz.plans.length - 1];
      vzCost += (vzPick.extra / top.credits) * top.monthly;
    }
    rows.push({
      id: "vizard", vendor: vz.label, billing: vz.billing,
      planName: vzPick.plan.name + (vzPick.overflow ? " + extra credits" : ""),
      monthly: round2(vzCost), need: vzNeed, capacity: vzPick.capacity, unit: "min",
      note: vz.creditNote, overflow: vzPick.overflow
    });

    // Klap — credits are finished clips, not minutes
    var kl = D.CLIPPERS.klap;
    var klNeed = Math.ceil(clips);
    var klPick = choosePlan(kl.plans, klNeed, "credits");
    var klCost = klPick.monthly;
    if (klPick.overflow) {
      var klTop = kl.plans[kl.plans.length - 1];
      klCost += Math.ceil(klPick.extra / klTop.credits) * klTop.monthly;
    }
    rows.push({
      id: "klap", vendor: kl.label, billing: kl.billing,
      planName: klPick.plan.name + (klPick.overflow ? " + extra" : ""),
      monthly: round2(klCost), need: klNeed, capacity: klPick.capacity, unit: "clips",
      note: kl.creditNote, overflow: klPick.overflow
    });

    rows.forEach(function (r) {
      r.perSourceMinute = minutes > 0 ? round2(r.monthly / minutes) : 0;
      r.perClip = clips > 0 ? round2(r.monthly / clips) : 0;
      r.coverage = r.capacity > 0 ? Math.min(1, r.need / r.capacity) : 1;
      r.supportsClips = r.id !== "klap" ? null : true;
    });

    var byCost = rows.slice().sort(function (a, b) { return a.monthly - b.monthly; });
    return {
      hours: hours, minutes: round2(minutes), videos: videos, clips: round2(clips),
      rows: rows,
      cheapestId: byCost[0] ? byCost[0].id : null,
      cheapestMonthly: byCost[0] ? byCost[0].monthly : 0,
      yearlyToggle: {
        opusclip: round2(24 * 14.5),
        vizard: round2(174),
        klap: round2(174)
      }
    };
  }

  /* ------------------------------------------------------------
     AI VIDEO GENERATION
     ------------------------------------------------------------ */
  function videoEstimate(o) {
    var opts = o || {};
    var clips = clamp(opts.clips, 0, 100000);
    var seconds = clamp(opts.seconds, 1, 60);
    var res = opts.resolution || "720";
    var audio = !!opts.audio;
    var totalSeconds = clips * seconds;

    var rows = [];

    // Runway — Gen-4.5 is 12 credits per generated second
    var rw = D.VIDEO.runway;
    var rwModel = opts.runwayModel === "aleph" ? rw.models[1] : rw.models[0];
    var rwNeed = Math.ceil(totalSeconds * rwModel.creditsPerSecond);
    var rwPick = choosePlan(rw.plans, rwNeed, "credits");
    var rwCost = rwPick.monthly;
    if (rwPick.overflow) {
      var rwTop = rw.plans[rw.plans.length - 1];
      rwCost += (rwPick.extra / rwTop.credits) * rwTop.monthly;
    }
    rows.push({
      id: "runway", vendor: rw.label, model: rwModel.label,
      planName: rwPick.plan.name + (rwPick.overflow ? " + credit packs" : ""),
      monthly: round2(rwCost), credits: rwNeed,
      creditsPerClip: Math.round(rwModel.creditsPerSecond * seconds),
      capacity: rwPick.capacity, overflow: rwPick.overflow,
      note: rwModel.note + ", " + rwModel.creditsPerSecond + " credits/s"
    });

    // Kling — per-second credit rates by resolution and native audio
    var kg = D.VIDEO.kling;
    var rate = kg.rates[res] || kg.rates["720"];
    var kgCps = res === "4k" ? rate.silent : (audio ? rate.audio : rate.silent);
    var kgNeed = Math.ceil(totalSeconds * kgCps);
    var kgPick = choosePlan(kg.plans, kgNeed, "credits");
    var kgCost = kgPick.monthly;
    if (kgPick.overflow) {
      var kgTop = kg.plans[kg.plans.length - 1];
      kgCost += (kgPick.extra / kgTop.credits) * kgTop.monthly;
    }
    rows.push({
      id: "kling", vendor: kg.label, model: "Kling 3.0",
      planName: kgPick.plan.name + (kgPick.overflow ? " + extra credits" : ""),
      monthly: round2(kgCost), credits: kgNeed,
      creditsPerClip: Math.round(kgCps * seconds),
      capacity: kgPick.capacity, overflow: kgPick.overflow,
      note: kgCps + " credits/s at " + (res === "4k" ? "4K" : res + "p") + (audio && res !== "4k" ? " with audio" : " without audio")
    });

    // Google — pure per-second API price, no subscription
    var gg = D.VIDEO.google;
    var ggRate = gg.perSecond[res] || gg.perSecond["720"];
    var ggCost = totalSeconds * ggRate;
    rows.push({
      id: "google", vendor: "Google", model: "Gemini Omni 1.2 Flash",
      planName: "Pay as you go",
      monthly: round2(ggCost), credits: 0,
      creditsPerClip: 0,
      capacity: null, overflow: false,
      note: "$" + ggRate + "/s at " + (res === "4k" ? "4K" : res + "p") + " with native audio, up to 15 s"
    });

    // Sora 2 — retired, kept as a historical reference row
    var sor = D.VIDEO.sora;
    var soraRate = res === "1080" ? sor.perSecond["1080"] : sor.perSecond["720"];
    rows.push({
      id: "sora", vendor: "Sora 2", model: "retired 2026-09-24",
      planName: "No longer available",
      monthly: round2(totalSeconds * soraRate), credits: 0,
      creditsPerClip: 0, capacity: null, overflow: false,
      retired: true,
      note: "Last list price $" + soraRate.toFixed(2) + "/s at " + (res === "1080" ? "1080p" : "720p") + " — API shut down"
    });

    rows.forEach(function (r) {
      r.perClip = clips > 0 ? round2(r.monthly / clips) : 0;
      r.perSecond = totalSeconds > 0 ? r.monthly / totalSeconds : 0;
      r.coverage = r.capacity ? Math.min(1, r.credits / r.capacity) : 1;
    });

    var live = rows.filter(function (r) { return !r.retired; });
    var byCost = live.slice().sort(function (a, b) { return a.monthly - b.monthly; });

    return {
      clips: clips, seconds: seconds, resolution: res, audio: audio,
      totalSeconds: round2(totalSeconds),
      rows: rows,
      cheapestId: byCost[0] ? byCost[0].id : null,
      cheapestMonthly: byCost[0] ? byCost[0].monthly : 0,
      soraHistorical: round2(totalSeconds * soraRate)
    };
  }

  /* ------------------------------------------------------------
     LLM API TOKENS
     ------------------------------------------------------------ */
  function llmEstimate(o) {
    var opts = o || {};
    var inputM = clamp(opts.inputM, 0, 1e9);
    var outputM = clamp(opts.outputM, 0, 1e9);
    var cachedPct = clamp(opts.cachedPct || 0, 0, 95) / 100;
    var batch = !!opts.batch;

    var rows = D.LLM_MODELS.map(function (m) {
      var freshM = inputM * (1 - cachedPct);
      var cachedM = inputM * cachedPct;
      var cost = freshM * m.input + cachedM * (m.cached != null ? m.cached : m.input) + outputM * m.output;
      if (batch) cost *= 0.5;
      return {
        vendor: m.vendor, name: m.name,
        input: m.input, output: m.output, cached: m.cached,
        note: m.note || "",
        monthly: round2(cost),
        blendedPerM: (inputM + outputM) > 0 ? cost / (inputM + outputM) : 0,
        costPer1kChats: null
      };
    });

    rows.sort(function (a, b) { return a.monthly - b.monthly; });

    var byVendor = {};
    rows.forEach(function (r) {
      if (!byVendor[r.vendor]) byVendor[r.vendor] = r;
    });

    return {
      inputM: inputM, outputM: outputM, cachedPct: cachedPct * 100, batch: batch,
      totalTokensM: inputM + outputM,
      rows: rows,
      cheapest: rows[0],
      byVendor: byVendor
    };
  }

  /* ------------------------------------------------------------
     formatting helpers (shared with UI)
     ------------------------------------------------------------ */
  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  }
  function fmtUSD(n, digits) {
    var d = digits == null ? 2 : digits;
    var v = Number(n) || 0;
    if (v >= 10000) d = 0;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtCompact(n) {
    var v = Number(n) || 0;
    if (v >= 1e9) return (v / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (v >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.round(v));
  }

  var ENGINES = {
    clamp: clamp,
    round2: round2,
    ceilTo: ceilTo,
    choosePlan: choosePlan,
    voiceEstimate: voiceEstimate,
    clipperEstimate: clipperEstimate,
    videoEstimate: videoEstimate,
    llmEstimate: llmEstimate,
    fmtInt: fmtInt,
    fmtUSD: fmtUSD,
    fmtCompact: fmtCompact
  };

  root.AICALC = ENGINES;
  if (typeof module !== "undefined" && module.exports) { module.exports = ENGINES; }
})(typeof window !== "undefined" ? window : globalThis);
