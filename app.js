const videos = [
  { id: 1, videoId: "YUjfoVJATac", title: "Beyin / İnsan Nasıl Karar Verir?", channel: "Koray Karabekiroğlu", category: "BİLİM", duration: 28.87, time: "28:52", intents: { learn: 1, break: .25, discover: .55 }, saved: true, fresh: true, depth: .84, color: ["#1b2844", "#25345b"] },
  { id: 2, videoId: "ELZBu0LwwTY", title: "Beşiktaş'taki Kazı Tarihe Işık Tutuyor", channel: "İBB", category: "BELGESEL", duration: 12.08, time: "12:05", intents: { learn: .7, break: .45, discover: 1 }, saved: false, fresh: true, depth: .72, color: ["#3f291e", "#67452e"] },
  { id: 3, videoId: "CgYvtZs6Els", title: "Analog Fotoğrafçılık İçin Başlangıç Kılavuzu", channel: "Film Fotoğrafçılığı", category: "HOBİ", duration: 28.8, time: "28:48", intents: { learn: .75, break: .78, discover: .65 }, saved: true, fresh: false, depth: .45, color: ["#34233f", "#664573"] },
  { id: 4, videoId: "n8zW1VoqHSE", title: "Tasarımlarda White Space Kullanımı", channel: "Designer Talks", category: "TASARIM", duration: 17.78, time: "17:47", intents: { learn: .85, break: .55, discover: .82 }, saved: false, fresh: true, depth: .68, color: ["#18372f", "#2d6a59"] },
  { id: 5, videoId: "uH28-12aZQg", title: "5 Dakikada Hazırlanan 4 Pratik Yemek", channel: "Refika'nın Mutfağı", category: "MOLA", duration: 16.62, time: "16:37", intents: { learn: .2, break: 1, discover: .35 }, saved: false, fresh: true, depth: .18, color: ["#4d271f", "#963f2f"] },
  { id: 6, videoId: "0EnSsT6HHck", title: "Yapay Zekâ Nasıl Çalışır?", channel: "NatokHD", category: "TEKNOLOJİ", duration: 16.05, time: "16:03", intents: { learn: .95, break: .05, discover: .73 }, saved: true, fresh: true, depth: 1, color: ["#28284c", "#4b4b8d"] }
];

const state = { intent: "learn", time: 18, saved: true, fresh: true, focus: false, exit: false, sorted: false };
const $ = (id) => document.getElementById(id);

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function scoreVideo(video) {
  const intentScore = video.intents[state.intent] * 40;
  const overflow = Math.max(0, video.duration - state.time);
  const timeFit = overflow === 0 ? 1 - Math.abs(state.time - video.duration) / Math.max(45, state.time * 2) : Math.max(0, 1 - overflow / 12);
  let behavior = 0;
  if (state.saved && video.saved) behavior += 10;
  if (state.fresh && video.fresh) behavior += 7;
  if (state.focus) behavior += video.depth * 8 - (video.duration < 8 ? 9 : 0);
  if (state.exit) behavior += (video.saved ? 5 : -4) + (video.duration <= state.time ? 3 : -8);
  const novelty = state.fresh ? (video.fresh ? 10 : 2) : 6;
  const score = clamp(intentScore + timeFit * 25 + behavior + novelty, 0, 99);
  return { ...video, score, parts: { intentScore, timeFit, behavior, novelty } };
}

function getDecision() {
  const scored = videos.map(scoreVideo);
  // Softmax: normalized distribution over the closed candidate set.
  const max = Math.max(...scored.map(v => v.score));
  const total = scored.reduce((sum, v) => sum + Math.exp((v.score - max) / 12), 0);
  scored.forEach(v => { v.probability = Math.exp((v.score - max) / 12) / total; });
  scored.sort((a, b) => b.score - a.score || a.duration - b.duration);
  return { winner: scored[0], scored };
}

function reasonsFor(video) {
  const labels = [
    state.intent === "learn" ? "öğrenme niyeti" : state.intent === "break" ? "mola niyeti" : "keşif niyeti",
    `${state.time} dk pencere`
  ];
  if (state.saved && video.saved) labels.push("kaydedilmiş");
  if (state.fresh && video.fresh) labels.push("yeni konu");
  if (state.focus && video.depth > .65) labels.push("derin içerik");
  if (state.exit && video.saved) labels.push("güvenli seçim");
  return labels.slice(0, 4);
}

function explanation(video) {
  const intentName = state.intent === "learn" ? "öğrenme" : state.intent === "break" ? "kısa mola" : "keşif";
  const notes = [`${intentName} niyeti`, `${state.time} dakikalık süre`];
  if (state.saved && video.saved) notes.push("kayıt güveni");
  if (state.fresh && video.fresh) notes.push("konu yeniliği");
  if (state.focus && video.depth > .65) notes.push("derinlik");
  return `${notes.slice(0, -1).join(", ")} ve ${notes.at(-1)} sinyalleriyle en yüksek eşleşme. Aday havuzu dışında yeni içerik aranmadı.`;
}

function render() {
  const start = performance.now();
  const { winner, scored } = getDecision();
  const elapsed = performance.now() - start;
  $("timeOutput").textContent = `${state.time} dk`;
  $("timeRange").value = state.time;
  $("savedSignal").checked = state.saved;
  $("freshSignal").checked = state.fresh;
  $("focusSignal").checked = state.focus;
  $("exitSignal").checked = state.exit;
  document.querySelectorAll(".intent").forEach((el) => el.classList.toggle("active", el.dataset.intent === state.intent));
  $("signalCount").textContent = `${[state.saved, state.fresh, state.focus, state.exit].filter(Boolean).length} / 4`;
  $("winnerCategory").textContent = winner.category;
  $("winnerDuration").textContent = winner.time;
  $("winnerTitle").textContent = winner.title;
  $("winnerMeta").textContent = `${winner.channel} · ${Math.round(winner.duration)} dk${winner.saved ? " · Kaydedilenler" : ""}`;
  $("confidence").textContent = `%${(winner.probability * 100).toFixed(1)}`;
  $("winnerVisual").style.background = `radial-gradient(circle at 32% 22%, ${winner.color[1]}aa, transparent 30%), linear-gradient(135deg, ${winner.color[0]}, #0e1117 58%, ${winner.color[1]})`;
  $("reasonChips").innerHTML = reasonsFor(winner).map((x) => `<span>${x}</span>`).join("");
  $("decisionNote").innerHTML = `<span class="pulse-dot"></span><p><b>Karar açıklaması:</b> ${explanation(winner)}</p>`;

  const list = state.sorted ? scored : videos.map((v) => scored.find((x) => x.id === v.id));
  $("candidateList").innerHTML = list.map((v, index) => `
    <div class="candidate ${v.id === winner.id ? "winner" : ""}">
      <span class="candidate-index">${String(index + 1).padStart(2, "0")}</span>
      <div class="candidate-title"><b>${v.title}</b><span>${v.channel} · ${v.category}</span></div>
      <span class="candidate-duration">${v.time}</span>
      <span class="candidate-score">%${(v.probability * 100).toFixed(1)}</span>
    </div>`).join("");
  $("sortButton").textContent = state.sorted ? "Havuz sırasını göster" : "Puana göre sırala";
  $("latency").textContent = `${elapsed.toFixed(3)} ms`;
}

function playVideo(videoId) {
  const selected = videos.find((video) => video.videoId === videoId);
  if (!selected) return;
  const { scored } = getDecision();
  const queue = [selected, ...scored.filter((video) => video.id !== selected.id)].slice(0, 4);
  $("playerSection").hidden = false;
  $("playerTitle").textContent = selected.title;
  $("youtubePlayer").src = `https://www.youtube-nocookie.com/embed/${selected.videoId}?autoplay=1&rel=0&modestbranding=1`;
  $("youtubeLink").href = `https://www.youtube.com/watch?v=${selected.videoId}`;
  $("queueCount").textContent = `${queue.length} video`;
  $("queueList").innerHTML = queue.map((video, index) => `
    <button class="queue-item ${video.id === selected.id ? "active" : ""}" type="button" data-video-id="${video.videoId}">
      <span>${String(index + 1).padStart(2, "0")}</span><b>${video.title}</b>
    </button>`).join("");
  document.querySelectorAll(".queue-item").forEach((button) => button.addEventListener("click", () => playVideo(button.dataset.videoId)));
  $("playerSection").scrollIntoView({ behavior: "smooth", block: "center" });
}

document.querySelectorAll(".intent").forEach((button) => button.addEventListener("click", () => { state.intent = button.dataset.intent; render(); }));
$("timeRange").addEventListener("input", (e) => { state.time = Number(e.target.value); render(); });
[["savedSignal", "saved"], ["freshSignal", "fresh"], ["focusSignal", "focus"], ["exitSignal", "exit"]].forEach(([id, key]) => $(id).addEventListener("change", (e) => { state[key] = e.target.checked; render(); }));
$("sortButton").addEventListener("click", () => { state.sorted = !state.sorted; render(); });
$("resetButton").addEventListener("click", () => Object.assign(state, { intent: "learn", time: 18, saved: true, fresh: true, focus: false, exit: false, sorted: false }) && render());

document.querySelectorAll("[data-preset]").forEach((button) => button.addEventListener("click", () => {
  const presets = {
    coffee: { intent: "break", time: 8, saved: false, fresh: true, focus: false, exit: true },
    focus: { intent: "learn", time: 35, saved: true, fresh: true, focus: true, exit: false },
    curious: { intent: "discover", time: 27, saved: false, fresh: true, focus: false, exit: false }
  };
  Object.assign(state, presets[button.dataset.preset]);
  render();
}));

$("chooseButton").addEventListener("click", () => {
  const { winner } = getDecision();
  playVideo(winner.videoId);
  $("toast").textContent = `“${winner.title}” oynatılıyor.`;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2400);
});

$("closePlayer").addEventListener("click", () => {
  $("youtubePlayer").src = "about:blank";
  $("playerSection").hidden = true;
});

$("aboutButton").addEventListener("click", () => $("aboutDialog").showModal());
$("closeDialog").addEventListener("click", () => $("aboutDialog").close());
$("aboutDialog").addEventListener("click", (e) => { if (e.target === $("aboutDialog")) $("aboutDialog").close(); });

render();

// Real desktop exit-intent signal: pointer crosses the top of the viewport.
document.addEventListener("mouseout", (event) => {
  if (event.relatedTarget !== null || event.clientY > 5 || state.exit || !$('playerSection').hidden) return;
  state.exit = true;
  render();
  $("toast").textContent = "Çıkış sinyali algılandı: karar güncellendi.";
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2400);
});
