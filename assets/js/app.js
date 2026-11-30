/* ============================================================
   AI Calc Lab — page controllers
   ============================================================ */
(function () {
  "use strict";

  var D = window.AICALC_DATA;
  var E = window.AICALC;
  if (!D || !E) return;

  /* ---------- theme ---------- */
  (function theme() {
    var root = document.documentElement;
    var saved = null;
    try { saved = localStorage.getItem("aicalc-theme"); } catch (e) {}
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.setAttribute("data-theme", saved || (prefersDark ? "dark" : "light"));
    var btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    sync();
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("aicalc-theme", next); } catch (e) {}
      sync();
    });
    function sync() {
      var dark = root.getAttribute("data-theme") === "dark";
      btn.textContent = dark ? "☀" : "☾";
      btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("title", dark ? "Light mode" : "Dark mode");
    }
  })();

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function num(el, fallback) {
    if (!el) return fallback;
    var v = parseFloat(String(el.value).replace(/,/g, ""));
    return isFinite(v) ? v : fallback;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return E.fmtUSD(n); }
  function debounce(fn, ms) {
    var t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }
  function setText(sel, txt) { var el = $(sel); if (el) el.textContent = txt; }

  /* chip groups: <button class="chip" data-value="..."> */
  function wireChips(groupSel, onPick) {
    var group = $(groupSel);
    if (!group) return;
    $$("button[data-value]", group).forEach(function (b) {
      b.addEventListener("click", function () {
        $$("button[data-value]", group).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        onPick(Number(b.dataset.value));
      });
    });
  }

  /* segmented control: <div class="seg"> buttons with data-val */
  function wireSeg(sel, onChange) {
    var seg = $(sel);
    if (!seg) return;
    $$("button", seg).forEach(function (b) {
      b.addEventListener("click", function () {
        $$("button", seg).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        onChange(b.dataset.val);
      });
    });
  }

  function copyButton(btnSel, buildText) {
    var btn = $(btnSel);
    if (!btn) return;
    btn.addEventListener("click", function () {
      var text = buildText();
      var done = function () {
        var old = btn.textContent;
        btn.textContent = "Copied ✓";
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ---------- rows renderer ---------- */
  function renderRows(tbody, rows, bestId, opts) {
    if (!tbody) return;
    var o = opts || {};
    tbody.innerHTML = rows.map(function (r) {
      var best = r.id === bestId && !r.retired;
      var pillClass = r.retired ? "plan-pill dead" : (r.overflow ? "plan-pill warn" : "plan-pill");
      var right = [];
      if (r.perUnit) right.push(r.perUnit);
      if (r.second) right.push(r.second);
      return '<tr class="' + (best ? "is-best" : "") + '">' +
        '<td><div class="v-name">' + esc(r.vendor) +
          ' <span class="' + pillClass + '">' + esc(r.planName) + "</span>" +
          (best ? ' <span class="tag best">lowest</span>' : "") +
        "</div><small>" + esc(r.model ? r.model + " · " + r.note : r.note) + "</small></td>" +
        '<td class="v-cost">' + money(r.monthly) +
          "<small>" + right.join(" · ") + "</small></td>" +
      "</tr>";
    }).join("");
  }

  /* ============================================================
     VOICE
     ============================================================ */
  function initVoice() {
    if (!document.body.matches('[data-page="voice"]')) return;
    var minutesEl = $("#v-minutes"), rangeEl = $("#v-minutes-range");
    var charsEl = $("#v-characters"), charsWrap = $("#v-characters-wrap");
    var minutesWrap = $("#v-minutes-wrap");
    var cpwEl = $("#v-chars-per-minute");
    var videosEl = $("#v-videos");
    var dubEl = $("#v-languages");
    var mode = "minutes";

    function read() {
      return {
        minutes: num(minutesEl, 60),
        characters: num(charsEl, 57000),
        useCharacters: mode === "characters",
        charsPerMinute: num(cpwEl, 950),
        videos: num(videosEl, 4),
        dubbingLanguages: num(dubEl, 0)
      };
    }

    function render() {
      var r = E.voiceEstimate(read());
      var best = r.rows.filter(function (x) { return x.id === r.cheapestId; })[0];
      setText("#v-head-value", money(r.cheapestMonthly) + "/mo");
      setText("#v-head-sub",
        "Lowest monthly cost for " + E.fmtInt(r.minutes) + " min (" +
        E.fmtCompact(r.characters) + " characters) a month" +
        (r.dubbingLanguages > 0 ? ", before dubbing" : ""));
      var badge = $("#v-best-name");
      if (badge && best) badge.textContent = best.vendor + " · " + best.planName;

      setText("#v-kpi-chars", E.fmtCompact(r.characters));
      setText("#v-kpi-minutes", E.fmtInt(r.minutes) + " min");
      setText("#v-kpi-eleven", r.recommendedElevenPlan);
      setText("#v-kpi-permin", best ? money(best.perMinute) : "—");

      var rows = r.rows.map(function (x) {
        return Object.assign({}, x, {
          perUnit: money(x.perMinute) + "/min",
          second: x.perVideo > 0 ? money(x.perVideo) + "/video" : ""
        });
      });
      renderRows($("#v-rows"), rows, r.cheapestId, {});

      var addon = $("#v-addon");
      if (addon) {
        if (r.dubbingLanguages > 0) {
          addon.hidden = false;
          addon.innerHTML = "<strong>Dubbing add-on (ElevenLabs):</strong> " + r.dubbingLanguages +
            " target language" + (r.dubbingLanguages > 1 ? "s" : "") + " × " + E.fmtInt(r.minutes) +
            " source minutes × $0.33 = <b>" + money(r.dubbingCost) + "</b>/month at Dubbing v1 API rates" +
            " (" + money(r.dubbingCostV2) + " at Dubbing v2). Dubbing is billed per source minute per language.";
        } else { addon.hidden = true; addon.innerHTML = ""; }
      }
      setText("#v-footer-chars", E.fmtInt(r.characters) + " characters · " + r.charsPerMinute + " chars/min");

      $("#v-summary").textContent = [
        "AI voiceover cost — " + E.fmtInt(r.minutes) + " min/month (" + E.fmtInt(r.characters) + " characters)",
        r.rows.map(function (x) { return x.vendor + " " + x.planName + ": " + money(x.monthly) + "/mo (" + money(x.perMinute) + "/min)"; }).join("\n"),
        r.dubbingLanguages > 0 ? "Dubbing: " + money(r.dubbingCost) + "/mo for " + r.dubbingLanguages + " languages" : "",
        "Prices checked " + D.CHECKED_LABEL + " · aicalc"
      ].filter(Boolean).join("\n");
    }

    [minutesEl, rangeEl, charsEl, cpwEl, videosEl, dubEl].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", function () { if (el === rangeEl && minutesEl) minutesEl.value = rangeEl.value; render(); });
    });
    if (rangeEl && minutesEl) {
      minutesEl.addEventListener("input", function () { rangeEl.value = minutesEl.value; });
    }
    wireChips("#v-presets", function (v) {
      if (minutesEl) minutesEl.value = v;
      if (rangeEl) rangeEl.value = v;
      if (mode === "characters" && charsEl) charsEl.value = Math.round(v * num(cpwEl, 950));
      render();
    });
    wireSeg("#v-unit", function (val) {
      var pace = num(cpwEl, 950) || 950;
      if (val === "characters" && mode !== "characters" && charsEl) {
        charsEl.value = Math.round(num(minutesEl, 60) * pace);
      } else if (val === "minutes" && mode === "characters" && minutesEl) {
        minutesEl.value = Math.max(1, Math.round(num(charsEl, 57000) / pace));
        if (rangeEl) rangeEl.value = Math.min(600, minutesEl.value);
      }
      mode = val;
      if (minutesWrap) minutesWrap.hidden = val === "characters";
      if (charsWrap) charsWrap.hidden = val !== "characters";
      render();
    });
    copyButton("#v-copy", function () { return $("#v-summary").textContent; });
    render();
  }

  /* ============================================================
     CLIPPER
     ============================================================ */
  function initClipper() {
    if (!document.body.matches('[data-page="clipper"]')) return;
    var hoursEl = $("#c-hours"), rangeEl = $("#c-hours-range");
    var videosEl = $("#c-videos"), clipsEl = $("#c-clips");

    function read() {
      return {
        hoursPerMonth: num(hoursEl, 10),
        videosPerMonth: num(videosEl, 4),
        clipsPerVideo: num(clipsEl, 10)
      };
    }

    function render() {
      var r = E.clipperEstimate(read());
      var best = r.rows.filter(function (x) { return x.id === r.cheapestId; })[0];
      setText("#c-head-value", money(r.cheapestMonthly) + "/mo");
      setText("#c-head-sub", "Lowest monthly cost for " + E.fmtInt(r.minutes) + " source minutes (" +
        E.fmtInt(r.videos) + " videos → " + E.fmtInt(r.clips) + " clips)");
      var badge = $("#c-best-name");
      if (badge && best) badge.textContent = best.vendor + " · " + best.planName;

      setText("#c-kpi-minutes", E.fmtInt(r.minutes));
      setText("#c-kpi-clips", E.fmtInt(r.clips));
      setText("#c-kpi-perclip", best ? money(best.perClip) : "—");
      setText("#c-kpi-permin", best ? money(best.perSourceMinute) : "—");

      var rows = r.rows.map(function (x) {
        return Object.assign({}, x, {
          perUnit: x.perSourceMinute ? money(x.perSourceMinute) + "/src min" : "",
          second: x.perClip ? money(x.perClip) + "/clip" : "",
          note: x.note + (x.overflow ? " · needs extra allowance" : "")
        });
      });
      renderRows($("#c-rows"), rows, r.cheapestId, {});
      setText("#c-footer-clips", E.fmtInt(r.clips) + " clips · " + E.fmtInt(r.minutes) + " min");

      $("#c-summary").textContent = [
        "Shorts clipping cost — " + E.fmtInt(r.minutes) + " source minutes, " + E.fmtInt(r.clips) + " clips/month",
        r.rows.map(function (x) { return x.vendor + " " + x.planName + ": " + money(x.monthly) + "/mo (" + money(x.perClip) + "/clip)"; }).join("\n"),
        "Prices checked " + D.CHECKED_LABEL + " · aicalc"
      ].join("\n");
    }

    [hoursEl, rangeEl, videosEl, clipsEl].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", function () {
        if (el === rangeEl && hoursEl) hoursEl.value = rangeEl.value;
        if (el === hoursEl && rangeEl) rangeEl.value = hoursEl.value;
        render();
      });
    });
    wireChips("#c-presets", function (v) {
      if (hoursEl) hoursEl.value = v;
      if (rangeEl) rangeEl.value = v;
      render();
    });
    copyButton("#c-copy", function () { return $("#c-summary").textContent; });
    render();
  }

  /* ============================================================
     VIDEO
     ============================================================ */
  function initVideo() {
    if (!document.body.matches('[data-page="video"]')) return;
    var clipsEl = $("#g-clips"), secsEl = $("#g-seconds");
    var res = "720", audio = false, runwayModel = "gen45";

    function read() {
      return {
        clips: num(clipsEl, 40),
        seconds: num(secsEl, 8),
        resolution: res,
        audio: audio,
        runwayModel: runwayModel
      };
    }

    function render() {
      var r = E.videoEstimate(read());
      var best = r.rows.filter(function (x) { return x.id === r.cheapestId; })[0];
      setText("#g-head-value", money(r.cheapestMonthly) + "/mo");
      setText("#g-head-sub", "Lowest monthly cost for " + E.fmtInt(r.clips) + " clips × " +
        r.seconds + " s = " + E.fmtInt(r.totalSeconds) + " seconds of video");
      var badge = $("#g-best-name");
      if (badge && best) badge.textContent = best.vendor + " · " + best.planName;

      setText("#g-kpi-seconds", E.fmtInt(r.totalSeconds) + " s");
      setText("#g-kpi-perclip", best ? money(best.perClip) : "—");
      setText("#g-kpi-persec", best ? money(best.perSecond) : "—");
      setText("#g-kpi-sora", money(r.soraHistorical));

      var rows = r.rows.map(function (x) {
        return Object.assign({}, x, {
          perUnit: x.perClip ? money(x.perClip) + "/clip" : "",
          second: x.credits ? E.fmtInt(x.credits) + " credits" : "no subscription"
        });
      });
      renderRows($("#g-rows"), rows, r.cheapestId, {});
      setText("#g-footer-res", (res === "4k" ? "4K" : res + "p") + (audio && res !== "4k" ? " · native audio" : " · silent") + " · " + r.seconds + " s");

      $("#g-summary").textContent = [
        "AI video generation cost — " + E.fmtInt(r.clips) + " clips × " + r.seconds + " s at " + (res === "4k" ? "4K" : res + "p") + (audio ? " with audio" : ""),
        r.rows.map(function (x) { return x.vendor + " " + (x.model || "") + ": " + money(x.monthly) + "/mo" + (x.retired ? " (retired)" : ""); }).join("\n"),
        "Prices checked " + D.CHECKED_LABEL + " · aicalc"
      ].join("\n");
    }

    [clipsEl, secsEl].forEach(function (el) { if (el) el.addEventListener("input", render); });
    wireSeg("#g-res", function (v) { res = v; render(); });
    wireSeg("#g-audio", function (v) { audio = v === "audio"; render(); });
    wireSeg("#g-model", function (v) { runwayModel = v; render(); });
    wireChips("#g-presets", function (v) {
      if (clipsEl) clipsEl.value = v;
      render();
    });
    copyButton("#g-copy", function () { return $("#g-summary").textContent; });
    render();
  }

  /* ============================================================
     LLM
     ============================================================ */
  function initLLM() {
    if (!document.body.matches('[data-page="llm"]')) return;
    var inEl = $("#l-input"), outEl = $("#l-output");
    var cachedEl = $("#l-cached"), batchEl = $("#l-batch");
    var vendorFilter = "all";

    function read() {
      return {
        inputM: num(inEl, 50),
        outputM: num(outEl, 10),
        cachedPct: num(cachedEl, 0),
        batch: !!(batchEl && batchEl.checked)
      };
    }

    function render() {
      var r = E.llmEstimate(read());
      var best = r.cheapest;
      setText("#l-head-value", money(best.monthly) + "/mo");
      setText("#l-head-sub", "Cheapest of " + r.rows.length + " models for " +
        E.fmtCompact(r.inputM * 1e6) + " input + " + E.fmtCompact(r.outputM * 1e6) + " output tokens a month" +
        (r.cachedPct > 0 ? " (" + r.cachedPct + "% cached)" : "") + (r.batch ? " with batch pricing" : ""));
      var badge = $("#l-best-name");
      if (badge) badge.textContent = best.vendor + " · " + best.name;

      setText("#l-kpi-total", E.fmtCompact(r.totalTokensM * 1e6));
      setText("#l-kpi-blend", money(best.blendedPerM, 3) + "/1M");
      setText("#l-kpi-ratio", r.inputM > 0 ? (r.outputM / r.inputM).toFixed(2) + "×" : "—");

      var rows = r.rows.filter(function (x) { return vendorFilter === "all" || x.vendor === vendorFilter; });
      var tbody = $("#l-rows");
      if (tbody) {
        tbody.innerHTML = rows.map(function (x) {
          var isBest = x.name === best.name;
          return '<tr class="' + (isBest ? "is-best" : "") + '">' +
            '<td><div class="v-name">' + esc(x.name) +
              ' <span class="plan-pill neutral">' + esc(x.vendor) + "</span>" +
              (isBest ? ' <span class="tag best">lowest</span>' : "") +
            "</div><small>" + money(x.input, 2) + " in / " + money(x.output, 2) + " out per 1M" +
              (x.note ? " · " + esc(x.note) : "") + "</small></td>" +
            '<td class="v-cost">' + money(x.monthly) +
              "<small>" + money(x.blendedPerM, 3) + "/1M blended</small></td>" +
          "</tr>";
        }).join("");
      }

      var vbody = $("#l-vendor-body");
      if (vbody) {
        vbody.innerHTML = ["OpenAI", "Anthropic", "Google"].map(function (v) {
          var m = r.byVendor[v];
          if (!m) return "";
          return '<tr><td class="rowlabel">' + v + '</td><td>' + esc(m.name) +
            '</td><td class="n">' + money(m.input, 2) + '</td><td class="n">' + money(m.output, 2) +
            '</td><td class="n">' + money(m.cached, 3) + '</td><td class="n">' + money(m.monthly) +
            '</td><td><small>' + esc(m.note || "") + "</small></td></tr>";
        }).join("");
      }
      setText("#l-footer-blend", E.fmtCompact(r.totalTokensM * 1e6) + " tokens");

      $("#l-summary").textContent = [
        "LLM API cost — " + E.fmtCompact(r.inputM * 1e6) + " input / " + E.fmtCompact(r.outputM * 1e6) + " output tokens per month",
        r.rows.slice(0, 6).map(function (x) { return x.vendor + " " + x.name + ": " + money(x.monthly) + "/mo"; }).join("\n"),
        "Prices checked " + D.CHECKED_LABEL + " · aicalc"
      ].join("\n");
    }

    [inEl, outEl, cachedEl].forEach(function (el) { if (el) el.addEventListener("input", render); });
    if (batchEl) batchEl.addEventListener("change", render);
    wireSeg("#l-vendor", function (v) { vendorFilter = v; render(); });
    wireChips("#l-presets", function (v) {
      // preset packs: value encodes inputM
      if (inEl) inEl.value = v;
      if (outEl) outEl.value = Math.max(1, Math.round(v * 0.2));
      render();
    });
    copyButton("#l-copy", function () { return $("#l-summary").textContent; });
    render();
  }

  /* ---------- footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  var started = false;
  function start() {
    if (started) return;
    started = true;
    initVoice();
    initClipper();
    initVideo();
    initLLM();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
