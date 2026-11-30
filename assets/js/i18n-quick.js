/* ============================================================
   AI Calc Lab — localized quick calculator (ja / de / es)
   Uses the same pricing data (data.js) and the same engines
   (engines.js) as the English calculators, so every number a
   localized page shows matches the English page exactly.
   Currency figures are reference conversions only.
   ============================================================ */
(function (root) {
  "use strict";

  var lang = (document.documentElement.getAttribute("lang") || "en").slice(0, 2);
  var D = root.AICALC_DATA, E = root.AICALC;
  if (!D || !E) { return; }

  var FX = {
    ja: { rate: 159.5, symbol: "¥", digits: 0, locale: "ja-JP" },
    de: { rate: 0.9143, symbol: "€", digits: 2, locale: "de-DE" },
    es: { rate: 0.9143, symbol: "€", digits: 2, locale: "es-ES" }
  }[lang];
  if (!FX) { return; }

  var T = {
    ja: {
      modes: { voice: "音声・ダビング", clip: "ショート切り抜き", video: "動画生成", llm: "LLM API" },
      formTitle: { voice: "月に声を入れる量", clip: "月に切り抜く長尺動画", video: "月に生成する動画", llm: "月のAPIトークン量" },
      formSub: "数値を変えると、右の表がその場で計算し直されます。",
      fields: {
        minutes: "ナレーション量", minutesUnit: "分 / 月", charsPerMin: "話す速さ", charsPerMinUnit: "文字 / 分",
        languages: "ダビングする言語数", languagesUnit: "言語", videos: "完成本数", videosUnit: "本 / 月",
        hours: "長尺の素材時間", hoursUnit: "時間 / 月", clipVideos: "元動画の本数", clipVideosUnit: "本 / 月",
        clipsPerVideo: "1本から作るショート", clipsPerVideoUnit: "本", seconds: "1本の長さ", secondsUnit: "秒",
        resolution: "解像度", inputM: "入力トークン", outputM: "出力トークン",
        cached: "キャッシュ命中率", cachedUnit: "%"
      },
      hints: {
        charsPerMin: "標準は950文字（約150語）。速いショートは1,150文字前後。",
        languages: "ダビングは素材1分×言語ごとに課金。0なら音声のみ。",
        tokens: "100万トークン単位。プロンプトが入力、生成結果が出力。"
      },
      rhLabel: "いちばん安い月額",
      rhSub: { voice: "この分量をまかなう最小プラン", clip: "この分量をまかなう最小プラン", video: "この生成量をまかなう最小プラン", llm: "このトークン量での月額" },
      kpis: {
        chars: "月の文字数", minutes: "月の分数", elevenPlan: "ElevenLabsの推奨プラン", perMin: "完成1分あたり",
        sourceMin: "素材の分数", clips: "作るショート本数", perClip: "1本あたり", totalSec: "生成する秒数",
        perSecond: "1秒あたり", perMillion: "100万トークンあたり", totalTokens: "月の合計トークン", cheapestModel: "最安モデル"
      },
      thVendor: "ツールとプラン", thMonthly: "月額",
      perMinSuffix: "/分", perClipSuffix: "/本", perSecondSuffix: "/秒",
      footSource: "価格は各社公式ページ（2026年11月30日確認）・税別",
      footRates: "円換算は参考値：1ドル = 159.5円（2026年11月30日）",
      retired: "提供終了", overflow: "上限超過", dubbing: "ダビング",
      err: "計算できませんでした。数値を見直してください。"
    },
    de: {
      modes: { voice: "Sprache & Dubbing", clip: "Shorts-Clipping", video: "Videogenerierung", llm: "LLM-API" },
      formTitle: {
        voice: "So viel Sprache vertonst du pro Monat", clip: "So viel Langmaterial schneidest du pro Monat",
        video: "So viel Video generierst du pro Monat", llm: "So viele API-Token verbrauchst du pro Monat"
      },
      formSub: "Ändere einen Wert – die Tabelle rechts rechnet sofort neu.",
      fields: {
        minutes: "Sprechmenge", minutesUnit: "Min. / Monat", charsPerMin: "Sprechtempo", charsPerMinUnit: "Zeichen / Min.",
        languages: "Zielsprachen für Dubbing", languagesUnit: "Sprachen", videos: "Fertige Videos", videosUnit: "Videos / Monat",
        hours: "Länge des Materials", hoursUnit: "Std. / Monat", clipVideos: "Ausgangsvideos", clipVideosUnit: "Videos / Monat",
        clipsPerVideo: "Shorts pro Video", clipsPerVideoUnit: "Stück", seconds: "Länge pro Clip", secondsUnit: "Sek.",
        resolution: "Auflösung", inputM: "Input-Token", outputM: "Output-Token",
        cached: "Cache-Trefferquote", cachedUnit: "%"
      },
      hints: {
        charsPerMin: "950 Zeichen sind normales Sprechtempo (etwa 150 Wörter). Schnelle Shorts liegen bei rund 1.150.",
        languages: "Dubbing wird pro Quellminute und Zielsprache abgerechnet. 0 = nur Voiceover.",
        tokens: "In Millionen Token. Prompt = Input, Antwort = Output."
      },
      rhLabel: "Günstigste Monatskosten",
      rhSub: { voice: "Kleinstes Paket, das diese Menge abdeckt", clip: "Kleinstes Paket, das diese Menge abdeckt", video: "Kleinstes Paket, das diese Menge abdeckt", llm: "Monatskosten bei dieser Tokenmenge" },
      kpis: {
        chars: "Zeichen pro Monat", minutes: "Minuten pro Monat", elevenPlan: "ElevenLabs-Paket dafür", perMin: "Pro fertiger Minute",
        sourceMin: "Quellminuten", clips: "Shorts pro Monat", perClip: "Pro Short", totalSec: "Generierte Sekunden",
        perSecond: "Pro Sekunde", perMillion: "Pro 1 Mio. Token", totalTokens: "Token pro Monat", cheapestModel: "Günstigstes Modell"
      },
      thVendor: "Anbieter und Paket", thMonthly: "Pro Monat",
      perMinSuffix: "/Min.", perClipSuffix: "/Short", perSecondSuffix: "/Sek.",
      footSource: "Preise: offizielle Anbieterseiten, Stand 30.11.2026, ohne USt.",
      footRates: "Euro-Beträge sind Referenzwerte: 1 USD = 0,9143 € (30.11.2026)",
      retired: "eingestellt", overflow: "über Limit", dubbing: "Dubbing",
      err: "Berechnung nicht möglich – bitte Werte prüfen."
    },
    es: {
      modes: { voice: "Voz y doblaje", clip: "Cortes para Shorts", video: "Generación de vídeo", llm: "API de LLM" },
      formTitle: {
        voice: "Cuánta voz grabas al mes", clip: "Cuánto material largo cortas al mes",
        video: "Cuánto vídeo generas al mes", llm: "Cuántos tokens de API gastas al mes"
      },
      formSub: "Cambia un valor y la tabla de la derecha se recalcula al instante.",
      fields: {
        minutes: "Minutos de voz", minutesUnit: "min / mes", charsPerMin: "Ritmo de habla", charsPerMinUnit: "caracteres / min",
        languages: "Idiomas a los que doblar", languagesUnit: "idiomas", videos: "Vídeos terminados", videosUnit: "vídeos / mes",
        hours: "Horas de material", hoursUnit: "h / mes", clipVideos: "Vídeos de origen", clipVideosUnit: "vídeos / mes",
        clipsPerVideo: "Shorts por vídeo", clipsPerVideoUnit: "shorts", seconds: "Duración por clip", secondsUnit: "seg",
        resolution: "Resolución", inputM: "Tokens de entrada", outputM: "Tokens de salida",
        cached: "Acierto de caché", cachedUnit: "%"
      },
      hints: {
        charsPerMin: "950 caracteres es un ritmo normal (unas 150 palabras). Un short rápido ronda los 1.150.",
        languages: "El doblaje se cobra por minuto de origen y por idioma destino. 0 = solo voz.",
        tokens: "En millones de tokens. El prompt es entrada, la respuesta es salida."
      },
      rhLabel: "Coste mensual más bajo",
      rhSub: { voice: "Plan más pequeño que cubre este volumen", clip: "Plan más pequeño que cubre este volumen", video: "Plan más pequeño que cubre este volumen", llm: "Coste mensual con estos tokens" },
      kpis: {
        chars: "Caracteres al mes", minutes: "Minutos al mes", elevenPlan: "Plan de ElevenLabs", perMin: "Por minuto final",
        sourceMin: "Minutos de origen", clips: "Shorts al mes", perClip: "Por short", totalSec: "Segundos generados",
        perSecond: "Por segundo", perMillion: "Por 1 M de tokens", totalTokens: "Tokens al mes", cheapestModel: "Modelo más barato"
      },
      thVendor: "Herramienta y plan", thMonthly: "Al mes",
      perMinSuffix: "/min", perClipSuffix: "/short", perSecondSuffix: "/seg",
      footSource: "Precios de las webs oficiales, 30 nov 2026, sin impuestos.",
      footRates: "El importe en euros es orientativo: 1 USD = 0,9143 € (30 nov 2026)",
      retired: "retirado", overflow: "sobre el límite", dubbing: "doblaje",
      err: "No se pudo calcular. Revisa los valores."
    }
  }[lang];
  if (!T) { return; }

  var PER_MIN = "USD" + T.perMinSuffix;
  var PER_CLIP = "USD" + T.perClipSuffix;

  var state = {
    mode: "voice",
    voice: { minutes: 60, charsPerMin: 950, languages: 0, videos: 4 },
    clip: { hours: 10, videos: 20, clipsPerVideo: 5 },
    video: { videos: 20, seconds: 30, resolution: "720" },
    llm: { inputM: 50, outputM: 10, cached: 0 }
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function usd(n) {
    var v = Number(n) || 0;
    var d = v >= 10000 ? 0 : 2;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function local(n) {
    var v = (Number(n) || 0) * FX.rate;
    return "≈ " + FX.symbol + v.toLocaleString(FX.locale, { minimumFractionDigits: FX.digits, maximumFractionDigits: FX.digits });
  }
  function num(n, d) {
    return (Number(n) || 0).toLocaleString(FX.locale, { maximumFractionDigits: d == null ? 2 : d });
  }

  /* ---------- form ---------- */
  function numberField(key, label, unit, value, min, max, step, hint) {
    var id = "qf-" + key;
    return '<div class="field"><label for="' + id + '">' + esc(label) + "</label>" +
      '<div class="input-row"><input id="' + id + '" data-key="' + key + '" type="number" inputmode="numeric" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '">' +
      '<span class="unit">' + esc(unit) + "</span></div>" +
      '<input type="range" data-key="' + key + '" data-slider="1" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" aria-label="' + esc(label) + '">' +
      (hint ? '<p class="field-note">' + esc(hint) + "</p>" : "") + "</div>";
  }

  function buildFields() {
    var host = $("q-fields");
    if (!host) { return; }
    var h = "";
    var s = state[state.mode] || {};
    if (state.mode === "voice") {
      h += numberField("minutes", T.fields.minutes, T.fields.minutesUnit, s.minutes, 1, 100000, 5, null);
      h += numberField("charsPerMin", T.fields.charsPerMin, T.fields.charsPerMinUnit, s.charsPerMin, 400, 1600, 50, T.hints.charsPerMin);
      h += numberField("languages", T.fields.languages, T.fields.languagesUnit, s.languages, 0, 40, 1, T.hints.languages);
    } else if (state.mode === "clip") {
      h += numberField("hours", T.fields.hours, T.fields.hoursUnit, s.hours, 0, 10000, 1, null);
      h += numberField("videos", T.fields.clipVideos, T.fields.clipVideosUnit, s.videos, 0, 100000, 1, null);
      h += numberField("clipsPerVideo", T.fields.clipsPerVideo, T.fields.clipsPerVideoUnit, s.clipsPerVideo, 0, 200, 1, null);
    } else if (state.mode === "video") {
      h += numberField("videos", T.fields.videos, T.fields.videosUnit, s.videos, 1, 100000, 1, null);
      h += numberField("seconds", T.fields.seconds, T.fields.secondsUnit, s.seconds, 1, 60, 1, null);
      h += '<div class="field"><label for="q-res">' + esc(T.fields.resolution) + "</label>" +
        '<div class="seg" id="q-res" role="group" aria-label="' + esc(T.fields.resolution) + '">' +
        ["360", "720", "1080", "4k"].map(function (r) {
          return '<button type="button" data-res="' + r + '" aria-pressed="' + (s.resolution === r) + '">' + (r === "4k" ? "4K" : r + "p") + "</button>";
        }).join("") + "</div></div>";
    } else {
      h += numberField("inputM", T.fields.inputM, "M", s.inputM, 0, 100000, 1, T.hints.tokens);
      h += numberField("outputM", T.fields.outputM, "M", s.outputM, 0, 100000, 1, null);
      h += numberField("cached", T.fields.cached, T.fields.cachedUnit, s.cached, 0, 95, 5, null);
    }
    host.innerHTML = h;

    host.querySelectorAll("input[data-key]").forEach(function (el) {
      el.addEventListener("input", function () {
        var key = el.getAttribute("data-key");
        var v = Number(el.value);
        if (!isFinite(v)) { return; }
        state[state.mode][key] = v;
        host.querySelectorAll('[data-key="' + key + '"]').forEach(function (peer) {
          if (peer !== el) { peer.value = String(v); }
        });
        render();
      });
    });
    host.querySelectorAll("button[data-res]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.video.resolution = btn.getAttribute("data-res");
        host.querySelectorAll("button[data-res]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        render();
      });
    });

    var title = $("q-form-title"), sub = $("q-form-sub");
    if (title) { title.textContent = T.formTitle[state.mode]; }
    if (sub) { sub.textContent = T.formSub; }
    document.querySelectorAll("#q-modes button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === state.mode));
    });
  }

  /* ---------- results ---------- */
  function rowHtml(o) {
    var sub = [];
    if (o.plan) { sub.push(o.plan); }
    if (o.perUnit) { sub.push(o.perUnit); }
    var tag = o.tag ? ' <span class="tag ' + (o.tagClass || "") + '">' + esc(o.tag) + "</span>" : "";
    return "<tr" + (o.best ? ' class="is-best"' : "") + ">" +
      '<td><span class="v-name">' + esc(o.vendor) + tag + "</span>" +
      (sub.length ? "<small>" + sub.map(esc).join(" · ") + "</small>" : "") + "</td>" +
      '<td class="v-cost">' + esc(usd(o.monthly)) + "<small>" + esc(local(o.monthly)) + "</small></td></tr>";
  }
  function setHead(label, value, sub, badge) {
    var rh = $("q-rh-label"), hv = $("q-head"), hs = $("q-sub"), bg = $("q-badge");
    if (rh) { rh.textContent = label; }
    if (hv) { hv.textContent = value; }
    if (hs) { hs.textContent = sub; }
    if (bg) { bg.innerHTML = badge ? "✓ " + esc(badge) : ""; }
  }
  function setKpis(items) {
    var host = $("q-kpis");
    if (host) {
      host.innerHTML = items.map(function (it) {
        return '<div class="kpi"><dt>' + esc(it[0]) + "</dt><dd>" + esc(it[1]) + "</dd></div>";
      }).join("");
    }
  }
  function setRows(rows) {
    var host = $("q-rows");
    if (host) { host.innerHTML = rows.join(""); }
  }
  function setFoot(txt) {
    var foot = $("q-foot");
    if (foot) { foot.textContent = txt; }
  }

  function renderVoice() {
    var s = state.voice;
    var r = E.voiceEstimate({ minutes: s.minutes, charsPerMinute: s.charsPerMin, dubbingLanguages: s.languages, videos: s.videos });
    var total = function (x) { return x.monthly + (x.id === "eleven" ? r.dubbingCost : 0); };
    var best = r.rows.slice().sort(function (a, b) { return total(a) - total(b); })[0];
    setRows(r.rows.map(function (x) {
      return rowHtml({
        vendor: x.vendor, plan: x.planName, monthly: total(x), best: x.id === best.id,
        perUnit: r.minutes > 0 ? usd(total(x) / r.minutes) + PER_MIN : "",
        tag: x.overflow ? T.overflow : null, tagClass: x.overflow ? "dead" : ""
      });
    }));
    setHead(T.rhLabel, usd(total(best)) + "  " + local(total(best)), T.rhSub.voice, best.vendor);
    setKpis([
      [T.kpis.chars, num(r.characters, 0)],
      [T.kpis.elevenPlan, r.recommendedElevenPlan],
      [T.kpis.perMin, r.minutes > 0 ? usd(total(best) / r.minutes) + " " + local(total(best) / r.minutes) : "—"]
    ]);
    setFoot(num(r.minutes, 0) + " min" + (r.dubbingLanguages > 0 ? " · " + T.dubbing + " × " + r.dubbingLanguages : ""));
  }

  function renderClip() {
    var s = state.clip;
    var r = E.clipperEstimate({ hoursPerMonth: s.hours, videosPerMonth: s.videos, clipsPerVideo: s.clipsPerVideo });
    setRows(r.rows.map(function (x) {
      return rowHtml({
        vendor: x.vendor, plan: x.planName, monthly: x.monthly, best: x.id === r.cheapestId,
        perUnit: r.clips > 0 ? usd(x.monthly / r.clips) + PER_CLIP : ""
      });
    }));
    var best = r.rows.filter(function (x) { return x.id === r.cheapestId; })[0] || r.rows[0];
    setHead(T.rhLabel, usd(best.monthly) + "  " + local(best.monthly), T.rhSub.clip, best.vendor);
    setKpis([
      [T.kpis.sourceMin, num(r.minutes, 0)],
      [T.kpis.clips, num(r.clips, 0)],
      [T.kpis.perClip, r.clips > 0 ? usd(best.monthly / r.clips) + " " + local(best.monthly / r.clips) : "—"]
    ]);
    setFoot(num(r.hours, 0) + " h · " + num(r.clips, 0) + " shorts");
  }

  function renderVideo() {
    var s = state.video;
    var r = E.videoEstimate({ clips: s.videos, seconds: s.seconds, resolution: s.resolution, audio: true });
    setRows(r.rows.map(function (x) {
      return rowHtml({
        vendor: x.vendor, plan: x.planName + (x.model ? " · " + x.model : ""), monthly: x.monthly,
        best: x.id === r.cheapestId,
        tag: x.retired ? T.retired : null, tagClass: x.retired ? "dead" : ""
      });
    }));
    var best = r.rows.filter(function (x) { return x.id === r.cheapestId; })[0] || r.rows[0];
    setHead(T.rhLabel, usd(best.monthly) + "  " + local(best.monthly), T.rhSub.video, best.vendor);
    setKpis([
      [T.kpis.totalSec, num(r.totalSeconds, 0)],
      [T.kpis.perSecond, usd(best.perSecond) + " " + local(best.perSecond)],
      [T.kpis.perClip, usd(best.perClip) + " " + local(best.perClip)]
    ]);
    setFoot(num(r.clips, 0) + " × " + num(r.seconds, 0) + " s · " + (r.resolution === "4k" ? "4K" : r.resolution + "p"));
  }

  function renderLlm() {
    var s = state.llm;
    var r = E.llmEstimate({ inputM: s.inputM, outputM: s.outputM, cachedPct: s.cached });
    setRows(r.rows.slice(0, 8).map(function (x, i) {
      return rowHtml({
        vendor: x.vendor, plan: x.name, monthly: x.monthly, best: i === 0,
        perUnit: usd(x.blendedPerM) + " / 1M"
      });
    }));
    var c = r.rows[0];
    setHead(T.rhLabel, usd(c.monthly) + "  " + local(c.monthly), T.rhSub.llm, c.name);
    setKpis([
      [T.kpis.totalTokens, num(r.totalTokensM, 0) + " M"],
      [T.kpis.cheapestModel, c.vendor + " " + c.name],
      [T.kpis.perMillion, usd(c.blendedPerM) + " " + local(c.blendedPerM)]
    ]);
    setFoot(num(s.inputM, 0) + "M in · " + num(s.outputM, 0) + "M out" + (s.cached > 0 ? " · " + num(s.cached, 0) + "% cache" : ""));
  }

  function render() {
    try {
      if (state.mode === "voice") { renderVoice(); }
      else if (state.mode === "clip") { renderClip(); }
      else if (state.mode === "video") { renderVideo(); }
      else { renderLlm(); }
      var rates = $("q-rates");
      if (rates) { rates.textContent = T.footRates; }
      var src = $("q-src");
      if (src) { src.textContent = T.footSource; }
    } catch (e) {
      setHead(T.err, "—", "", "");
    }
  }

  function init() {
    if (!$("q-form")) { return; }
    var modes = $("q-modes");
    if (modes) {
      modes.innerHTML = ["voice", "clip", "video", "llm"].map(function (m) {
        return '<button type="button" data-mode="' + m + '" aria-pressed="' + (m === state.mode) + '">' + esc(T.modes[m]) + "</button>";
      }).join("");
      modes.addEventListener("click", function (ev) {
        var btn = ev.target.closest ? ev.target.closest("button[data-mode]") : null;
        if (!btn) { return; }
        state.mode = btn.getAttribute("data-mode");
        buildFields();
        render();
      });
    }
    buildFields();
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  root.AICALC_I18N = { render: render, state: state };
})(typeof window !== "undefined" ? window : globalThis);
