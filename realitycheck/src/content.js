// content.js

let timerId = null;
let isModalShown = false;

// Logger
function log(msg) {
  console.log(`[RealityCheck Content]: ${msg}`);
}

// Initialize
(async () => {
  log("Script loaded");
  const domain = window.location.hostname;
  
  try {
    // Ask background if this site is tracked
    log(`Checking tracking for ${domain}`);
    const response = await browser.runtime.sendMessage({ type: "CHECK_TRACKING", domain });
    
    log(`Tracking response: ${JSON.stringify(response)}`);
    
    if (response && response.isTracked) {
      if (document.body) {
        showModal(domain);
      } else {
        window.addEventListener('DOMContentLoaded', () => showModal(domain));
      }
    }
  } catch (e) {
    log(`Error checking tracking: ${e.message}`);
  }
})();

// Listen for messages from background (in case background initiates)
browser.runtime.onMessage.addListener((message) => {
  log(`Received message: ${message.type}`);
  if (message.type === "SHOW_MODAL") {
    if (document.body) {
      showModal(message.domain);
    } else {
      window.addEventListener('DOMContentLoaded', () => showModal(message.domain));
    }
  }
});

async function showModal(domain) {
  if (isModalShown) {
    log("Modal already shown, skipping");
    return;
  }
  
  // If timer is running, we are already in a session.
  if (timerId) {
    log("Session already active (timer running), skipping modal");
    return;
  }
  
  if (!document.body) {
    log("Body not ready, waiting...");
    requestAnimationFrame(() => showModal(domain));
    return;
  }
  
  isModalShown = true;
  log("Showing modal");

  // Clean up any existing effects
  clearTimeout(timerId);
  document.documentElement.classList.remove('reality-check-grayscale');
  
  // Fetch stats
  let avgMinutes = 0;
  try {
    const stats = await browser.runtime.sendMessage({ type: "GET_STATS", domain });
    const avgSeconds = stats.rollingAverage || 0;
    avgMinutes = Math.round(avgSeconds / 60);
  } catch (e) {
    log(`Error fetching stats: ${e.message}`);
  }
  
  // Construct UI
  const overlay = document.createElement('div');
  overlay.id = 'reality-check-overlay';
  
  const modal = document.createElement('div');
  modal.id = 'reality-check-modal';
  
  const title = document.createElement('h2');
  title.id = 'reality-check-title';
  title.textContent = 'Reality Check';
  
  const statsText = document.createElement('div');
  statsText.id = 'reality-check-stats';
  statsText.innerHTML = `
    You usually spend <strong>${avgMinutes} minutes</strong> here.<br>
    How many minutes do you think you’ll spend this time?
  `;
  
  const inputGroup = document.createElement('div');
  inputGroup.id = 'reality-check-input-group';
  
  const input = document.createElement('input');
  input.id = 'reality-check-input';
  input.type = 'number';
  input.min = '1';
  input.value = '15'; // Default suggestion
  
  const btn = document.createElement('button');
  btn.id = 'reality-check-btn';
  btn.textContent = 'Start Browsing';
  
  inputGroup.appendChild(input);
  inputGroup.appendChild(btn);
  
  modal.appendChild(title);
  modal.appendChild(statsText);
  modal.appendChild(inputGroup);
  overlay.appendChild(modal);
  
  document.body.appendChild(overlay);
  
  // Focus input
  setTimeout(() => {
      input.focus();
      input.select();
  }, 100);
  
  // Handle Submit
  const startSession = () => {
    const minutes = parseInt(input.value);
    if (minutes > 0) {
      log(`Starting session for ${minutes} minutes`);
      document.body.removeChild(overlay);
      isModalShown = false; // Reset so it can show again if needed? Or keep true to prevent double?
      // Actually keep true for this page load.
      // But if we want to allow re-triggering?
      // Let's keep isModalShown = true to prevent duplicate modals.
      startTimer(minutes);
      
      // Notify background that session started (optional, for logging)
      browser.runtime.sendMessage({ type: "SESSION_STARTED", domain, minutes });
    }
  };
  
  btn.addEventListener('click', startSession);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') startSession();
  });
}

function startTimer(minutes) {
  const startTime = new Date().toISOString();
  log(`Timer started at ${startTime} for ${minutes} minutes.`);
  timerId = setTimeout(() => {
    log(`Timer expired at ${new Date().toISOString()}. Calling enableFrictionMode.`);
    enableFrictionMode();
  }, minutes * 60 * 1000);
}

function enableFrictionMode() {
  log("Enabling grayscale on documentElement.");
  document.documentElement.classList.add('reality-check-grayscale');
  // Also force repaint
  document.documentElement.style.display = 'none';
  document.documentElement.offsetHeight; // Trigger reflow
  document.documentElement.style.display = '';
  // Clear active timer state
  timerId = null;
  // Inform background that the predicted session has expired
  const domain = window.location.hostname;
  log(`Sending SESSION_EXPIRED for ${domain}`);
  browser.runtime.sendMessage({ type: "SESSION_EXPIRED", domain })
    .then(() => log("SESSION_EXPIRED sent successfully"))
    .catch(e => log(`Error sending SESSION_EXPIRED: ${e.message}`));
}
