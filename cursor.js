(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cursorStylesLoaded = Array.from(document.styleSheets).some(stylesheet =>
    stylesheet.href && stylesheet.href.endsWith("/cursor.css")
  );

  if (
    !finePointer.matches ||
    reducedMotion.matches ||
    !cursorStylesLoaded ||
    !window.requestAnimationFrame ||
    !window.cancelAnimationFrame ||
    !window.PointerEvent
  ) {
    return;
  }

  const body = document.body;
  if (!body) {
    return;
  }

  const createCursorLayer = (className, labelText) => {
    const layer = document.createElement("div");
    layer.className = `designgroove-cursor ${className}`;
    layer.setAttribute("aria-hidden", "true");

    const outer = document.createElement("div");
    outer.className = "designgroove-cursor__outer";

    const core = document.createElement("div");
    core.className = "designgroove-cursor__core";

    const dot = document.createElement("span");
    dot.className = "designgroove-cursor__dot";
    core.append(dot);
    outer.append(core);

    if (labelText) {
      const label = document.createElement("span");
      label.className = "designgroove-cursor__label";
      label.textContent = labelText;
      outer.append(label);
    }

    layer.append(outer);
    body.append(layer);
    return { layer, outer };
  };

  const trail = createCursorLayer("designgroove-cursor--trail", "");
  const main = createCursorLayer("designgroove-cursor--main", "");
  const projectLabel = document.createElement("span");
  projectLabel.className = "designgroove-cursor__label";
  projectLabel.textContent = "VIEW PROJECT";
  trail.outer.append(projectLabel);

  let pointerX = 0;
  let pointerY = 0;
  let mainX = 0;
  let mainY = 0;
  let trailX = 0;
  let trailY = 0;
  let lastFrameTime = 0;
  let animationFrame = 0;
  let isVisible = false;
  let magneticTarget = null;
  let activeProject = null;
  let activeCard = null;

  const hoverTargets = [
    ".project",
    ".service-card",
    ".offer-card",
    ".showcase-card",
    ".hero-button",
    ".nav-btn",
    ".nav-contact",
    ".button-primary",
    ".button-secondary",
    ".install-app-button",
    ".menu-btn",
    "a",
    "button",
    "[role='button']"
  ].join(",");

  const magneticTargets = [
    ".hero-button",
    ".nav-btn",
    ".nav-contact",
    ".button-primary",
    ".install-app-button"
  ].join(",");

  function setHoverTarget(target) {
    const project = target && target.closest(".project");
    const discovery = target && target.closest(
      ".service-card,.offer-card,.showcase-card"
    );
    const action = target && target.closest(
      ".hero-button,.nav-btn,.nav-contact,.button-primary,.button-secondary,.install-app-button,.menu-btn"
    );
    const link = target && target.closest("a,button,[role='button']");

    if (activeProject && activeProject !== project) {
      activeProject.classList.remove("is-cursor-hover");
    }
    activeProject = project;
    if (activeProject) {
      activeProject.classList.add("is-cursor-hover");
    }

    if (activeCard && activeCard !== discovery) {
      activeCard.classList.remove("is-cursor-hover");
    }
    activeCard = discovery;
    if (activeCard) {
      activeCard.classList.add("is-cursor-hover");
    }

    magneticTarget = action && action.matches(magneticTargets) ? action : null;
    projectLabel.textContent = project ? "VIEW PROJECT" : discovery ? "EXPLORE" : "";
    trail.outer.classList.toggle("is-project", Boolean(project));
    trail.outer.classList.toggle("is-explore", Boolean(!project && discovery));
    trail.outer.classList.toggle("is-action", Boolean(!project && !discovery && action));
    trail.outer.classList.toggle(
      "is-link",
      Boolean(!project && !discovery && !action && link)
    );
  }

  function updateSpotlight() {
    if (!activeProject) {
      return;
    }

    const image = activeProject.querySelector(".project-image");
    if (!image) {
      return;
    }

    const bounds = image.getBoundingClientRect();
    const x = Math.max(0, Math.min(bounds.width, pointerX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, pointerY - bounds.top));
    image.style.setProperty("--cursor-spotlight-x", `${x}px`);
    image.style.setProperty("--cursor-spotlight-y", `${y}px`);
  }

  function animate(now) {
    animationFrame = 0;
    if (!isVisible) {
      return;
    }

    const delta = lastFrameTime ? Math.min(now - lastFrameTime, 50) : 16.67;
    lastFrameTime = now;
    let targetX = pointerX;
    let targetY = pointerY;

    if (magneticTarget) {
      const bounds = magneticTarget.getBoundingClientRect();
      targetX += (bounds.left + bounds.width / 2 - pointerX) * 0.12;
      targetY += (bounds.top + bounds.height / 2 - pointerY) * 0.12;
    }

    const mainEase = 1 - Math.exp(-delta / 13);
    const trailEase = 1 - Math.exp(-delta / 78);
    mainX += (targetX - mainX) * mainEase;
    mainY += (targetY - mainY) * mainEase;
    trailX += (targetX - trailX) * trailEase;
    trailY += (targetY - trailY) * trailEase;

    main.layer.style.transform =
      `translate3d(${mainX}px,${mainY}px,0) translate(-50%,-50%)`;
    trail.layer.style.transform =
      `translate3d(${trailX}px,${trailY}px,0) translate(-50%,-50%)`;

    const stillMoving =
      Math.abs(targetX - mainX) > 0.12 ||
      Math.abs(targetY - mainY) > 0.12 ||
      Math.abs(targetX - trailX) > 0.2 ||
      Math.abs(targetY - trailY) > 0.2;

    if (stillMoving) {
      animationFrame = requestAnimationFrame(animate);
    } else {
      lastFrameTime = 0;
    }
  }

  function startAnimation() {
    if (!animationFrame && isVisible) {
      animationFrame = requestAnimationFrame(animate);
    }
  }

  function hideCursor() {
    isVisible = false;
    main.layer.classList.remove("is-visible");
    trail.layer.classList.remove("is-visible");
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    lastFrameTime = 0;
    body.classList.remove("designgroove-cursor-system");
  }

  function handlePointerMove(event) {
    if (event.pointerType === "touch") {
      return;
    }

    const editable = event.target instanceof Element && event.target.closest(
      "input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']),textarea,select,[contenteditable='true']"
    );

    if (editable) {
      hideCursor();
      return;
    }

    pointerX = event.clientX;
    pointerY = event.clientY;
    updateSpotlight();

    if (!isVisible) {
      mainX = trailX = pointerX;
      mainY = trailY = pointerY;
      isVisible = true;
      main.layer.classList.add("is-visible");
      trail.layer.classList.add("is-visible");
      body.classList.add("designgroove-cursor-system");
    }
    startAnimation();
  }

  function handlePointerOver(event) {
    if (event.target instanceof Element) {
      setHoverTarget(event.target.closest(hoverTargets));
    }
  }

  function handlePointerOut(event) {
    if (event.target instanceof Element) {
      const current = event.target.closest(hoverTargets);
      const next = event.relatedTarget instanceof Element
        ? event.relatedTarget.closest(hoverTargets)
        : null;
      if (current !== next) {
        setHoverTarget(next);
      }
    }

    if (event.relatedTarget === null) {
      hideCursor();
      setHoverTarget(null);
    }
  }

  function handlePointerDown(event) {
    if (event.pointerType === "touch" || !isVisible) {
      return;
    }

    trail.outer.classList.remove("is-clicking");
    void trail.outer.offsetWidth;
    trail.outer.classList.add("is-clicking", "is-pressed");
  }

  function handlePointerUp() {
    trail.outer.classList.remove("is-pressed");
  }

  function handleKeyboardInput() {
    hideCursor();
    setHoverTarget(null);
  }

  document.addEventListener("pointermove", handlePointerMove, { passive:true });
  document.addEventListener("pointerover", handlePointerOver, { passive:true });
  document.addEventListener("pointerout", handlePointerOut, { passive:true });
  document.addEventListener("pointerdown", handlePointerDown, { passive:true });
  document.addEventListener("pointerup", handlePointerUp, { passive:true });
  document.addEventListener("pointercancel", handlePointerUp, { passive:true });
  document.addEventListener("keydown", handleKeyboardInput, { passive:true });
  trail.outer.addEventListener("animationend", event => {
    if (event.animationName === "designgroove-cursor-ripple") {
      trail.outer.classList.remove("is-clicking");
    }
  });
})();
