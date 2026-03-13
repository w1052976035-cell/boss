const form = document.querySelector("#qa-form");
const questionInput = document.querySelector("#question");
const messages = document.querySelector("#chat-messages");
const statusBox = document.querySelector("#status") || document.querySelector("#assistant-status-hint");
const refBox = document.querySelector("#references");
const viewer = document.querySelector("#assistant-viewer");
const viewerBackdrop = document.querySelector("#assistant-viewer-backdrop");
const viewerClose = document.querySelector("#assistant-viewer-close");
const viewerTitle = document.querySelector("#assistant-viewer-title");
const viewerBody = document.querySelector("#assistant-viewer-body");
const viewerMedia = document.querySelector("#assistant-viewer-media");

function getSiteContent() {
  return window.__SITE_CONTENT__ || window.__SITE_CONTENT_CACHE__ || {};
}

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[，。！？、,.!?\-_/：:【】（）()\[\]]/g, "")
    .replace(/根号三/g, "√3");
}

function buildApiCandidates(path) {
  const bases = [];
  if (window.location.protocol !== "file:" && window.location.origin && window.location.origin !== "null") {
    bases.push(window.location.origin);
  }
  bases.push("http://127.0.0.1:3000", "http://localhost:3000");
  return [...new Set(bases)].map((base) => `${base}${path}`);
}

async function fetchWithFallback(path, options = {}) {
  let lastError = null;
  for (const url of buildApiCandidates(path)) {
    try {
      return await fetch(url, options);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("无法连接问答服务");
}

function scrollMessagesToBottom() {
  messages.scrollTop = messages.scrollHeight;
}

function createActionButton(action) {
  const button = document.createElement("button");
  button.className = "assistant-action-card";
  button.type = "button";
  button.dataset.actionType = action.type || "";
  button.dataset.actionId = action.id || "";

  const title = document.createElement("strong");
  title.textContent = action.label;
  const description = document.createElement("span");
  description.textContent = action.description || "";

  button.appendChild(title);
  if (action.description) button.appendChild(description);
  return button;
}

function createGalleryThumb(item, index) {
  const button = document.createElement("button");
  button.className = "assistant-gallery-thumb";
  button.type = "button";
  button.dataset.galleryIndex = String(index);
  button.innerHTML = `<img src="${item.src}" alt="${item.alt || item.title || "成果图片"}" />`;
  return button;
}

function appendMessage(role, text, options = {}) {
  const item = document.createElement("article");
  item.className = `message message-${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  if (role === "assistant") {
    avatar.classList.add("message-avatar-image");
    avatar.innerHTML = '<img src="assets/assistant-avatar.png" alt="头像" />';
  } else {
    avatar.textContent = "你";
  }

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";

  const body = document.createElement("p");
  body.textContent = text;
  bubble.appendChild(body);

  if (options.kind === "gallery") {
    const gallery = document.createElement("div");
    gallery.className = "assistant-gallery-grid";
    options.images.forEach((image, index) => gallery.appendChild(createGalleryThumb(image, index)));
    bubble.appendChild(gallery);
  }

  if (options.kind === "video") {
    const preview = document.createElement("button");
    preview.className = "assistant-video-card";
    preview.type = "button";
    preview.dataset.actionType = "open-video";
    preview.dataset.actionId = "showcase-video";
    preview.innerHTML = `
      <img src="${options.poster}" alt="${options.title || "演示视频"}" />
      <span class="assistant-video-card-shade"></span>
      <span class="assistant-video-card-play"></span>
      <span class="assistant-video-card-copy">
        <strong>${options.title || "演示视频"}</strong>
        <span>${options.summary || "点击打开查看"}</span>
      </span>
    `;
    bubble.appendChild(preview);
  }

  if (Array.isArray(options.actions) && options.actions.length) {
    const actions = document.createElement("div");
    actions.className = "assistant-action-row";
    options.actions.forEach((action) => actions.appendChild(createActionButton(action)));
    bubble.appendChild(actions);
  }

  if (options.pending) {
    item.dataset.pending = "true";
  }

  item.appendChild(avatar);
  item.appendChild(bubble);
  messages.appendChild(item);
  scrollMessagesToBottom();
  return item;
}

function updatePendingMessage(node, payload) {
  const body = node.querySelector(".message-bubble p");
  if (body) body.textContent = payload.answer;

  node.querySelectorAll(".assistant-action-row, .assistant-gallery-grid, .assistant-video-card").forEach((element) => element.remove());

  if (payload.kind === "gallery") {
    const gallery = document.createElement("div");
    gallery.className = "assistant-gallery-grid";
    payload.images.forEach((image, index) => gallery.appendChild(createGalleryThumb(image, index)));
    node.querySelector(".message-bubble")?.appendChild(gallery);
  }

  if (payload.kind === "video") {
    const preview = document.createElement("button");
    preview.className = "assistant-video-card";
    preview.type = "button";
    preview.dataset.actionType = "open-video";
    preview.dataset.actionId = "showcase-video";
    preview.innerHTML = `
      <img src="${payload.poster}" alt="${payload.title || "演示视频"}" />
      <span class="assistant-video-card-shade"></span>
      <span class="assistant-video-card-play"></span>
      <span class="assistant-video-card-copy">
        <strong>${payload.title || "演示视频"}</strong>
        <span>${payload.summary || "点击打开查看"}</span>
      </span>
    `;
    node.querySelector(".message-bubble")?.appendChild(preview);
  }

  if (Array.isArray(payload.actions) && payload.actions.length) {
    const actions = document.createElement("div");
    actions.className = "assistant-action-row";
    payload.actions.forEach((action) => actions.appendChild(createActionButton(action)));
    node.querySelector(".message-bubble")?.appendChild(actions);
  }

  delete node.dataset.pending;
  scrollMessagesToBottom();
}

async function parseResponse(response) {
  const text = await response.text();
  try {
    return { ok: response.ok, data: JSON.parse(text) };
  } catch {
    return { ok: response.ok, data: { error: text || `请求失败，状态码 ${response.status}` } };
  }
}

function getLearningCards() {
  return Array.isArray(getSiteContent().learning?.cards) ? getSiteContent().learning.cards : [];
}

function getShowcase() {
  return getSiteContent().learning?.showcase || {};
}

function buildLearningActions(cards) {
  return cards.map((card, index) => ({
    type: "learning-detail",
    id: String(index),
    label: card.title,
    description: card.kicker || "点击查看详情"
  }));
}

function buildShowcaseActions() {
  const showcase = getShowcase();
  return [
    {
      type: "showcase-gallery",
      id: "gallery",
      label: showcase.gallery?.title || "作品图片集",
      description: showcase.gallery?.summary || "点击查看成果图片"
    },
    {
      type: "showcase-video",
      id: "video",
      label: showcase.video?.title || "演示视频",
      description: showcase.video?.summary || "点击查看成果视频"
    }
  ];
}

function answerLearningSummary(cards) {
  return {
    answer: "我把当前阶段的学习成果整理成了 5 条主线。你可以先点下面任意一项，我再展开讲这一条具体意味着什么。",
    references: cards.map((card) => card.title),
    actions: buildLearningActions(cards)
  };
}

function answerSpecificCard(card) {
  return {
    answer: `${card.title}：${card.body}`,
    references: [card.title]
  };
}

function answerShowcase(showcase) {
  const galleryTitle = showcase.gallery?.title || "作品图片集";
  const videoTitle = showcase.video?.title || "演示视频";
  return {
    answer: `成果展示这部分我分成了两个入口：一个是“${galleryTitle}”，一个是“${videoTitle}”。你可以直接在下面选择要查看的内容。`,
    references: [galleryTitle, videoTitle],
    actions: buildShowcaseActions()
  };
}

function answerPageStructure(content) {
  const cards = content.learning?.cards || [];
  const sections = [
    "首页负责个人名片和整体视觉入口",
    "学习成果页左侧是阶段学习成果，右侧是成果展示",
    "AI 问答页会基于站内内容给出回答"
  ];
  if (cards.length) sections.push(`当前学习成果已经整理成 ${cards.length} 条主线，便于继续追问`);
  return {
    answer: sections.join("。") + "。",
    references: ["个人名片", "学习成果", "成果展示", "AI 问答"]
  };
}

function getLocalAnswer(question) {
  const content = getSiteContent();
  const cards = getLearningCards();
  const showcase = getShowcase();
  const q = normalizeText(question);

  const aliasMap = new Map([
    ["教学卡片1", "基础环境已打通"],
    ["教学卡片2", "学习目标已明确"],
    ["教学卡片3", "已进入真实工具阶段"],
    ["卡片1", "基础环境已打通"],
    ["卡片2", "学习目标已明确"],
    ["卡片3", "已进入真实工具阶段"],
    ["卡片4", "执行力开始形成优势"],
    ["卡片5", "学习路径开始成型"]
  ]);

  const matchedAlias = [...aliasMap.entries()].find(([alias]) => q.includes(normalizeText(alias)));
  if (matchedAlias) {
    const card = cards.find((item) => item.title === matchedAlias[1]);
    if (card) return answerSpecificCard(card);
  }

  if (q.includes("成果展示") || q.includes("作品图片") || q.includes("演示视频") || q.includes("图片展示") || q.includes("视频展示")) {
    return answerShowcase(showcase);
  }

  if (q.includes("学习成果") || q.includes("学到了什么") || q.includes("你学会了什么") || q.includes("有哪些收获")) {
    return answerLearningSummary(cards);
  }

  const specificCard = cards.find((card) => {
    const title = normalizeText(card.title);
    const kicker = normalizeText(card.kicker);
    return (title && q.includes(title)) || (kicker && q.includes(kicker));
  });
  if (specificCard) return answerSpecificCard(specificCard);

  if (q.includes("这个网站") || q.includes("页面") || q.includes("怎么实现") || q.includes("怎么做的")) {
    return answerPageStructure(content);
  }

  return {
    answer: "我现在会优先根据站内已经整理好的内容回答。你可以先问学习成果的某一项，也可以直接查看成果图片和演示视频。",
    references: ["学习成果", "成果展示"],
    actions: [
      { type: "learning-summary", id: "learning", label: "学习成果", description: "查看 5 条阶段成果" },
      { type: "showcase-gallery", id: "gallery", label: "成果展示", description: "查看图片和视频入口" }
    ]
  };
}

async function askRemote(question) {
  const response = await fetchWithFallback("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ question })
  });

  const result = await parseResponse(response);
  if (!result.ok) throw new Error(result.data.error || "请求失败");
  return result.data;
}

function openViewer(config) {
  if (!viewer || !viewerMedia) return;
  viewerTitle.textContent = config.title || "";
  viewerBody.textContent = config.body || "";
  viewerMedia.innerHTML = "";

  if (config.type === "image") {
    const image = document.createElement("img");
    image.src = config.src;
    image.alt = config.alt || config.title || "成果图片";
    viewerMedia.appendChild(image);
  } else if (config.type === "video") {
    const video = document.createElement("video");
    video.src = config.src;
    video.poster = config.poster || "";
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    viewerMedia.appendChild(video);
  }

  viewer.hidden = false;
  document.body.classList.add("assistant-viewer-open");
}

function closeViewer() {
  if (!viewer) return;
  viewer.hidden = true;
  document.body.classList.remove("assistant-viewer-open");
  viewerMedia.innerHTML = "";
}

function appendLearningDetail(index) {
  const cards = getLearningCards();
  const card = cards[Number(index)];
  if (!card) return;
  appendMessage("assistant", `${card.title}：${card.body}`);
  if (refBox) refBox.textContent = `相关内容：${card.title}`;
}

function appendGalleryMessage() {
  const showcase = getShowcase();
  const images = showcase.gallery?.images || [];
  appendMessage("assistant", "这里是当前成果展示里的图片集。你可以直接点任意一张，在对话里继续放大查看。", {
    kind: "gallery",
    images
  });
  if (refBox) refBox.textContent = `相关内容：${showcase.gallery?.title || "作品图片集"}`;
}

function appendVideoMessage() {
  const showcase = getShowcase();
  appendMessage("assistant", "这里是当前成果展示里的演示视频。你可以直接点下面的预览卡，在当前对话里打开查看。", {
    kind: "video",
    title: showcase.video?.title || "演示视频",
    summary: showcase.video?.summary || "点击打开查看",
    poster: showcase.video?.poster || "",
    src: showcase.video?.src || ""
  });
  if (refBox) refBox.textContent = `相关内容：${showcase.video?.title || "演示视频"}`;
}

function handleAction(event) {
  const action = event.target.closest("[data-action-type], .assistant-gallery-thumb");
  if (!action) return;

  if (action.classList.contains("assistant-gallery-thumb")) {
    const images = getShowcase().gallery?.images || [];
    const item = images[Number(action.dataset.galleryIndex)];
    if (!item) return;
    openViewer({ type: "image", src: item.src, alt: item.alt, title: item.title, body: item.body });
    return;
  }

  const type = action.dataset.actionType;
  const id = action.dataset.actionId;
  if (type === "learning-summary") {
    appendMessage("assistant", "下面这 5 条就是我当前整理出来的学习成果，你可以继续点开其中任意一项。", {
      actions: buildLearningActions(getLearningCards())
    });
    if (refBox) refBox.textContent = `相关内容：${getLearningCards().map((card) => card.title).join(" / ")}`;
    return;
  }
  if (type === "learning-detail") {
    appendLearningDetail(id);
    return;
  }
  if (type === "showcase-gallery") {
    appendGalleryMessage();
    return;
  }
  if (type === "showcase-video" || type === "open-video") {
    const video = getShowcase().video || {};
    openViewer({
      type: "video",
      src: video.src,
      poster: video.poster,
      title: video.title || "演示视频",
      body: video.summary || "过程展示"
    });
  }
}

async function askQuestion() {
  const question = questionInput.value.trim();
  if (!question) {
    if (statusBox) statusBox.textContent = "先输入一个问题。";
    return;
  }

  appendMessage("user", question);
  questionInput.value = "";
  questionInput.style.height = "auto";
  if (statusBox) statusBox.textContent = "正在整理站内内容并生成回答...";
  if (refBox) refBox.textContent = "";

  const pendingMessage = appendMessage("assistant", "正在思考，请稍等...", { pending: true });
  const localPayload = getLocalAnswer(question);
  const shouldTryRemote = /怎么实现|怎么做|api|接口|rag|请求|后端|前端/.test(question);

  if (!shouldTryRemote) {
    updatePendingMessage(pendingMessage, localPayload);
    if (statusBox) statusBox.textContent = "当前使用站内内容本地回答。";
    if (refBox) refBox.textContent = localPayload.references?.length ? `相关内容：${localPayload.references.join(" / ")}` : "相关内容：无";
    return;
  }

  try {
    const remotePayload = await askRemote(question);
    const mergedPayload = {
      answer: remotePayload.answer || localPayload.answer,
      references: Array.isArray(remotePayload.references) && remotePayload.references.length ? remotePayload.references : localPayload.references,
      actions: localPayload.actions || []
    };
    updatePendingMessage(pendingMessage, mergedPayload);
    if (statusBox) statusBox.textContent = "回答已基于站内内容生成。";
    if (refBox) refBox.textContent = mergedPayload.references?.length ? `相关内容：${mergedPayload.references.join(" / ")}` : "相关内容：无";
  } catch (_error) {
    updatePendingMessage(pendingMessage, localPayload);
    if (statusBox) statusBox.textContent = "当前使用站内内容本地回答。";
    if (refBox) refBox.textContent = localPayload.references?.length ? `相关内容：${localPayload.references.join(" / ")}` : "相关内容：无";
  }
}

if (questionInput) {
  questionInput.addEventListener("input", () => {
    questionInput.style.height = "auto";
    questionInput.style.height = `${Math.min(questionInput.scrollHeight, 220)}px`;
  });

  questionInput.addEventListener("keydown", async (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      await askQuestion();
    }
  });
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await askQuestion();
  });
}

messages?.addEventListener("click", handleAction);
viewerBackdrop?.addEventListener("click", closeViewer);
viewerClose?.addEventListener("click", closeViewer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && viewer && !viewer.hidden) closeViewer();
});

const assistantPage = document.querySelector(".assistant-page");
if (assistantPage && !document.querySelector(".cursor-particle")) {
  const particle = document.createElement("div");
  particle.className = "cursor-particle";
  document.body.appendChild(particle);

  const tailNodes = Array.from({ length: 6 }, (_, index) => {
    const node = document.createElement("div");
    node.className = "cursor-tail-node";
    node.style.setProperty("--tail-size", `${16 - index * 2}px`);
    node.style.setProperty("--tail-opacity", `${0.3 - index * 0.032}`);
    document.body.appendChild(node);
    return {
      element: node,
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      easing: 0.18 - index * 0.018
    };
  });

  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.5;
  let currentX = targetX;
  let currentY = targetY;
  let particleVisible = false;

  const moveParticle = () => {
    currentX += (targetX - currentX) * 0.24;
    currentY += (targetY - currentY) * 0.24;
    particle.style.transform = `translate(${currentX}px, ${currentY}px)`;

    let leaderX = currentX;
    let leaderY = currentY;
    for (const node of tailNodes) {
      node.x += (leaderX - node.x) * node.easing;
      node.y += (leaderY - node.y) * node.easing;
      node.element.style.transform = `translate(${node.x}px, ${node.y}px)`;
      leaderX = node.x;
      leaderY = node.y;
    }

    window.requestAnimationFrame(moveParticle);
  };

  window.requestAnimationFrame(moveParticle);

  window.addEventListener("mousemove", (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    if (!particleVisible) {
      particleVisible = true;
      particle.classList.add("is-visible");
      for (const node of tailNodes) node.element.classList.add("is-visible");
    }
  });

  assistantPage.querySelectorAll(".nav-link, .assistant-shell, .chat-composer, .button, .message-bubble").forEach((item) => {
    item.addEventListener("mouseenter", () => {
      particle.classList.add("is-active");
      for (const node of tailNodes) node.element.classList.add("is-active");
    });

    item.addEventListener("mouseleave", () => {
      particle.classList.remove("is-active");
      for (const node of tailNodes) node.element.classList.remove("is-active");
    });
  });
}
