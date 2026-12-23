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
    homebrew: {
      command: "brew install decapodlabs/tap/decapod && decapod init",
      note: "One initialization per project. No daemon, no signup. macOS (Apple Silicon & Intel) and Linux (ARM64 & x86_64).",
      href: "https://github.com/DecapodLabs/homebrew-tap",
      label: "Homebrew tap ↗"
    },
    brew: {
      command: "brew install decapodlabs/tap/darkmatter && darkmatter",
      note: "Runs Darkmatter and Decapod locally. Tell Darkmatter Amnion to 'initialize decapod' in your repo.",
      href: "https://decapodlabs.ai/darkmatter/",
      label: "Darkmatter →"
    },
    binstall: {
      command: "cargo binstall decapod && decapod init",
      note: "Secondary prebuilt Rust binary via cargo-binstall. One initialization per project. No daemon, no signup.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    cargo: {
      command: "cargo install decapod --locked && decapod init",
      note: "Secondary source build from crates.io with locked dependencies. Initializes .decapod/ once per repo.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    nix: {
      command: [
        "nix run nixpkgs#cachix -- use decapod &&",
        "nix profile install github:DecapodLabs/decapod &&",
        "decapod init"
      ].join("\n"),
      note: "Secondary Nix flake install via Cachix. Initializes .decapod/ once per project.",
      href: "https://app.cachix.org/organization/decapodlabs/cache/decapod#pull",
      label: "Decapod Cachix ↗"
    }
  });

  const copy = document.getElementById("copyBtn");
  const copyStatus = document.getElementById("copyStatus");
  const commandNode = document.getElementById("installCommand");
  const homebrewButton = document.getElementById("installHomebrew");
  const brewButton = document.getElementById("installBrew");
  const binstallButton = document.getElementById("installBinstall");
  const cargoButton = document.getElementById("installCargo");
  const nixButton = document.getElementById("installNix");
  const sourceLink = document.getElementById("installSource");
  let selectedInstall = "homebrew";

  function selectInstall(method) {
    if (!Object.prototype.hasOwnProperty.call(installMeta, method)) return;
    selectedInstall = method;
    const item = installMeta[method];
    if (commandNode) commandNode.textContent = item.command;
    homebrewButton?.classList.toggle("is-active", method === "homebrew");
    brewButton?.classList.toggle("is-active", method === "brew");
    binstallButton?.classList.toggle("is-active", method === "binstall");
    cargoButton?.classList.toggle("is-active", method === "cargo");
    nixButton?.classList.toggle("is-active", method === "nix");
    homebrewButton?.setAttribute("aria-pressed", String(method === "homebrew"));
    brewButton?.setAttribute("aria-pressed", String(method === "brew"));
    binstallButton?.setAttribute("aria-pressed", String(method === "binstall"));
    cargoButton?.setAttribute("aria-pressed", String(method === "cargo"));
    nixButton?.setAttribute("aria-pressed", String(method === "nix"));
    if (sourceLink) {
      sourceLink.href = item.href;
      sourceLink.textContent = item.label;
    }
    if (copy) copy.textContent = "Copy";
    if (copyStatus) copyStatus.textContent = item.note;
  }

  homebrewButton?.addEventListener("click", () => selectInstall("homebrew"));
  brewButton?.addEventListener("click", () => selectInstall("brew"));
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
      { label: "PROPODUS DELIVERY", title: "Product work ships.", body: "Billing, identity, limits, and deployment work moving in parallel with validation and review." }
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

  // Darkmatter workstation UI craft bleed-in: instant keyboard command palette,
  // Vim section navigation (j/k/gg/G), quick install copy (c), and zero idle waste.
  (function initWorkstationNavigation() {
    if (typeof document === "undefined" || !document.body) return;

    let paletteBackdrop = null;
    let paletteInput = null;
    let paletteList = null;
    let paletteOpen = false;
    let selectedIndex = 0;
    let filteredCommands = [];
    let returnFocusEl = null;
    let hudEl = null;
    let hudTextEl = null;
    let hudTimer = 0;
    let lastGAt = 0;

    function prefersReducedMotion() {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function scrollBehavior() {
      return prefersReducedMotion() ? "auto" : "smooth";
    }

    function isEditableTarget(el) {
      if (!el || el.nodeType !== 1) return false;
      const tag = (el.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return true;
      if (el.isContentEditable) return true;
      return Boolean(el.closest && el.closest("[contenteditable='true']"));
    }

    function showHud(text) {
      if (!hudEl) {
        hudEl = document.createElement("div");
        hudEl.className = "dm-site-kbd-hud";
        hudEl.setAttribute("role", "status");
        hudEl.setAttribute("aria-live", "polite");
        hudEl.hidden = true;
        const dot = document.createElement("span");
        dot.className = "dm-site-kbd-hud-dot";
        dot.setAttribute("aria-hidden", "true");
        hudTextEl = document.createElement("span");
        hudEl.appendChild(dot);
        hudEl.appendChild(hudTextEl);
        document.body.appendChild(hudEl);
      }
      hudTextEl.textContent = text;
      hudEl.hidden = false;
      clearTimeout(hudTimer);
      hudTimer = setTimeout(() => {
        if (hudEl) hudEl.hidden = true;
      }, 1500);
    }

    function navigateTo(href) {
      if (!href) return;
      if (href.startsWith("#")) {
        const target = document.getElementById(href.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
          try {
            window.history.replaceState(null, "", href);
          } catch {}
          return;
        }
      }
      window.location.assign(href);
    }

    function getSections() {
      return Array.from(document.querySelectorAll("main section, footer.footer")).filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.height > 40;
      });
    }

    function stepSection(delta) {
      const sections = getSections();
      if (!sections.length) return;
      const pivot = 120;
      let currentIdx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= pivot) currentIdx = i;
      }
      const nextIdx = Math.max(0, Math.min(sections.length - 1, currentIdx + delta));
      const target = sections[nextIdx];
      target.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      const heading = target.querySelector("h1, h2, h3");
      const rawLabel = heading && heading.textContent ? heading.textContent.replace(/\s+/g, " ").trim() : (target.id || "section");
      const label = rawLabel.length > 40 ? rawLabel.slice(0, 40).replace(/\s+\S*$/, "") + "…" : rawLabel;
      showHud((delta > 0 ? "j · " : "k · ") + label);
    }

    function buildCommands() {
      const cmds = [];
      const seenIds = new Set();

      const add = (item) => {
        if (seenIds.has(item.id)) return;
        seenIds.add(item.id);
        cmds.push(item);
      };

      // Contextual current-page sections first
      const sectionSpecs = [
        { elId: "memoria", title: "Memoria", sub: "Your second brain, stored in a private Git repo", cat: "Section" },
        { elId: "darkmatter-film", title: "Darkmatter Film", sub: "Follow a change to the exact line that caused it", cat: "Section" },
        { elId: "quickstart", title: "Install Locally", sub: "Homebrew, Darkmatter Brew, Cargo, or Nix + Cachix", cat: "Section" },
        { elId: "architecture", title: "Architecture & Kernel", sub: "Intent, Custody, Trajectory, and Commit-Bound Proof", cat: "Section" },
        { elId: "features", title: "Features & Strategic Pillars", sub: "Accountable Execution, Fleet Coherence, Know Your Software", cat: "Section" },
        { elId: "pricing", title: "Pricing · Free Local & Darkmatter Pro", sub: "$0 free locally · $50/mo Contributor · $20/mo Observer", cat: "Section" },
        { elId: "swarms", title: "Multi-Agent Swarms", sub: "Concurrent engineering swarms shipping across repositories", cat: "Section" }
      ];
      for (const spec of sectionSpecs) {
        if (document.getElementById(spec.elId)) {
          add({
            id: "sec:" + spec.elId,
            title: spec.title,
            sub: spec.sub,
            cat: spec.cat,
            chord: "",
            run: () => navigateTo("#" + spec.elId)
          });
        }
      }

      if (copy) {
        add({
          id: "act:copy-install",
          title: "Copy Active Install Command",
          sub: (commandNode && commandNode.textContent) || "Copy local CLI install command",
          cat: "Action",
          chord: "c",
          run: () => {
            copy.click();
            showHud("c · Install command copied");
          }
        });
      }
      if (brewButton) {
        add({
          id: "act:install-brew",
          title: "Install Darkmatter via Homebrew",
          sub: "brew install decapodlabs/tap/darkmatter && darkmatter",
          cat: "Action",
          chord: "",
          run: () => {
            selectInstall("brew");
            navigateTo("#quickstart");
            showHud("Darkmatter Brew selected");
          }
        });
      }

      // Canonical Decapod Labs destinations
      add({ id: "nav:darkmatter", title: "Open Darkmatter", sub: "Spatial workspace, live public estate & Darkmatter Pro", cat: "Product", chord: "", run: () => navigateTo("https://decapodlabs.ai/darkmatter/") });
      add({ id: "nav:products", title: "Products Overview", sub: "Darkmatter, Decapod kernel, Memoria, and Clack for macOS", cat: "Page", chord: "", run: () => navigateTo("/products.html") });
      add({ id: "nav:decapod", title: "Decapod Thesis & Proof", sub: "Local-first governance kernel and recorded verification proof", cat: "Page", chord: "", run: () => navigateTo("/decapod.html") });
      add({ id: "nav:docs", title: "Unified Documentation", sub: "Guides for Memoria, Decapod, and Darkmatter", cat: "Docs", chord: "", run: () => navigateTo("https://decapodlabs.ai/docs/") });
      add({ id: "nav:research", title: "Research & Papers", sub: "The Right to Walk Away, Engineering Attention, Burden of Proof", cat: "Page", chord: "", run: () => navigateTo("/research/") });
      add({ id: "nav:assurance", title: "Assurance & Release Scope", sub: "Enforcement profiles, 14 kernel capabilities, and boundaries", cat: "Trust", chord: "", run: () => navigateTo("/assurance/") });
      add({ id: "nav:trust", title: "Trust & Privacy", sub: "Local-first posture, credential separation, zero covert analytics", cat: "Trust", chord: "", run: () => navigateTo("/trust/index.html") });
      add({ id: "nav:contact", title: "Contact & Free Guided Setup", sub: "Talk to us or request guided setup on your first shared repo", cat: "Page", chord: "", run: () => navigateTo("/contact/") });
      add({ id: "nav:top", title: "Jump to Top", sub: "Return to top of page", cat: "Nav", chord: "gg", run: () => { window.scrollTo({ top: 0, behavior: scrollBehavior() }); showHud("gg · Top"); } });
      add({ id: "nav:bottom", title: "Jump to Footer", sub: "Scroll to bottom navigation", cat: "Nav", chord: "G", run: () => { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrollBehavior() }); showHud("G · Footer"); } });

      return cmds;
    }

    function matchScore(cmd, q) {
      if (!q) return 1;
      const hay = (cmd.title + " " + cmd.sub + " " + cmd.cat + " " + cmd.chord).toLowerCase();
      const idx = hay.indexOf(q);
      if (idx >= 0) return idx === 0 ? 100 : (cmd.title.toLowerCase().includes(q) ? 70 : 40);
      let qi = 0;
      for (let hi = 0; hi < hay.length && qi < q.length; hi++) {
        if (hay[hi] === q[qi]) qi++;
      }
      return qi === q.length ? 15 : 0;
    }

    function ensurePaletteDom() {
      if (paletteBackdrop) return;
      paletteBackdrop = document.createElement("div");
      paletteBackdrop.className = "dm-site-palette-backdrop";
      paletteBackdrop.id = "dmSiteCommandPalette";
      paletteBackdrop.setAttribute("role", "dialog");
      paletteBackdrop.setAttribute("aria-modal", "true");
      paletteBackdrop.setAttribute("aria-label", "Command palette");
      paletteBackdrop.hidden = true;

      const card = document.createElement("div");
      card.className = "dm-site-palette-card";

      const head = document.createElement("div");
      head.className = "dm-site-palette-head";
      const prompt = document.createElement("span");
      prompt.className = "dm-site-palette-prompt";
      prompt.setAttribute("aria-hidden", "true");
      prompt.textContent = ":";
      paletteInput = document.createElement("input");
      paletteInput.type = "search";
      paletteInput.className = "dm-site-palette-input";
      paletteInput.placeholder = "Jump to section, docs, product, or action...";
      paletteInput.setAttribute("aria-label", "Filter commands and destinations");
      const escHint = document.createElement("kbd");
      escHint.className = "dm-site-kbd";
      escHint.textContent = "Esc";
      head.appendChild(prompt);
      head.appendChild(paletteInput);
      head.appendChild(escHint);

      paletteList = document.createElement("div");
      paletteList.className = "dm-site-palette-list";
      paletteList.setAttribute("role", "listbox");

      const foot = document.createElement("div");
      foot.className = "dm-site-palette-foot";
      const footKeys = document.createElement("span");
      footKeys.className = "dm-site-palette-foot-keys";
      footKeys.textContent = "j/k sections · gg/G top/end · c copy install · / or Cmd+K jump";
      const footLabel = document.createElement("span");
      footLabel.textContent = "Keyboard-native";
      foot.appendChild(footKeys);
      foot.appendChild(footLabel);

      card.appendChild(head);
      card.appendChild(paletteList);
      card.appendChild(foot);
      paletteBackdrop.appendChild(card);
      document.body.appendChild(paletteBackdrop);

      paletteBackdrop.addEventListener("click", (ev) => {
        if (ev.target === paletteBackdrop) closePalette(true);
      });

      paletteInput.addEventListener("input", () => {
        selectedIndex = 0;
        renderPaletteList(paletteInput.value);
      });

      paletteInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          closePalette(true);
        } else if (ev.key === "ArrowDown" || (ev.ctrlKey && ev.key.toLowerCase() === "n")) {
          ev.preventDefault();
          if (filteredCommands.length) {
            selectedIndex = (selectedIndex + 1) % filteredCommands.length;
            renderPaletteList(paletteInput.value);
          }
        } else if (ev.key === "ArrowUp" || (ev.ctrlKey && ev.key.toLowerCase() === "p")) {
          ev.preventDefault();
          if (filteredCommands.length) {
            selectedIndex = (selectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
            renderPaletteList(paletteInput.value);
          }
        } else if (ev.key === "Enter") {
          ev.preventDefault();
          const chosen = filteredCommands[selectedIndex];
          if (chosen) {
            closePalette(false);
            chosen.run();
          }
        }
      });
    }

    function renderPaletteList(query) {
      if (!paletteList) return;
      const q = String(query || "").trim().toLowerCase();
      const all = buildCommands();
      filteredCommands = all
        .map(cmd => ({ cmd, score: matchScore(cmd, q) }))
        .filter(entry => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(entry => entry.cmd);
      if (selectedIndex >= filteredCommands.length) selectedIndex = 0;

      paletteList.replaceChildren();
      if (!filteredCommands.length) {
        const empty = document.createElement("div");
        empty.className = "dm-site-palette-empty";
        empty.textContent = "No matching destinations or commands.";
        paletteList.appendChild(empty);
        return;
      }

      filteredCommands.forEach((cmd, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dm-site-palette-item" + (idx === selectedIndex ? " is-selected" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(idx === selectedIndex));

        const mainWrap = document.createElement("span");
        mainWrap.className = "dm-site-palette-item-main";
        const title = document.createElement("span");
        title.className = "dm-site-palette-item-title";
        title.textContent = cmd.title;
        const sub = document.createElement("span");
        sub.className = "dm-site-palette-item-sub";
        sub.textContent = cmd.sub;
        mainWrap.appendChild(title);
        mainWrap.appendChild(sub);

        const meta = document.createElement("span");
        meta.className = "dm-site-palette-item-meta";
        const cat = document.createElement("span");
        cat.className = "dm-site-palette-cat";
        cat.textContent = cmd.cat;
        meta.appendChild(cat);
        if (cmd.chord) {
          const k = document.createElement("kbd");
          k.className = "dm-site-kbd";
          k.textContent = cmd.chord;
          meta.appendChild(k);
        }

        btn.appendChild(mainWrap);
        btn.appendChild(meta);
        btn.addEventListener("mouseenter", () => {
          selectedIndex = idx;
          Array.from(paletteList.children).forEach((row, rIdx) => {
            row.classList.toggle("is-selected", rIdx === selectedIndex);
            row.setAttribute("aria-selected", String(rIdx === selectedIndex));
          });
        });
        btn.addEventListener("click", () => {
          closePalette(false);
          cmd.run();
        });
        paletteList.appendChild(btn);
      });
    }

    function openPalette(initialQuery) {
      ensurePaletteDom();
      returnFocusEl = document.activeElement;
      paletteOpen = true;
      selectedIndex = 0;
      paletteBackdrop.hidden = false;
      paletteInput.value = initialQuery || "";
      renderPaletteList(paletteInput.value);
      paletteInput.focus({ preventScroll: true });
    }

    function closePalette(restoreFocus) {
      if (!paletteOpen) return;
      paletteOpen = false;
      if (paletteInput && typeof paletteInput.blur === "function") {
        try { paletteInput.blur(); } catch {}
      }
      if (paletteBackdrop) paletteBackdrop.hidden = true;
      if (restoreFocus && returnFocusEl && returnFocusEl !== document.body && typeof returnFocusEl.focus === "function") {
        try { returnFocusEl.focus({ preventScroll: true }); } catch {}
      }
      returnFocusEl = null;
    }

    document.querySelectorAll("[data-site-palette-open]").forEach(btn => {
      btn.addEventListener("click", () => openPalette(""));
    });

    document.addEventListener("keydown", (ev) => {
      if (ev.defaultPrevented || ev.isComposing || ev.keyCode === 229) return;
      const key = String(ev.key || "");

      if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && !ev.shiftKey && key.toLowerCase() === "k") {
        ev.preventDefault();
        if (paletteOpen) closePalette(true);
        else openPalette("");
        return;
      }

      if (paletteOpen) {
        if (key === "Escape") {
          ev.preventDefault();
          closePalette(true);
        }
        return;
      }

      if (isEditableTarget(document.activeElement) || isEditableTarget(ev.target)) {
        if (key === "Escape" && document.activeElement && typeof document.activeElement.blur === "function") {
          document.activeElement.blur();
        }
        return;
      }

      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;

      if (key === "/" || key === ":" || key === "?") {
        ev.preventDefault();
        openPalette("");
        return;
      }

      if (key === "j") {
        ev.preventDefault();
        stepSection(1);
        return;
      }

      if (key === "k") {
        ev.preventDefault();
        stepSection(-1);
        return;
      }

      if (key === "g") {
        const now = Date.now();
        if (now - lastGAt < 500) {
          ev.preventDefault();
          lastGAt = 0;
          window.scrollTo({ top: 0, behavior: scrollBehavior() });
          showHud("gg · Top");
        } else {
          lastGAt = now;
        }
        return;
      }

      if (key === "G") {
        ev.preventDefault();
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrollBehavior() });
        showHud("G · Footer");
        return;
      }

      if (key === "c" && copy) {
        const sel = window.getSelection ? String(window.getSelection()).trim() : "";
        if (!sel) {
          ev.preventDefault();
          copy.click();
          showHud("c · Install command copied");
        }
      }
    });
  })();
})();
