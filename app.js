const searchInput = document.getElementById("searchInput");
const protocolCount = document.getElementById("protocolCount");
const emptyState = document.getElementById("emptyState");
const cards = Array.from(document.querySelectorAll(".protocol-card"));

const protocols = cards.map((card) => ({
  title: card.dataset.title || "",
  tags: card.dataset.tags || "",
  summary: card.dataset.summary || "",
  file: card.dataset.file || "",
}));

const chatWindow = document.getElementById("chatWindow");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const assistantPanel = document.getElementById("assistantPanel");
const chatFullscreenToggle = document.getElementById("chatFullscreenToggle");

const viewerPanel = document.getElementById("viewerPanel");
const viewerTitle = document.getElementById("viewerTitle");
const viewerFrame = document.getElementById("viewerFrame");
const viewerLink = document.getElementById("viewerLink");
const viewerFrameWrap = document.querySelector(".viewer-frame");
const viewerFullscreenToggle = document.getElementById("viewerFullscreenToggle");
const viewerClose = document.getElementById("viewerClose");

function normalize(text) {
  return String(text || "").toLowerCase();
}

function updateCount(visibleCount) {
  protocolCount.textContent = `${visibleCount} Protocol${visibleCount === 1 ? "" : "s"}`;
}

function filterProtocols(query) {
  const normalized = normalize(query.trim());
  const tokens = normalized.split(/[^a-z0-9]+/).filter((token) => token.length > 2);
  let visible = 0;

  cards.forEach((card) => {
    const haystack = normalize(
      `${card.dataset.title} ${card.dataset.tags} ${card.dataset.summary}`
    );
    const match =
      normalized.length === 0 ||
      tokens.length === 0 ||
      tokens.some((token) => haystack.includes(token));
    card.style.display = match ? "" : "none";
    if (match) {
      visible += 1;
    }
  });

  emptyState.hidden = visible !== 0;
  updateCount(visible);
}

function openViewer(file, title) {
  if (!file) return;
  const encodedFile = encodeURI(file);
  viewerPanel.hidden = false;
  viewerTitle.textContent = title || "Protocol Preview";
  viewerFrame.src = encodedFile;
  viewerLink.href = encodedFile;
  viewerPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeViewer() {
  if (document.fullscreenElement === viewerFrameWrap && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
  if (viewerFrameWrap) {
    viewerFrameWrap.classList.remove("is-fullscreen");
  }
  document.body.classList.remove("pdf-open-fullscreen");
  setViewerFullscreenButtonState(false);
  viewerPanel.hidden = true;
  viewerTitle.textContent = "Select a protocol to preview";
  viewerFrame.src = "";
  viewerLink.href = "#";
}

function addMessage(text, sender) {
  const message = document.createElement("div");
  const senderClass = sender === "assistant" ? "bot" : "user";
  message.className = `message ${senderClass}`;
  message.textContent = text;
  chatWindow.appendChild(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function respondToQuery(query) {
  const normalized = normalize(query);
  const tokens = normalized.split(/[^a-z0-9]+/).filter((token) => token.length > 2);

  if (normalized.includes("list") || normalized.includes("all protocols")) {
    const list = protocols.map((protocol) => protocol.title).join(" | ");
    addMessage(`Available protocols: ${list}`, "assistant");
    return;
  }

  const matches = protocols.filter((protocol) => {
    const haystack = normalize(
      `${protocol.title} ${protocol.tags} ${protocol.summary}`
    );
    if (tokens.length > 0) {
      return tokens.some((token) => haystack.includes(token));
    }
    return haystack.includes(normalized.trim());
  });

  if (matches.length > 0) {
    const best = matches.slice(0, 3);
    const response = best
      .map((protocol) => `${protocol.title} - ${protocol.summary}`)
      .join(" | ");
    addMessage(response, "assistant");
    return;
  }

  addMessage(
    "I could not find that in the protocol list. Try a tissue name, protocol title, or keyword like 'buffer' or 'storage'.",
    "assistant"
  );
}

cards.forEach((card) => {
  const viewButton = card.querySelector(".view-btn");
  if (!viewButton) return;
  viewButton.addEventListener("click", () => {
    const file = viewButton.dataset.file || card.dataset.file;
    const title = viewButton.dataset.title || card.dataset.title;
    openViewer(file, title);
  });
});

function setChatFullscreenButtonState(isFullscreen) {
  if (!chatFullscreenToggle) return;
  chatFullscreenToggle.textContent = isFullscreen ? "Exit full screen" : "Full screen";
  chatFullscreenToggle.setAttribute("aria-pressed", String(isFullscreen));
}

function setViewerFullscreenButtonState(isFullscreen) {
  if (!viewerFullscreenToggle) return;
  viewerFullscreenToggle.textContent = isFullscreen ? "Exit full screen PDF" : "Full screen PDF";
  viewerFullscreenToggle.setAttribute("aria-pressed", String(isFullscreen));
}

async function toggleViewerFullscreen() {
  if (!viewerFrameWrap) return;

  if (document.fullscreenEnabled && viewerFrameWrap.requestFullscreen) {
    try {
      if (document.fullscreenElement === viewerFrameWrap) {
        await document.exitFullscreen();
      } else {
        await viewerFrameWrap.requestFullscreen();
      }
    } catch {
      // Fallback if native fullscreen is blocked.
      viewerFrameWrap.classList.toggle("is-fullscreen");
      const isFullscreen = viewerFrameWrap.classList.contains("is-fullscreen");
      document.body.classList.toggle("pdf-open-fullscreen", isFullscreen);
      setViewerFullscreenButtonState(isFullscreen);
    }
    return;
  }

  viewerFrameWrap.classList.toggle("is-fullscreen");
  const isFullscreen = viewerFrameWrap.classList.contains("is-fullscreen");
  document.body.classList.toggle("pdf-open-fullscreen", isFullscreen);
  setViewerFullscreenButtonState(isFullscreen);
}

async function toggleChatFullscreen() {
  if (!assistantPanel) return;

  if (document.fullscreenEnabled && assistantPanel.requestFullscreen) {
    try {
      if (document.fullscreenElement === assistantPanel) {
        await document.exitFullscreen();
      } else {
        await assistantPanel.requestFullscreen();
      }
    } catch {
      // Fallback if the browser blocks the Fullscreen API for any reason.
      assistantPanel.classList.toggle("is-fullscreen");
      document.body.classList.toggle("chat-open-fullscreen", assistantPanel.classList.contains("is-fullscreen"));
      setChatFullscreenButtonState(assistantPanel.classList.contains("is-fullscreen"));
    }
    return;
  }

  assistantPanel.classList.toggle("is-fullscreen");
  document.body.classList.toggle("chat-open-fullscreen", assistantPanel.classList.contains("is-fullscreen"));
  setChatFullscreenButtonState(assistantPanel.classList.contains("is-fullscreen"));
}

if (chatFullscreenToggle) {
  chatFullscreenToggle.addEventListener("click", () => {
    toggleChatFullscreen();
  });
}

if (viewerFullscreenToggle) {
  viewerFullscreenToggle.addEventListener("click", () => {
    toggleViewerFullscreen();
  });
}

document.addEventListener("fullscreenchange", () => {
  setChatFullscreenButtonState(document.fullscreenElement === assistantPanel);
  setViewerFullscreenButtonState(document.fullscreenElement === viewerFrameWrap);
});

if (viewerClose) {
  viewerClose.addEventListener("click", () => {
    closeViewer();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && viewerFrameWrap && viewerFrameWrap.classList.contains("is-fullscreen")) {
    viewerFrameWrap.classList.remove("is-fullscreen");
    document.body.classList.remove("pdf-open-fullscreen");
    setViewerFullscreenButtonState(false);
    return;
  }

  if (event.key === "Escape" && assistantPanel && assistantPanel.classList.contains("is-fullscreen")) {
    assistantPanel.classList.remove("is-fullscreen");
    document.body.classList.remove("chat-open-fullscreen");
    setChatFullscreenButtonState(false);
    return;
  }

  if (event.key === "Escape" && !viewerPanel.hidden) {
    closeViewer();
  }
});

searchInput.addEventListener("input", (event) => {
  filterProtocols(event.target.value);
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = chatInput.value.trim();
  if (!query) return;
  addMessage(query, "user");
  chatInput.value = "";
  setTimeout(() => respondToQuery(query), 250);
});

addMessage(
  "Hi from The George Lab assistant. Ask about a protocol name, tissue type, or buffer preparation and I will point you to the right document.",
  "assistant"
);

updateCount(cards.length);
