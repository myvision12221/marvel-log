
/* =====================================
   MARVEL LOG
   完全版 script.js
===================================== */
// ================================
// SUPABASE 接続設定
// ================================

const SUPABASE_URL = "https://prlngdmkqzwaqbryxheo.supabase.co";

const SUPABASE_KEY = "sb_publishable_e7hYd_J_QF6Fwtu3XlSJiw_uVIUuJVs";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
/* 保存キー */
const STORAGE_KEY = "marvelWorksV2";
const LEGACY_STORAGE_KEY = "marvelWorks";

/* 初期作品 */
const initialWorks = [
  {
    id: 1,
    title: "Iron Man",
    year: 2008,
    type: "映画",
    series: "MCU",
    watched: true,
    favorite: true
  },
  {
    id: 2,
    title: "The Avengers",
    year: 2012,
    type: "映画",
    series: "MCU",
    watched: true,
    favorite: false
  },
  {
    id: 3,
    title: "WandaVision",
    year: 2021,
    type: "ドラマ",
    series: "MCU",
    watched: false,
    favorite: false
  },
  {
    id: 4,
    title: "What If...?",
    year: 2021,
    type: "アニメ",
    series: "アニメ・その他",
    watched: false,
    favorite: false
  }
];


/* =====================================
   データ読み込み
===================================== */

function loadWorks() {
  try {
    const saved =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);

    if (!saved) {
      return [...initialWorks];
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [...initialWorks];
    }

    return parsed
      .filter(work => work && typeof work.title === "string")
      .map((work, index) => ({
        ...work,

        id: work.id ?? Date.now() + index,

        year: Number(work.year) || "",

        type: ["映画", "ドラマ", "アニメ", "短編"].includes(work.type)
          ? work.type
          : "映画",

        series: work.series || "その他の実写作品",

        watched:
          work.watched === true ||
          work.watched === "true",

        favorite: Boolean(work.favorite),

        releaseOrder: work.releaseOrder ?? "",
        releaseDate: work.releaseDate || "",
        timelineOrder: work.timelineOrder ?? "",

        phase: work.phase || "",
        director: work.director || "",
        cast: work.cast || "",
        description: work.description || "",
        watchedDate: work.watchedDate || "",
        review: work.review || "",
        posterUrl: work.posterUrl || "",
        trailerUrl: work.trailerUrl || ""
      }));

  } catch (error) {
    console.error("作品データの読み込みに失敗しました:", error);
    return [...initialWorks];
  }
}


/* =====================================
   基本設定
===================================== */

let works = loadWorks();
let mcuCatalog = [];

function mergeMcuCatalog(existingWorks) {
  const merged = [...existingWorks];
  const keyOf = title => String(title || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[：:]/g, "")
    .replace(/season\s*(\d+)/g, "s$1")
    .replace(/\s+/g, " ")
    .trim();

  const byTitle = new Map(merged.map(work => [keyOf(work.title), work]));

  // 旧初期データの表記ゆれを同じ作品として扱う
  const legacyWhatIf = merged.find(work =>
    keyOf(work.title) === keyOf("What If...?") ||
    keyOf(work.title) === keyOf("What If…?")
  );
  if (legacyWhatIf) {
    byTitle.set(keyOf("What If…? S1"), legacyWhatIf);
  }

  for (const seed of mcuCatalog) {
    const key = keyOf(seed.title);
    const existing = byTitle.get(key);
    if (existing) {
      if (!existing.year) existing.year = seed.year;
      // Keep newly added official trailer links in sync with saved browser records.
      if (seed.trailerUrl && !existing.trailerUrl) existing.trailerUrl = seed.trailerUrl;
      existing.releaseOrder = seed.releaseOrder;
      existing.releaseDate = seed.releaseDate;
      existing.timelineOrder = seed.timelineOrder;
      existing.phase = seed.phase;
      existing.series = "MCU";
      if (!existing.type || existing.type === "映画") existing.type = seed.type;
      continue;
    }
    const added = { ...seed };
    merged.push(added);
    byTitle.set(key, added);
  }
  return merged;
}

async function loadMcuCatalog() {
  try {
    const response = await fetch("./mcu-works.json", { cache: "no-store" });
    if (!response.ok) throw new Error("MCU catalog could not be loaded");
    const catalog = await response.json();
    if (!Array.isArray(catalog)) throw new Error("Invalid MCU catalog");
    mcuCatalog = catalog;
    works = mergeMcuCatalog(works);
    saveWorks();
    displayWorks();
    updateStatistics();
  } catch (error) {
    console.error("MCU作品一覧の読み込みに失敗しました:", error);
  }
}

let editingId = null;

let currentUser = null;

const $ = id => document.getElementById(id);

const workList = $("work-list");
const workForm = $("work-form");
const detailModal = $("detail-modal");
const detailInfo = $("detail-info");


/* =====================================
   データ保存
===================================== */

function saveWorks() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(works)
    );
  } catch (error) {
    console.error("作品データの保存に失敗しました:", error);

    alert(
      "データを保存できませんでした。ブラウザの保存容量などを確認してください。"
    );
  }
}


/* =====================================
   統計更新
===================================== */

function updateStatistics() {
  const watchedCount = works.filter(
    work => work.watched
  ).length;

  const unwatchedCount = works.filter(
    work => !work.watched
  ).length;

  const favoriteCount = works.filter(
    work => work.favorite
  ).length;

  if ($("watched-count")) {
    $("watched-count").textContent = watchedCount;
  }

  if ($("unwatched-count")) {
    $("unwatched-count").textContent = unwatchedCount;
  }

  if ($("favorite-count")) {
    $("favorite-count").textContent = favoriteCount;
  }

  const heroCount = $("hero-watched-count");
  if (heroCount) {
    heroCount.textContent = String(watchedCount).padStart(2, "0");
  }

  const heroTotal = $("hero-total-count");
  if (heroTotal) {
    heroTotal.textContent = String(works.length).padStart(2, "0");
  }
}


/* =====================================
   検索・絞り込み
===================================== */

function getFilteredWorks() {
  const keyword = (
    $("search-input")?.value || ""
  ).trim().toLowerCase();

  const type =
    $("type-filter")?.value || "all";

  const status =
    $("status-filter")?.value || "all";

  const favorite =
    $("favorite-filter")?.value || "all";

  const series =
    $("series-filter")?.value || "all";

  return works.filter(work => {

    const searchable = [
      work.title,
      work.year,
      work.series,
      work.director,
      work.cast,
      work.description
    ]
      .join(" ")
      .toLowerCase();

    if (
      keyword &&
      !searchable.includes(keyword)
    ) {
      return false;
    }

    if (
      type !== "all" &&
      work.type !== type
    ) {
      return false;
    }

    if (
      status === "watched" &&
      !work.watched
    ) {
      return false;
    }

    if (
      status === "unwatched" &&
      work.watched
    ) {
      return false;
    }

    if (
      favorite === "favorite" &&
      !work.favorite
    ) {
      return false;
    }

    if (
      favorite === "not-favorite" &&
      work.favorite
    ) {
      return false;
    }

    if (
      series !== "all" &&
      work.series !== series
    ) {
      return false;
    }

    return true;
  });
}


/* =====================================
   ボタン作成
===================================== */

function makeButton(text, className, onClick) {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = text;
  button.className = className;

  button.addEventListener("click", onClick);

  return button;
}


/* =====================================
   作品一覧表示
===================================== */

const POSTER_CACHE_KEY = "marvelPosterCacheV1";
function getCachedPoster(title) {
  try { return JSON.parse(localStorage.getItem(POSTER_CACHE_KEY) || "{}")[title] || ""; }
  catch (error) { return ""; }
}
async function findWikipediaPoster(title) {
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(POSTER_CACHE_KEY) || "{}"); } catch (error) {}
  if (Object.prototype.hasOwnProperty.call(cache, title)) return cache[title];
  const aliases = {
    "Marvel Studios One Shot: Agent Carter": "Marvel One-Shot: Agent Carter",
    "I Am Groot S1": "I Am Groot (TV series)", "I Am Groot S2": "I Am Groot (TV series)",
    "What If…? S1": "What If...? (TV series)", "What If…? S2": "What If...? (TV series)", "What If…? S3": "What If...? (TV series)",
    "Daredevil S1": "Daredevil (TV series)", "Daredevil S2": "Daredevil (TV series)", "Daredevil S3": "Daredevil (TV series)",
    "Jessica Jones S1": "Jessica Jones (TV series)", "Jessica Jones S2": "Jessica Jones (TV series)", "Jessica Jones S3": "Jessica Jones (TV series)",
    "Luke Cage S1": "Luke Cage (TV series)", "Luke Cage S2": "Luke Cage (TV series)",
    "Iron Fist S1": "Iron Fist (TV series)", "Iron Fist S2": "Iron Fist (TV series)",
    "The Punisher S1": "The Punisher (TV series)", "The Punisher S2": "The Punisher (TV series)",
    "The Defenders": "The Defenders (miniseries)", "Marvel Zombies": "Marvel Zombies (TV series)",
    "Wonder Man": "Wonder Man (miniseries)", "VisionQuest": "VisionQuest (TV series)"
  };
  try {
    const response = await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(aliases[title] || title));
    if (!response.ok) throw new Error("thumbnail unavailable");
    const data = await response.json();
    const url = data.thumbnail && data.thumbnail.source ? data.thumbnail.source : "";
    cache[title] = url;
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(cache));
    return url;
  } catch (error) {
    cache[title] = "";
    try { localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(cache)); } catch (storageError) {}
    return "";
  }
}

function displayWorks() {
  if (!workList) return;

  workList.replaceChildren();

  const sortMode =
    $("sort-filter")?.value || "added";

  const sortedWorks = [...getFilteredWorks()];

  if (sortMode === "release") {
    sortedWorks.sort((a, b) =>
      (Number(a.releaseOrder) || Infinity) -
      (Number(b.releaseOrder) || Infinity)
    );
  }

  if (sortMode === "timeline") {
    sortedWorks.sort((a, b) =>
      (Number(a.timelineOrder) || Infinity) -
      (Number(b.timelineOrder) || Infinity)
    );
  }

  if (sortMode === "year") {
    sortedWorks.sort((a, b) =>
      (Number(a.year) || Infinity) -
      (Number(b.year) || Infinity)
    );
  }

  if (sortedWorks.length === 0) {
    const empty = document.createElement("p");

    empty.className = "empty-message";

    empty.textContent =
      "該当する作品がありません。検索条件を変更してみてね。";

    workList.appendChild(empty);

    return;
  }

  sortedWorks.forEach(work => {

    const card = document.createElement("article");

    card.className = "work-card";
    card.style.setProperty("--card-index", String(workList.children.length % 8));
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", work.title + "の詳細を見る");
    card.addEventListener("click", event => {
      if (event.target.closest("button, a, input, select, textarea")) return;
      openDetail(work.id);
    });
    card.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && event.target === card) {
        event.preventDefault();
        openDetail(work.id);
      }
    });


    /* ポスター */

    const poster = document.createElement("div");

    poster.className = "poster-placeholder";

    const img = document.createElement("img");
    img.alt = work.title + "のポスター";
    img.loading = "lazy";
    const fallback = document.createElement("span");
    fallback.textContent = work.title;
    img.onerror = () => poster.replaceChildren(fallback);
    if (work.posterUrl) {
      img.src = work.posterUrl;
      poster.appendChild(img);
    } else {
      const cached = getCachedPoster(work.title);
      if (cached) {
        img.src = cached;
        poster.appendChild(img);
      } else {
        poster.appendChild(fallback);
        findWikipediaPoster(work.title).then(url => {
          if (url && poster.isConnected && !work.posterUrl) {
            img.src = url;
            poster.replaceChildren(img);
          }
        });
      }
    }

        /* Netflix-style hover trailer preview (registered YouTube URLs only) */
    const previewVideoId = getYouTubeVideoId(work.trailerUrl || "");
    let previewFrame = null;
    if (previewVideoId) {
      card.addEventListener("pointerenter", event => {
        if (event.pointerType === "touch" || previewFrame) return;
        previewFrame = document.createElement("iframe");
        previewFrame.className = "poster-preview-frame";
        previewFrame.src =
          "https://www.youtube-nocookie.com/embed/" +
          encodeURIComponent(previewVideoId) +
          "?autoplay=1&mute=1&controls=0&loop=1&playlist=" +
          encodeURIComponent(previewVideoId) +
          "&playsinline=1&rel=0&modestbranding=1";
        previewFrame.title = work.title + " 予告編プレビュー";
        previewFrame.allow = "autoplay; encrypted-media; picture-in-picture";
        previewFrame.setAttribute("aria-hidden", "true");
        poster.appendChild(previewFrame);
        poster.classList.add("preview-active");
      });

      card.addEventListener("pointerleave", () => {
        if (previewFrame) {
          previewFrame.src = "about:blank";
          previewFrame.remove();
          previewFrame = null;
        }
        poster.classList.remove("preview-active");
      });
    }

    /* タイトル */

    const heading = document.createElement("h3");

    heading.textContent = work.title;


    /* 公開年・種類 */

    const info = document.createElement("p");

    info.className = "work-info";

    info.textContent =
      `${work.year || "公開年不明"} ・ ${work.type}${work.releaseDate ? " ・ " + work.releaseDate.replace(/-/g, "/") : ""}`;


    /* シリーズ */

    const series = document.createElement("span");

    series.className = "series-label";

    series.textContent =
      work.series || "シリーズ未設定";


    /* 公開順・時系列順 */

    const orderInfo = document.createElement("p");

    orderInfo.className = "order-info";

    const orderParts = [];

    if (
      work.releaseOrder !== "" &&
      work.releaseOrder != null
    ) {
      orderParts.push(
        `公開 ${work.releaseOrder}`
      );
    }

    if (
      work.timelineOrder !== "" &&
      work.timelineOrder != null
    ) {
      orderParts.push(
        `時系列 ${work.timelineOrder}`
      );
    }

    if (work.phase) {
      orderParts.push(work.phase);
    }

    orderInfo.textContent = orderParts.join(" / ");


    /* 視聴状況 */

    const status = document.createElement("p");

    status.className = "work-status";

    status.textContent = work.watched
      ? "✓ 視聴済み"
      : "未視聴";


    /* カード操作ボタン */
    const actions = document.createElement("div");
    actions.className = "work-buttons";
    actions.addEventListener("click", event => event.stopPropagation());

    const watchedButton = makeButton(
      work.watched ? "✓ 視聴済" : "未視聴",
      "watched-button",
      () => {
        work.watched = !work.watched;
        updateApp();
      }
    );
    watchedButton.textContent = work.watched ? "✓ 視聴済み" : "未視聴";
    watchedButton.setAttribute("aria-label", work.watched ? "未視聴に戻す" : "視聴済みにする");
    watchedButton.setAttribute("aria-pressed", String(Boolean(work.watched)));

    const favoriteButton = makeButton(
      work.favorite ? "★" : "☆",
      "favorite-button",
      () => {
        work.favorite = !work.favorite;
        updateApp();
      }
    );
    favoriteButton.setAttribute("aria-label", work.favorite ? "お気に入りを解除" : "お気に入りに追加");
    favoriteButton.setAttribute("aria-pressed", String(Boolean(work.favorite)));

    const editButton = makeButton(
      "編集",
      "edit-button",
      () => startEditing(work)
    );

    const deleteButton = makeButton(
      "削除",
      "delete-button",
      async () => {
        if (!confirm(`「${work.title}」を削除してもよいですか？`)) return;
        try {
          await deleteWorkFromCloud(work.id);
          works = works.filter(item => item.id !== work.id);
          updateApp();
          alert("作品を削除しました！");
        } catch (error) {
          alert("クラウドから削除できませんでした。作品はそのまま残しています。");
        }
      }
    );

    actions.append(watchedButton, favoriteButton, editButton, deleteButton);

    /* カードに追加 */
    card.append(
      poster,
      heading,
      info,
      series,
      orderInfo,
      status,
      actions
    );

    workList.appendChild(card);
  });
}


/* =====================================
   アプリ全体更新
===================================== */

function updateApp() {
  displayWorks();
  updateStatistics();
  saveWorks();

  if (currentUser) {
    saveWorksToCloud();
  }
}


/* =====================================
   フォームの入力値設定
===================================== */

function setInputValue(id, value) {
  const element = $(id);

  if (element) {
    element.value = value ?? "";
  }
}


/* =====================================
   フォーム初期化
===================================== */

function resetWorkForm() {
  workForm?.reset();

  editingId = null;

  if ($("form-title")) {
    $("form-title").textContent = "作品を追加";
  }

  if ($("submit-button")) {
    $("submit-button").textContent = "作品を追加";
  }

  if ($("cancel-edit-button")) {
    $("cancel-edit-button").hidden = true;
  }
}


/* =====================================
   作品編集
===================================== */

function startEditing(work) {
  editingId = work.id;

  setInputValue("title-input", work.title);

  setInputValue("year-input", work.year);
  setInputValue("release-date-input", work.releaseDate);

  setInputValue("new-type-input", work.type);

  setInputValue("series-input", work.series);

  setInputValue(
    "release-order-input",
    work.releaseOrder
  );

  setInputValue(
    "timeline-order-input",
    work.timelineOrder
  );

  setInputValue("phase-input", work.phase);

  setInputValue("director-input", work.director);

  setInputValue("cast-input", work.cast);

  setInputValue(
    "description-input",
    work.description
  );

  setInputValue(
    "watched-date-input",
    work.watchedDate
  );

  setInputValue("review-input", work.review);

  setInputValue("poster-input", work.posterUrl);
  setInputValue("trailer-input", work.trailerUrl);


  /* 視聴状況 */

  if ($("watched-input")) {
    $("watched-input").value =
      String(Boolean(work.watched));
  }


  /* 編集モード表示 */

  if ($("form-title")) {
    $("form-title").textContent = "作品を編集";
  }

  if ($("submit-button")) {
    $("submit-button").textContent = "変更を保存する";
  }

  if ($("cancel-edit-button")) {
    $("cancel-edit-button").hidden = false;
  }


  /* フォームまで移動 */

  workForm?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}


/* =====================================
   作品詳細表示
===================================== */

function getYouTubeVideoId(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    let id = "";
    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split("/")[2] || "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}


function appendDetailLine(parent, label, value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return;
  }

  const p = document.createElement("p");

  const strong = document.createElement("strong");

  strong.textContent = `${label}：`;

  p.append(
    strong,
    document.createTextNode(String(value))
  );

  parent.appendChild(p);
}


function openDetail(workId) {
  const work = works.find(
    item => item.id === workId
  );

  if (!work || !detailInfo || !detailModal) {
    return;
  }

  detailInfo.replaceChildren();


  /* CINEMATIC DETAIL HERO */

  const detailHero = document.createElement("div");
  detailHero.className = "detail-hero";

  const detailPoster = document.createElement("div");
  detailPoster.className = "detail-poster";

  const detailImage = document.createElement("img");
  detailImage.alt = work.title + "のポスター";
  detailImage.loading = "eager";
  const posterSource = work.posterUrl || getCachedPoster(work.title);
  if (posterSource) {
    detailImage.src = posterSource;
    detailPoster.appendChild(detailImage);
  } else {
    const posterFallback = document.createElement("span");
    posterFallback.textContent = "MARVEL / " + (work.year || "ARCHIVE");
    detailPoster.appendChild(posterFallback);
    findWikipediaPoster(work.title).then(url => {
      if (url && detailPoster.isConnected) {
        detailImage.src = url;
        detailPoster.replaceChildren(detailImage);
      }
    });
  }

  const detailHeadingWrap = document.createElement("div");
  detailHeadingWrap.className = "detail-heading-wrap";
  const detailEyebrow = document.createElement("p");
  detailEyebrow.className = "detail-eyebrow";
  detailEyebrow.textContent = (work.series || "MARVEL") + " / " + (work.type || "TITLE");
  const heading = document.createElement("h2");
  heading.id = "detail-dialog-title";
  heading.textContent = work.title;
  detailHeadingWrap.append(detailEyebrow, heading);
  detailHero.append(detailPoster, detailHeadingWrap);
  detailInfo.appendChild(detailHero);

  /* TRAILER PLAYER — embed only a user-registered YouTube URL */
  const trailerSection = document.createElement("section");
  trailerSection.className = "detail-trailer";
  const trailerTitle = document.createElement("h3");
  trailerTitle.textContent = "OFFICIAL TRAILER";
  trailerSection.appendChild(trailerTitle);

  const trailerFrame = document.createElement("div");
  trailerFrame.className = "trailer-frame";
  const videoId = getYouTubeVideoId(work.trailerUrl || "");
  if (videoId) {
    const iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?rel=0&modestbranding=1";
    iframe.title = work.title + " 予告編";
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    trailerFrame.appendChild(iframe);
  } else {
    const empty = document.createElement("p");
    empty.textContent = "予告編はまだ登録されていません。公式YouTube動画のURLを作品編集から追加できます。";
    trailerFrame.appendChild(empty);
  }
  trailerSection.appendChild(trailerFrame);
  detailInfo.appendChild(trailerSection);


  /* 基本情報 */

  appendDetailLine(
    detailInfo,
    "公開年",
    work.year
  );

  appendDetailLine(detailInfo, "公開日", work.releaseDate ? work.releaseDate.replace(/-/g, "/") : "");

  appendDetailLine(
    detailInfo,
    "種類",
    work.type
  );

  appendDetailLine(
    detailInfo,
    "シリーズ",
    work.series
  );

  appendDetailLine(
    detailInfo,
    "公開順",
    work.releaseOrder
  );

  appendDetailLine(
    detailInfo,
    "時系列順",
    work.timelineOrder
  );

  appendDetailLine(
    detailInfo,
    "フェーズ",
    work.phase
  );

  appendDetailLine(
    detailInfo,
    "監督",
    work.director
  );

  appendDetailLine(
    detailInfo,
    "出演者",
    work.cast
  );

  appendDetailLine(
    detailInfo,
    "視聴状況",
    work.watched ? "視聴済み" : "未視聴"
  );

  appendDetailLine(
    detailInfo,
    "視聴日",
    work.watchedDate
  );


  /* あらすじ */

  if (work.description) {
    const h = document.createElement("h3");

    h.textContent = "作品紹介";

    const p = document.createElement("p");

    p.className = "detail-description";
    p.textContent = (work.releaseDate ? "公開日：" + work.releaseDate.replace(/-/g, "/") + "\n\n" : "") + work.description;

    detailInfo.append(h, p);
  }


  /* 感想 */

  if (work.review) {
    const h = document.createElement("h3");

    h.textContent = "感想・メモ";

    const p = document.createElement("p");

    p.className = "detail-review";
    p.textContent = work.review;

    detailInfo.append(h, p);
  }


  /* DETAIL ACTIONS — card actions live here instead of on poster cards */
  const detailActions = document.createElement("div");
  detailActions.className = "detail-actions";

  const detailActionsTitle = document.createElement("h3");
  detailActionsTitle.textContent = "MY COLLECTION";
  detailActions.appendChild(detailActionsTitle);

  const detailWatchedButton = makeButton(
    work.watched ? "✓ 視聴済み · 未視聴に戻す" : "視聴済みにする",
    "detail-action-button watched-button",
    () => {
      work.watched = !work.watched;
      updateApp();
      openDetail(work.id);
    }
  );

  const detailFavoriteButton = makeButton(
    work.favorite ? "★ お気に入り解除" : "☆ お気に入りに追加",
    "detail-action-button favorite-button",
    () => {
      work.favorite = !work.favorite;
      updateApp();
      openDetail(work.id);
    }
  );

  const detailEditButton = makeButton(
    "作品情報を編集",
    "detail-action-button edit-button",
    () => {
      closeDetail();
      startEditing(work);
      document.querySelector(".add-work-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  );

  const detailDeleteButton = makeButton(
    "この作品を削除",
    "detail-action-button delete-button",
    async () => {
      if (!confirm(`「${work.title}」を削除してもよいですか？`)) return;
      try {
        await deleteWorkFromCloud(work.id);
        works = works.filter(item => item.id !== work.id);
        closeDetail();
        updateApp();
        alert("作品を削除しました！");
      } catch (error) {
        alert("クラウドから削除できませんでした。作品はそのまま残しています。");
      }
    }
  );

  detailActions.append(detailWatchedButton, detailFavoriteButton, detailEditButton, detailDeleteButton);
  detailInfo.appendChild(detailActions);


  /* モーダル表示：シネマティックなポップ演出 */

  detailModal.classList.remove("is-opening");
  void detailModal.offsetWidth;
  detailModal.classList.add("is-opening");
  detailModal.classList.add("active");
  detailModal.setAttribute("aria-hidden", "false");
}


/* =====================================
   作品詳細を閉じる
===================================== */

function closeDetail() {
  if (!detailModal) return;

  detailModal.classList.remove("active");

  detailModal.setAttribute("aria-hidden", "true");
}


/* =====================================
   作品追加・編集の保存
===================================== */

workForm?.addEventListener("submit", event => {

  event.preventDefault();


  /* 入力値取得 */

  const title =
    $("title-input")?.value.trim() || "";

  const yearValue =
    $("year-input")?.value;

  const year = yearValue
    ? Number(yearValue)
    : "";


  /* 入力チェック */

  if (!title) {
    alert("作品名を入力してください。");
    return;
  }

  if (
    !yearValue ||
    !Number.isFinite(year) ||
    year < 1900 ||
    year > 2100
  ) {
    alert("公開年を正しく入力してください。");
    return;
  }


  /* 作品データ */

  const data = {

    title,

    year,

    releaseDate: $("release-date-input")?.value || "",

    type:
      $("new-type-input")?.value || "映画",

    series:
      $("series-input")?.value || "その他の実写作品",

    releaseOrder:
      $("release-order-input")?.value || "",

    timelineOrder:
      $("timeline-order-input")?.value || "",

    phase:
      $("phase-input")?.value.trim() || "",

    director:
      $("director-input")?.value.trim() || "",

    cast:
      $("cast-input")?.value.trim() || "",

    description:
      $("description-input")?.value.trim() || "",

    watchedDate:
      $("watched-date-input")?.value || "",

    review:
      $("review-input")?.value.trim() || "",

    watched:
      $("watched-input")?.value === "true",

    posterUrl:
      $("poster-input")?.value.trim() || "",

    trailerUrl:
      $("trailer-input")?.value.trim() || ""
  };


  /* 編集モード */

  if (editingId !== null) {

    const target = works.find(
      work => work.id === editingId
    );

    if (!target) {
      alert("編集する作品が見つかりませんでした。");
      return;
    }

    Object.assign(target, data);

  } else {

    /* 新規追加 */

    works.push({

      id: Date.now(),

      ...data,

      favorite: false

    });
  }


  /* 保存 */

  resetWorkForm();

  updateApp();

  alert("作品情報を保存しました！");
});


/* =====================================
   編集キャンセル
===================================== */

$("cancel-edit-button")?.addEventListener(
  "click",
  () => {

    const shouldCancel = confirm(
      "編集内容を破棄してもよいですか？"
    );

    if (shouldCancel) {
      resetWorkForm();
    }

  }
);


/* =====================================
   MY RECORD クイックフィルター
===================================== */

function applyQuickFilter(filter) {
  const statusFilter = $("status-filter");
  const favoriteFilter = $("favorite-filter");

  if (statusFilter) statusFilter.value = "all";
  if (favoriteFilter) favoriteFilter.value = "all";

  if (filter === "watched" || filter === "unwatched") {
    if (statusFilter) statusFilter.value = filter;
  } else if (filter === "favorite") {
    if (favoriteFilter) favoriteFilter.value = "favorite";
  }

  ["search-input", "type-filter", "series-filter"].forEach(id => {
    const field = $(id);
    if (field) field.value = id === "search-input" ? "" : "all";
  });

  displayWorks();
  document.querySelector(".works")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

document.querySelectorAll(".stat-card[data-quick-filter]").forEach(card => {
  const activate = () => applyQuickFilter(card.dataset.quickFilter);
  card.addEventListener("click", activate);
  card.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate();
    }
  });
});


/* =====================================
   検索・絞り込みイベント
===================================== */

[
  "search-input",
  "type-filter",
  "status-filter",
  "favorite-filter",
  "series-filter",
  "sort-filter"

].forEach(id => {

  $(id)?.addEventListener(
    "input",
    displayWorks
  );

  $(id)?.addEventListener(
    "change",
    displayWorks
  );

});


/* =====================================
   詳細画面イベント
===================================== */

$("close-detail-button")?.addEventListener(
  "click",
  closeDetail
);


detailModal?.addEventListener(
  "click",
  event => {

    if (event.target === detailModal) {
      closeDetail();
    }

  }
);


document.addEventListener(
  "keydown",
  event => {

    if (event.key === "Escape") {
      closeDetail();
    }

  }
);


/* =====================================
   アプリ表示制御
===================================== */

function setAppVisibility(isLoggedIn) {
  const authSection = $("auth-section");
  const userSection = $("user-section");

  if (authSection) {
    authSection.hidden = isLoggedIn;
  }

  if (userSection) {
    userSection.hidden = !isLoggedIn;
  }

  const appSections = [
    document.querySelector(".welcome"),
    document.querySelector(".statistics"),
    document.querySelector(".works"),
    document.querySelector(".add-work-form")
  ];

  appSections.forEach(section => {
    if (section) {
      section.hidden = !isLoggedIn;
    }
  });
}

/* =====================================
   アプリ起動
===================================== */

setAppVisibility(false);
updateApp();
/* =====================================
   ログイン・新規登録・ログアウト
===================================== */


function showAuthMessage(message, isError = false) {
  const messageElement = $("auth-message");

  if (!messageElement) return;

  messageElement.textContent = message;
  messageElement.style.color = isError ? "#ff6b6b" : "#ffffff";
}

/* 新規アカウント登録 */

$("signup-button")?.addEventListener("click", async () => {
  const email = $("auth-email")?.value.trim();
  const password = $("auth-password")?.value;

  if (!email || !password) {
    showAuthMessage("メールアドレスとパスワードを入力してください。", true);
    return;
  }

  if (password.length < 6) {
    showAuthMessage("パスワードは6文字以上にしてください。", true);
    return;
  }

  showAuthMessage("アカウントを登録しています...");

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password
  });

  if (error) {
    showAuthMessage(error.message, true);
    return;
  }

  if (data.session) {
    showAuthMessage("登録できました！");
  } else {
    showAuthMessage("確認メールを送信しました。メール内のリンクから登録を完了してください。");
  }
});

/* ログイン */

$("login-button")?.addEventListener("click", async () => {
  const email = $("auth-email")?.value.trim();
  const password = $("auth-password")?.value;

  if (!email || !password) {
    showAuthMessage("メールアドレスとパスワードを入力してください。", true);
    return;
  }

  showAuthMessage("ログインしています...");

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showAuthMessage("ログインできませんでした。メールアドレスとパスワードを確認してください。", true);
    console.error(error);
    return;
  }

  currentUser = data.user;
  showAuthMessage("ログインしました！");
});

/* ログアウト */

$("logout-button")?.addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("ログアウトに失敗しました。");
    console.error(error);
    return;
  }

  currentUser = null;
  works = loadWorks();
  setAppVisibility(false);
  updateApp();
});

/* =====================================
   ログイン状態の確認・自動同期
===================================== */

async function checkLoginStatus() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("ログイン状態の確認に失敗しました:", error);
    return;
  }

  currentUser = data.session?.user ?? null;

  if (currentUser) {
    $("user-email").textContent = currentUser.email || "";
    setAppVisibility(true);

    await loadWorksFromCloud();
  } else {
    setAppVisibility(false);
  }
}

(async () => {
  await loadMcuCatalog();
  await checkLoginStatus();
})();

/* ログイン状態の変化を監視 */

supabaseClient.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user ?? null;

  if (currentUser) {
    $("user-email").textContent = currentUser.email || "";
    setAppVisibility(true);

    if (event === "SIGNED_IN") {
      setTimeout(() => {
        loadWorksFromCloud();
      }, 0);
    }
  } else {
    setAppVisibility(false);
  }
});
/* =====================================
   Supabase データ変換
===================================== */

// JavaScript → Supabase
function toDbWork(work) {
  return {
    id: String(work.id),
    user_id: currentUser.id,

    title: work.title,
    year: Number(work.year) || null,
    type: work.type || null,
    series: work.series || null,

    watched: Boolean(work.watched),
    favorite: Boolean(work.favorite),

    release_order: Number(work.releaseOrder) || null,
    timeline_order: Number(work.timelineOrder) || null,

    phase: work.phase || null,
    director: work.director || null,
    cast: work.cast || null,
    description: work.description || null,

    watched_date: work.watchedDate || null,
    review: work.review || null,
    poster: work.posterUrl || null,
    trailer_url: work.trailerUrl || null
  };
}

// Supabase → JavaScript
function fromDbWork(work) {
  return {
    id: String(work.id),

    title: work.title,
    year: work.year || "",
    type: work.type || "映画",
    series: work.series || "その他の実写作品",

    watched: Boolean(work.watched),
    favorite: Boolean(work.favorite),

    releaseOrder: work.release_order ?? "",
    timelineOrder: work.timeline_order ?? "",

    phase: work.phase || "",
    director: work.director || "",
    cast: work.cast || "",
    description: work.description || "",

    watchedDate: work.watched_date || "",
    review: work.review || "",
    posterUrl: work.poster || "",
    trailerUrl: work.trailer_url || ""
  };
}
/* =====================================
   Supabase 作品データ読み込み・初回移行
===================================== */

async function loadWorksFromCloud() {
  if (!currentUser) return;

  const migrationKey = `marvelCloudInitialized_${currentUser.id}`;

  try {
    // Supabaseから作品を取得
    const { data, error } = await supabaseClient
      .from("marvel_works")
      .select("*")
      .eq("user_id", currentUser.id);

    if (error) {
      throw error;
    }

    // クラウドに作品がある場合はクラウドの記録を優先し、未登録カタログだけ追加
    if (data.length > 0) {
      works = mergeMcuCatalog(data.map(fromDbWork));
    } else {
      // 初回ログイン時は、従来のローカル作品をクラウドへ移行してからカタログを統合
      const alreadyMigrated =
        localStorage.getItem(migrationKey) === "true";
      works = alreadyMigrated
        ? mergeMcuCatalog([])
        : mergeMcuCatalog(works);
    }

    if (works.length > 0) {
      const uploadData = works.map(toDbWork);
      const { error: uploadError } = await supabaseClient
        .from("marvel_works")
        .upsert(uploadData, { onConflict: "user_id,id" });
      if (uploadError) throw uploadError;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(works));
    localStorage.setItem(migrationKey, "true");
    updateApp();

    console.log("既存記録を保持し、MCUカタログを統合しました。");

  } catch (error) {
    console.error("クラウドからの読み込みに失敗しました:", error);

    alert(
      "作品データを読み込めませんでした。通信環境やSupabaseの設定を確認してください。"
    );
  }
}
/* =====================================
   Supabase 作品データ保存
===================================== */

async function saveWorksToCloud() {
  if (!currentUser) return;

  try {
    if (works.length === 0) return;

    const uploadData = works.map(toDbWork);

    const { error } = await supabaseClient
      .from("marvel_works")
      .upsert(uploadData, {
        onConflict: "user_id,id"
      });

    if (error) {
      throw error;
    }

    console.log("作品データをクラウドに保存しました。");

  } catch (error) {
    console.error("クラウド保存に失敗しました:", error);

    alert("クラウドへの保存に失敗しました。通信環境を確認してください。");
  }
}
/* =====================================
   Supabase 作品削除
===================================== */

async function deleteWorkFromCloud(workId) {
  if (!currentUser) return;

  const { error } = await supabaseClient
    .from("marvel_works")
    .delete()
    .eq("user_id", currentUser.id)
    .eq("id", String(workId));

  if (error) {
    console.error("クラウド削除に失敗しました:", error);

    throw error;
  }

  console.log("クラウドから作品を削除しました。");
}