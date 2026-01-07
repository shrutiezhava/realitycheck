// background.js

let currentSession = {
  domain: null,
  accumulatedTime: 0,
  lastStartTime: null,
  isTracking: false,
  tabId: null
};

// Logger
function log(msg) {
  console.log(`[RealityCheck Background]: ${msg}`);
}

// Initialize
browser.runtime.onInstalled.addListener(() => {
  StorageUtils.init();
  log("Installed and storage initialized.");
});

// Helper: Extract domain from URL
function getDomain(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.hostname;
  } catch (e) {
    return null;
  }
}

// Core Tracking Logic
async function updateTracking() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs[0];
  
  // Check window focus
  const windowInfo = await browser.windows.getLastFocused();
  const isWindowFocused = windowInfo.focused;

  if (!activeTab || !isWindowFocused) {
    log("Window not focused or no active tab. Pausing.");
    await pauseSession();
    return;
  }

  const newDomain = getDomain(activeTab.url);
  const trackedSites = await StorageUtils.getTrackedSites();

  // If domain changed or tab changed
  if (newDomain !== currentSession.domain || activeTab.id !== currentSession.tabId) {
    // End previous session
    await endSession();

    // Start new session if tracked
    // Note: partial match check (e.g. "reddit.com" matches "www.reddit.com")
    // But getDomain returns hostname. 
    // We should check if hostname ends with tracked domain.
    const isTracked = newDomain && trackedSites.some(site => newDomain.includes(site));
    
    if (isTracked) {
      startSession(newDomain, activeTab.id);
    }
  } else {
    // Same domain, same tab. Ensure tracking is running if it should be.
    if (currentSession.domain && !currentSession.isTracking) {
      resumeSession();
    }
  }
}

function startSession(domain, tabId) {
  log(`Starting session for ${domain}`);
  currentSession = {
    domain: domain,
    accumulatedTime: 0,
    lastStartTime: Date.now(),
    isTracking: true,
    tabId: tabId
  };

  // Notify content script to show modal
  // We send this, but content script might ask us first via CHECK_TRACKING.
  // Both are fine.
  browser.tabs.sendMessage(tabId, { type: "SHOW_MODAL", domain: domain }).catch((e) => {
    log(`Could not send SHOW_MODAL to tab ${tabId}: ${e.message}`);
    // This is expected if content script isn't ready. Content script will ask CHECK_TRACKING.
  });
}

async function pauseSession() {
  if (currentSession.isTracking && currentSession.domain) {
    log(`Pausing session for ${currentSession.domain}`);
    const now = Date.now();
    currentSession.accumulatedTime += (now - currentSession.lastStartTime) / 1000;
    currentSession.isTracking = false;
    
    // Save interim progress to avoid data loss on crash
    // But recordSession appends to list? No, we should update.
    // recordSession adds to todayTotal and appends to recentSessions.
    // If we call it multiple times for one session, we get bad data.
    // We should only call recordSession once at endSession.
  }
}

function resumeSession() {
  if (currentSession.domain && !currentSession.isTracking) {
    log(`Resuming session for ${currentSession.domain}`);
    currentSession.lastStartTime = Date.now();
    currentSession.isTracking = true;
  }
}

async function endSession() {
  if (currentSession.domain) {
    await pauseSession(); // Calculate final time
    log(`Ending session for ${currentSession.domain}. Total: ${currentSession.accumulatedTime}s`);
    try {
        await StorageUtils.recordSession(currentSession.domain, currentSession.accumulatedTime);
        log("Session recorded successfully.");
    } catch (e) {
        log(`Error recording session: ${e.message}`);
    }
  }
  
  currentSession = {
    domain: null,
    accumulatedTime: 0,
    lastStartTime: null,
    isTracking: false,
    tabId: null
  };
}

// Listeners
browser.tabs.onActivated.addListener(updateTracking);
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === 'complete') {
    updateTracking();
  }
});
browser.windows.onFocusChanged.addListener(updateTracking);

// Handle Tab Close explicitly
browser.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
  if (currentSession.tabId === tabId) {
    log(`Tab ${tabId} closed. Ending session.`);
    await endSession();
  }
});

// Message Handler
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  log(`Received message: ${message.type}`);
  
  if (message.type === "GET_STATS") {
    StorageUtils.getStats(message.domain).then(stats => {
      sendResponse(stats);
    });
    return true; // Async response
  }
  
  if (message.type === "CHECK_TRACKING") {
    // Simply check if the domain is in our tracked list.
    // Decouple from currentSession to avoid race conditions during load.
    const domain = message.domain;
    StorageUtils.getTrackedSites().then(sites => {
        const isTracked = sites.some(site => domain.includes(site));
        log(`CHECK_TRACKING for ${domain}: ${isTracked}`);
        sendResponse({ isTracked });
    });
    return true; // Async response
  }

  if (message.type === "SESSION_STARTED") {
    log(`Content script started session for ${message.domain} (${message.minutes} mins)`);
  }
  
  if (message.type === "SESSION_EXPIRED") {
    const domain = message.domain;
    log(`Received SESSION_EXPIRED from content for ${domain}. Ending session.`);
    Promise.resolve()
      .then(() => endSession())
      .then(() => {
        sendResponse({ ok: true });
      })
      .catch(e => {
        log(`Error handling SESSION_EXPIRED: ${e.message}`);
        sendResponse({ ok: false, error: e.message });
      });
    return true; // async
  }
});
