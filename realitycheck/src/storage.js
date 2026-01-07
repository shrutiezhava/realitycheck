/**
 * RealityCheck Storage Utilities
 * Handles all data persistence and retrieval.
 */

const DEFAULT_SITES = [
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "x.com",
  "reddit.com",
  "youtube.com",
  "tiktok.com",
  "linkedin.com"
];

const DEFAULT_SETTINGS = {
  minSessionSeconds: 10,
  rollingAverageSamples: 5
};

const RealityStorage = {
  /**
   * Normalize a hostname to a base domain (best-effort).
   * Examples:
   *  - www.youtube.com -> youtube.com
   *  - m.youtube.com   -> youtube.com
   *  - reddit.com      -> reddit.com
   * Note: This is a simplified approach and may not perfectly handle all PSL cases.
   */
  normalizeDomain: (hostname) => {
    if (!hostname) return '';
    const h = hostname.toLowerCase().replace(/^www\./, '');
    const parts = h.split('.');
    if (parts.length <= 2) return h;
    // Take last two labels (handles most common cases)
    return parts.slice(-2).join('.');
  },
  /**
   * Initialize storage with defaults if empty
   */
  init: async () => {
    const data = await browser.storage.local.get(null);
    if (!data.sites) {
      await browser.storage.local.set({ sites: DEFAULT_SITES });
    }
    if (!data.settings) {
      await browser.storage.local.set({ settings: DEFAULT_SETTINGS });
    }
    if (!data.stats) {
      await browser.storage.local.set({ stats: {} });
    }
  },

  /**
   * Get list of tracked sites
   */
  getTrackedSites: async () => {
    const data = await browser.storage.local.get("sites");
    return data.sites || DEFAULT_SITES;
  },

  /**
   * Add a site to tracking
   */
  addSite: async (domain) => {
    const sites = await RealityStorage.getTrackedSites();
    if (!sites.includes(domain)) {
      sites.push(domain);
      await browser.storage.local.set({ sites });
    }
  },

  /**
   * Remove a site from tracking
   */
  removeSite: async (domain) => {
    const sites = await RealityStorage.getTrackedSites();
    const newSites = sites.filter(s => s !== domain);
    await browser.storage.local.set({ sites: newSites });
  },

  /**
   * Get stats for a domain
   */
  getStats: async (domain) => {
    const data = await browser.storage.local.get("stats");
    return data.stats[domain] || {
      rollingAverage: 0,
      recentSessions: [], // Store last N durations in seconds
      todayTotal: 0,
      lastDate: new Date().toDateString()
    };
  },

  /**
   * Get all stats
   */
  getAllStats: async () => {
    const data = await browser.storage.local.get("stats");
    return data.stats || {};
  },

  /**
   * Reset all data
   */
  resetData: async () => {
    await browser.storage.local.set({ stats: {} });
  },

  /**
   * Record a session
   * @param {string} domain
   * @param {number} durationSeconds
   */
  recordSession: async (domain, durationSeconds) => {
    const data = await browser.storage.local.get(["stats", "settings"]);
    const stats = data.stats || {};
    const settings = data.settings || DEFAULT_SETTINGS;

    // Ignore short sessions
    if (durationSeconds < settings.minSessionSeconds) return;

    // Normalize the domain for consistent attribution
    const normalized = RealityStorage.normalizeDomain(domain);

    if (!stats[normalized]) {
      stats[normalized] = {
        rollingAverage: 0,
        recentSessions: [],
        todayTotal: 0,
        lastDate: new Date().toDateString()
      };
    }

    const todayStr = new Date().toDateString();
    
    // Reset daily total if new day
    if (stats[normalized].lastDate !== todayStr) {
      stats[normalized].todayTotal = 0;
      stats[normalized].lastDate = todayStr;
    }

    // Update Today's Total
    stats[normalized].todayTotal += durationSeconds;

    // Update Rolling Average
    const recent = stats[normalized].recentSessions;
    recent.push(durationSeconds);
    
    // Keep only last N samples
    if (recent.length > settings.rollingAverageSamples) {
      recent.shift();
    }

    // Calculate Average
    const sum = recent.reduce((a, b) => a + b, 0);
    stats[normalized].rollingAverage = Math.round(sum / recent.length);

    stats[normalized].recentSessions = recent;

    // Also maintain aggregate totals in milliseconds for total and per-site
    const aggData = await browser.storage.local.get("aggregate");
    const aggregate = aggData.aggregate || { totalMs: 0, sites: {} };
    const elapsedMs = Math.round(durationSeconds * 1000);
    aggregate.totalMs += elapsedMs;
    aggregate.sites[normalized] = (aggregate.sites[normalized] || 0) + elapsedMs;

    // Persist merged object back to storage
    await browser.storage.local.set({ stats, aggregate });
  }
};

// Export for usage if in module environment, otherwise global
if (typeof module !== "undefined" && module.exports) {
  module.exports = RealityStorage;
} else {
  // Use globalThis to be safe across Window/ServiceWorker contexts
  (typeof globalThis !== "undefined" ? globalThis : window).StorageUtils = RealityStorage;
}
