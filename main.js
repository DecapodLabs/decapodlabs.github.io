(() => {
  "use strict";

  const sectionLinks = document.querySelectorAll('.nav-links a[href^="/#"]');
  function syncCurrentSection() {
    const currentSection = "/" + window.location.hash;
    for (const link of sectionLinks) {
      if (link.getAttribute("href") === currentSection) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }
  syncCurrentSection();
  window.addEventListener("hashchange", syncCurrentSection);

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const homepageVideos = document.querySelectorAll(".homepage-film-player video");
  for (const video of homepageVideos) {
    const playButton = video.parentElement.querySelector(".homepage-film-play");
    playButton.hidden = false;
    playButton.addEventListener("click", async () => {
      video.muted = false;
      try {
        await video.play();
      } catch {
        playButton.hidden = true;
        video.focus();
      }
    });
    video.addEventListener("play", () => {
      const transferFocus = document.activeElement === playButton;
      playButton.hidden = true;
      if (transferFocus) video.focus();
      for (const otherVideo of homepageVideos) {
        if (otherVideo !== video) otherVideo.pause();
      }
    });
    video.addEventListener("ended", () => {
      playButton.hidden = false;
    });
  }

  if (typeof IntersectionObserver === "function") {
    const visible = new Set();
    const filmVisibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.14) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      document.body.classList.toggle("is-viewing-premiere", visible.size > 0);
    }, { threshold: 0.14 });
    document.querySelectorAll(".film-premiere video, .film-premiere iframe").forEach(video => filmVisibility.observe(video));
  }

  const installMeta = Object.freeze({
    brew: {
      command: "brew install decapodlabs/tap/darkmatter && darkmatter",
      note: "Verified macOS 14+ Apple Silicon bundle (darkmatter v5.2.10 with Decapod, Amnion, and Pincher). Offline read-only mode: darkmatter --repo . --read-only.",
      href: "https://github.com/DecapodLabs/homebrew-tap",
      label: "Homebrew tap ↗"
    },
    homebrew: {
      command: "brew install DecapodLabs/tap/decapod",
      note: "Standalone Decapod CLI (macOS & Linux). Then open your preferred coding agent in your repo and paste: use decapod in this repo",
      href: "https://github.com/DecapodLabs/homebrew-tap",
      label: "Homebrew tap ↗"
    },
    memoria: {
      command: "brew install decapodlabs/tap/memoria && memoria --version",
      note: "Standalone Git-native knowledge graph (v0.2.0, macOS & Linux). Zero external database; initialize locally with memoria init ~/my-memoria --local-only.",
      href: "https://decapodlabs.ai/docs/memoria/installation/",
      label: "Memoria install docs →"
    },
    binstall: {
      command: "cargo binstall decapod",
      note: "Secondary prebuilt Rust binary via cargo-binstall. Then paste 'use decapod in this repo' in your coding agent.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    cargo: {
      command: "cargo install decapod --locked",
      note: "Secondary source build from crates.io with locked dependencies. Then paste 'use decapod in this repo' in your coding agent.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    nix: {
      command: [
        "nix run nixpkgs#cachix -- use decapod &&",
        "nix profile install github:DecapodLabs/decapod"
      ].join("\n"),
      note: "Secondary Nix flake install via Cachix. Then paste 'use decapod in this repo' in your coding agent.",
      href: "https://app.cachix.org/organization/decapodlabs/cache/decapod#pull",
      label: "Decapod Cachix ↗"
    }
  });

  const copy = document.getElementById("copyBtn");
  const copyStatus = document.getElementById("copyStatus");
  const commandNode = document.getElementById("installCommand");
  const homebrewButton = document.getElementById("installHomebrew");
  const brewButton = document.getElementById("installBrew");
  const memoriaButton = document.getElementById("installMemoria");
  const binstallButton = document.getElementById("installBinstall");
  const cargoButton = document.getElementById("installCargo");
  const nixButton = document.getElementById("installNix");
  const sourceLink = document.getElementById("installSource");
  let selectedInstall = brewButton?.classList?.contains?.("is-active") ? "brew" : "homebrew";

  function selectInstall(method) {
    if (!Object.prototype.hasOwnProperty.call(installMeta, method)) return;
    selectedInstall = method;
    const item = installMeta[method];
    if (commandNode) commandNode.textContent = item.command;
    brewButton?.classList.toggle("is-active", method === "brew");
    homebrewButton?.classList.toggle("is-active", method === "homebrew");
    memoriaButton?.classList.toggle("is-active", method === "memoria");
    binstallButton?.classList.toggle("is-active", method === "binstall");
    cargoButton?.classList.toggle("is-active", method === "cargo");
    nixButton?.classList.toggle("is-active", method === "nix");
    brewButton?.setAttribute("aria-pressed", String(method === "brew"));
    homebrewButton?.setAttribute("aria-pressed", String(method === "homebrew"));
    memoriaButton?.setAttribute("aria-pressed", String(method === "memoria"));
    binstallButton?.setAttribute("aria-pressed", String(method === "binstall"));
    cargoButton?.setAttribute("aria-pressed", String(method === "cargo"));
    nixButton?.setAttribute("aria-pressed", String(method === "nix"));
    if (sourceLink) {
      sourceLink.href = item.href;
      sourceLink.textContent = item.label;
    }
    if (copy) {
      copy.textContent = "Copy";
      copy.classList?.remove?.("is-copied");
      copy.closest?.(".install-shell")?.classList?.remove?.("is-copied");
    }
    if (copyStatus) copyStatus.textContent = item.note;
  }

  brewButton?.addEventListener("click", () => selectInstall("brew"));
  homebrewButton?.addEventListener("click", () => selectInstall("homebrew"));
  memoriaButton?.addEventListener("click", () => selectInstall("memoria"));
  binstallButton?.addEventListener("click", () => selectInstall("binstall"));
  cargoButton?.addEventListener("click", () => selectInstall("cargo"));
  nixButton?.addEventListener("click", () => selectInstall("nix"));

  copy?.addEventListener("click", async () => {
    const command = installMeta[selectedInstall].command;
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("clipboard_unavailable");
      }
      await navigator.clipboard.writeText(command);
      copy.textContent = "Copied ✓";
      copy.classList?.add?.("is-copied");
      copy.closest?.(".install-shell")?.classList?.add?.("is-copied");
      if (copyStatus) copyStatus.textContent = "Copied to clipboard. Run this inside your repository.";
    } catch {
      if (commandNode) {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(commandNode);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      if (copy) copy.textContent = "Select text";
      if (copyStatus) copyStatus.textContent = "Clipboard access unavailable. The command above is highlighted so you can copy it manually.";
    }
  });

  const researchLink = document.getElementById("researchShareLink");
  const researchCopy = document.getElementById("researchCopyLink");
  const researchShare = document.getElementById("researchNativeShare");
  const researchStatus = document.getElementById("researchShareStatus");

  if (researchLink && researchCopy && researchShare && researchStatus) {
    const url = researchLink.href;
    researchCopy.hidden = false;
    researchCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
        researchStatus.textContent = "Link copied.";
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(researchLink);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        researchStatus.textContent = "Copy the selected link, or copy it directly from the page.";
      }
    });
    if (typeof navigator.share === "function") {
      researchShare.hidden = false;
      researchShare.addEventListener("click", async () => {
        try {
          await navigator.share({ title: "Research | Decapod Labs", url });
        } catch (error) {
          if (error.name !== "AbortError") researchStatus.textContent = "Sharing is unavailable. Use Copy link.";
        }
      });
    }
  }

  const proofVideo = document.getElementById("proofVideo");
  for (const chapter of document.querySelectorAll("[data-proof-seek]")) {
    chapter.addEventListener("click", event => {
      if (!proofVideo || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const seconds = Number(chapter.dataset.proofSeek);
      if (!(seconds > 0)) return;
      event.preventDefault();
      proofVideo.currentTime = seconds;
      proofVideo.scrollIntoView({ block: "center" });
      proofVideo.play().catch(() => {});
    });
  }

  const swarm = document.querySelector("[data-swarm-carousel]");
  if (swarm) {
    const deck = swarm.querySelector(".swarm-deck");
    const cards = Array.from(swarm.querySelectorAll("[data-swarm-slide]"));
    const dots = Array.from(swarm.querySelectorAll("[data-swarm-go]"));
    const counter = swarm.querySelector("[data-swarm-number]");
    const label = swarm.querySelector("[data-swarm-label]");
    const title = swarm.querySelector("[data-swarm-title]");
    const body = swarm.querySelector("[data-swarm-body]");
    const full = swarm.querySelector("[data-swarm-full]");
    const slides = [
      { label: "DECAPOD KERNEL", title: "Issues in motion.", body: "Parallel issue work, revalidation after upstream merges, and independent verification." },
      { label: "DECAPOD DELIVERY", title: "Checks before merges.", body: "Review, governed publication, and merge coordination across multiple active issues." },
      { label: "PLATFORM DELIVERY", title: "Product work ships.", body: "Billing, identity, limits, and deployment work moving in parallel with validation and review." }
    ];
    let current = 0;
    let wheelAt = 0;
    let touchStart = null;
    let suppressClickUntil = 0;

    function renderSwarm(next) {
      current = (next + cards.length) % cards.length;
      cards.forEach((card, i) => {
        const position = (i - current + cards.length) % cards.length;
        card.classList.toggle("is-active", position === 0);
        card.classList.toggle("is-next", position === 1);
        card.classList.toggle("is-prev", position === 2);
        card.setAttribute("aria-hidden", String(position !== 0));
        card.tabIndex = position === 0 ? 0 : -1;
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === current);
        dot.setAttribute("aria-pressed", String(i === current));
      });
      if (counter) counter.textContent = String(current + 1).padStart(2, "0") + " / 03";
      if (label) label.textContent = slides[current].label;
      if (title) title.textContent = slides[current].title;
      if (body) body.textContent = slides[current].body;
      if (full) full.href = cards[current].href;
    }

    swarm.classList.add("is-enhanced");
    renderSwarm(0);
    swarm.querySelector("[data-swarm-prev]")?.addEventListener("click", () => renderSwarm(current - 1));
    swarm.querySelector("[data-swarm-next]")?.addEventListener("click", () => renderSwarm(current + 1));
    dots.forEach((dot, i) => dot.addEventListener("click", () => renderSwarm(i)));
    cards.forEach((card, i) => card.addEventListener("click", event => {
      if (Date.now() < suppressClickUntil || current !== i) {
        event.preventDefault();
        if (Date.now() >= suppressClickUntil) renderSwarm(i);
      }
    }));
    deck?.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") { event.preventDefault(); renderSwarm(current + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); renderSwarm(current - 1); }
      if (event.key === "Home") { event.preventDefault(); renderSwarm(0); }
      if (event.key === "End") { event.preventDefault(); renderSwarm(cards.length - 1); }
    });
    deck?.addEventListener("wheel", event => {
      if (Math.abs(event.deltaY) < 8 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const next = current + (event.deltaY > 0 ? 1 : -1);
      if (next < 0 || next >= cards.length) return;
      event.preventDefault();
      const now = Date.now();
      if (now - wheelAt < 480) return;
      wheelAt = now;
      renderSwarm(next);
    }, { passive: false });
    deck?.addEventListener("touchstart", event => {
      if (event.touches.length !== 1) return;
      touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    deck?.addEventListener("touchend", event => {
      if (!touchStart || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - touchStart.x;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      suppressClickUntil = Date.now() + 380;
      renderSwarm(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  const clackStage = document.querySelector("[data-clack-stage]");
  if (clackStage) {
    const tabs = Array.from(clackStage.querySelectorAll("[data-clack-tab]"));
    const panels = Array.from(clackStage.querySelectorAll("[data-clack-panel]"));
    const trailer = document.getElementById("clackTrailerVideo");
    const soundBtn = document.getElementById("clackSoundBtn");
    const soundLabel = document.getElementById("clackSoundLabel");
    const playBtn = document.getElementById("clackPlayBtn");
    const playIcon = document.getElementById("clackPlayIcon");
    const playLabel = document.getElementById("clackPlayLabel");
    const scenePills = Array.from(clackStage.querySelectorAll("[data-clack-seek]"));
    const CLACK_START = 3.35;
    const sceneTimes = scenePills.map(pill => Number(pill.dataset.clackSeek) || CLACK_START);
    let userPausedTrailer = reducedMotion;
    let hasReplayedWithSound = false;

    function enforceGameplayStart() {
      if (!trailer) return;
      if (trailer.currentTime < CLACK_START - 0.05) {
        try {
          trailer.currentTime = CLACK_START;
        } catch {
          // Seek deferred until metadata loads
        }
      }
      if (trailer.currentTime >= CLACK_START - 0.05 && trailer.readyState >= 2) {
        trailer.classList.add("is-ready");
      }
    }

    function syncTrailerControls() {
      if (!trailer) return;
      const playing = !trailer.paused && !trailer.ended;
      if (playLabel) playLabel.textContent = playing ? "Pause" : "Play";
      if (playIcon) playIcon.textContent = playing ? "Ⅱ" : "▶";
      if (playBtn) playBtn.setAttribute("aria-label", playing ? "Pause trailer" : "Play trailer");
      if (soundLabel) soundLabel.textContent = trailer.muted ? "Sound on ♫" : "Mute";
      if (soundBtn) {
        soundBtn.classList.toggle("is-unmuted", !trailer.muted);
        soundBtn.setAttribute("aria-label", trailer.muted ? (hasReplayedWithSound ? "Unmute trailer" : "Replay trailer with sound") : "Mute trailer");
      }
    }

    function highlightSceneForTime(seconds) {
      let activeIndex = 0;
      for (let i = 0; i < sceneTimes.length; i++) {
        if (seconds + 0.15 >= sceneTimes[i]) activeIndex = i;
      }
      scenePills.forEach((pill, i) => {
        const active = i === activeIndex;
        pill.classList.toggle("is-active", active);
        pill.setAttribute("aria-pressed", String(active));
      });
    }

    function activateTab(tabName, moveFocus) {
      tabs.forEach(tab => {
        const active = tab.dataset.clackTab === tabName;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active && moveFocus) tab.focus();
      });
      panels.forEach(panel => {
        const active = panel.dataset.clackPanel === tabName;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
      if (trailer) {
        if (tabName !== "trailer") {
          if (!trailer.paused) trailer.pause();
        } else if (!userPausedTrailer) {
          trailer.play().catch(() => {});
        }
        syncTrailerControls();
      }
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.clackTab, false));
      tab.addEventListener("keydown", event => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          activateTab(tabs[(index + 1) % tabs.length].dataset.clackTab, true);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          activateTab(tabs[(index - 1 + tabs.length) % tabs.length].dataset.clackTab, true);
        } else if (event.key === "Home") {
          event.preventDefault();
          activateTab(tabs[0].dataset.clackTab, true);
        } else if (event.key === "End") {
          event.preventDefault();
          activateTab(tabs[tabs.length - 1].dataset.clackTab, true);
        }
      });
    });

    if (trailer) {
      trailer.muted = true;
      if (reducedMotion) {
        trailer.autoplay = false;
        trailer.pause();
      }
      for (const ev of ["play", "pause", "ended", "volumechange", "loadedmetadata"]) {
        trailer.addEventListener(ev, syncTrailerControls);
      }
      for (const ev of ["loadedmetadata", "loadeddata", "canplay", "seeked", "play"]) {
        trailer.addEventListener(ev, enforceGameplayStart);
      }
      trailer.addEventListener("timeupdate", () => {
        if (trailer.currentTime < CLACK_START - 0.08) {
          trailer.currentTime = CLACK_START;
          return;
        }
        if (trailer.readyState >= 2) trailer.classList.add("is-ready");
        highlightSceneForTime(trailer.currentTime);
      });
      trailer.addEventListener("ended", () => {
        trailer.currentTime = CLACK_START;
        highlightSceneForTime(CLACK_START);
        if (!userPausedTrailer) {
          trailer.play().catch(() => {});
        }
        syncTrailerControls();
      });

      scenePills.forEach(pill => {
        pill.addEventListener("click", async () => {
          const target = Math.max(CLACK_START, Number(pill.dataset.clackSeek) || CLACK_START);
          activateTab("trailer", false);
          userPausedTrailer = false;
          trailer.currentTime = target;
          trailer.classList.add("is-ready");
          highlightSceneForTime(target);
          try {
            await trailer.play();
          } catch {
            trailer.controls = true;
          }
          syncTrailerControls();
        });
      });

      soundBtn?.addEventListener("click", async () => {
        if (trailer.muted) {
          trailer.muted = false;
          if (!hasReplayedWithSound) {
            trailer.currentTime = CLACK_START;
            highlightSceneForTime(CLACK_START);
            hasReplayedWithSound = true;
          }
          userPausedTrailer = false;
          try {
            await trailer.play();
          } catch {
            trailer.controls = true;
          }
        } else {
          trailer.muted = true;
        }
        syncTrailerControls();
      });

      playBtn?.addEventListener("click", async () => {
        if (trailer.paused) {
          userPausedTrailer = false;
          if (trailer.currentTime < CLACK_START - 0.05) {
            trailer.currentTime = CLACK_START;
          }
          try {
            await trailer.play();
          } catch {
            trailer.controls = true;
          }
        } else {
          userPausedTrailer = true;
          trailer.pause();
        }
        syncTrailerControls();
      });

      enforceGameplayStart();
      syncTrailerControls();
      highlightSceneForTime(CLACK_START);
    }
  }

  const progress = document.getElementById("scrollProgress");
  let ticking = false;
  addEventListener("scroll", () => {
    if (!progress || ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const height = document.documentElement.scrollHeight - innerHeight;
      progress.style.width = (height > 0 ? (scrollY / height) * 100 : 0) + "%";
      ticking = false;
    });
  }, { passive: true });

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // #206 / #207: Pure helpers for evidence verification, walkthrough state, and pre-auth pricing estimator.
  const EXPECTED_SIGNAL = Object.freeze({
    redCommit: "4b74e39282f05eab17871f33211137a158d3fefb",
    greenCommit: "cf8a1c575227deb1d4fb721e9695c63045bf66fa",
    mergeCommit: "0183b1e8cf1615a8785455470d60f2e045cebe6c",
    testSha256: "2557175728e5234e9b76537a6530059d92de184e4cc99e248729e39633cfa0bb",
    checks: 196,
    knowledgeId: "signal-health-cache"
  });

  const EXPECTED_TWELVE_FRAMES = Object.freeze({
    before: "f5adaa9a2abd527ca399fedaeb2ff49d56305be1",
    after: "b9e1bd0beefcb8c6a4eb310b8b9b375e95193136",
    tree: "69fd81de1c807c5790e6fe152fdbf6b05c51885a",
    fps: 60,
    fromFrame: 180,
    toFrame: 192,
    deltaMs: 200
  });

  function validateSignalEvidence(data) {
    if (!data || typeof data !== "object") return { ok: false, reason: "Signal evidence JSON is unavailable." };
    const knowledge = data.remember && data.remember.knowledge;
    const test = data.remember && data.remember.test;
    const red = data.prove && data.prove.red;
    const green = data.prove && data.prove.green;
    const ship = data.ship;
    if (!knowledge || !test || !red || !green || !ship) {
      return { ok: false, reason: "Signal evidence is missing required decision, test, or verification sections." };
    }
    const valid =
      knowledge.id === EXPECTED_SIGNAL.knowledgeId &&
      test.sha256 === EXPECTED_SIGNAL.testSha256 &&
      red.commit === EXPECTED_SIGNAL.redCommit &&
      red.status === "fail" &&
      red.publication_ready === false &&
      green.commit === EXPECTED_SIGNAL.greenCommit &&
      green.status === "ok" &&
      green.publication_ready === true &&
      green.checks === EXPECTED_SIGNAL.checks &&
      ship.verified_head === EXPECTED_SIGNAL.greenCommit &&
      ship.merge_commit === EXPECTED_SIGNAL.mergeCommit &&
      ship.merge_commit !== ship.verified_head;
    if (!valid) {
      return { ok: false, reason: "Signal evidence did not match expected published commit IDs, test digest, or revision-bound check counts." };
    }
    return { ok: true, reason: "" };
  }

  function evaluateSignalChoice(choice, evidenceValid) {
    if (!evidenceValid) {
      return {
        kind: "unavailable",
        text: "Recorded Signal evidence could not be verified. Open the source evidence JSON or PR #8 links below instead of relying on a passing summary."
      };
    }
    if (choice === "4b74e392") {
      return {
        kind: "incorrect",
        text: "Do not ship 4b74e392. Although it returns HTTP 200 with the same JSON body, it omits Cache-Control: no-store. Decision signal-health-cache requires no-store so stale success cannot mislead health checks, and test/health-contract.test.cjs failed on 4b74e392 with null !== 'no-store' (publication_ready: false)."
      };
    }
    if (choice === "cf8a1c57") {
      return {
        kind: "correct",
        text: "Ship cf8a1c57. It adds Cache-Control: no-store to satisfy decision signal-health-cache, passes test/health-contract.test.cjs, and records 196 passing checks bound strictly to verified head cf8a1c57 only. PR #8 merge commit 0183b1e8 has a different commit ID; Decapod never transfers checks to another revision."
      };
    }
    return {
      kind: "prompt",
      text: "Select a revision above to compare your choice against the recorded decision and regression test."
    };
  }

  function validateTwelveFramesEvidence(data) {
    if (!data || typeof data !== "object" || !data.source) {
      return { ok: false, reason: "Twelve Frames evidence JSON is unavailable." };
    }
    const src = data.source;
    const edges = Array.isArray(src.imports) ? src.imports.map(pair => Array.isArray(pair) ? pair.join("->") : "") : [];
    const expectedEdges = ["camera->timing", "note->timing", "studio->camera", "studio->note"];
    const valid =
      src.before === EXPECTED_TWELVE_FRAMES.before &&
      src.after === EXPECTED_TWELVE_FRAMES.after &&
      src.tree === EXPECTED_TWELVE_FRAMES.tree &&
      data.fps === EXPECTED_TWELVE_FRAMES.fps &&
      typeof src.change === "string" &&
      src.change.includes("180") &&
      src.change.includes("192") &&
      expectedEdges.every(edge => edges.includes(edge));
    if (!valid) {
      return { ok: false, reason: "Twelve Frames evidence did not match expected revisions, timing parameters, or module dependency edges." };
    }
    return { ok: true, reason: "" };
  }

  const twelveFramesDescriptions = Object.freeze({
    timing: "timing (timing/cue.mjs): strike cue moved from frame 180 to 192 (+12 frames = 200 ms at 60 fps) between f5adaa9a and b9e1bd0b. Direct 1-hop importers: camera and note. Transitive consumer: studio.",
    camera: "camera (direct 1-hop importer of timing): imports timing directly, so the +200 ms strike shift (180 to 192 at 60 fps) affects camera directly. Governance is unlinked in this prerelease source-only example.",
    note: "note (direct 1-hop importer of timing): imports timing directly, so the +200 ms strike shift (180 to 192 at 60 fps) affects note directly. Governance is unlinked in this prerelease source-only example.",
    studio: "studio (transitive 2-hop consumer): imports both camera and note, so it inherits the +200 ms timing shift transitively through both direct importers."
  });

  function validatePublicPricing(data) {
    if (!data || typeof data !== "object") return false;
    return (
      data.schema === "decapod.public-pricing.v1" &&
      data.currency === "USD" &&
      data.unit === "contributor_per_repository" &&
      Number.isInteger(data.monthly_usd) && data.monthly_usd > 0 &&
      Number.isInteger(data.annual_usd) && data.annual_usd > 0 &&
      Number.isInteger(data.default_repositories) && data.default_repositories === 1 &&
      typeof data.application_url === "string" && data.application_url.startsWith("https://decapodlabs.ai/darkmatter/")
    );
  }

  function calculateTeamEstimate(pricing, rawCount, cadence) {
    if (!validatePublicPricing(pricing)) {
      return { ok: false, unavailable: true, error: "Published price data is unavailable.", text: "" };
    }
    const trimmed = String(rawCount == null ? "" : rawCount).trim();
    if (!/^[1-9][0-9]*$/.test(trimmed)) {
      return { ok: false, unavailable: false, error: "Enter a positive whole number of contributors (1 or more).", text: "" };
    }
    const contributors = Number(trimmed);
    if (!Number.isSafeInteger(contributors) || contributors < 1 || contributors > 10000) {
      return { ok: false, unavailable: false, error: "Enter a whole number of contributors between 1 and 10,000.", text: "" };
    }
    const isAnnual = cadence === "annual";
    const unitRate = isAnnual ? pricing.annual_usd : pricing.monthly_usd;
    const total = contributors * unitRate;
    const formattedTotal = "$" + total.toLocaleString("en-US");
    const formattedUnit = "$" + unitRate.toLocaleString("en-US");
    const noun = contributors === 1 ? "contributor" : "contributors";
    const text = isAnnual
      ? "Estimated list total: " + formattedTotal + "/year billed annually (" + contributors + " " + noun + " on 1 repository at " + formattedUnit + "/year each, " + pricing.annual_discount_pct + "% annual discount)."
      : "Estimated list total: " + formattedTotal + "/month (" + contributors + " " + noun + " on 1 repository at " + formattedUnit + "/month each).";
    return { ok: true, unavailable: false, contributors, cadence: isAnnual ? "annual" : "monthly", total, error: "", text };
  }

  if (typeof globalThis !== "undefined") {
    globalThis.DecapodSiteWalkthrough = Object.freeze({
      EXPECTED_SIGNAL,
      EXPECTED_TWELVE_FRAMES,
      validateSignalEvidence,
      evaluateSignalChoice,
      validateTwelveFramesEvidence,
      twelveFramesDescriptions,
      validatePublicPricing,
      calculateTeamEstimate
    });
  }

  // Wire #206 Signal walkthrough if present on page.
  const signalDemo = document.querySelector("[data-signal-demo]");
  if (signalDemo) {
    const statusBanner = document.getElementById("signalEvidenceStatus");
    const verdict = document.getElementById("signalVerdict");
    const resetBtn = document.getElementById("signalReset");
    const revA = document.getElementById("signalRevA");
    const revB = document.getElementById("signalRevB");
    const choiceBtns = Array.from(signalDemo.querySelectorAll("[data-signal-choice]"));
    let signalEvidenceValid = true;
    let activeChoice = null;

    function renderSignalVerdict(choice) {
      activeChoice = choice;
      const result = evaluateSignalChoice(choice, signalEvidenceValid);
      choiceBtns.forEach(btn => {
        const selected = btn.dataset.signalChoice === choice;
        btn.setAttribute("aria-pressed", String(selected));
      });
      revA?.classList.toggle("is-selected", choice === "4b74e392");
      revB?.classList.toggle("is-selected", choice === "cf8a1c57");
      if (resetBtn) resetBtn.hidden = choice === null;
      if (verdict) {
        verdict.classList.remove("is-correct", "is-incorrect");
        if (result.kind === "correct") verdict.classList.add("is-correct");
        if (result.kind === "incorrect") verdict.classList.add("is-incorrect");
        const p = document.createElement("p");
        p.textContent = result.text;
        verdict.replaceChildren(p);
      }
    }

    choiceBtns.forEach(btn => {
      btn.addEventListener("click", () => renderSignalVerdict(btn.dataset.signalChoice));
    });
    resetBtn?.addEventListener("click", () => {
      renderSignalVerdict(null);
      choiceBtns[0]?.focus();
    });

    if (typeof fetch === "function") {
      fetch("assets/decapod-two-agents-studio-v2-evidence.json", { credentials: "omit" })
        .then(res => res.ok ? res.json() : Promise.reject(new Error("fetch_failed")))
        .then(data => {
          const check = validateSignalEvidence(data);
          signalEvidenceValid = check.ok;
          if (!check.ok && statusBanner) {
            statusBanner.textContent = check.reason;
            statusBanner.hidden = false;
            if (activeChoice) renderSignalVerdict(activeChoice);
          }
        })
        .catch(() => {
          signalEvidenceValid = false;
          if (statusBanner) {
            statusBanner.textContent = "Recorded Signal evidence JSON could not be loaded. Use the direct GitHub source links below.";
            statusBanner.hidden = false;
          }
        });
    }
  }

  // Wire #206 Twelve Frames module inspector if present on page.
  const tfDemo = document.querySelector("[data-twelve-frames-demo]");
  if (tfDemo) {
    const statusBanner = document.getElementById("twelveFramesEvidenceStatus");
    const inspector = document.getElementById("twelveFramesInspector");
    const nodeBtns = Array.from(tfDemo.querySelectorAll("[data-tf-node]"));
    let tfEvidenceValid = true;

    function selectTfNode(node) {
      if (!Object.prototype.hasOwnProperty.call(twelveFramesDescriptions, node)) return;
      nodeBtns.forEach(btn => {
        const active = btn.dataset.tfNode === node;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      if (inspector) {
        const p = document.createElement("p");
        p.textContent = tfEvidenceValid
          ? twelveFramesDescriptions[node]
          : "Twelve Frames evidence JSON could not be verified. Inspect assets/darkmatter-v5.0.0-evidence.json directly.";
        inspector.replaceChildren(p);
      }
    }

    nodeBtns.forEach(btn => btn.addEventListener("click", () => selectTfNode(btn.dataset.tfNode)));

    if (typeof fetch === "function") {
      fetch("assets/darkmatter-v5.0.0-evidence.json", { credentials: "omit" })
        .then(res => res.ok ? res.json() : Promise.reject(new Error("fetch_failed")))
        .then(data => {
          const check = validateTwelveFramesEvidence(data);
          tfEvidenceValid = check.ok;
          if (!check.ok && statusBanner) {
            statusBanner.textContent = check.reason;
            statusBanner.hidden = false;
            selectTfNode("timing");
          }
        })
        .catch(() => {
          tfEvidenceValid = false;
          if (statusBanner) {
            statusBanner.textContent = "Twelve Frames evidence JSON could not be loaded. Source links remain available below.";
            statusBanner.hidden = false;
          }
        });
    }
  }

  // Wire #207 pre-auth team pricing estimator if present on page.
  const estimator = document.getElementById("teamPriceEstimator");
  if (estimator) {
    const input = document.getElementById("estimatorContributors");
    const errorEl = document.getElementById("estimatorError");
    const resultEl = document.getElementById("estimatorResult");
    const unavailableEl = document.getElementById("estimatorUnavailable");
    const controlsWrap = estimator.querySelector(".estimator-controls");
    const cadenceWrap = estimator.querySelector(".estimator-cadence");
    const cadenceBtns = Array.from(estimator.querySelectorAll("[data-cadence]"));
    const sourceUrl = estimator.getAttribute("data-pricing-source") || "assets/public-pricing.json";
    let pricingData = null;
    let activeCadence = "monthly";

    function showPricingUnavailable() {
      if (controlsWrap) controlsWrap.hidden = true;
      if (cadenceWrap) cadenceWrap.hidden = true;
      if (errorEl) errorEl.hidden = true;
      if (resultEl) resultEl.hidden = true;
      if (unavailableEl) unavailableEl.hidden = false;
    }

    function renderEstimate() {
      if (!pricingData) return;
      const calc = calculateTeamEstimate(pricingData, input ? input.value : "2", activeCadence);
      if (calc.unavailable) {
        showPricingUnavailable();
        return;
      }
      if (!calc.ok) {
        if (errorEl) {
          errorEl.textContent = calc.error;
          errorEl.hidden = false;
        }
        if (resultEl) resultEl.hidden = true;
        return;
      }
      if (errorEl) errorEl.hidden = true;
      if (resultEl) {
        resultEl.textContent = calc.text;
        resultEl.hidden = false;
      }
    }

    cadenceBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeCadence = btn.dataset.cadence === "annual" ? "annual" : "monthly";
        cadenceBtns.forEach(other => {
          const isCurrent = other.dataset.cadence === activeCadence;
          other.classList.toggle("is-active", isCurrent);
          other.setAttribute("aria-pressed", String(isCurrent));
        });
        renderEstimate();
      });
    });

    input?.addEventListener("input", renderEstimate);

    if (typeof fetch === "function") {
      fetch(sourceUrl, { credentials: "omit" })
        .then(res => res.ok ? res.json() : Promise.reject(new Error("pricing_fetch_failed")))
        .then(data => {
          if (!validatePublicPricing(data)) {
            showPricingUnavailable();
            return;
          }
          pricingData = data;
          renderEstimate();
        })
        .catch(() => {
          showPricingUnavailable();
        });
    }
  }

  // =========================================================================
  // DECAPOD LABS KINETIC MOTION ENGINE & SLEEK CLOUDFLARE/VERCEL COPY BARS
  // Zero CDN · 0Hz Idle Sleep · Honors prefers-reduced-motion
  // =========================================================================
  const hasRealDom =
    typeof document !== "undefined" &&
    typeof document.createElement === "function" &&
    typeof document.querySelectorAll === "function";

  if (hasRealDom) {
    const hasRaf = typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function";

    // Damped harmonic spring solver (Ola / Motion / Shifty inspired) with 0Hz idle sleep
    function createSpring(initial, opts = {}) {
      const stiffness = opts.stiffness ?? 260;
      const damping = opts.damping ?? 26;
      const mass = opts.mass ?? 1;
      const precision = opts.precision ?? 0.001;
      let value = initial;
      let target = initial;
      let velocity = 0;
      let rafId = 0;
      let lastTs = 0;

      function step(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min((ts - lastTs) / 1000, 0.04);
        lastTs = ts;
        const force = -stiffness * (value - target);
        const damper = -damping * velocity;
        const accel = (force + damper) / mass;
        velocity += accel * dt;
        value += velocity * dt;
        if (Math.abs(value - target) < precision && Math.abs(velocity) < precision) {
          value = target;
          velocity = 0;
          rafId = 0;
          lastTs = 0;
          if (opts.onUpdate) opts.onUpdate(value);
          return;
        }
        if (opts.onUpdate) opts.onUpdate(value);
        rafId = requestAnimationFrame(step);
      }

      return {
        set(next, immediate = false) {
          target = next;
          if (immediate || reducedMotion || !hasRaf) {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
            lastTs = 0;
            value = next;
            velocity = 0;
            if (opts.onUpdate) opts.onUpdate(value);
            return;
          }
          if (!rafId) {
            lastTs = 0;
            rafId = requestAnimationFrame(step);
          }
        },
        get() { return value; }
      };
    }

    const COPY_ICON_SVG =
      '<svg class="cb-ico cb-ico-copy" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/>' +
      '<path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/>' +
      '</svg>' +
      '<svg class="cb-ico cb-ico-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3.2 8.4 6.4 11.6 12.8 4.6"/>' +
      '</svg>';

    async function copyPlainText(text, fallbackEl) {
      try {
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
          throw new Error("clipboard_unavailable");
        }
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        if (fallbackEl && typeof window.getSelection === "function" && typeof document.createRange === "function") {
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(fallbackEl);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
        return false;
      }
    }

    function escapeCmdHtml(str) {
      return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function highlightCommand(cmd) {
      const tokens = String(cmd || "").split(/(\s+|&&|\|)/);
      let expectBin = true;
      return tokens.map(tok => {
        if (!tok) return "";
        if (/^\s+$/.test(tok)) return tok;
        if (tok === "&&" || tok === "|") {
          expectBin = true;
          return `<span class="cb-op">${escapeCmdHtml(tok)}</span>`;
        }
        if (expectBin) {
          expectBin = false;
          return `<span class="cb-bin">${escapeCmdHtml(tok)}</span>`;
        }
        return `<span class="cb-arg">${escapeCmdHtml(tok)}</span>`;
      }).join("");
    }

    // 1. Wire all .dl-copybar instances (with optional spring-gliding tabs)
    const copybars = Array.from(document.querySelectorAll("[data-dl-copybar]"));
    for (const bar of copybars) {
      const codeEl = bar.querySelector("[data-dl-copy-code]");
      const btn = bar.querySelector("[data-dl-copy-btn]");
      const labelEl = btn ? btn.querySelector("[data-dl-copy-label]") : null;
      const shell = bar.querySelector(".dl-copybar-shell");
      const noteEl = bar.querySelector("[data-dl-copy-note]");
      const tabsWrap = bar.querySelector(".dl-copybar-tabs");
      const tabs = Array.from(bar.querySelectorAll("[data-dl-copy-tab]"));
      let resetTimer = 0;

      let currentCommand = (bar.getAttribute("data-dl-command") || (codeEl ? codeEl.textContent : "") || "").trim();
      if (codeEl && currentCommand && !codeEl.querySelector("span")) {
        codeEl.innerHTML = highlightCommand(currentCommand);
      }

      // Spring-gliding tab pill
      if (tabsWrap && tabs.length > 1) {
        const glider = document.createElement("span");
        glider.className = "dl-copybar-glider";
        glider.setAttribute("aria-hidden", "true");
        tabsWrap.prepend(glider);
        tabsWrap.classList.add("has-glider");

        const xSpring = createSpring(0, {
          stiffness: 360,
          damping: 30,
          onUpdate(v) { glider.style.transform = `translate3d(${v.toFixed(2)}px, 0, 0)`; }
        });
        const wSpring = createSpring(0, {
          stiffness: 360,
          damping: 30,
          onUpdate(v) { glider.style.width = `${Math.max(0, v).toFixed(2)}px`; }
        });

        function moveGlider(activeTab, immediate = false) {
          if (!activeTab) return;
          const wrapRect = tabsWrap.getBoundingClientRect();
          const tabRect = activeTab.getBoundingClientRect();
          if (tabRect.width <= 0) return;
          const nextX = tabRect.left - wrapRect.left - 2;
          xSpring.set(nextX, immediate);
          wSpring.set(tabRect.width, immediate);
          glider.classList.add("is-ready");
        }

        const initialActive = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
        if (hasRaf) requestAnimationFrame(() => moveGlider(initialActive, true));
        window.addEventListener("resize", () => {
          const cur = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
          moveGlider(cur, true);
        });

        for (const tab of tabs) {
          tab.addEventListener("click", () => {
            const nextCmd = (tab.getAttribute("data-dl-cmd") || "").trim();
            const nextNote = tab.getAttribute("data-dl-note") || "";
            if (nextCmd) {
              currentCommand = nextCmd;
              bar.setAttribute("data-dl-command", nextCmd);
              if (codeEl) codeEl.innerHTML = highlightCommand(nextCmd);
            }
            if (noteEl && nextNote) noteEl.textContent = nextNote;
            for (const other of tabs) {
              const isCurrent = other === tab;
              other.classList.toggle("is-active", isCurrent);
              other.setAttribute("aria-pressed", String(isCurrent));
            }
            bar.classList.remove("is-copied");
            if (labelEl) labelEl.textContent = "Copy";
            moveGlider(tab, false);
          });
        }
      }

      async function triggerCopy(ev) {
        if (ev) ev.stopPropagation();
        const ok = await copyPlainText(currentCommand, codeEl);
        if (resetTimer) clearTimeout(resetTimer);
        if (ok) {
          bar.classList.add("is-copied");
          if (labelEl) labelEl.textContent = "Copied";
          if (btn) btn.setAttribute("aria-label", "Copied command to clipboard");
          resetTimer = setTimeout(() => {
            bar.classList.remove("is-copied");
            if (labelEl) labelEl.textContent = "Copy";
            if (btn) btn.setAttribute("aria-label", "Copy command");
          }, 1900);
        } else {
          if (labelEl) labelEl.textContent = "Select";
          resetTimer = setTimeout(() => {
            if (labelEl) labelEl.textContent = "Copy";
          }, 2200);
        }
      }

      btn?.addEventListener("click", triggerCopy);
      shell?.addEventListener("click", ev => {
        if (ev.target instanceof Element && ev.target.closest("button")) return;
        const sel = window.getSelection ? String(window.getSelection()) : "";
        if (sel.length > 0) return;
        triggerCopy(ev);
      });
    }

    // 2. Auto-enhance plain <pre><code> blocks across decapod.html, status, specs, assurance
    const rawPres = Array.from(document.querySelectorAll("pre.context-cli-pre, pre.dl-code-block, .specs-code pre, .specs-article pre"));
    for (const pre of rawPres) {
      if (pre.closest(".dl-code-chrome") || pre.closest(".docs-code-block") || pre.closest("[data-dl-copybar]")) continue;
      const code = pre.querySelector("code");
      if (!code || !pre.parentNode) continue;
      const wrapper = document.createElement("div");
      wrapper.className = "dl-code-chrome";
      const head = document.createElement("div");
      head.className = "dl-code-chrome-head";
      const text = (code.textContent || "").trim();
      const langLabel = text.startsWith("{") ? "json" : (text.startsWith("curl ") || text.startsWith("decapod ") || text.startsWith("brew ")) ? "sh" : "code";
      const langEl = document.createElement("span");
      langEl.className = "dl-code-chrome-lang";
      langEl.textContent = langLabel;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dl-copybar-btn";
      btn.setAttribute("aria-label", "Copy snippet");
      btn.innerHTML = `${COPY_ICON_SVG}<span data-dl-copy-label>Copy</span>`;
      head.appendChild(langEl);
      head.appendChild(btn);
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(head);
      wrapper.appendChild(pre);

      let timer = 0;
      btn.addEventListener("click", async () => {
        const ok = await copyPlainText(code.textContent || "", code);
        const lbl = btn.querySelector("[data-dl-copy-label]");
        if (timer) clearTimeout(timer);
        if (ok) {
          btn.classList.add("is-copied");
          if (lbl) lbl.textContent = "Copied";
          timer = setTimeout(() => {
            btn.classList.remove("is-copied");
            if (lbl) lbl.textContent = "Copy";
          }, 1800);
        } else if (lbl) {
          lbl.textContent = "Select";
          timer = setTimeout(() => { lbl.textContent = "Copy"; }, 1800);
        }
      });
    }

    // 3. AffectUI / Lume damped spring pointer spotlight & subtle 3D cinema tilt (0Hz idle)
    const finePointer =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    if (!reducedMotion && finePointer) {
      for (const el of document.querySelectorAll("[data-dl-spotlight]")) {
        const sx = createSpring(50, { stiffness: 180, damping: 24, onUpdate: v => el.style.setProperty("--mx", `${v.toFixed(1)}%`) });
        const sy = createSpring(20, { stiffness: 180, damping: 24, onUpdate: v => el.style.setProperty("--my", `${v.toFixed(1)}%`) });
        el.addEventListener("pointermove", ev => {
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return;
          sx.set(((ev.clientX - r.left) / r.width) * 100);
          sy.set(((ev.clientY - r.top) / r.height) * 100);
        });
      }

      for (const frame of document.querySelectorAll("[data-dl-tilt]")) {
        let activeTilt = false;
        const rx = createSpring(0, {
          stiffness: 210,
          damping: 24,
          onUpdate(v) {
            frame.style.setProperty("--rx", `${v.toFixed(2)}deg`);
            if (!activeTilt && Math.abs(v) < 0.02 && Math.abs(ry.get()) < 0.02) frame.classList.remove("is-tilting");
          }
        });
        const ry = createSpring(0, {
          stiffness: 210,
          damping: 24,
          onUpdate(v) {
            frame.style.setProperty("--ry", `${v.toFixed(2)}deg`);
            if (!activeTilt && Math.abs(v) < 0.02 && Math.abs(rx.get()) < 0.02) frame.classList.remove("is-tilting");
          }
        });
        frame.addEventListener("pointermove", ev => {
          const r = frame.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return;
          activeTilt = true;
          frame.classList.add("is-tilting");
          const nx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
          const ny = ((ev.clientY - r.top) / r.height - 0.5) * 2;
          rx.set(-ny * 4.2);
          ry.set(nx * 5.2);
        });
        frame.addEventListener("pointerleave", () => {
          activeTilt = false;
          rx.set(0);
          ry.set(0);
        });
      }
    }

    // 4. Choreographed viewport entrance reveals (Anime / Motion inspired)
    const revealEls = Array.from(document.querySelectorAll("[data-dl-reveal]"));
    if (revealEls.length > 0 && !reducedMotion && typeof IntersectionObserver === "function") {
      document.documentElement.classList.add("dl-motion-ready");
      const revObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revObserver.unobserve(entry.target);
          }
        }
      }, { threshold: 0.08, rootMargin: "0px 0px -36px 0px" });
      for (const el of revealEls) revObserver.observe(el);
    }

    // 5. Manim / Two.js Procedural Orbital Provenance Manifold Canvas (products.html hero)
    const manifoldCanvas = document.getElementById("productsManifoldCanvas");
    if (manifoldCanvas && typeof manifoldCanvas.getContext === "function") {
      const ctx = manifoldCanvas.getContext("2d");
      if (ctx) {
        let width = 0;
        let height = 0;
        let dpr = 1;
        let running = false;
        let rafId = 0;
        let pointerX = 0;
        let pointerY = 0;
        let smoothX = 0;
        let smoothY = 0;

        const nodes = [
          { r: 0.22, speed: 0.16, angle: 0.35, color: "#ff5a36", size: 4.5 },
          { r: 0.22, speed: 0.16, angle: 3.45, color: "#f7f6f2", size: 3.2 },
          { r: 0.34, speed: -0.11, angle: 1.2, color: "#ff7e5f", size: 4.0 },
          { r: 0.34, speed: -0.11, angle: 4.1, color: "#95a8ff", size: 3.5 },
          { r: 0.46, speed: 0.08, angle: 2.35, color: "#38f2c2", size: 4.2 },
          { r: 0.46, speed: 0.08, angle: 5.45, color: "#f7f6f2", size: 3.0 }
        ];

        function resizeCanvas() {
          const rect = manifoldCanvas.getBoundingClientRect();
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          width = Math.max(1, Math.floor(rect.width));
          height = Math.max(1, Math.floor(rect.height));
          manifoldCanvas.width = Math.floor(width * dpr);
          manifoldCanvas.height = Math.floor(height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function drawFrame(tSec) {
          ctx.clearRect(0, 0, width, height);
          smoothX += (pointerX - smoothX) * 0.06;
          smoothY += (pointerY - smoothY) * 0.06;

          const cx = width * 0.74 + smoothX * 22;
          const cy = height * 0.48 + smoothY * 16;
          const baseR = Math.min(width, height) * 0.86;

          // Concentric architectural proof rings
          for (const ratio of [0.22, 0.34, 0.46, 0.58]) {
            ctx.beginPath();
            ctx.arc(cx, cy, baseR * ratio, 0, Math.PI * 2);
            ctx.strokeStyle = ratio === 0.34 ? "rgba(255, 90, 54, 0.19)" : "rgba(255, 255, 255, 0.075)";
            ctx.lineWidth = ratio === 0.34 ? 1.25 : 1;
            ctx.stroke();
          }

          // Compute live orbital node positions
          const pts = nodes.map(n => {
            const a = n.angle + tSec * n.speed;
            return {
              x: cx + Math.cos(a) * baseR * n.r,
              y: cy + Math.sin(a) * baseR * n.r * 0.86,
              color: n.color,
              size: n.size
            };
          });

          // Causal Bezier geodesics connecting nodes + traveling proof pulses
          const edges = [[0, 2], [2, 4], [1, 3], [3, 5], [0, 3], [2, 5]];
          for (let i = 0; i < edges.length; i++) {
            const a = pts[edges[i][0]];
            const b = pts[edges[i][1]];
            const mx = (a.x + b.x) * 0.5 + (cx - (a.x + b.x) * 0.5) * 0.25;
            const my = (a.y + b.y) * 0.5 + (cy - (a.y + b.y) * 0.5) * 0.25;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(mx, my, b.x, b.y);
            ctx.strokeStyle = i % 2 === 0 ? "rgba(255, 90, 54, 0.22)" : "rgba(244, 243, 239, 0.11)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Traveling kinetic proof pulse along Bezier geodesic
            const p = (tSec * (0.28 + i * 0.04) + i * 0.31) % 1;
            const inv = 1 - p;
            const px = inv * inv * a.x + 2 * inv * p * mx + p * p * b.x;
            const py = inv * inv * a.y + 2 * inv * p * my + p * p * b.y;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = i % 2 === 0 ? "rgba(255, 118, 86, 0.9)" : "rgba(56, 242, 194, 0.78)";
            ctx.fill();
          }

          // Center kernel core + orbital nodes
          const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26);
          coreGrad.addColorStop(0, "rgba(255, 90, 54, 0.65)");
          coreGrad.addColorStop(1, "rgba(255, 90, 54, 0)");
          ctx.beginPath();
          ctx.arc(cx, cy, 26, 0, Math.PI * 2);
          ctx.fillStyle = coreGrad;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = "#ff5a36";
          ctx.fill();

          for (const pt of pts) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size + 4, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fillStyle = pt.color;
            ctx.fill();
          }
        }

        function tick(ms) {
          if (!running) return;
          drawFrame(ms * 0.001);
          rafId = requestAnimationFrame(tick);
        }

        function start() {
          if (running || reducedMotion || !hasRaf) return;
          running = true;
          rafId = requestAnimationFrame(tick);
        }

        function stop() {
          running = false;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = 0;
        }

        resizeCanvas();
        drawFrame(1.4);
        window.addEventListener("resize", () => {
          resizeCanvas();
          if (reducedMotion || !running) drawFrame(1.4);
        });

        const heroEl = manifoldCanvas.parentElement;
        if (heroEl && finePointer && !reducedMotion) {
          heroEl.addEventListener("pointermove", ev => {
            const r = heroEl.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              pointerX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
              pointerY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
            }
          });
        }

        if (!reducedMotion && typeof IntersectionObserver === "function") {
          const canvasObs = new IntersectionObserver(entries => {
            for (const entry of entries) {
              if (entry.isIntersecting && !document.hidden) start();
              else stop();
            }
          }, { threshold: 0.05 });
          canvasObs.observe(manifoldCanvas);
          document.addEventListener("visibilitychange", () => {
            if (document.hidden) stop();
            else start();
          });
        }
      }
    }

    // ------------------------------------------------------------------
    // 6. Site-wide in-place "Talk to us" Google Calendar / Google Meet
    //    dropdown drawer (drops down over the current page without
    //    navigating away or losing the user's scroll position).
    // ------------------------------------------------------------------
    const TALK_DIRECT_URL = "https://calendar.app.google/2L9E96tMC2EVGoQR8";
    const TALK_EMBED_URL = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ3UB_EkS1OHgkKCKw5lHN1I_A1AJp6u6R6jOw0MPBPFNP1ac2_cFV0bbK32nRgcpTVsj-blyxaK?gv=true";

    function isContactPage() {
      try {
        const p = window.location && window.location.pathname ? window.location.pathname : "";
        return p === "/contact" || p === "/contact/" || p === "/contact/index.html";
      } catch {
        return false;
      }
    }

    function detectVisitorTimezone() {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return typeof tz === "string" && tz.length > 0 && tz.length <= 64 ? tz : "UTC";
      } catch {
        return "UTC";
      }
    }

    let talkBackdrop = null;
    let talkDrawer = null;
    let talkFrameMounted = false;
    let lastTalkTrigger = null;
    const GCAL_VIRTUAL_HEIGHT = 1368;

    function syncTalkFrameScale() {
      if (!talkDrawer || talkDrawer.hidden) return;
      const wrap = document.getElementById("dlTalkFrameWrap");
      if (!wrap || typeof wrap.getBoundingClientRect !== "function") return;
      if (typeof window !== "undefined" && window.innerWidth <= 720) {
        wrap.style.removeProperty("--dl-cal-scale");
        return;
      }
      const rect = wrap.getBoundingClientRect();
      if (rect && rect.height > 120) {
        const scale = Math.min(0.76, Math.max(0.46, rect.height / GCAL_VIRTUAL_HEIGHT));
        wrap.style.setProperty("--dl-cal-scale", scale.toFixed(4));
      }
    }

    function closeTalkDrawer() {
      if (!talkBackdrop || !talkDrawer) return;
      talkBackdrop.classList.remove("is-open");
      talkDrawer.classList.remove("is-open");
      talkBackdrop.hidden = true;
      talkDrawer.hidden = true;
      document.documentElement.classList.remove("dl-talk-open");
      if (lastTalkTrigger && typeof lastTalkTrigger.focus === "function") {
        lastTalkTrigger.setAttribute("aria-expanded", "false");
        lastTalkTrigger.focus();
      }
    }

    function ensureTalkDrawer() {
      if (talkDrawer && talkBackdrop) return;
      const tz = detectVisitorTimezone();

      talkBackdrop = document.createElement("div");
      talkBackdrop.id = "dlTalkCalendarBackdrop";
      talkBackdrop.className = "dl-talk-backdrop";
      talkBackdrop.hidden = true;
      talkBackdrop.addEventListener("click", closeTalkDrawer);

      talkDrawer = document.createElement("section");
      talkDrawer.id = "dlTalkCalendarDrawer";
      talkDrawer.className = "dl-talk-drawer";
      talkDrawer.setAttribute("role", "dialog");
      talkDrawer.setAttribute("aria-modal", "true");
      talkDrawer.setAttribute("aria-labelledby", "dlTalkDrawerTitle");
      talkDrawer.hidden = true;

      const head = document.createElement("div");
      head.className = "dl-talk-head";

      const headLeft = document.createElement("div");
      headLeft.className = "dl-talk-head-copy";

      const avatar = document.createElement("img");
      avatar.className = "dl-founder-avatar dl-founder-avatar-sm";
      avatar.src = "/assets/founder-alex-raber.webp";
      avatar.alt = "Alex H. Raber";
      avatar.width = 32;
      avatar.height = 32;

      const headText = document.createElement("div");
      headText.className = "dl-talk-head-text";

      const headRow = document.createElement("div");
      headRow.className = "dl-talk-head-row";

      const liveDot = document.createElement("span");
      liveDot.className = "dl-talk-dot";
      liveDot.setAttribute("aria-hidden", "true");

      const title = document.createElement("h2");
      title.id = "dlTalkDrawerTitle";
      title.className = "dl-talk-title";
      title.textContent = "30-min Founder Call";

      const who = document.createElement("span");
      who.className = "dl-talk-who";
      who.textContent = "· Alex H. Raber · 30 min";

      headRow.appendChild(liveDot);
      headRow.appendChild(title);
      headRow.appendChild(who);

      const sub = document.createElement("p");
      sub.className = "dl-talk-sub";
      sub.textContent = "Architecture, agent governance, 2027 security remediation & Darkmatter Pro";

      headText.appendChild(headRow);
      headText.appendChild(sub);

      headLeft.appendChild(avatar);
      headLeft.appendChild(headText);

      const headRight = document.createElement("div");
      headRight.className = "dl-talk-head-actions";

      const tzChip = document.createElement("span");
      tzChip.className = "dl-talk-tz";
      tzChip.textContent = tz;

      const startPro = document.createElement("a");
      startPro.className = "dl-talk-pro-cta";
      startPro.href = "https://decapodlabs.ai/darkmatter/?intent=onboard&purchase_contract=darkmatter_pro&source=web&seats=1&billing=month";
      startPro.textContent = "Start Darkmatter Pro ($50/mo) →";

      const extLink = document.createElement("a");
      extLink.className = "dl-talk-ext";
      extLink.href = TALK_DIRECT_URL;
      extLink.target = "_blank";
      extLink.rel = "noopener noreferrer";
      extLink.textContent = "New tab ↗";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dl-talk-close";
      closeBtn.setAttribute("aria-label", "Close scheduling calendar");
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", closeTalkDrawer);

      headRight.appendChild(tzChip);
      headRight.appendChild(startPro);
      headRight.appendChild(extLink);
      headRight.appendChild(closeBtn);

      head.appendChild(headLeft);
      head.appendChild(headRight);

      const body = document.createElement("div");
      body.className = "dl-talk-body";

      const frameWrap = document.createElement("div");
      frameWrap.className = "dl-talk-frame-wrap";
      frameWrap.id = "dlTalkFrameWrap";

      const loadingMsg = document.createElement("div");
      loadingMsg.className = "dl-talk-loading";
      loadingMsg.id = "dlTalkLoading";
      loadingMsg.textContent = "Loading live availability...";
      frameWrap.appendChild(loadingMsg);

      body.appendChild(frameWrap);

      talkDrawer.appendChild(head);
      talkDrawer.appendChild(body);

      document.body.appendChild(talkBackdrop);
      document.body.appendChild(talkDrawer);

      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("resize", syncTalkFrameScale, { passive: true });
      }
    }

    function openTalkDrawer(trigger) {
      ensureTalkDrawer();
      lastTalkTrigger = trigger || null;
      if (lastTalkTrigger) lastTalkTrigger.setAttribute("aria-expanded", "true");

      if (!talkFrameMounted) {
        talkFrameMounted = true;
        const wrap = document.getElementById("dlTalkFrameWrap");
        const loading = document.getElementById("dlTalkLoading");
        const bookingApiMeta = document.querySelector('meta[name="decapod-booking-api"]');
        const bookingApiUrl = (bookingApiMeta && bookingApiMeta.getAttribute("content")) ||
          (window.__DECAPOD_BOOKING_CONFIG__ && window.__DECAPOD_BOOKING_CONFIG__.apiUrl) || "";

        function mountCalFrameWithClackMasks() {
          if (!wrap) return;
          const iframe = document.createElement("iframe");
          iframe.className = "dl-talk-frame";
          iframe.title = "Decapod Labs founder discovery call scheduling";
          iframe.referrerPolicy = "strict-origin-when-cross-origin";
          iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox");
          iframe.src = TALK_EMBED_URL;

          const clackClip = document.createElement("div");
          clackClip.className = "dl-cal-mask dl-cal-mask-clack";
          clackClip.setAttribute("aria-hidden", "true");
          const clackImg = document.createElement("img");
          clackImg.src = "/assets/mascot-github-avatar.png";
          clackImg.alt = "";
          clackImg.width = 44;
          clackImg.height = 44;
          const clackCopy = document.createElement("span");
          clackCopy.className = "dl-cal-mask-clack-copy";
          clackCopy.innerHTML = "<strong>Alex H. Raber</strong><span>Decapod Labs</span>";
          clackClip.appendChild(clackImg);
          clackClip.appendChild(clackCopy);

          const brandClip = document.createElement("div");
          brandClip.className = "dl-cal-mask dl-cal-mask-brand";
          brandClip.setAttribute("aria-hidden", "true");
          const brandImg = document.createElement("img");
          brandImg.src = "/assets/logo-b.png?v=20261214-metacog";
          brandImg.alt = "";
          brandImg.width = 420;
          brandImg.height = 140;
          brandClip.appendChild(brandImg);

          const footerClip = document.createElement("div");
          footerClip.className = "dl-cal-mask dl-cal-mask-footer";
          footerClip.innerHTML = "<span>30-min engineering discovery call · Direct video link sent on confirmation · No repository credentials requested</span>";

          iframe.addEventListener("load", () => {
            if (loading) loading.hidden = true;
            iframe.classList.add("is-loaded");
            wrap.classList.add("is-loaded");
            syncTalkFrameScale();
          });
          wrap.appendChild(iframe);
          wrap.appendChild(clackClip);
          wrap.appendChild(brandClip);
          wrap.appendChild(footerClip);
        }

        // First-class native backend scheduler path when decapod-booking-api is configured;
        // fails closed into the Clack-masked zero-Google live schedule grid when unavailable.
        if (bookingApiUrl && typeof fetch === "function") {
          const tz = detectVisitorTimezone();
          fetch(bookingApiUrl.replace(/\/+$/, "") + "/slots?tz=" + encodeURIComponent(tz), { credentials: "omit" })
            .then(r => (r.ok ? r.json() : Promise.reject(new Error("booking_api_unavailable"))))
            .then(data => {
              if (!wrap || !data || !Array.isArray(data.slots) || data.slots.length === 0) {
                mountCalFrameWithClackMasks();
                return;
              }
              if (loading) loading.hidden = true;
              renderNativeTalkScheduler(wrap, bookingApiUrl, data.slots, tz);
            })
            .catch(() => mountCalFrameWithClackMasks());
        } else {
          mountCalFrameWithClackMasks();
        }
      }

      talkBackdrop.hidden = false;
      talkDrawer.hidden = false;
      document.documentElement.classList.add("dl-talk-open");
      syncTalkFrameScale();
      requestAnimationFrame(() => {
        syncTalkFrameScale();
        if (talkBackdrop) talkBackdrop.classList.add("is-open");
        if (talkDrawer) talkDrawer.classList.add("is-open");
      });
      const closeBtn = talkDrawer.querySelector(".dl-talk-close");
      if (closeBtn && typeof closeBtn.focus === "function") closeBtn.focus();
    }

    function renderNativeTalkScheduler(host, apiBase, slots, tz) {
      host.classList.add("is-native");
      const grouped = new Map();
      const dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" });
      const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
      for (const slot of slots) {
        const start = new Date(slot.start);
        if (isNaN(start.getTime())) continue;
        const dayKey = start.toLocaleDateString("en-CA", { timeZone: tz });
        if (!grouped.has(dayKey)) grouped.set(dayKey, { label: dateFmt.format(start), items: [] });
        grouped.get(dayKey).items.push({ start: slot.start, end: slot.end, label: timeFmt.format(start) });
      }
      const days = Array.from(grouped.entries());
      if (!days.length) return;
      let selectedDay = days[0][0];
      let selectedSlot = null;

      const shell = document.createElement("div");
      shell.className = "dl-native-cal";
      const rail = document.createElement("div");
      rail.className = "dl-native-cal-days";
      const grid = document.createElement("div");
      grid.className = "dl-native-cal-slots";
      const form = document.createElement("form");
      form.className = "dl-native-cal-form";
      form.hidden = true;
      form.innerHTML =
        '<div class="dl-native-cal-picked" data-picked></div>' +
        '<label>Name<input name="name" required maxlength="120" autocomplete="name" placeholder="Your name"></label>' +
        '<label>Work email<input name="email" type="email" required maxlength="200" autocomplete="email" placeholder="you@company.com"></label>' +
        '<label>Topic (optional, no credentials)<input name="topic" maxlength="400" placeholder="Multi-agent governance, Darkmatter Pro, architecture"></label>' +
        '<div class="dl-native-cal-form-actions"><button type="submit" class="btn btn-dm-blue">Confirm 30-min call →</button><span class="dl-native-cal-status" data-status role="status"></span></div>';

      function paint() {
        rail.replaceChildren();
        for (const [k, d] of days) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "dl-native-day-btn" + (k === selectedDay ? " is-active" : "");
          b.textContent = d.label;
          b.addEventListener("click", () => { selectedDay = k; selectedSlot = null; form.hidden = true; paint(); });
          rail.appendChild(b);
        }
        grid.replaceChildren();
        const cur = grouped.get(selectedDay);
        for (const it of cur ? cur.items : []) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "dl-native-slot-btn" + (selectedSlot && selectedSlot.start === it.start ? " is-active" : "");
          b.textContent = it.label;
          b.addEventListener("click", () => {
            selectedSlot = it;
            const picked = form.querySelector("[data-picked]");
            if (picked) picked.textContent = cur.label + " · " + it.label + " (" + tz + ")";
            form.hidden = false;
            paint();
          });
          grid.appendChild(b);
        }
      }

      form.addEventListener("submit", async ev => {
        ev.preventDefault();
        if (!selectedSlot) return;
        const st = form.querySelector("[data-status]");
        const fd = new FormData(form);
        const payload = {
          start: selectedSlot.start,
          end: selectedSlot.end,
          timeZone: tz,
          name: String(fd.get("name") || "").trim(),
          email: String(fd.get("email") || "").trim(),
          topic: String(fd.get("topic") || "").trim(),
          idempotencyKey: "dl_" + selectedSlot.start + "_" + String(fd.get("email") || "").trim().toLowerCase(),
        };
        if (st) st.textContent = "Scheduling…";
        try {
          const res = await fetch(apiBase.replace(/\/+$/, "") + "/book", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error("booking_failed");
          const out = await res.json();
          if (st) st.textContent = out && out.meetingUrl ? "Confirmed. Invite sent." : "Confirmed. Calendar invite sent.";
        } catch {
          if (st) st.textContent = "Unable to confirm slot right now. Use Direct link above.";
        }
      });

      const hostHead = document.createElement("div");
      hostHead.className = "dl-native-cal-host";
      hostHead.innerHTML =
        '<img src="/assets/mascot-github-avatar.png" alt="Clack mascot" width="44" height="44">' +
        '<div><strong>Decapod Labs · Engineering Discovery Call</strong><span>30 min · Live video link sent on confirmation · ' + tz + '</span></div>';

      shell.appendChild(hostHead);
      shell.appendChild(rail);
      shell.appendChild(grid);
      shell.appendChild(form);
      host.replaceChildren(shell);
      paint();
    }

    if (!isContactPage() && typeof document.addEventListener === "function" && typeof document.createElement === "function") {
      const talkSelectors = 'a.nav-talk, a[data-dl-talk-trigger], a.dl-btn[href="/contact/"], a.hero-text-link[href="/contact/"], a.btn[href="/contact/"], a.text-link[href="/contact/"]';
      for (const link of document.querySelectorAll(talkSelectors)) {
        link.setAttribute("aria-haspopup", "dialog");
        link.setAttribute("aria-expanded", "false");
        link.setAttribute("aria-controls", "dlTalkCalendarDrawer");
        link.addEventListener("click", ev => {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
          ev.preventDefault();
          openTalkDrawer(link);
        });
      }
      document.addEventListener("keydown", ev => {
        if (ev.key === "Escape" && talkDrawer && !talkDrawer.hidden) {
          ev.preventDefault();
          closeTalkDrawer();
        }
      });
    }

    // ------------------------------------------------------------------
    // 7. Passive header elevation, long-form reading progress filament
    //    (0Hz at rest), and zero-dependency Cmd+K command palette.
    // ------------------------------------------------------------------
    if (typeof document.addEventListener === "function" && typeof document.createElement === "function") {
      const navEl = document.querySelector("header.nav");
      const isLongForm = document.body && (
        document.body.classList.contains("tecr-page") ||
        document.body.classList.contains("decapod-page") ||
        document.body.classList.contains("trust-page") ||
        document.body.classList.contains("research-page") ||
        document.body.classList.contains("rollback-page")
      );
      let progressBar = null;
      if (isLongForm && !reducedMotion) {
        progressBar = document.createElement("div");
        progressBar.id = "dlReadProgress";
        progressBar.className = "dl-read-progress";
        progressBar.setAttribute("aria-hidden", "true");
        document.body.appendChild(progressBar);
      }

      let scrollTicking = false;
      function syncScrollChrome() {
        scrollTicking = false;
        const y = window.scrollY || 0;
        if (navEl) navEl.classList.toggle("is-scrolled", y > 16);
        if (progressBar) {
          const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          const ratio = Math.max(0, Math.min(1, y / maxScroll));
          progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
          progressBar.classList.toggle("is-active", y > 40);
        }
      }
      window.addEventListener("scroll", () => {
        if (scrollTicking) return;
        scrollTicking = true;
        if (hasRaf) requestAnimationFrame(syncScrollChrome);
        else syncScrollChrome();
      }, { passive: true });
      syncScrollChrome();

      // Zero-dependency Cmd+K / Ctrl+K command palette
      const CMD_ITEMS = [
        { title: "Install Darkmatter · Free Local", sub: "brew install decapodlabs/tap/darkmatter && darkmatter", tag: "INSTALL", href: "/#quickstart" },
        { title: "Start Darkmatter Pro ($50/mo)", sub: "Direct purchase checkout · $50/mo Contributor · $20/mo Observer", tag: "ACTION", href: "https://decapodlabs.ai/darkmatter/?intent=onboard&purchase_contract=darkmatter_pro&source=web&seats=1&billing=month" },
        { title: "Pricing & Purchasing Estimator", sub: "Model multi-repo seats, annual 8% savings & approval briefs", tag: "PRICING", href: "/pricing/" },
        { title: "Explore Darkmatter in browser", sub: "Know your software · Live spatial engineering plane", tag: "ACTION", href: "https://decapodlabs.ai/darkmatter/" },
        { title: "Book 30-min call", sub: "Drop down live scheduling drawer right here", tag: "ACTION", action: "talk" },
        { title: "GATE: Cross-Host Governance Proof", sub: "Founder research essay · Omnigent + Decapod + Memoria", tag: "ESSAY", href: "/gate/" },
        { title: "Darkmatter", sub: "Spatial workspace & change provenance", tag: "PRODUCT", href: "https://decapodlabs.ai/darkmatter/" },
        { title: "Decapod Kernel", sub: "Local-first Rust metacognitive governance", tag: "PRODUCT", href: "/decapod.html" },
        { title: "Clack for macOS", sub: "Playable deep-sea multi-agent workshop", tag: "PRODUCT", href: "/clack/index.html" },
        { title: "Memoria", sub: "Git-native second brain across AI clients", tag: "PRODUCT", href: "/docs/memoria/" },
        { title: "Amnion", sub: "Voice & terminal AI operator in Darkmatter", tag: "PRODUCT", href: "/docs/darkmatter/amnion-and-tui/" },
        { title: "All Products", sub: "Compare Darkmatter, Decapod, Clack & Memoria", tag: "PAGE", href: "/products.html" },
        { title: "For Engineering Teams", sub: "Shared custody rollout & commercial matrix", tag: "PAGE", href: "/enterprise/" },
        { title: "Documentation Hub", sub: "Guides for Memoria, Decapod & Darkmatter", tag: "DOCS", href: "/docs/" },
        { title: "Research & Essays", sub: "Technical reports, cases & founder thesis", tag: "RESEARCH", href: "/research/" },
        { title: "The Last Rollback", sub: "Synthetic rollback policy study & replay", tag: "RESEARCH", href: "/research/rollback/" },
        { title: "Benchmarks & Evaluations", sub: "Recorded benchmark & verification artifacts", tag: "RESEARCH", href: "/research/benchmarks/" },
        { title: "Let the Agent Work.", sub: "Founder essay · Alex H. Raber", tag: "ESSAY", href: "/ltaw/" },
        { title: "The Right to Walk Away.", sub: "Founder essay · Alex H. Raber", tag: "ESSAY", href: "/trwa.html" },
        { title: "Memoria Films", sub: "Watch all four Memoria short films", tag: "FILMS", href: "/films/" },
        { title: "Open Specifications", sub: "Extension SDK, Causal Inquisition & Crypto", tag: "SPECS", href: "/specs/" },
        { title: "Trust & Privacy Contract", sub: "Zero covert analytics & declared egress", tag: "TRUST", href: "/trust/index.html" },
        { title: "System Status", sub: "Live sanitized readiness readback", tag: "STATUS", href: "/status/" }
      ];

      let cmdBackdrop = null;
      let cmdDialog = null;
      let cmdInput = null;
      let cmdList = null;
      let cmdVisible = [];
      let cmdIdx = 0;
      let cmdReturnFocus = null;

      function closeCmdPalette() {
        if (!cmdDialog || !cmdBackdrop) return;
        cmdBackdrop.hidden = true;
        cmdDialog.hidden = true;
        if (cmdReturnFocus && typeof cmdReturnFocus.focus === "function") cmdReturnFocus.focus();
      }

      function executeCmdItem(item) {
        if (!item) return;
        closeCmdPalette();
        if (item.action === "talk") {
          if (isContactPage()) {
            const el = document.getElementById("discovery-call");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          } else {
            openTalkDrawer(cmdReturnFocus);
          }
          return;
        }
        if (item.href) window.location.href = item.href;
      }

      function renderCmdList(query) {
        if (!cmdList) return;
        const q = (query || "").trim().toLowerCase();
        cmdVisible = !q ? CMD_ITEMS : CMD_ITEMS.filter(it =>
          (it.title + " " + it.sub + " " + it.tag).toLowerCase().includes(q)
        );
        cmdIdx = 0;
        cmdList.replaceChildren();
        if (cmdVisible.length === 0) {
          const empty = document.createElement("div");
          empty.className = "dl-cmd-foot";
          empty.textContent = "No matching destination. Press Esc to close.";
          cmdList.appendChild(empty);
          return;
        }
        cmdVisible.forEach((item, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dl-cmd-item" + (i === 0 ? " is-selected" : "");
          const left = document.createElement("span");
          const t = document.createElement("span");
          t.className = "dl-cmd-item-title";
          t.textContent = item.title;
          const s = document.createElement("span");
          s.className = "dl-cmd-item-sub";
          s.textContent = item.sub;
          left.appendChild(t);
          left.appendChild(s);
          const tag = document.createElement("span");
          tag.className = "dl-cmd-item-tag";
          tag.textContent = item.tag;
          btn.appendChild(left);
          btn.appendChild(tag);
          btn.addEventListener("mouseenter", () => {
            cmdIdx = i;
            highlightCmdSelection();
          });
          btn.addEventListener("click", () => executeCmdItem(item));
          cmdList.appendChild(btn);
        });
      }

      function highlightCmdSelection() {
        if (!cmdList) return;
        const items = cmdList.querySelectorAll(".dl-cmd-item");
        items.forEach((el, i) => {
          el.classList.toggle("is-selected", i === cmdIdx);
          if (i === cmdIdx && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ block: "nearest" });
          }
        });
      }

      function openCmdPalette(trigger) {
        if (!cmdDialog) {
          cmdBackdrop = document.createElement("div");
          cmdBackdrop.id = "dlCmdBackdrop";
          cmdBackdrop.className = "dl-cmd-backdrop";
          cmdBackdrop.hidden = true;
          cmdBackdrop.addEventListener("click", closeCmdPalette);

          cmdDialog = document.createElement("section");
          cmdDialog.id = "dlCmdDialog";
          cmdDialog.className = "dl-cmd-dialog";
          cmdDialog.setAttribute("role", "dialog");
          cmdDialog.setAttribute("aria-modal", "true");
          cmdDialog.setAttribute("aria-label", "Quick jump command palette");
          cmdDialog.hidden = true;

          const inputRow = document.createElement("div");
          inputRow.className = "dl-cmd-input-row";
          cmdInput = document.createElement("input");
          cmdInput.type = "search";
          cmdInput.className = "dl-cmd-input";
          cmdInput.placeholder = "Jump to product, essay, research, or book a call...";
          cmdInput.setAttribute("aria-label", "Filter destinations");
          const escHint = document.createElement("span");
          escHint.className = "dl-cmd-kbd";
          escHint.textContent = "ESC";
          inputRow.appendChild(cmdInput);
          inputRow.appendChild(escHint);

          cmdList = document.createElement("div");
          cmdList.className = "dl-cmd-list";

          const foot = document.createElement("div");
          foot.className = "dl-cmd-foot";
          foot.textContent = "↑↓ navigate · ↵ open · Cmd+K anywhere";

          cmdDialog.appendChild(inputRow);
          cmdDialog.appendChild(cmdList);
          cmdDialog.appendChild(foot);
          document.body.appendChild(cmdBackdrop);
          document.body.appendChild(cmdDialog);

          cmdInput.addEventListener("input", () => renderCmdList(cmdInput.value));
          cmdInput.addEventListener("keydown", ev => {
            if (ev.key === "ArrowDown") {
              ev.preventDefault();
              if (cmdVisible.length) { cmdIdx = (cmdIdx + 1) % cmdVisible.length; highlightCmdSelection(); }
            } else if (ev.key === "ArrowUp") {
              ev.preventDefault();
              if (cmdVisible.length) { cmdIdx = (cmdIdx - 1 + cmdVisible.length) % cmdVisible.length; highlightCmdSelection(); }
            } else if (ev.key === "Enter") {
              ev.preventDefault();
              executeCmdItem(cmdVisible[cmdIdx]);
            } else if (ev.key === "Escape") {
              ev.preventDefault();
              closeCmdPalette();
            }
          });
        }
        cmdReturnFocus = trigger || document.activeElement;
        cmdInput.value = "";
        renderCmdList("");
        cmdBackdrop.hidden = false;
        cmdDialog.hidden = false;
        cmdInput.focus();
      }

      // Subtle keyboard shortcut affordance in footer bottom bar
      const footerBottom = document.querySelector(".footer-bottom");
      if (footerBottom && !footerBottom.querySelector(".dl-cmd-footer-trigger")) {
        const triggerBtn = document.createElement("button");
        triggerBtn.type = "button";
        triggerBtn.className = "dl-cmd-footer-trigger";
        triggerBtn.setAttribute("aria-label", "Open quick jump command palette");
        triggerBtn.textContent = "Jump · ⌘K";
        triggerBtn.addEventListener("click", () => openCmdPalette(triggerBtn));
        footerBottom.appendChild(triggerBtn);
      }

      document.addEventListener("keydown", ev => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
          const active = document.activeElement;
          const isInput = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable);
          if (isInput && active !== cmdInput) return;
          ev.preventDefault();
          if (cmdDialog && !cmdDialog.hidden) closeCmdPalette();
          else openCmdPalette(active);
        } else if (ev.key === "Escape" && cmdDialog && !cmdDialog.hidden) {
          ev.preventDefault();
          closeCmdPalette();
        }
      });

      // ------------------------------------------------------------------
      // 8. Site-wide responsive mobile navigation drawer (<= 960px).
      //    Progressive enhancement: works across every site-owned HTML page
      //    while keeping full navigation accessible when JavaScript is off.
      // ------------------------------------------------------------------
      if (
        navEl &&
        typeof navEl.querySelector === "function" &&
        document.body &&
        typeof document.body.appendChild === "function" &&
        document.documentElement &&
        document.documentElement.classList
      ) {
        const navContent = navEl.querySelector(".nav-content");
        const navLinksEl = navEl.querySelector(".nav-links");
        const navRightEl = navEl.querySelector(".nav-right-actions");
        if (navContent && navLinksEl && !document.getElementById("dlMobileNavBtn")) {
          document.documentElement.classList.add("dl-mobile-nav-ready");

          const mobileBtn = document.createElement("button");
          mobileBtn.type = "button";
          mobileBtn.id = "dlMobileNavBtn";
          mobileBtn.className = "dl-mobile-nav-btn";
          mobileBtn.setAttribute("aria-label", "Open site menu");
          mobileBtn.setAttribute("aria-expanded", "false");
          mobileBtn.setAttribute("aria-controls", "dlMobileNavDrawer");
          mobileBtn.innerHTML =
            '<span class="dl-burger-lines" aria-hidden="true"><span></span><span></span><span></span></span><span class="dl-burger-label">Menu</span>';

          if (navRightEl) {
            navRightEl.appendChild(mobileBtn);
          } else {
            navContent.appendChild(mobileBtn);
          }

          const mobileBackdrop = document.createElement("div");
          mobileBackdrop.id = "dlMobileNavBackdrop";
          mobileBackdrop.className = "dl-mobile-nav-backdrop";
          mobileBackdrop.hidden = true;

          const mobileDrawer = document.createElement("nav");
          mobileDrawer.id = "dlMobileNavDrawer";
          mobileDrawer.className = "dl-mobile-nav-drawer";
          mobileDrawer.setAttribute("aria-label", "Mobile navigation");
          mobileDrawer.hidden = true;

          const drawerHead = document.createElement("div");
          drawerHead.className = "dl-mobile-nav-head";
          drawerHead.innerHTML =
            '<a href="/" class="brand" aria-label="Decapod Labs home"><img class="site-wordmark" src="/assets/logo-b.png?v=20261214-metacog" alt="Decapod Labs" width="420" height="140"></a>' +
            '<button type="button" class="dl-mobile-nav-close" aria-label="Close site menu">✕</button>';

          const drawerBody = document.createElement("div");
          drawerBody.className = "dl-mobile-nav-body";

          const primarySection = document.createElement("div");
          primarySection.className = "dl-mobile-nav-group";
          primarySection.innerHTML =
            '<span class="dl-mobile-nav-eyebrow">NAVIGATE</span>' +
            '<div class="dl-mobile-nav-links">' +
              '<a href="/#quickstart">Install Darkmatter · Free</a>' +
              '<a href="/#features">Capabilities</a>' +
              '<a href="/#architecture">Architecture</a>' +
              '<a href="/products.html">All Products</a>' +
              '<a href="/enterprise/">For Teams</a>' +
              '<a href="/pricing/">Pricing &amp; Estimator</a>' +
              '<a href="/research/">Research &amp; Proof</a>' +
              '<a href="https://decapodlabs.ai/docs/">Documentation</a>' +
              '<a href="/trust/index.html#procurement">Procurement &amp; Trust</a>' +
            '</div>';

          const componentsSection = document.createElement("div");
          componentsSection.className = "dl-mobile-nav-group";
          componentsSection.innerHTML =
            '<span class="dl-mobile-nav-eyebrow">COMPONENTS</span>' +
            '<div class="dl-mobile-nav-products">' +
              '<a href="https://decapodlabs.ai/darkmatter/"><img src="/assets/icons/darkmatter-mark.webp" alt="" width="24" height="24"><span><strong>Darkmatter</strong><small>Spatial workspace &amp; provenance</small></span></a>' +
              '<a href="/decapod.html"><img src="/assets/icons/decapod.webp" alt="" width="24" height="24"><span><strong>Decapod</strong><small>Local-first governance kernel</small></span></a>' +
              '<a href="/#memoria"><img src="/assets/icons/memoria.webp" alt="" width="24" height="24"><span><strong>Memoria</strong><small>Git-native second brain</small></span></a>' +
              '<a href="/docs/darkmatter/amnion-and-tui/"><img src="/assets/icons/amnion.webp" alt="" width="24" height="24"><span><strong>Amnion</strong><small>Voice &amp; terminal AI operator</small></span></a>' +
              '<a href="/clack/index.html"><img src="/assets/icons/clack.webp" alt="" width="24" height="24"><span><strong>Clack</strong><small>Native macOS workshop</small></span></a>' +
            '</div>';

          const ctaSection = document.createElement("div");
          ctaSection.className = "dl-mobile-nav-cta";
          ctaSection.innerHTML =
            '<a class="btn btn-dm-blue" href="https://decapodlabs.ai/darkmatter/?intent=onboard&amp;purchase_contract=darkmatter_pro&amp;source=web&amp;seats=1&amp;billing=month">Get Darkmatter Pro →</a>' +
            '<a class="btn btn-ghost-dark" href="/pricing/">Estimate team cost →</a>' +
            '<a class="btn btn-ghost-dark" href="https://decapodlabs.ai/darkmatter/">Explore in browser →</a>' +
            '<a class="btn btn-ghost-dark" href="/contact/" data-dl-mobile-talk>Talk to us →</a>';

          drawerBody.appendChild(ctaSection);
          drawerBody.appendChild(primarySection);
          drawerBody.appendChild(componentsSection);
          mobileDrawer.appendChild(drawerHead);
          mobileDrawer.appendChild(drawerBody);
          document.body.appendChild(mobileBackdrop);
          document.body.appendChild(mobileDrawer);

          function closeMobileNav() {
            mobileBackdrop.hidden = true;
            mobileDrawer.hidden = true;
            mobileBtn.setAttribute("aria-expanded", "false");
            document.documentElement.classList.remove("dl-mobile-nav-open");
          }

          function openMobileNav() {
            mobileBackdrop.hidden = false;
            mobileDrawer.hidden = false;
            mobileBtn.setAttribute("aria-expanded", "true");
            document.documentElement.classList.add("dl-mobile-nav-open");
          }

          mobileBtn.addEventListener("click", () => {
            if (mobileDrawer.hidden) openMobileNav();
            else closeMobileNav();
          });
          mobileBackdrop.addEventListener("click", closeMobileNav);
          const closeBtn = drawerHead.querySelector(".dl-mobile-nav-close");
          if (closeBtn) closeBtn.addEventListener("click", closeMobileNav);

          const mobileTalkLink = mobileDrawer.querySelector("[data-dl-mobile-talk]");
          if (mobileTalkLink && !isContactPage()) {
            mobileTalkLink.addEventListener("click", ev => {
              ev.preventDefault();
              closeMobileNav();
              openTalkDrawer(mobileBtn);
            });
          }
          for (const link of mobileDrawer.querySelectorAll("a:not([data-dl-mobile-talk])")) {
            link.addEventListener("click", closeMobileNav);
          }
          document.addEventListener("keydown", ev => {
            if (ev.key === "Escape" && !mobileDrawer.hidden) {
              closeMobileNav();
              mobileBtn.focus();
            }
          });
        }
      }
    }
  }
})();
