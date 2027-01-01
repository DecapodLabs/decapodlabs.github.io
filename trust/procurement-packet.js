(() => {
  "use strict";

  const BRIEF_DEFAULT_PATH = "/trust/abaxi-studio-pro-evaluation-brief.md";
  const briefCache = new Map();

  function isSafeSameOriginBriefPath(path) {
    if (typeof path !== "string") return false;
    const trimmed = path.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
    if (trimmed.includes("..") || trimmed.includes("\\")) return false;
    return /^\/[a-zA-Z0-9/_.-]+\.md$/.test(trimmed);
  }

  async function copyTextWithFallback(text, doc, nav) {
    if (typeof text !== "string" || text.length === 0) {
      return { ok: false, method: "empty" };
    }
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
      try {
        await nav.clipboard.writeText(text);
        return { ok: true, method: "clipboard" };
      } catch {
        // Fall through to temporary textarea selection copy.
      }
    }
    if (doc && doc.body && typeof doc.createElement === "function" && typeof doc.execCommand === "function") {
      const textarea = doc.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      textarea.style.opacity = "0";
      doc.body.appendChild(textarea);
      try {
        textarea.focus();
        textarea.select();
        const copied = Boolean(doc.execCommand("copy"));
        return { ok: copied, method: copied ? "execCommand" : "failed" };
      } catch {
        return { ok: false, method: "failed" };
      } finally {
        if (textarea.parentNode) textarea.parentNode.removeChild(textarea);
      }
    }
    return { ok: false, method: "unavailable" };
  }

  async function loadBriefMarkdown(srcPath) {
    const safePath = isSafeSameOriginBriefPath(srcPath) ? srcPath : BRIEF_DEFAULT_PATH;
    if (briefCache.has(safePath)) return briefCache.get(safePath);
    const response = await fetch(safePath, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
      headers: { Accept: "text/markdown, text/plain;q=0.9" },
    });
    if (!response.ok) {
      throw new Error(`brief_fetch_http_${response.status}`);
    }
    const text = await response.text();
    if (!text || text.trim().length < 200) {
      throw new Error("brief_fetch_empty");
    }
    briefCache.set(safePath, text);
    return text;
  }

  function expandDetailsForPrint(doc) {
    const reopened = [];
    if (!doc || typeof doc.querySelectorAll !== "function") return reopened;
    for (const details of doc.querySelectorAll("details.trust-details")) {
      if (!details.open) {
        details.open = true;
        reopened.push(details);
      }
    }
    return reopened;
  }

  function restoreDetailsAfterPrint(reopened) {
    for (const details of reopened) {
      details.open = false;
    }
  }

  function initProcurementPacketControls(doc, win, nav) {
    if (!doc || typeof doc.querySelectorAll !== "function") return 0;
    const containers = Array.from(doc.querySelectorAll("[data-procurement-packet]"));
    if (containers.length === 0) return 0;

    let printExpanded = [];
    if (win && typeof win.addEventListener === "function") {
      win.addEventListener("beforeprint", () => {
        printExpanded = expandDetailsForPrint(doc);
      });
      win.addEventListener("afterprint", () => {
        restoreDetailsAfterPrint(printExpanded);
        printExpanded = [];
      });
    }

    for (const container of containers) {
      const copyBtn = container.querySelector("[data-packet-copy]");
      const printBtn = container.querySelector("[data-packet-print]");
      const statusEl = container.querySelector("[data-packet-status]");

      if (copyBtn) {
        const defaultLabel = copyBtn.textContent ? copyBtn.textContent.trim() : "Copy Brief (Markdown)";
        let resetTimer = null;

        copyBtn.addEventListener("click", async () => {
          const srcPath = copyBtn.getAttribute("data-packet-src") || BRIEF_DEFAULT_PATH;
          copyBtn.disabled = true;
          if (statusEl) statusEl.textContent = "Loading Markdown evaluation brief...";
          try {
            const markdown = await loadBriefMarkdown(srcPath);
            const outcome = await copyTextWithFallback(markdown, doc, nav);
            if (outcome.ok) {
              copyBtn.textContent = "Copied Markdown ✓";
              copyBtn.classList.add("is-copied");
              if (statusEl) {
                statusEl.textContent = "Copied ABAXI Studio Pro Evaluation Brief (Markdown) to your clipboard.";
              }
              if (resetTimer) clearTimeout(resetTimer);
              resetTimer = setTimeout(() => {
                copyBtn.textContent = defaultLabel;
                copyBtn.classList.remove("is-copied");
              }, 2600);
            } else {
              if (statusEl) {
                statusEl.textContent = "Clipboard access is blocked in this browser. Use Download Evaluation Brief (.md) instead.";
              }
            }
          } catch {
            if (statusEl) {
              statusEl.textContent = "Unable to copy automatically. Use Download Evaluation Brief (.md) directly.";
            }
          } finally {
            copyBtn.disabled = false;
          }
        });
      }

      if (printBtn) {
        printBtn.addEventListener("click", () => {
          printExpanded = expandDetailsForPrint(doc);
          if (statusEl) {
            statusEl.textContent = "Opening print dialog. Choose Save as PDF for an executive handout.";
          }
          if (win && typeof win.print === "function") {
            win.print();
          }
        });
      }
    }

    return containers.length;
  }

  const api = Object.freeze({
    BRIEF_DEFAULT_PATH,
    isSafeSameOriginBriefPath,
    copyTextWithFallback,
    expandDetailsForPrint,
    restoreDetailsAfterPrint,
    initProcurementPacketControls,
  });

  if (typeof globalThis !== "undefined") {
    globalThis.DecapodProcurementPacket = api;
  }

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        initProcurementPacketControls(document, window, navigator);
      });
    } else {
      initProcurementPacketControls(document, window, navigator);
    }
  }
})();
