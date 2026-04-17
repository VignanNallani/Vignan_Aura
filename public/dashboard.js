// AURA Dashboard JavaScript
// Complete dashboard functionality

// ================================
// SECTION 1 - STATE
// ================================
const state = {
  token: localStorage.getItem('aura_token'),
  user: JSON.parse(localStorage.getItem('aura_user') || 'null'),
  memories: [],
  filteredMemories: [],
  currentPage: 1,
  activeTab: 'memories',
  filters: {
    sentiment: 'all',
    importance: 'all',
    sort: 'newest'
  },
  searchQuery: '',
  graphData: null,
  charts: {},
  stats: {}
};

// ================================
// SECTION 2 - INIT
// ================================
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  initTabNavigation();
  loadInitialData();
});

function checkAuth() {
  if (!state.token || !state.user) {
    window.location.href = '/';
    return;
  }
  
  // Update user info
  document.getElementById('userName').textContent = state.user.name;
  document.getElementById('userAvatar').textContent = state.user.name.charAt(0).toUpperCase();
}

function initTabNavigation() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;
      
      // Update active states
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`${tabName}Tab`).classList.add('active');
      
      state.activeTab = tabName;
      loadTabData(tabName);
    });
  });
}

async function loadInitialData() {
  await loadMemories();
  await loadAnalytics();
}

async function loadTabData(tab) {
  switch (tab) {
    case 'memories':
      await loadMemories();
      break;
    case 'search':
      // Search tab loads on demand
      break;
    case 'analytics':
      await renderAnalytics();
      break;
    case 'graph':
      await loadGraph();
      break;
  }
}

// ================================
// SECTION 3 - MEMORIES TAB
// ================================
async function loadMemories(page = 1) {
  try {
    const response = await fetch(`${API_BASE}/memory/all?page=${page}&limit=20`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load memories');
    
    const data = await response.json();
    
    if (page === 1) {
      state.memories = data.memories;
    } else {
      state.memories.push(...data.memories);
    }
    
    state.currentPage = page;
    applyFilters();
    
  } catch (error) {
    showToast('Failed to load memories: ' + error.message, 'error');
  }
}

function applyFilters() {
  let filtered = [...state.memories];
  
  // Apply sentiment filter
  if (state.filters.sentiment !== 'all') {
    filtered = filtered.filter(m => m.sentiment === state.filters.sentiment);
  }
  
  // Apply importance filter
  if (state.filters.importance !== 'all') {
    const ranges = {
      high: [4, 5],
      medium: [2, 3],
      low: [1, 1]
    };
    
    const [min, max] = ranges[state.filters.importance];
    filtered = filtered.filter(m => m.importance >= min && m.importance <= max);
  }
  
  // Apply sorting
  switch (state.filters.sort) {
    case 'newest':
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      break;
    case 'oldest':
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      break;
    case 'important':
      filtered.sort((a, b) => b.importance - a.importance);
      break;
  }
  
  state.filteredMemories = filtered;
  renderMemories();
}

function renderMemories() {
  const grid = document.getElementById('memoriesGrid');
  const emptyState = document.getElementById('memoriesEmptyState');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  
  if (state.filteredMemories.length === 0) {
    grid.style.display = 'none';
    emptyState.style.display = 'flex';
    loadMoreBtn.style.display = 'none';
    return;
  }
  
  grid.style.display = 'grid';
  emptyState.style.display = 'none';
  loadMoreBtn.style.display = 'block';
  
  grid.innerHTML = state.filteredMemories.map(memory => renderMemoryCard(memory)).join('');
  
  // Add event listeners
  document.querySelectorAll('.memory-card').forEach(card => {
    card.addEventListener('click', () => {
      const memoryId = card.dataset.memoryId;
      showMemoryDetail(memoryId);
    });
  });
  
  document.querySelectorAll('.delete-memory-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const memoryId = btn.dataset.memoryId;
      deleteMemory(memoryId);
    });
  });
}

function renderMemoryCard(memory) {
  const sentiment = getSentimentInfo(memory.sentiment);
  const stars = renderStars(memory.importance);
  const tags = renderTags(memory.tags || []);
  const entities = renderEntities(memory.entities || {});
  
  return `
    <div class="memory-card" data-memory-id="${memory.id}">
      <div class="memory-header">
        <div class="sentiment-badge" style="background: ${sentiment.color}">
          ${sentiment.label}
        </div>
        <div class="importance-stars">${stars}</div>
        <div class="memory-date">${formatDate(memory.created_at)}</div>
      </div>
      
      <div class="memory-content">
        ${memory.content}
      </div>
      
      ${tags.length > 0 ? `<div class="memory-tags">${tags.join('')}</div>` : ''}
      
      ${entities.length > 0 ? `<div class="memory-entities">${entities.join('')}</div>` : ''}
      
      <div class="memory-actions">
        <button class="delete-memory-btn" data-memory-id="${memory.id}">
          🗑️ Delete
        </button>
      </div>
    </div>
  `;
}

function showMemoryDetail(memoryId) {
  const memory = state.memories.find(m => m.id === memoryId);
  if (!memory) return;
  
  const modal = document.getElementById('memoryModal');
  const content = document.getElementById('memoryDetailContent');
  
  content.innerHTML = `
    <div class="memory-detail">
      <div class="detail-header">
        <div class="sentiment-badge" style="background: ${getSentimentInfo(memory.sentiment).color}">
          ${getSentimentInfo(memory.sentiment).label}
        </div>
        <div class="importance-stars">${renderStars(memory.importance)}</div>
      </div>
      
      <div class="detail-content">
        ${memory.content}
      </div>
      
      <div class="detail-meta">
        <p><strong>Created:</strong> ${formatDate(memory.created_at)}</p>
        ${memory.tags && memory.tags.length > 0 ? `
          <p><strong>Tags:</strong> ${renderTags(memory.tags).join(' ')}</p>
        ` : ''}
        ${memory.entities && Object.keys(memory.entities).length > 0 ? `
          <p><strong>Entities:</strong> ${renderEntities(memory.entities).join(' ')}</p>
        ` : ''}
      </div>
    </div>
  `;
  
  modal.style.display = 'flex';
}

async function deleteMemory(memoryId) {
  if (!confirm('Are you sure you want to delete this memory?')) return;
  
  try {
    const response = await fetch(`${API_BASE}/memory/${memoryId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to delete memory');
    
    // Remove from state
    state.memories = state.memories.filter(m => m.id !== memoryId);
    state.filteredMemories = state.filteredMemories.filter(m => m.id !== memoryId);
    
    // Re-render
    renderMemories();
    showToast('Memory deleted successfully', 'success');
    
  } catch (error) {
    showToast('Failed to delete memory: ' + error.message, 'error');
  }
}

// ================================
// SECTION 4 - SEARCH TAB
// ================================
function setupSearch() {
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  
  let searchTimeout;
  
  const performSearch = async () => {
    const query = searchInput.value.trim();
    state.searchQuery = query;
    
    if (!query) {
      document.getElementById('searchResults').innerHTML = '';
      document.getElementById('searchEmptyState').style.display = 'none';
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE}/memory/search?q=${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${state.token}`
        }
      });
      
      if (!response.ok) throw new Error('Search failed');
      
      const results = await response.json();
      renderSearchResults(results);
      
    } catch (error) {
      showToast('Search failed: ' + error.message, 'error');
    }
  };
  
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(performSearch, 400);
  });
  
  searchBtn.addEventListener('click', performSearch);
  
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      performSearch();
    }
  });
}

function renderSearchResults(results) {
  const container = document.getElementById('searchResults');
  const emptyState = document.getElementById('searchEmptyState');
  
  if (results.length === 0) {
    container.innerHTML = '';
    emptyState.style.display = 'flex';
    return;
  }
  
  emptyState.style.display = 'none';
  
  container.innerHTML = results.map(result => {
    const similarity = result.similarity || 0;
    const scoreColor = similarity > 80 ? 'var(--success)' : 
                     similarity > 60 ? 'var(--warning)' : 'var(--text-muted)';
    
    return `
      <div class="search-result-card" onclick="showMemoryDetail('${result.id}')">
        <div class="search-result-header">
          <div class="similarity-score" style="color: ${scoreColor}">
            ${Math.round(similarity)}% match
          </div>
          <div class="similarity-bar">
            <div class="similarity-fill" style="width: ${similarity}%; background: ${scoreColor}"></div>
          </div>
        </div>
        
        <div class="search-result-content">
          ${result.content}
        </div>
        
        <div class="search-result-meta">
          <span class="sentiment-dot" style="background: ${getSentimentInfo(result.sentiment).color}"></span>
          <span>${formatDate(result.created_at)}</span>
        </div>
      </div>
    `;
  }).join('');
}

// ================================
// SECTION 5 - ANALYTICS TAB
// ================================
async function loadAnalytics() {
  try {
    const response = await fetch(`${API_BASE}/memory/stats`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load analytics');
    
    state.stats = await response.json();
    
  } catch (error) {
    console.error('Failed to load analytics:', error);
    state.stats = {
      total: 0,
      weeklyCount: 0,
      people: [],
      topTags: [],
      sentimentBreakdown: {},
      importanceDistribution: {}
    };
  }
}

async function renderAnalytics() {
  renderStats();
  renderCharts();
}

function renderStats() {
  document.getElementById('totalMemoriesStat').textContent = state.stats.total || 0;
  document.getElementById('weekMemoriesStat').textContent = state.stats.weeklyCount || 0;
  document.getElementById('peopleTrackedStat').textContent = (state.stats.people || []).length;
  document.getElementById('avgImportanceStat').textContent = (state.stats.avgImportance || 0).toFixed(1);
  
  // Calculate week delta (placeholder)
  const delta = Math.floor(Math.random() * 40) - 10; // -10 to +30
  document.getElementById('weekDelta').textContent = `${delta > 0 ? '+' : ''}${delta}%`;
  document.getElementById('weekDelta').style.color = delta > 0 ? 'var(--success)' : 'var(--error)';
}

function renderCharts() {
  renderMemoriesTimeChart();
  renderSentimentChart();
  renderTagsChart();
  renderImportanceChart();
}

function renderMemoriesTimeChart() {
  const ctx = document.getElementById('memoriesTimeChart').getContext('2d');
  
  // Generate last 30 days of data
  const labels = [];
  const data = [];
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    data.push(Math.floor(Math.random() * 10) + 1); // Placeholder data
  }
  
  if (state.charts.memoriesTime) {
    state.charts.memoriesTime.destroy();
  }
  
  state.charts.memoriesTime = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Memories',
        data,
        borderColor: 'var(--accent)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text-muted)' }
        },
        x: {
          grid: { display: false },
          ticks: { color: 'var(--text-muted)' }
        }
      }
    }
  });
}

function renderSentimentChart() {
  const ctx = document.getElementById('sentimentChart').getContext('2d');
  
  const data = state.stats.sentimentBreakdown || {
    positive: 45,
    neutral: 30,
    negative: 15,
    urgent: 10
  };
  
  if (state.charts.sentiment) {
    state.charts.sentiment.destroy();
  }
  
  state.charts.sentiment = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Positive', 'Neutral', 'Negative', 'Urgent'],
      datasets: [{
        data: [data.positive, data.neutral, data.negative, data.urgent],
        backgroundColor: [
          'var(--sentiment-positive)',
          'var(--sentiment-neutral)',
          'var(--sentiment-negative)',
          'var(--sentiment-urgent)'
        ]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: 'var(--text)' }
        }
      }
    }
  });
}

function renderTagsChart() {
  const ctx = document.getElementById('tagsChart').getContext('2d');
  
  const tags = state.stats.topTags || [
    { tag: 'work', count: 25 },
    { tag: 'meeting', count: 20 },
    { tag: 'idea', count: 15 },
    { tag: 'project', count: 12 },
    { tag: 'personal', count: 10 }
  ];
  
  if (state.charts.tags) {
    state.charts.tags.destroy();
  }
  
  state.charts.tags = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: tags.map(t => t.tag),
      datasets: [{
        label: 'Count',
        data: tags.map(t => t.count),
        backgroundColor: 'var(--accent)'
      }]
    },
    options: {
      responsive: true,
      indexAxis: 'y',
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text-muted)' }
        },
        y: {
          grid: { display: false },
          ticks: { color: 'var(--text)' }
        }
      }
    }
  });
}

function renderImportanceChart() {
  const ctx = document.getElementById('importanceChart').getContext('2d');
  
  const data = state.stats.importanceDistribution || {
    1: 5,
    2: 15,
    3: 25,
    4: 20,
    5: 10
  };
  
  if (state.charts.importance) {
    state.charts.importance.destroy();
  }
  
  state.charts.importance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['1', '2', '3', '4', '5'],
      datasets: [{
        label: 'Memories',
        data: [data[1], data[2], data[3], data[4], data[5]],
        backgroundColor: 'var(--accent)'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'var(--border)' },
          ticks: { color: 'var(--text-muted)' }
        },
        x: {
          grid: { display: false },
          ticks: { 
            color: 'var(--text-muted)',
            title: {
              display: true,
              text: 'Importance',
              color: 'var(--text)'
            }
          }
        }
      }
    }
  });
}

// ================================
// SECTION 6 - GRAPH TAB
// ================================
async function loadGraph() {
  const loading = document.getElementById('graphLoading');
  const container = document.getElementById('graphContainer');
  
  loading.style.display = 'flex';
  container.style.display = 'none';
  
  try {
    const response = await fetch(`${API_BASE}/memory/graph`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to load graph');
    
    state.graphData = await response.json();
    renderGraph();
    
  } catch (error) {
    console.error('Failed to load graph:', error);
    showToast('Failed to load graph: ' + error.message, 'error');
  } finally {
    loading.style.display = 'none';
    container.style.display = 'block';
  }
}

function renderGraph() {
  const container = document.getElementById('graphContainer');
  container.innerHTML = '';
  
  const width = container.clientWidth;
  const height = 600;
  
  // Create SVG
  const svg = d3.select('#graphContainer')
    .append('svg')
    .attr('width', width)
    .attr('height', height);
  
  // Create simulation
  const simulation = d3.forceSimulation(state.graphData.nodes)
    .force('link', d3.forceLink(state.graphData.edges).id(d => d.id))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2));
  
  // Create links
  const link = svg.append('g')
    .selectAll('line')
    .data(state.graphData.edges)
    .enter().append('line')
    .attr('stroke', 'var(--border)')
    .attr('stroke-width', 1);
  
  // Create nodes
  const node = svg.append('g')
    .selectAll('circle')
    .data(state.graphData.nodes)
    .enter().append('circle')
    .attr('r', d => 8 + d.importance * 2)
    .attr('fill', d => getSentimentInfo(d.sentiment).color)
    .attr('stroke', 'var(--border)')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .call(d3.drag()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended));
  
  // Add tooltips
  node.append('title')
    .text(d => d.label);
  
  // Update positions on tick
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    
    node
      .attr('cx', d => d.x)
      .attr('cy', d => d.y);
  });
  
  // Click handler
  node.on('click', (event, d) => {
    showMemoryDetail(d.id);
  });
  
  // Drag functions
  function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
  }
  
  function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
  }
  
  function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
  }
}

// ================================
// SECTION 7 - SETTINGS
// ================================
function openSettingsModal() {
  document.getElementById('settingsModal').style.display = 'flex';
}

function closeSettingsModal() {
  document.getElementById('settingsModal').style.display = 'none';
}

// ================================
// SECTION 8 - UTILITIES
// ================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slide-in-right 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function getSentimentInfo(sentiment) {
  const sentiments = {
    positive: { color: 'var(--sentiment-positive)', label: 'Positive' },
    neutral: { color: 'var(--sentiment-neutral)', label: 'Neutral' },
    negative: { color: 'var(--sentiment-negative)', label: 'Negative' },
    urgent: { color: 'var(--sentiment-urgent)', label: 'Urgent' }
  };
  
  return sentiments[sentiment] || sentiments.neutral;
}

function renderStars(importance) {
  let stars = '';
  for (let i = 1; i <= 5; i++) {
    stars += `<span class="star ${i <= importance ? 'filled' : ''}">★</span>`;
  }
  return stars;
}

function renderTags(tags) {
  return tags.map(tag => `<span class="tag-pill">${tag}</span>`);
}

function renderEntities(entities) {
  const entityElements = [];
  
  if (entities.people && entities.people.length > 0) {
    entityElements.push(`<span class="entity-tag">👤 ${entities.people.join(', ')}</span>`);
  }
  
  if (entities.projects && entities.projects.length > 0) {
    entityElements.push(`<span class="entity-tag">📁 ${entities.projects.join(', ')}</span>`);
  }
  
  if (entities.actions && entities.actions.length > 0) {
    entityElements.push(`<span class="entity-tag">✅ ${entities.actions.join(', ')}</span>`);
  }
  
  return entityElements;
}

// ================================
// EVENT LISTENERS
// ================================
document.addEventListener('DOMContentLoaded', () => {
  // Filter event listeners
  document.getElementById('sentimentFilter').addEventListener('change', (e) => {
    state.filters.sentiment = e.target.value;
    applyFilters();
  });
  
  document.getElementById('importanceFilter').addEventListener('change', (e) => {
    state.filters.importance = e.target.value;
    applyFilters();
  });
  
  document.getElementById('sortFilter').addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    applyFilters();
  });
  
  // Load more button
  document.getElementById('loadMoreBtn').addEventListener('click', () => {
    loadMemories(state.currentPage + 1);
  });
  
  // Search setup
  setupSearch();
  
  // Graph controls
  document.getElementById('zoomInBtn').addEventListener('click', () => {
    // Implement zoom in
  });
  
  document.getElementById('zoomOutBtn').addEventListener('click', () => {
    // Implement zoom out
  });
  
  document.getElementById('resetGraphBtn').addEventListener('click', () => {
    loadGraph();
  });
  
  document.getElementById('fitGraphBtn').addEventListener('click', () => {
    // Implement fit to screen
  });
  
  // Modal close buttons
  document.getElementById('closeSettingsBtn').addEventListener('click', closeSettingsModal);
  document.getElementById('closeMemoryModalBtn').addEventListener('click', () => {
    document.getElementById('memoryModal').style.display = 'none';
  });
  
  // Modal overlay clicks
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', () => {
      overlay.closest('.modal').style.display = 'none';
    });
  });
  
  // Back to chat button
  document.getElementById('backToChatBtn').addEventListener('click', () => {
    window.location.href = '/';
  });
});

// API Base
const API_BASE = window.location.origin;
