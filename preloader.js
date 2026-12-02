(() => {
  const root = document.documentElement;
  const preloader = document.getElementById("designgroovePreloader");
  const percentLabel = document.getElementById("designgroovePreloaderPercent");
  const progressFill = document.getElementById("designgroovePreloaderFill");
  const pendingClass = "designgroove-preloader-pending";
  const leavingClass = "designgroove-preloader-leaving";
  const stylesheetLoaded = Array.from(document.styleSheets).some(stylesheet =>
    stylesheet.href && stylesheet.href.endsWith("/preloader.css")
  );

  if (!preloader || !root.classList.contains(pendingClass) || !stylesheetLoaded) {
    if (window.__DESIGNGROOVE_PRELOADER_FALLBACK) {
      window.clearTimeout(window.__DESIGNGROOVE_PRELOADER_FALLBACK);
    }
    root.classList.remove(pendingClass);
    return;
  }

  preloader.style.removeProperty("display");

  if (window.__DESIGNGROOVE_PRELOADER_FALLBACK) {
    window.clearTimeout(window.__DESIGNGROOVE_PRELOADER_FALLBACK);
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const percent = percentLabel;
  const fill = progressFill;
  const images = Array.from(document.images).filter(image =>
    image.loading !== "lazy"
  );

  let targetProgress = 0;
  let displayedProgress = 0;
  let settledImages = 0;
  let imagesReady = images.length === 0;
  let pageLoaded = document.readyState === "complete";
  let fontsReady = !document.fonts || !document.fonts.ready;
  let animationFrame = 0;
  let lastFrameTime = 0;
  let completionStarted = false;
  let dismissed = false;
  let exitFinished = false;
  let exitTimer = 0;
  let maximumWaitTimer = 0;

  if (preloader.style.display === "none") {
    preloader.style.removeProperty("display");
  }

  function renderProgress() {
    const value = Math.round(displayedProgress);
    if (percent) {
      percent.textContent = `${value}%`;
    }
    if (fill) {
      fill.style.transform = `scaleX(${displayedProgress / 100})`;
    }
  }

  function finishExit() {
    if (exitFinished) {
      return;
    }
    exitFinished = true;
    if (exitTimer) {
      window.clearTimeout(exitTimer);
    }
    preloader.removeEventListener("transitionend", handleExitTransition);
    preloader.style.display = "none";
    root.classList.remove(leavingClass);
    root.classList.add("designgroove-preloader-complete");
    window.dispatchEvent(new Event("designgroove:preloaderhidden"));
  }

  function handleExitTransition(event) {
    if (event.target === preloader && event.propertyName === "transform") {
      finishExit();
    }
  }

  function dismissPreloader() {
    if (dismissed) {
      return;
    }
    dismissed = true;
    if (maximumWaitTimer) {
      window.clearTimeout(maximumWaitTimer);
    }
    const hero = document.querySelector(".hero");
    if (hero) {
      hero.classList.add("is-preloader-revealing");
    }
    preloader.addEventListener("transitionend", handleExitTransition);
    root.classList.add(leavingClass);
    root.classList.remove(pendingClass);

    if (reducedMotion || !window.requestAnimationFrame) {
      finishExit();
      return;
    }
    exitTimer = window.setTimeout(finishExit, 1000);
  }

  function startExit() {
    if (completionStarted) {
      return;
    }
    completionStarted = true;
    preloader.classList.add("is-complete");
    window.setTimeout(dismissPreloader, reducedMotion ? 0 : 180);
  }

  function animateProgress(now) {
    animationFrame = 0;
    const delta = lastFrameTime ? Math.min(now - lastFrameTime, 50) : 16.67;
    lastFrameTime = now;
    const difference = targetProgress - displayedProgress;

    if (reducedMotion) {
      displayedProgress = targetProgress;
    } else {
      displayedProgress += difference * (1 - Math.exp(-delta / 170));
      if (Math.abs(targetProgress - displayedProgress) < .25) {
        displayedProgress = targetProgress;
      }
    }

    renderProgress();

    if (displayedProgress === 100) {
      startExit();
      return;
    }

    if (displayedProgress !== targetProgress) {
      animationFrame = window.requestAnimationFrame(animateProgress);
    } else {
      lastFrameTime = 0;
    }
  }

  function setTargetProgress(value) {
    targetProgress = Math.max(
      targetProgress,
      Math.min(100, value)
    );

    if (reducedMotion) {
      displayedProgress = targetProgress;
      renderProgress();
      if (displayedProgress === 100) {
        startExit();
      }
      return;
    }

    if (!animationFrame && window.requestAnimationFrame) {
      animationFrame = window.requestAnimationFrame(animateProgress);
    }
  }

  function checkReady() {
    if (imagesReady && pageLoaded && fontsReady) {
      setTargetProgress(100);
    }
  }

  function settleImage() {
    settledImages += 1;
    setTargetProgress(25 + 40 * settledImages / images.length);
    if (settledImages >= images.length) {
      imagesReady = true;
      setTargetProgress(65);
      checkReady();
    }
  }

  function handlePageLoad() {
    pageLoaded = true;
    setTargetProgress(80);
    checkReady();
  }

  setTargetProgress(25);

  if (imagesReady) {
    setTargetProgress(65);
  } else {
    images.forEach(image => {
      if (image.complete) {
        settleImage();
      } else {
        image.addEventListener("load", settleImage, { once:true });
        image.addEventListener("error", settleImage, { once:true });
      }
    });
  }

  if (pageLoaded) {
    handlePageLoad();
  } else {
    window.addEventListener("load", handlePageLoad, { once:true });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(
      () => {
        fontsReady = true;
        setTargetProgress(92);
        checkReady();
      },
      () => {
        fontsReady = true;
        setTargetProgress(92);
        checkReady();
      }
    );
  } else {
    fontsReady = true;
    setTargetProgress(92);
    checkReady();
  }

  maximumWaitTimer = window.setTimeout(() => {
    imagesReady = true;
    pageLoaded = true;
    fontsReady = true;
    setTargetProgress(100);
  }, 4000);
})();
