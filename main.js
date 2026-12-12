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
  const darkmatterFilm = document.getElementById("darkmatterVideo");
  if (darkmatterFilm && window.matchMedia("(min-width: 761px)").matches) {
    darkmatterFilm.poster = "assets/darkmatter-v5.0.0-whole-system.webp";
  }
  const trySystem = document.getElementById("systemTry");
  if (darkmatterFilm && trySystem) {
    const frame = document.getElementById("systemWorkspace");
    const player = document.getElementById("systemPlayer");
    const tools = document.getElementById("systemTools");
    const status = document.getElementById("systemStatus");
    const play = player.querySelector(".homepage-film-play");
    const messages = {
      mesh: "Graph and Metrics import each other.",
      pair: "Both imports are intact. Each row imports from the marked column.",
      sever: "Metrics still imports Graph. The original stays intact.",
      reverse: "Graph still imports Metrics. The original stays intact.",
      all: "The full sample is unchanged."
    };
    function fitSample() {
      const wide = window.innerWidth > 1050;
      frame.style.width = wide ? "1280px" : "100%";
      frame.style.height = wide ? "720px" : "100%";
      frame.style.transform = wide ? "scale(" + player.clientWidth / 1280 + ")" : "none";
    }
    window.addEventListener("resize", fitSample);
    window.addEventListener("message", event => {
      if (frame.hidden || event.origin !== location.origin ||
          event.source !== frame.contentWindow || event.data !== "dm-ready") return;
      tools.hidden = false;
      status.textContent = messages.mesh;
    });
    trySystem.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const open = frame.hidden;
      darkmatterFilm.pause();
      darkmatterFilm.hidden = play.hidden = open;
      frame.hidden = !open;
      tools.hidden = true;
      player.classList.remove("comparing");
      player.classList.toggle("interactive", open);
      trySystem.textContent = open ? "Back to film" : "Try it yourself ↗";
      status.textContent = open ? "Opening Observatory Core…" : "";
      fitSample();
      frame.src = open ? trySystem.href : "about:blank";
      if (open) player.scrollIntoView({block: "start"});
    });
    tools.addEventListener("click", async event => {
      const view = event.target.dataset.view;
      if (!view) return;
      const buttons = tools.querySelectorAll("button");
      buttons.forEach(button => button.disabled = true);
      player.classList.toggle("comparing", view === "sever" || view === "reverse");
      try {
        await frame.contentWindow.explore(view);
        status.textContent = messages[view];
        if (window.innerWidth <= 1050) player.scrollIntoView({block: "start"});
      } catch {
        status.textContent = "Return to the film and reopen the sample to reset it.";
      } finally {
        buttons.forEach(button => button.disabled = false);
      }
    });
  }
  const homepageVideos = document.querySelectorAll(".homepage-film-player video");
  for (const video of homepageVideos) {
    const playButton = video.parentElement.querySelector(".homepage-film-play");
    playButton.hidden = false;
    playButton.addEventListener("click", async () => {
      if (video === darkmatterFilm) {
        video.scrollIntoView({block: "center", behavior: reducedMotion ? "instant" : "smooth"});
      }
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
    document.querySelectorAll(".film-premiere video").forEach(video => filmVisibility.observe(video));
  }

  const installMeta = Object.freeze({
    binstall: {
      command: "cargo binstall decapod && decapod init",
      note: "One initialization per project. No daemon, no signup.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    cargo: {
      command: "cargo install decapod --locked && decapod init",
      note: "Compiles the locked Rust release locally and initializes .decapod/ once per repo.",
      href: "https://crates.io/crates/decapod",
      label: "Crates.io ↗"
    },
    nix: {
      command: [
        "nix run nixpkgs#cachix -- use decapod &&",
        "nix profile install github:DecapodLabs/decapod &&",
        "decapod init"
      ].join("\n"),
      note: "Pulls the cached Nix flake build via Cachix and initializes .decapod/ once per project.",
      href: "https://app.cachix.org/organization/decapodlabs/cache/decapod#pull",
      label: "Decapod Cachix ↗"
    }
  });

  const copy = document.getElementById("copyBtn");
  const copyStatus = document.getElementById("copyStatus");
  const commandNode = document.getElementById("installCommand");
  const binstallButton = document.getElementById("installBinstall");
  const cargoButton = document.getElementById("installCargo");
  const nixButton = document.getElementById("installNix");
  const sourceLink = document.getElementById("installSource");
  let selectedInstall = "binstall";

  function selectInstall(method) {
    if (!Object.prototype.hasOwnProperty.call(installMeta, method)) return;
    selectedInstall = method;
    const item = installMeta[method];
    if (commandNode) commandNode.textContent = item.command;
    binstallButton?.classList.toggle("is-active", method === "binstall");
    cargoButton?.classList.toggle("is-active", method === "cargo");
    nixButton?.classList.toggle("is-active", method === "nix");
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
})();
