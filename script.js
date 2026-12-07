(() => {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const prevButton = document.querySelector("#prev-slide");
  const nextButton = document.querySelector("#next-slide");
  const currentPage = document.querySelector("#current-page");
  const chapterContext = document.querySelector("#chapter-context");
  const contextIndex = document.querySelector("#context-index");
  const fullscreenButton = document.querySelector("#toggle-fullscreen");
  const total = slides.length;
  let currentIndex = getInitialIndex();
  let touchStartX = 0;
  let touchStartY = 0;

  function getInitialIndex() {
    const match = window.location.hash.match(/^#slide-(\d+)$/);
    if (!match) return 0;
    return clamp(Number(match[1]) - 1, 0, total - 1);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function pauseVideos() {
    slides.forEach((slide) => {
      slide.querySelectorAll("video").forEach((video) => {
        if (!video.paused) video.pause();
      });
    });
  }

  function prepareReveals(slide) {
    const items = slide.querySelectorAll("[data-reveal]");
    items.forEach((item, index) => {
      item.style.animationDelay = `${Math.min(index * 62, 430)}ms`;
    });
  }

  function updateHash() {
    const nextHash = `#slide-${currentIndex + 1}`;
    if (window.location.hash !== nextHash) {
      try {
        window.history.replaceState(null, "", nextHash);
      } catch {
        window.location.hash = nextHash;
      }
    }
  }

  function goToSlide(index, options = {}) {
    const target = clamp(index, 0, total - 1);
    if (target === currentIndex && options.force !== true) return;

    const previousSlide = slides[currentIndex];
    const nextSlide = slides[target];
    const direction = target > currentIndex ? 1 : -1;

    pauseVideos();
    slides.forEach((slide, slideIndex) => {
      slide.classList.remove("is-active", "is-before");
      if (slideIndex < target) slide.classList.add("is-before");
      slide.setAttribute("aria-hidden", "true");
    });

    currentIndex = target;
    nextSlide.setAttribute("aria-hidden", "false");
    prepareReveals(nextSlide);

    requestAnimationFrame(() => {
      nextSlide.classList.add("is-active");
      nextSlide.scrollTop = 0;
    });

    if (previousSlide && direction !== 0) {
      previousSlide.scrollTop = 0;
    }

    currentPage.textContent = String(currentIndex + 1).padStart(2, "0");
    contextIndex.textContent = String(currentIndex + 1).padStart(2, "0");
    chapterContext.textContent = nextSlide.dataset.context || nextSlide.dataset.title || "";
    prevButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === total - 1;
    updateHash();

    if (options.focus !== false) {
      nextSlide.setAttribute("tabindex", "-1");
      nextSlide.focus({ preventScroll: true });
    }
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }

  function previousSlide() {
    goToSlide(currentIndex - 1);
  }

  prevButton.addEventListener("click", previousSlide);
  nextButton.addEventListener("click", nextSlide);

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      goToSlide(Number(button.dataset.go));
    });
  });

  document.addEventListener("keydown", (event) => {
    const interactive = event.target.closest?.("video, a, input, textarea, select");
    if (interactive) {
      return;
    }

    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      nextSlide();
    }
    if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      previousSlide();
    }
    if (event.key === "Home") {
      event.preventDefault();
      goToSlide(0);
    }
    if (event.key === "End") {
      event.preventDefault();
      goToSlide(total - 1);
    }
  });

  document.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  document.addEventListener("touchend", (event) => {
    if (event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    const slide = slides[currentIndex];
    const canScroll = slide.scrollHeight > slide.clientHeight + 8;

    if (Math.abs(deltaX) < 56 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
    if (canScroll && Math.abs(deltaY) > 24) return;

    if (deltaX < 0) nextSlide();
    if (deltaX > 0) previousSlide();
  }, { passive: true });

  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.warn("Fullscreen mode is unavailable.", error);
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const isFullscreen = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute("aria-label", isFullscreen ? "退出全屏" : "全屏演示");
    fullscreenButton.setAttribute("title", isFullscreen ? "退出全屏" : "全屏演示");
  });

  window.addEventListener("hashchange", () => {
    const target = getInitialIndex();
    if (target !== currentIndex) goToSlide(target);
  });

  slides.forEach((slide) => {
    slide.setAttribute("aria-hidden", String(!slide.classList.contains("is-active")));
  });

  goToSlide(currentIndex, { force: true, focus: false });
})();
