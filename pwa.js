if ("serviceWorker" in navigator) {
  const registerWorker = () => {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .catch(error => console.error("Service worker registration failed:", error));
  };

  if (document.readyState === "complete") {
    registerWorker();
  } else {
    window.addEventListener("load", registerWorker, { once: true });
  }
}

const installButtons = Array.from(
  document.querySelectorAll(".install-app-trigger")
);
const installGuide = document.getElementById("iosInstallGuide");
const installHelpMessage = document.getElementById("installHelpMessage");
const installGuideClose = document.getElementById("iosGuideClose");
const installToast = document.getElementById("installToast");
let deferredInstallPrompt = null;
let lastInstallTrigger = null;
let toastTimer;
let appInstalled = false;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  navigator.standalone === true;

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isSafari = /safari/i.test(navigator.userAgent) &&
  !/chrome|crios|android/i.test(navigator.userAgent);

function showInstallToast(message) {
  if (!installToast) {
    return;
  }

  window.clearTimeout(toastTimer);
  installToast.textContent = message;
  installToast.hidden = false;
  toastTimer = window.setTimeout(() => {
    installToast.hidden = true;
  }, 6000);
}

function updateInstallButtons(installed) {
  installButtons.forEach(button => {
    const label = button.querySelector(".install-button-label");
    button.disabled = installed;
    button.classList.toggle("is-installed", installed);
    button.setAttribute(
      "aria-label",
      installed ? "designGROOVE. is already installed" : "Install designGROOVE. app"
    );

    if (label) {
      label.textContent = installed ? "APP INSTALLED" : "INSTALL APP";
    }
  });
}

function markInstalled() {
  if (appInstalled) {
    return;
  }

  appInstalled = true;
  updateInstallButtons(true);
  showInstallToast("designGROOVE. is installed and ready to open from your apps.");

  if (installGuide) {
    installGuide.hidden = true;
  }
}

function closeMobileNavigation() {
  const navLinks = document.getElementById("navLinks");
  const menuButton = document.getElementById("menuBtn");

  if (!navLinks || !menuButton || !navLinks.classList.contains("show")) {
    return;
  }

  navLinks.classList.remove("show");
  menuButton.textContent = "☰";
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open menu");
}

function showInstallGuide(message, trigger) {
  if (!installGuide || !installGuideClose || !installHelpMessage) {
    showInstallToast(message);
    return;
  }

  lastInstallTrigger = trigger || lastInstallTrigger;
  installHelpMessage.textContent = message;
  installGuide.hidden = false;
  installGuideClose.focus();
}

function getManualInstallInstructions() {
  if (isIOS) {
    if (!isSafari) {
      return "Open this page in Safari, tap Share, choose Add to Home Screen, then tap Add.";
    }

    return "In Safari, tap Share, choose Add to Home Screen, then tap Add.";
  }

  if (isSafari) {
    return "In Safari, choose File → Add to Dock to install designGROOVE. as an app.";
  }

  return "Open your browser menu (⋮ or •••) and choose Install designGROOVE. or Add to Home Screen. If that option is missing, open this site over HTTPS in a browser that supports app installation.";
}

async function handleInstallClick(event) {
  const button = event.currentTarget;
  lastInstallTrigger = button;
  closeMobileNavigation();

  if (isStandalone()) {
    markInstalled();
    return;
  }

  if (isIOS || !deferredInstallPrompt) {
    showInstallGuide(getManualInstallInstructions(), button);
    return;
  }

  const installPrompt = deferredInstallPrompt;
  deferredInstallPrompt = null;

  try {
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;

    if (choice.outcome === "accepted") {
      markInstalled();
    } else {
      showInstallToast("Installation was canceled. You can try again from your browser menu.");
    }
  } catch (error) {
    console.error("The browser installation prompt failed:", error);
    showInstallGuide(
      "The installation prompt could not open. Use your browser menu to choose Install designGROOVE. or Add to Home Screen.",
      button
    );
  }
}

installButtons.forEach(button => {
  button.addEventListener("click", handleInstallClick);
});

if (isStandalone()) {
  appInstalled = true;
  updateInstallButtons(true);
}

window.addEventListener("beforeinstallprompt", event => {
  if (!installButtons.length) {
    return;
  }

  event.preventDefault();
  deferredInstallPrompt = event;
});

window.addEventListener("appinstalled", markInstalled);

if (installGuideClose) {
  installGuideClose.addEventListener("click", () => {
    if (installGuide) {
      installGuide.hidden = true;
    }

    if (lastInstallTrigger && !lastInstallTrigger.disabled) {
      const navLinks = document.getElementById("navLinks");
      const menuButton = document.getElementById("menuBtn");

      if (navLinks && menuButton && navLinks.contains(lastInstallTrigger)) {
        menuButton.focus();
      } else {
        lastInstallTrigger.focus();
      }
    }
  });
}
