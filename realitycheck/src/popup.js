// popup.js

document.addEventListener('DOMContentLoaded', async () => {
  const siteList = document.getElementById('site-list');
  const todayTotalEl = document.getElementById('today-total');
  const newSiteInput = document.getElementById('new-site-input');
  const addSiteBtn = document.getElementById('add-site-btn');
  const resetBtn = document.getElementById('reset-btn');

  // Load and Render Data
  async function render() {
    const trackedSites = await StorageUtils.getTrackedSites();
    const stats = await StorageUtils.getAllStats();
    
    // Calculate Today's Total
    let totalSeconds = 0;
    Object.values(stats).forEach(siteStats => {
      // Check if the data is for today (StorageUtils handles date check on record, 
      // but reading raw data might include old date if not updated today?
      // StorageUtils.recordSession updates lastDate. 
      // If we haven't visited the site today, lastDate might be old.
      // So we should check the date string.
      if (siteStats.lastDate === new Date().toDateString()) {
        totalSeconds += siteStats.todayTotal;
      }
    });
    
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    todayTotalEl.textContent = `${hours}h ${mins}m`;

    // Render Site List
    siteList.innerHTML = '';
    trackedSites.forEach(domain => {
      const siteStats = stats[domain] || { rollingAverage: 0 };
      const avgMins = Math.round(siteStats.rollingAverage / 60);
      
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="site-info">
          <span class="domain">${domain}</span>
          <span class="avg-time">Avg: ${avgMins}m</span>
        </div>
        <button class="remove-btn" data-domain="${domain}">&times;</button>
      `;
      siteList.appendChild(li);
    });

    // Attach listeners to remove buttons
    document.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const domain = e.target.dataset.domain;
        await StorageUtils.removeSite(domain);
        render();
      });
    });
  }

  // Add Site
  addSiteBtn.addEventListener('click', async () => {
    const domain = newSiteInput.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (domain) {
      await StorageUtils.addSite(domain);
      newSiteInput.value = '';
      render();
    }
  });
  
  newSiteInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addSiteBtn.click();
  });

  // Reset Data
  resetBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to reset all tracking data?')) {
      await StorageUtils.resetData();
      render();
    }
  });

  // Initial Render
  render();
});
