import { sharedStyles } from './shared-styles';
import { sharedUi } from './shared-ui';

export const adminHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title data-i18n="pageTitle">TVBox Aggregator - Admin</title>
<style>
${sharedStyles}

/* Admin-specific: action bar in header */
.agg-bar{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  margin-top:16px;
  padding:12px 16px;
  background:var(--surface);
  border:1px solid var(--border);
  border-radius:6px;
  font-family:var(--mono);
  font-size:0.75rem;
  color:var(--text-dim);
}

.agg-bar .status-text{font-family:var(--mono);font-size:0.75rem;color:var(--text-dim)}
.agg-bar .status-text.success{color:var(--green)}
.agg-bar .status-text.error{color:var(--red)}

/* Inline form label */
.form-label{
  font-family:var(--mono);
  font-size:0.65rem;
  color:var(--text-dim);
  text-transform:uppercase;
  letter-spacing:0.1em;
  display:block;
  margin-bottom:4px;
}

/* Name transform grid */
.nt-grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
  margin-bottom:10px;
}

.nt-input{
  width:100%;
  font-family:var(--mono);
  font-size:0.8rem;
  padding:8px 12px;
  background:var(--bg);
  border:1px solid var(--border);
  border-radius:4px;
  color:var(--text-bright);
  outline:none;
  transition:border-color 0.2s;
}

.nt-input:focus{border-color:var(--green)}

.nt-textarea{
  width:100%;
  min-height:60px;
  font-family:var(--mono);
  font-size:0.75rem;
  padding:8px 12px;
  background:var(--bg);
  border:1px solid var(--border);
  border-radius:4px;
  color:var(--text-bright);
  resize:vertical;
  outline:none;
}

.nt-textarea:focus{border-color:var(--green)}

/* Cloud login cards */
.cloud-card{
  padding:12px;
  background:var(--surface);
  border:1px solid var(--border);
  border-radius:6px;
  display:flex;
  flex-direction:column;
  gap:8px;
}
.cloud-card-header{
  display:flex;
  justify-content:space-between;
  align-items:center;
}
.cloud-card-name{
  font-weight:600;
  font-size:0.9rem;
  color:var(--text-bright);
}
.cloud-badge{
  font-family:var(--mono);
  font-size:0.65rem;
  padding:2px 8px;
  border-radius:10px;
  text-transform:uppercase;
  letter-spacing:0.05em;
}
.cloud-badge.valid{background:rgba(80,250,123,0.15);color:var(--green)}
.cloud-badge.expired{background:rgba(255,85,85,0.15);color:var(--red)}
.cloud-badge.none{background:rgba(136,136,136,0.15);color:var(--text-dim)}
.cloud-card-actions{display:flex;gap:6px;flex-wrap:wrap}
.cloud-card-time{font-family:var(--mono);font-size:0.7rem;color:var(--text-dim)}

/* Risk badges */
.risk-badge{
  font-family:var(--mono);
  font-size:0.7rem;
  padding:1px 6px;
  border-radius:8px;
}
.risk-badge.safe{background:rgba(80,250,123,0.15);color:var(--green)}
.risk-badge.low{background:rgba(80,250,123,0.1);color:var(--green)}
.risk-badge.high{background:rgba(255,85,85,0.15);color:var(--red)}
.risk-badge.unaudited{background:rgba(241,250,140,0.15);color:var(--yellow)}

/* QR modal */
.qr-modal-overlay{
  position:fixed;top:0;left:0;right:0;bottom:0;
  background:rgba(0,0,0,0.7);
  display:flex;align-items:center;justify-content:center;
  z-index:1000;
}
.qr-modal{
  background:var(--surface);
  border:1px solid var(--border);
  border-radius:8px;
  padding:24px;
  min-width:300px;
  max-width:400px;
  text-align:center;
}
.qr-modal h3{margin:0 0 16px;color:var(--text-bright);font-size:1rem}
.qr-modal img{
  max-width:250px;
  max-height:250px;
  border-radius:4px;
  background:#fff;
  padding:8px;
}
.qr-status{
  margin-top:12px;
  font-family:var(--mono);
  font-size:0.8rem;
  color:var(--text-dim);
}
.qr-status.scanned{color:var(--yellow)}
.qr-status.confirmed{color:var(--green)}
.qr-status.expired{color:var(--red)}

/* Import textarea */
.import-textarea{
  width:100%;
  min-height:100px;
  font-family:var(--mono);
  font-size:0.75rem;
  padding:10px;
  background:var(--bg);
  border:1px solid var(--border);
  border-radius:4px;
  color:var(--text-bright);
  resize:vertical;
  margin-bottom:8px;
}

/* Batch source import */
.import-upload{padding:16px;border:1px dashed var(--border-glow);border-radius:6px;background:var(--surface-2);text-align:center;cursor:pointer;transition:border-color 0.2s,background 0.2s;margin-bottom:10px}
.import-upload:hover,.import-upload.dragging{border-color:var(--green);background:var(--green-dim)}
.import-upload strong{display:block;color:var(--text-bright);font-size:0.85rem;margin-bottom:4px}
.import-upload span{font-family:var(--mono);font-size:0.68rem;color:var(--text-dim);word-break:break-all}
.import-preview-panel{margin-top:14px;padding-top:12px;border-top:1px solid var(--border)}
.import-preview-summary{display:flex;gap:12px;flex-wrap:wrap;font-family:var(--mono);font-size:0.7rem;color:var(--text-dim);margin-bottom:10px}
.import-preview-summary strong{color:var(--text-bright)}
.import-preview-list{max-height:420px;overflow:auto;border:1px solid var(--border);border-radius:6px;margin:10px 0}
.import-preview-head,.import-preview-row{display:grid;grid-template-columns:30px minmax(140px,0.8fr) minmax(220px,1.5fr) 86px;gap:8px;align-items:center;padding:8px 10px}
.import-preview-head{position:sticky;top:0;background:var(--surface-2);font-family:var(--mono);font-size:0.62rem;color:var(--text-dim);z-index:1}
.import-preview-row{border-top:1px solid var(--border);font-size:0.75rem}
.import-preview-row.duplicate,.import-preview-row.invalid{opacity:0.62}
.import-preview-row.added{background:var(--green-dim)}
.import-preview-name{color:var(--text-bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.import-preview-url{font-family:var(--mono);font-size:0.63rem;color:var(--text-dim);word-break:break-all}
.import-preview-reason{display:block;color:var(--red);font-size:0.62rem;margin-top:3px}
.import-status{font-family:var(--mono);font-size:0.65rem;color:var(--text-dim)}
.import-status.ready{color:var(--green)}.import-status.duplicate{color:var(--amber)}.import-status.invalid,.import-status.failed{color:var(--red)}
.import-progress{display:none;margin:12px 0}
.import-progress-track{height:8px;background:var(--surface-2);border:1px solid var(--border);border-radius:5px;overflow:hidden}
.import-progress-bar{height:100%;width:0;background:var(--green);transition:width 0.2s}
.import-progress-text{font-family:var(--mono);font-size:0.68rem;color:var(--text-dim);margin-top:5px}
@media(max-width:650px){.import-preview-head{display:none}.import-preview-row{grid-template-columns:26px minmax(0,1fr) 76px}.import-preview-url{grid-column:2 / 4}.import-preview-name{white-space:normal}}

/* Batch textarea */
.batch-textarea{
  width:100%;
  margin-top:8px;
  min-height:120px;
  font-family:var(--mono);
  font-size:0.75rem;
  padding:10px;
  background:var(--bg);
  border:1px solid var(--border);
  border-radius:4px;
  color:var(--text-bright);
  resize:vertical;
}

/* Source health dot in list items */
.source-health-dot{
  width:8px;height:8px;
  border-radius:50%;
  flex-shrink:0;
  position:relative;
  cursor:default;
}

.source-health-dot.ok{
  background:var(--green);
  box-shadow:0 0 4px var(--green-glow);
}

.source-health-dot.warn{
  background:var(--amber);
  box-shadow:0 0 4px var(--amber-dim);
}

.source-health-dot.error{
  background:var(--red);
  box-shadow:0 0 4px var(--red-dim);
}

.source-health-dot.unknown{
  background:var(--text-dim);
}

.source-health-dot::after{
  content:attr(data-tooltip);
  position:absolute;
  left:50%;
  bottom:calc(100% + 8px);
  transform:translateX(-50%);
  padding:6px 10px;
  background:var(--surface-2);
  border:1px solid var(--border);
  border-radius:4px;
  font-family:var(--mono);
  font-size:0.6rem;
  color:var(--text);
  white-space:nowrap;
  pointer-events:none;
  opacity:0;
  transition:opacity 0.2s;
  z-index:10;
}

.source-health-dot:hover::after{
  opacity:1;
}

/* Aggregation optimizer */
.optimizer-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}
.optimizer-stat{padding:10px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;text-align:center}
.optimizer-stat strong{display:block;font-family:var(--mono);font-size:1.25rem;color:var(--text-bright)}
.optimizer-stat span{font-size:0.68rem;color:var(--text-dim)}
.optimizer-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.optimizer-search{flex:1;min-width:180px}
.optimizer-site-list{max-height:480px;overflow:auto;border:1px solid var(--border);border-radius:6px}
.optimizer-site-row{display:grid;grid-template-columns:24px minmax(0,1fr) 58px;gap:8px;align-items:center;padding:9px 10px;border-bottom:1px solid var(--border)}
.optimizer-site-row:last-child{border-bottom:none}
.optimizer-site-row.excluded{opacity:0.5}
.optimizer-site-name{font-size:0.82rem;color:var(--text-bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.optimizer-site-api{font-family:var(--mono);font-size:0.64rem;color:var(--text-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.optimizer-site-type{font-family:var(--mono);font-size:0.65rem;color:var(--text-dim);text-align:right}
.optimizer-order-list{max-height:420px;overflow:auto;border:1px solid var(--border);border-radius:6px}
.optimizer-order-row{display:grid;grid-template-columns:24px 34px minmax(0,1fr) 68px;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--border);background:var(--surface)}
.optimizer-order-row:last-child{border-bottom:none}
.optimizer-order-row.dragging{opacity:0.45}
.optimizer-order-row.drag-over{border-top:2px solid var(--blue)}
.optimizer-drag-handle{cursor:grab;color:var(--text-dim);font-size:1rem;user-select:none;touch-action:none}
.optimizer-order-index{font-family:var(--mono);font-size:0.7rem;color:var(--text-dim);text-align:right}
.optimizer-order-actions{display:flex;gap:4px}
.optimizer-order-actions .btn{padding:3px 8px;min-width:28px}
.similar-group{padding:12px;margin-top:10px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px}
.similar-group-title{font-size:0.78rem;color:var(--text-dim);margin-bottom:8px}
.similar-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}
.similar-option{display:flex;gap:8px;align-items:flex-start;padding:9px;background:var(--surface);border:1px solid var(--border);border-radius:5px;cursor:pointer}
.similar-option:has(input:checked){border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green-dim)}
.similar-option-name{font-size:0.8rem;color:var(--text-bright);word-break:break-all}
.similar-option-meta{font-family:var(--mono);font-size:0.62rem;color:var(--text-dim);margin-top:3px;word-break:break-all}
.recommended-tag{color:var(--green);margin-left:4px}
.cloud-kind-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:12px}
.cloud-kind-card{padding:10px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px}
.cloud-kind-title{display:flex;justify-content:space-between;color:var(--text-bright);font-size:0.82rem;margin-bottom:7px}
.cloud-kind-sites{max-height:150px;overflow:auto;font-size:0.7rem;color:var(--text-dim);line-height:1.7}
.cloud-kind-site{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

@media(max-width:560px){
  .nt-grid{grid-template-columns:1fr}
  .optimizer-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tabs{overflow-x:auto;flex-wrap:nowrap}
  .tab{padding:12px 14px;font-size:0.65rem}
}
</style>
<script>(function(){var t=localStorage.getItem('theme')||'light';document.documentElement.setAttribute('data-theme',t)})()</script>
</head>
<body style="opacity:0">

<!-- Login -->
<div class="login-overlay" id="loginOverlay">
  <div class="login-box">
    <h2 data-i18n="loginTitle">Admin Access</h2>
    <p data-i18n="loginSubtitle">TVBox Aggregator Management</p>
    <div class="error-msg" id="loginError" data-i18n="invalidToken">Invalid token</div>
    <input type="password" id="loginInput" placeholder="Enter admin token" data-i18n-placeholder="enterToken" autocomplete="off">
    <button class="btn" style="width:100%" onclick="auth.doLogin()" data-i18n="login">Login</button>
  </div>
</div>

<!-- Main content -->
<div class="container" id="mainContent" style="display:none">
  <header class="header">
    <div class="header-top">
      <div class="header-label" data-i18n="headerLabel">Admin Console</div>
      <div style="display:flex;gap:8px;align-items:center">
        <span id="themeDropdown"></span>
        <button class="lang-toggle" id="langToggle" onclick="doToggleLang()">中文</button>
      </div>
    </div>
    <h1 class="header-title" data-i18n="headerTitle">Source <span>Manager</span></h1>
    <nav class="header-nav">
      <a href="/admin/config-editor" data-i18n="navConfigEditor">Config Editor</a>
      <a href="/builder" data-i18n="navBuilder">Builder</a>
      <a href="/status" data-i18n="navDashboard">Dashboard</a>
    </nav>
    <!-- Aggregation status bar -->
    <div class="agg-bar">
      <span class="status-text" id="aggStatus" data-i18n="loadingStatus">Loading...</span>
      <button class="btn btn-sm" id="refreshBtn" onclick="triggerRefresh()" data-i18n="refresh">Refresh</button>
    </div>
  </header>

  <!-- Tabs -->
  <div class="tabs">
    <div class="tab active" data-tab="sources" onclick="switchTab('sources')"><span data-i18n="tabSources">Sources</span> <span class="badge" id="badgeSources">0</span></div>
    <div class="tab" data-tab="maccms" onclick="switchTab('maccms')"><span data-i18n="tabMacCMS">MacCMS</span> <span class="badge" id="badgeMacCMS">0</span></div>
    <div class="tab" data-tab="live" onclick="switchTab('live')"><span data-i18n="tabLive">Live</span> <span class="badge" id="badgeLive">0</span></div>
    <div class="tab" data-tab="searchQuota" onclick="switchTab('searchQuota')" id="tabSearchQuota" style="display:none"><span data-i18n="tabSearchQuota">Search</span> <span class="badge" id="badgeSearchQuota">0</span></div>
    <div class="tab" data-tab="optimize" onclick="switchTab('optimize')"><span data-i18n="tabOptimize">Optimize</span> <span class="badge" id="badgeOptimize">0</span></div>
    <div class="tab" data-tab="cloud" onclick="switchTab('cloud')"><span data-i18n="tabCloud">Cloud</span></div>
    <div class="tab" data-tab="settings" onclick="switchTab('settings')"><span data-i18n="tabSettings">Settings</span></div>
    <div class="tab" data-tab="aggLogs" onclick="switchTab('aggLogs')"><span data-i18n="tabAggLogs">Logs</span></div>
  </div>

  <!-- Sources Tab -->
  <div class="tab-panel active" id="panelSources">
    <!-- Add source -->
    <div class="section">
      <div class="section-title" data-i18n="addSource">Add Source</div>
      <div class="add-form">
        <input class="name-input" type="text" id="addName" placeholder="Name (optional)" data-i18n-placeholder="nameOptional">
        <input type="url" id="addUrl" placeholder="TVBox config JSON URL" data-i18n-placeholder="configJsonUrl">
        <input class="name-input" type="text" id="addConfigKey" placeholder="Config Key (optional, for AES ECB)" data-i18n-placeholder="configKeyPh">
        <button class="btn" id="addBtn" onclick="addSource()" data-i18n="add">Add</button>
      </div>
    </div>

    <!-- Full graphical batch import -->
    <div class="section" id="batchImportPanel">
      <div class="section-title" data-i18n="batchPanelTitle">Batch Import Sources</div>
      <div style="font-size:0.78rem;color:var(--text-dim);margin-bottom:10px" data-i18n="batchPanelDesc">Upload or paste configs, preview each source, then import only the selected entries.</div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
        <select id="importTemplate" class="nt-input" style="width:auto;min-width:170px">
          <option value="single" data-i18n-text="tplSingle">Single config</option>
          <option value="multi" data-i18n-text="tplMulti">Multi-repo index</option>
          <option value="list" data-i18n-text="tplList">Source URL list</option>
        </select>
        <button class="btn btn-sm" id="importTemplateBtn" onclick="insertImportTemplate()" data-i18n="insertTemplate">Insert Template</button>
      </div>
      <div class="import-upload" id="importUploadZone" onclick="$('importFile').click()" ondragover="event.preventDefault();this.classList.add('dragging')" ondragleave="this.classList.remove('dragging')" ondrop="dropImportFile(event)">
        <strong data-i18n="uploadImportFile">Choose or drop a JSON/TXT file</strong>
        <span id="importFileName" data-i18n="uploadImportHint">Maximum 2 MiB; content is read locally before preview</span>
      </div>
      <input type="file" id="importFile" accept=".json,.txt,.list,application/json,text/plain" style="display:none" onchange="handleImportFile(this)">
      <textarea id="importInput" class="import-textarea" placeholder="Paste TVBox JSON, multi-repo URL, or one source per line..." data-i18n-placeholder="importPlaceholder" oninput="invalidateImportPreview()"></textarea>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button class="btn btn-sm" id="importPreviewBtn" onclick="previewImportSources()" data-i18n="previewSources">Generate preview</button>
        <button class="btn btn-sm" id="importClearBtn" onclick="clearImportPanel()" data-i18n="clear">Clear</button>
        <span class="status-text" id="importResult" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>

      <div class="import-preview-panel" id="importPreviewPanel" style="display:none">
        <div class="import-preview-summary">
          <span><strong id="importReadyCount">0</strong> <span data-i18n="importReady">Ready</span></span>
          <span><strong id="importDuplicateCount">0</strong> <span data-i18n="importDuplicates">Duplicates</span></span>
          <span><strong id="importInvalidCount">0</strong> <span data-i18n="importInvalid">Invalid</span></span>
          <span><strong id="importSelectedCount">0</strong> <span data-i18n="importSelected">Selected</span></span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button class="btn btn-sm" id="importSelectAllBtn" onclick="setAllImportEntries(true)" data-i18n="selectAll">Select all</button>
          <button class="btn btn-sm" id="importDeselectAllBtn" onclick="setAllImportEntries(false)" data-i18n="deselectAll">Deselect all</button>
          <button class="btn btn-sm" id="importSelectedBtn" onclick="importSelectedPreviewSources()" data-i18n="importSelectedAction">Import selected</button>
        </div>
        <div class="import-preview-list">
          <div class="import-preview-head"><span></span><span data-i18n="sqName">Name</span><span data-i18n="urlApiHeader">URL / API</span><span data-i18n="sqReason">Status</span></div>
          <div id="importPreviewRows"></div>
        </div>
        <div class="import-progress" id="importProgress">
          <div class="import-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="importProgressTrack"><div class="import-progress-bar" id="importProgressBar"></div></div>
          <div class="import-progress-text" id="importProgressText">0 / 0</div>
        </div>
      </div>
    </div>

    <!-- Recommended sources -->
    <div class="section">
      <div class="section-title" data-i18n="recommendedSources">Recommended Sources</div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span id="recommendedHint" style="font-size:0.78rem;color:var(--text-dim)"></span>
        <button class="btn btn-sm" id="recommendedBtn" onclick="addRecommendedSources()" data-i18n="importRecommended">Import Recommended</button>
      </div>
    </div>

    <!-- Source list -->
    <div class="section">
      <div class="section-title">
        <span data-i18n="sourcesList">Sources</span>
        <span class="count" id="sourceCount">0</span>
      </div>
      <div class="source-list" id="sourceList">
        <div class="empty" data-i18n="loadingSources">Loading sources...</div>
      </div>
    </div>
  </div>

  <!-- MacCMS Tab -->
  <div class="tab-panel" id="panelMaccms">
    <!-- Add MacCMS -->
    <div class="section">
      <div class="section-title" data-i18n="addMacCMS">Add MacCMS Source</div>
      <div class="add-form">
        <input class="name-input" type="text" id="mcKey" placeholder="Key (e.g. hongniuzy)" data-i18n-placeholder="mcKeyPh">
        <input class="name-input" type="text" id="mcName" placeholder="Name" data-i18n-placeholder="mcNamePh">
        <input type="url" id="mcApi" placeholder="MacCMS API URL" data-i18n-placeholder="mcApiPh">
        <button class="btn" id="mcAddBtn" onclick="addMacCMS()" data-i18n="add">Add</button>
      </div>
      <!-- Batch import (collapsible) -->
      <div class="collapsible-toggle" onclick="toggleCollapsible(this)" data-i18n="batchImport">Batch Import</div>
      <div class="collapsible-body">
        <textarea id="mcBatchInput" class="batch-textarea" placeholder='[{"key":"...","name":"...","api":"..."}]'></textarea>
        <button class="btn btn-sm" style="margin-top:8px" id="mcBatchBtn" onclick="batchImportMacCMS()" data-i18n="submitBatch">Submit Batch</button>
      </div>
    </div>

    <!-- MacCMS list -->
    <div class="section">
      <div class="section-title">
        <span data-i18n="macCMSSources">MacCMS Sources</span>
        <span class="count" id="mcCount">0</span>
      </div>
      <div class="source-list" id="mcList">
        <div class="empty" data-i18n="loadingMacCMS">Loading MacCMS sources...</div>
      </div>
    </div>
  </div>

  <!-- Live Tab -->
  <div class="tab-panel" id="panelLive">
    <!-- Add live source -->
    <div class="section">
      <div class="section-title" data-i18n="addLiveSource">Add Live Source</div>
      <div class="add-form">
        <input class="name-input" type="text" id="liveName" placeholder="Name (e.g. iptv365)" data-i18n-placeholder="liveNamePh">
        <input type="url" id="liveUrl" placeholder="m3u/txt URL" data-i18n-placeholder="liveUrlPh">
        <button class="btn" id="liveAddBtn" onclick="addLive()" data-i18n="add">Add</button>
      </div>
    </div>

    <!-- Live list -->
    <div class="section">
      <div class="section-title">
        <span data-i18n="liveSources">Live Sources</span>
        <span class="count" id="liveCount">0</span>
      </div>
      <div class="source-list" id="liveList">
        <div class="empty" data-i18n="loadingLives">Loading live sources...</div>
      </div>
    </div>

    <!-- Channel Probe (Node/Docker only) -->
    <div class="section" id="channelProbeSection">
      <div class="section-title" data-i18n="channelProbeTitle">Channel Speed Probe (Node/Docker)</div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
          <input type="checkbox" id="channelProbeCheck" onchange="toggleChannelProbe()">
          <span data-i18n="channelProbeEnable">Enable scheduled channel speed test (every 12h)</span>
        </label>
        <button class="btn btn-sm" id="channelProbeTriggerBtn" onclick="triggerChannelProbe()" data-i18n="channelProbeTrigger">Run Now</button>
        <button class="btn btn-sm" onclick="loadChannelProbe()" data-i18n="refresh">Refresh</button>
      </div>
      <div id="channelProbeStatus" style="font-size:0.85rem;color:var(--text-secondary);line-height:1.6"></div>
    </div>

    <!-- Live Disable Toggle -->
    <div class="section">
      <div class="section-title" data-i18n="liveToggleTitle">Live Feature Toggle</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="liveDisabledCheck" onchange="saveLiveDisabled()">
          <span data-i18n="liveToggleLabel">Disable live aggregation (skip live merge, output empty lives)</span>
        </label>
        <span class="status-text" id="liveDisabledStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <!-- Live Merge Mode -->
    <div class="section">
      <div class="section-title">直播合并模式</div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button id="liveMergeSeparated" class="btn btn-sm active" onclick="setLiveMergeMode('separated')">📂 分离模式（按源分类）</button>
        <button id="liveMergeMerged" class="btn btn-sm" onclick="setLiveMergeMode('merged')">🔀 合并模式（去重混合）</button>
        <span class="status-text" id="liveMergeModeStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:4px">
        分离模式：每个直播源独立展示，用「源名」前缀区分。合并模式：所有源的频道按名称去重合并为统一列表。
      </div>
    </div>
  </div>

  <!-- Search Quota Tab -->
  <div class="tab-panel" id="panelSearchQuota">
    <div class="section">
      <div class="section-title" data-i18n="sqSelected">Active Search Sources</div>
      <div id="sqSelectedInfo" style="margin-bottom:8px;font-size:0.8rem;color:var(--text-secondary)"></div>
      <div id="sqSelectedTable" style="max-height:500px;overflow:auto">
        <div style="color:var(--text-secondary);font-size:0.85rem" data-i18n="sqNoData">Run aggregation to see results</div>
      </div>
    </div>
  </div>

  <!-- Aggregation Optimizer Tab -->
  <div class="tab-panel" id="panelOptimize">
    <div class="section">
      <div class="section-title" data-i18n="optimizerSelectionTitle">Aggregated Site Selection</div>
      <div style="font-size:0.78rem;color:var(--text-dim);margin-bottom:10px" data-i18n="optimizerSelectionDesc">Select from probed and optimized sites. Changes apply immediately and persist across future aggregations.</div>
      <div class="optimizer-stats">
        <div class="optimizer-stat"><strong id="optBaseCount">0</strong><span data-i18n="optimizerBase">Probed</span></div>
        <div class="optimizer-stat"><strong id="optCandidateCount">0</strong><span data-i18n="optimizerCandidates">Candidates</span></div>
        <div class="optimizer-stat"><strong id="optOutputCount">0</strong><span data-i18n="optimizerOutput">Output</span></div>
        <div class="optimizer-stat"><strong id="optSimilarCount">0</strong><span data-i18n="optimizerSimilar">Similar groups</span></div>
      </div>
      <div class="optimizer-toolbar">
        <input id="optimizerSearch" class="nt-input optimizer-search" data-i18n-placeholder="optimizerSearchPh" placeholder="Search name, key or API" oninput="renderSiteSelection()">
        <button class="btn btn-sm" onclick="setAllOptimizerSites(true)" data-i18n="selectAll">Select all</button>
        <button class="btn btn-sm" onclick="setAllOptimizerSites(false)" data-i18n="deselectAll">Deselect all</button>
        <button class="btn btn-sm" id="siteSelectionApplyBtn" onclick="applySiteSelection()" data-i18n="applySelection">Apply selection</button>
      </div>
      <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;font-family:var(--mono);font-size:0.72rem;color:var(--text-dim)">
        <span id="siteSelectionCount">0</span><span class="status-text" id="siteSelectionStatus"></span>
      </div>
      <div class="optimizer-site-list" id="siteSelectionList"><div class="empty" data-i18n="loadingStatus">Loading...</div></div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="siteOrderTitle">Selected Site Order</div>
      <div style="font-size:0.78rem;color:var(--text-dim);margin-bottom:10px" data-i18n="siteOrderDesc">Drag a row or use the up/down buttons. Save to apply immediately and keep this order for every future aggregation.</div>
      <div class="optimizer-toolbar">
        <button class="btn btn-sm" id="siteOrderApplyBtn" onclick="applySiteOrder()" data-i18n="applyOrder">Save site order</button>
        <span class="status-text" id="siteOrderStatus"></span>
      </div>
      <div class="optimizer-order-list" id="siteOrderList"><div class="empty" data-i18n="loadingStatus">Loading...</div></div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="dedupConfigTitle">Similar Site Merge</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="similarDedupCheck" onchange="saveDedupConfig()" checked>
          <span data-i18n="similarDedupLabel">Enable automatic similar-site merging</span>
        </label>
      </div>
      <div style="margin:10px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label class="form-label" style="margin:0" data-i18n="dedupThreshold">Threshold</label>
        <input type="range" id="dedupThreshold" min="50" max="100" value="85" style="width:120px" oninput="$('dedupThresholdVal').textContent=this.value+'%'">
        <span id="dedupThresholdVal" style="font-family:var(--mono);font-size:0.8rem">85%</span>
        <button class="btn btn-sm" id="dedupSaveBtn" onclick="saveDedupConfig()" data-i18n="save">Save</button>
        <button class="btn btn-sm" id="similarApplyBtn" onclick="applySimilarMerges()" data-i18n="applySimilar">Merge selected</button>
        <span class="status-text" id="dedupStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="font-size:0.75rem;color:var(--text-dim)" data-i18n="similarMergeDesc">Each radio group keeps one site. The fastest site is recommended, but you can choose another; future aggregations follow the same choice.</div>
      <div id="similarGroups"></div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="cloudDriveTitle">Cloud Drive Organization</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
        <select id="cloudDriveMode" class="nt-input" style="width:auto;min-width:180px" onchange="saveCloudDriveMode()">
          <option value="keep" data-i18n-text="cloudDriveKeep">Keep original order</option>
          <option value="group" data-i18n-text="cloudDriveGroup">Group by cloud provider</option>
          <option value="exclude" data-i18n-text="cloudDriveExclude">Exclude from output</option>
        </select>
        <span class="status-text" id="cloudDriveStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="font-size:0.75rem;color:var(--text-dim);margin-bottom:6px" data-i18n="cloudDriveGroupDesc">Grouping adds a provider prefix and sorts sites together without merging incompatible APIs.</div>
      <div id="cloudDriveSummary" style="font-size:0.8rem;color:var(--text-dim)"></div>
      <div class="cloud-kind-grid" id="cloudKindGrid"></div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="cacheTitle">Cache Management</div>
      <div id="cacheInfo" style="font-size:0.82rem;color:var(--text-dim);margin-bottom:10px" data-i18n="loadingStatus">Loading...</div>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px" id="cacheScopes">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="cache-scope" value="config" checked><span data-i18n="cacheScopeConfig">Config, reports and proxy mappings</span></label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="cache-scope" value="health" checked><span data-i18n="cacheScopeHealth">Health and probe data</span></label>
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" class="cache-scope" value="logs" checked><span data-i18n="cacheScopeLogs">Logs</span></label>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button class="btn btn-sm" onclick="clearCache()" data-i18n="clearCache">Delete selected cache</button>
        <button class="btn btn-sm btn-danger" onclick="purgeAllCache()" data-i18n="purgeAllCache">Purge all cache</button>
        <span class="status-text" id="cacheStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="margin-top:6px;font-size:0.75rem;color:var(--text-dim)" data-i18n="clearCacheHint">Actually deletes cached entries, including JAR/live proxy mappings. Sources, credentials and preferences are retained.</div>
    </div>
  </div>

  <!-- Cloud Tab -->
  <div class="tab-panel" id="panelCloud">
    <!-- 网盘登录 -->
    <div class="section">
      <div class="section-title" data-i18n="cloudLogin">Cloud Login</div>
      <div id="cloudLoginGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">
      </div>
    </div>
    <!-- 手动粘贴凭证 -->
    <div class="section">
      <div class="section-title" data-i18n="cloudManualPaste">Manual Credential Paste</div>
      <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">
        <div style="flex:0 0 140px">
          <label class="form-label" data-i18n="cloudPlatform">Platform</label>
          <select id="manualPlatform" class="nt-input" style="width:100%"></select>
        </div>
        <div style="flex:1;min-width:200px">
          <label class="form-label" data-i18n="cloudCredentialValue">Credential (cookie / token / JSON)</label>
          <input id="manualCredValue" class="nt-input" style="width:100%" placeholder="cookie=xxx; token=yyy" data-i18n-placeholder="credentialValuePh">
        </div>
        <button class="btn btn-sm" onclick="manualPasteCredential()" data-i18n="save">Save</button>
      </div>
      <div id="manualPasteStatus" class="status-text" style="margin-top:6px"></div>
    </div>
    <!-- 风险管理 -->
    <div class="section">
      <div class="section-title" data-i18n="cloudRiskManagement">Risk Management</div>
      <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center;flex-wrap:wrap">
        <button class="btn btn-sm" onclick="loadRiskReport()" data-i18n="cloudLoadReport">Load Risk Report</button>
        <span id="riskSummary" style="font-family:var(--mono);font-size:0.75rem;color:var(--text-dim)"></span>
      </div>
      <div id="riskReportContainer" style="display:none">
        <div style="overflow-x:auto">
          <table class="list-table" style="width:100%;font-size:0.8rem">
            <thead>
              <tr>
                <th data-i18n="cloudRiskName">Name</th>
                <th data-i18n="spiderHeader">Spider</th>
                <th data-i18n="cloudRiskLevel">Risk</th>
                <th data-i18n="cloudRiskPlatforms">Platforms</th>
                <th data-i18n="cloudRiskDomains">3rd Party</th>
                <th data-i18n="cloudRiskAction">Action</th>
              </tr>
            </thead>
            <tbody id="riskReportBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <!-- Settings Tab -->
  <div class="tab-panel" id="panelSettings">
    <!-- Cron Interval -->
    <div class="section">
      <div class="section-title" data-i18n="cronInterval">Aggregation Schedule</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <select id="cronSelect" class="nt-input" style="width:auto;min-width:160px">
          <option value="60" data-i18n-text="cronEvery1h">Every 1 hour</option>
          <option value="180" data-i18n-text="cronEvery3h">Every 3 hours</option>
          <option value="360" data-i18n-text="cronEvery6h">Every 6 hours</option>
          <option value="720" data-i18n-text="cronEvery12h">Every 12 hours</option>
          <option value="1440" data-i18n-text="cronEveryDay">Once a day</option>
        </select>
        <button class="btn btn-sm" id="cronSaveBtn" onclick="saveCronInterval()" data-i18n="save">Save</button>
        <span class="status-text" id="cronStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="speedTestToggle">Site Speed Test</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="speedTestCheck" onchange="saveSpeedTest()" checked>
          <span data-i18n="speedTestLabel">Enable site speed test and unreachable filtering</span>
        </label>
        <span class="status-text" id="speedTestStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="margin-top:6px;font-size:0.8rem;color:var(--text-secondary)" data-i18n="speedTestDesc">When disabled, all sites are kept without testing reachability</div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="edgeProxies">Edge Function Proxies</div>
      <div style="margin-bottom:6px;font-size:0.8rem;color:var(--text-secondary)" data-i18n="edgeProxiesDesc">Configure edge function URLs for proxy fallback (fetch retry + image CDN). Local Docker mode only.</div>
      <div class="nt-grid">
        <div>
          <label class="form-label" data-i18n="edgeCfLabel">Cloudflare Worker URL</label>
          <input type="text" id="edgeCfUrl" class="nt-input" placeholder="https://tvbox.example.com">
        </div>
        <div>
          <label class="form-label" data-i18n="edgeVercelLabel">Vercel Proxy URL</label>
          <input type="text" id="edgeVercelUrl" class="nt-input" placeholder="https://fetch.example.com">
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:8px">
        <button class="btn btn-sm" onclick="saveEdgeProxies()" data-i18n="save">Save</button>
        <span class="status-text" id="edgeProxiesStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="searchQuota">Search Quota</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label class="form-label" style="margin:0" data-i18n="maxSearchable">Max searchable</label>
        <input type="number" id="maxSearchableInput" class="nt-input" style="width:80px" min="0" max="1000" value="0">
        <button class="btn btn-sm" id="searchQuotaSaveBtn" onclick="saveSearchQuota()" data-i18n="save">Save</button>
        <span class="status-text" id="searchQuotaStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="margin-top:6px;font-size:0.8rem;color:var(--text-secondary)" data-i18n="searchQuotaDesc">Limit searchable sources to reduce TVBox crashes. 0 = unlimited. JS sources are always excluded. Manage pinned sources in the Search tab.</div>
    </div>

    <div class="section">
      <div class="section-title" data-i18n="nameTransform">Name Transform</div>
      <div class="nt-grid">
        <div>
          <label class="form-label" data-i18n="ntPrefix">Prefix</label>
          <input type="text" id="ntPrefix" class="nt-input" placeholder="e.g. 【RioTV】" data-i18n-placeholder="ntPrefixPh">
        </div>
        <div>
          <label class="form-label" data-i18n="ntSuffix">Suffix</label>
          <input type="text" id="ntSuffix" class="nt-input" placeholder="e.g.  · Curated" data-i18n-placeholder="ntSuffixPh">
        </div>
      </div>
      <div style="margin-bottom:10px">
        <label class="form-label" data-i18n="ntPromoReplace">Promo Replacement (empty = delete)</label>
        <input type="text" id="ntPromoReplace" class="nt-input" placeholder="e.g. Premium" data-i18n-placeholder="ntPromoReplacePh">
      </div>
      <div style="margin-bottom:10px">
        <label class="form-label" data-i18n="ntExtraPatterns">Extra Clean Patterns (one regex per line)</label>
        <textarea id="ntExtraPatterns" class="nt-textarea" placeholder="e.g. sponsor[：:]\\S+" data-i18n-placeholder="ntExtraPatternsPh"></textarea>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn" id="ntSaveBtn" onclick="saveNameTransform()" data-i18n="save">Save</button>
        <span class="status-text" id="ntStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <!-- 内容净化与跑马灯 -->
    <div class="section">
      <div class="section-title" data-i18n="contentPreferencesTitle">Content Cleanup &amp; Marquee</div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="contentRemoveMarquee">
          <span data-i18n="contentRemoveMarquee">Remove source marquee text</span>
        </label>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="contentRemoveAds">
          <span data-i18n="contentRemoveAds">Remove promotional and advertising display fields</span>
        </label>
      </div>
      <div style="font-size:0.75rem;color:var(--text-dim);margin-bottom:12px" data-i18n="contentAdFilterNote">Ad filtering rules (ads, adblock, m3u8ads) are preserved.</div>
      <div style="margin-bottom:10px">
        <label class="form-label" data-i18n="customMarqueeLabel">Custom marquee (empty = no custom text)</label>
        <textarea id="contentCustomMarquee" class="nt-textarea" maxlength="1000" placeholder="Shown as warningText and overrides source marquee" data-i18n-placeholder="customMarqueePlaceholder"></textarea>
      </div>
      <div style="font-size:0.75rem;color:var(--text-dim);margin-bottom:10px" data-i18n="customMarqueePriority">Custom text is kept even when source marquee removal is enabled.</div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button class="btn btn-sm" id="contentSaveBtn" onclick="saveContentPreferences()" data-i18n="saveApply">Save &amp; Apply</button>
        <span class="status-text" id="contentPreferencesStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <!-- 分组排序 -->
    <div class="section">
      <div class="section-title" data-i18n="groupOrderTitle">Site Group Order</div>
      <div style="margin-bottom:10px;display:flex;gap:10px;align-items:center">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="groupOrderEnabled" onchange="saveGroupOrder()">
          <span data-i18n="groupOrderEnabled">Enable group ordering</span>
        </label>
        <select id="groupOrderUnmatched" class="nt-input" style="width:auto;min-width:120px" onchange="saveGroupOrder()">
          <option value="after" data-i18n-text="unmatchedAfter">Unmatched → after</option>
          <option value="before" data-i18n-text="unmatchedBefore">Unmatched → before</option>
        </select>
        <span class="status-text" id="groupOrderStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div id="groupOrderRules"></div>
      <button class="btn btn-sm" onclick="addGroupRule()" style="margin-top:8px" data-i18n="groupOrderAdd">+ Add Rule</button>
    </div>

    <!-- 背景设置 -->
    <div class="section">
      <div class="section-title" data-i18n="bgSettingsTitle">Background Settings</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
        <select id="bgType" class="nt-input" style="width:auto;min-width:120px" onchange="onBgTypeChange()">
          <option value="default" data-i18n-text="bgDefault">Default</option>
          <option value="image" data-i18n-text="bgImage">Image URL</option>
          <option value="solid" data-i18n-text="bgSolid">Solid Color</option>
          <option value="gradient" data-i18n-text="bgGradient">Gradient</option>
        </select>
      </div>
      <div id="bgImageGroup" style="display:none;margin-bottom:10px">
        <input type="text" id="bgImageUrl" class="nt-input" placeholder="https://example.com/bg.jpg">
      </div>
      <div id="bgSolidGroup" style="display:none;margin-bottom:10px">
        <input type="color" id="bgSolidColor" value="#0a0e14" style="width:50px;height:30px;border:none;cursor:pointer">
      </div>
      <div id="bgGradientGroup" style="display:none;margin-bottom:10px">
        <input type="text" id="bgGradient" class="nt-input" placeholder="linear-gradient(180deg, #0a0e14, #1a2030)">
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn btn-sm" onclick="saveBgSettings()" data-i18n="save">Save</button>
        <span class="status-text" id="bgStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <!-- 智能 Base URL -->
    <div class="section">
      <div class="section-title" data-i18n="smartBaseUrlTitle">Smart Base URL</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="smartBaseUrlCheck" onchange="saveSmartBaseUrl()">
          <span data-i18n="smartBaseUrlLabel">Auto-detect client host for JAR/image URLs (LAN only, set DMZ=0 to allow public)</span>
        </label>
        <span class="status-text" id="smartBaseUrlStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
    </div>

    <!-- 站点验活 -->
    <div class="section">
      <div class="section-title" data-i18n="siteProbeTitle">Site Probe &amp; Auto Clean</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
        <label class="form-label" style="margin:0" data-i18n="probeDepthLabel">Probe depth:</label>
        <select id="probeDepthSelect" class="nt-input" style="width:auto;min-width:140px" onchange="saveProbeDepth()">
          <option value="deep" data-i18n-text="probeDeep">Deep (validate content)</option>
          <option value="shallow" data-i18n-text="probeShallow">Shallow (HTTP only)</option>
        </select>
        <span class="status-text" id="probeDepthStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="autoCleanCheck" onchange="saveAutoClean()">
          <span data-i18n="autoCleanLabel">Auto-blacklist after 5 consecutive failures (max 5/run)</span>
        </label>
        <span class="status-text" id="autoCleanStatus" style="font-family:var(--mono);font-size:0.75rem"></span>
      </div>
      <div style="margin-top:6px;font-size:0.8rem;color:var(--text-dim)" data-i18n="siteProbeDesc">Deep mode validates CMS categories, remote APIs/rules and shared JAR dependencies. Failed sites are filtered.</div>
    </div>

    <!-- 过滤规则 -->
    <div class="section">
      <div class="section-title" data-i18n="filterRulesTitle">Filter Rules</div>
      <div id="filterSummary" style="font-size:0.82rem;color:var(--text-dim);margin-bottom:10px" data-i18n="loadingStatus">Loading...</div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <a class="btn btn-sm" href="/admin/config-editor" data-i18n="openFilterEditor">Open Rule Editor</a>
        <span class="status-text" style="font-family:var(--mono);font-size:0.72rem" data-i18n="filterHint">Blocklist and regex rules are applied during aggregation</span>
      </div>
    </div>

  </div>

  <!-- Agg Logs Tab -->
  <div class="tab-panel" id="panelAggLogs">
    <div class="section">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div class="section-title" style="margin:0" data-i18n="aggLogsTitle">Aggregation Logs</div>
        <button class="btn btn-sm" onclick="clearAggLogs()" data-i18n="clearLogs">Clear All</button>
      </div>
      <div id="aggLogsList" style="font-size:0.85rem"></div>
    </div>
  </div>

  <div class="footer">
    <span data-i18n="footer">TVBox Source Aggregator &middot; Admin Console</span>
  </div>
</div>

<script>
${sharedUi}

// --- i18n ---
const translations = {
  en: {
    pageTitle:'TVBox Aggregator - Admin',
    loginTitle:'Admin Access', loginSubtitle:'TVBox Aggregator Management',
    invalidToken:'Invalid token', enterToken:'Enter admin token', login:'Login',
    connectionFailed:'Connection failed',
    headerTitle:'Source <span>Manager</span>', navBuilder:'Builder', tabCloud:'Cloud Accounts',
    urlApiHeader:'URL / API', loadingSources:'Loading sources...', loadingMacCMS:'Loading MacCMS sources...', loadingLives:'Loading live sources...',
    configKeyPh:'Config key (optional, for AES ECB)', credentialValuePh:'cookie=xxx; token=yyy, or username:password',
    siteType:'Type', siteOrderTitle:'Selected Site Order', siteOrderDesc:'Drag a row or use the up/down buttons. Save to apply immediately and keep this order for every future aggregation.',
    applyOrder:'Save site order', orderSaved:'Site order saved and applied', moveUp:'Move up', moveDown:'Move down', dragToOrder:'Drag to reorder', noSelectedSites:'No selected sites. Select sites above first.',
    cloudLogin:'Cloud Account Login', cloudManualPaste:'Manual Credential Paste', cloudPlatform:'Platform', cloudCredentialValue:'Credential (cookie / token / JSON)',
    cloudRiskManagement:'Credential Risk Management', cloudLoadReport:'Load Risk Report', cloudRiskName:'Site', cloudRiskLevel:'Risk', cloudRiskPlatforms:'Required Platforms', cloudRiskDomains:'Third-party Servers', cloudRiskAction:'Action',
    spiderHeader:'Spider Script', edgeCfLabel:'Cloudflare Worker URL', edgeVercelLabel:'Vercel Proxy URL',
    unmatchedAfter:'Unmatched groups → after', unmatchedBefore:'Unmatched groups → before', bgDefault:'Default background', bgImage:'Image background', bgSolid:'Solid background', bgGradient:'Gradient background',
    cloudStatusActive:'Active', cloudStatusExpired:'Expired', cloudStatusNotSet:'Not set', scanQr:'Scan QR', logout:'Logout', cancel:'Cancel',
    qrFailed:'QR code generation failed', qrGenerateFailed:'QR code generation failed: ', qrWaiting:'Waiting for scan...', qrExpired:'QR code expired',
    loginSuccessful:'Login successful', qrScanned:'Scanned, waiting for confirmation...', qrExpiredRetry:'QR code expired. Close and try again.', qrCodeAlt:'Login QR code',
    usernameEmail:'Username or email', password:'Password', platformSaved:'Credentials saved', loginFailed:'Login failed', confirmLogout:'Log out of ', loggedOut:'Logged out', credentialRequired:'Please enter credentials',
    riskLevelSafe:'Safe', riskLevelLow:'Low risk', riskLevelHigh:'High risk', riskLevelUnaudited:'Unaudited', riskAllow:'Allow', riskRevoke:'Revoke', riskDenied:'Denied',
    confirmAllowHighRisk:'Allow credential injection for this site? Your login information may be sent to third-party servers: ', riskAllowed:'Allowed', riskRevoked:'Revoked',
    operationFailed:'Operation failed', loadFailed:'Load failed', unnamed:'Unnamed', errorPrefix:'Error: ', maccmsAdded:'MacCMS sources added', sourcesImported:'Sources imported',
    noGroupRules:'No group rules yet', groupNamePh:'Group name', groupKeywordsPh:'Keywords, comma-separated',
    noAggLogs:'No aggregation logs yet.', logSources:'Sources', logSites:'Sites', logParses:'Parsers', logLives:'Live groups', logFailed:'Failed sources', logError:'Error', confirmClearLogs:'Clear all aggregation logs?',
    jsExcluded:'JS sources excluded', searchable:'searchable', truncated:'over limit', pinned:'pinned',
    headerLabel:'Admin Console', navConfigEditor:'Config Editor', navDashboard:'Dashboard',
    tabSources:'Sources', tabMacCMS:'MacCMS', tabLive:'Live', tabOptimize:'Optimize', tabSettings:'Settings', tabAggLogs:'Logs',
    optimizerSelectionTitle:'Aggregated Site Selection', optimizerSelectionDesc:'Select from probed and optimized sites. Changes apply immediately and persist across future aggregations.',
    optimizerBase:'Probed', optimizerCandidates:'Candidates', optimizerOutput:'Output', optimizerSimilar:'Similar groups',
    optimizerSearchPh:'Search name, key or API', selectAll:'Select all', deselectAll:'Deselect all', applySelection:'Apply selection',
    noOptimizerData:'No aggregated sites yet. Run Refresh first.', selectionSaved:'Selection applied',
    applySimilar:'Merge selected', similarMergeDesc:'Each radio group keeps one site. The fastest site is recommended, but you can choose another; future aggregations follow the same choice.',
    noSimilarGroups:'No similar-name groups at the current threshold.', recommended:'Fastest',
    cloudDriveGroup:'Group by cloud provider', cloudDriveGroupDesc:'Grouping adds a provider prefix and sorts sites together without merging incompatible APIs.', noCloudGroups:'No cloud drive sites detected.',
    purgeAllCache:'Purge all cache', confirmClearCache:'Permanently delete the selected cache scopes?', confirmPurgeCache:'Permanently delete all derived cache? Sources, credentials and preferences are retained.', cacheDeletedCount:'entries deleted',
    aggLogsTitle:'Aggregation Logs', clearLogs:'Clear All',
    dedupConfigTitle:'Similar Site Merge', similarDedupLabel:'Enable automatic similar-site merging', dedupThreshold:'Threshold',
    groupOrderTitle:'Site Group Order', groupOrderEnabled:'Enable group ordering', groupOrderAdd:'+ Add Rule',
    bgSettingsTitle:'Background Settings',
    addSource:'Add Source', aggregation:'Aggregation', sourcesList:'Sources',
    addMacCMS:'Add MacCMS Source', macCMSSources:'MacCMS Sources',
    addLiveSource:'Add Live Source', liveSources:'Live Sources',
    nameOptional:'Name (optional)', configJsonUrl:'TVBox config JSON URL',
    mcKeyPh:'Key (e.g. hongniuzy)', mcNamePh:'Name', mcApiPh:'MacCMS API URL',
    liveNamePh:'Name (e.g. iptv365)', liveUrlPh:'m3u/txt URL',
    add:'Add', adding:'Adding...', batchImport:'Batch Import',
    submitBatch:'Submit Batch',
    refresh:'Refresh', running:'Running...', remove:'Remove', test:'Test',
    loadingStatus:'Loading...',
    lastUpdate:'Last update: ', neverUpdated:'Never updated — click Refresh',
    failedLoadStatus:'Failed to load status',
    noSources:'No sources configured. Add one above.',
    noMacCMS:'No MacCMS sources. Add one above.',
    noLives:'No live sources. Add one above.',
    failedLoad:'Failed to load sources',
    failedLoadMacCMS:'Failed to load MacCMS sources',
    failedLoadLives:'Failed to load live sources',
    sourceAdded:'Source added', sourceRemoved:'Source removed',
    networkError:'Network error', testing:'Testing...',
    valid:'Valid', invalidUnreachable:'Invalid / Unreachable',
    liveSourceAdded:'Live source added', removed:'Removed',
    invalidJson:'Invalid JSON', mustBeArray:'Must be a JSON array',
    allFieldsRequired:'All fields required', importFailed:'Import failed',
    aggregationStarted:'Aggregation started', refreshFailed:'Refresh failed',
    importConfig:'Import Config', import:'Import', importing:'Importing...',
    importPlaceholder:'Paste TVBox JSON, multi-repo URL, or one source per line...',
    batchPanelTitle:'Batch Import Sources', batchPanelDesc:'Upload or paste configs, preview each source, then import only the selected entries.',
    uploadImportFile:'Choose or drop a JSON/TXT file', uploadImportHint:'Maximum 2 MiB; content is read locally before preview',
    previewSources:'Generate preview', previewing:'Generating preview...', clear:'Clear',
    importReady:'Ready', importSelected:'Selected', importSelectedAction:'Import selected', importNoSelection:'Select at least one ready entry',
    importProgress:'Progress', importComplete:'Import complete', importTooLarge:'File exceeds 2 MiB', importReadFailed:'Failed to read file', importPreviewFailed:'Preview failed',
    importInline:'Inline JSON', importStatusReady:'Ready', importStatusDuplicate:'Duplicate', importStatusInvalid:'Invalid', importStatusAdded:'Added', importStatusFailed:'Failed',
    recommendedSources:'Recommended Sources', importRecommended:'Import Recommended',
    recommendedAllAdded:'All added', recommendedAdded:'Recommended sources added',
    tplSingle:'Single config', tplMulti:'Multi-repo index', tplList:'Source URL list',
    insertTemplate:'Insert Template', templateInserted:'Template inserted',
    importInvalid:'invalid',
    filterRulesTitle:'Filter Rules', openFilterEditor:'Open Rule Editor',
    filterHint:'Blocklist and regex rules are applied during aggregation',
    cloudDriveTitle:'Cloud Drive Organization',
    cloudDriveKeep:'Keep original order', cloudDriveExclude:'Exclude from output',
    cacheTitle:'Cache Management',
    cacheScopeConfig:'Config, reports and proxy mappings', cacheScopeHealth:'Health and probe data', cacheScopeLogs:'Logs',
    clearCache:'Delete selected cache', clearCacheHint:'Actually deletes cached entries, including JAR/live proxy mappings. Sources, credentials and preferences are retained.',
    cacheCleared:'Cache deleted',
    importMulti:'Multi-repo detected', importSingle:'Single config detected',
    importAdded:'added', importDuplicates:'duplicates', importParseFailed:'Failed to parse',
    nameTransform:'Name Transform',
    contentPreferencesTitle:'Content Cleanup & Marquee', contentRemoveMarquee:'Remove source marquee text', contentRemoveAds:'Remove promotional and advertising display fields',
    contentAdFilterNote:'Ad filtering rules (ads, adblock, m3u8ads) are preserved.', customMarqueeLabel:'Custom marquee (empty = no custom text)',
    customMarqueePlaceholder:'Shown as warningText and overrides source marquee', customMarqueePriority:'Custom text is kept even when source marquee removal is enabled.',
    saveApply:'Save & Apply', contentSavedApplied:'Saved and applied to the current config', contentSavedNext:'Saved; will apply after the next aggregation', ntPrefix:'Prefix', ntSuffix:'Suffix',
    ntPromoReplace:'Promo Replacement (empty = delete)', ntExtraPatterns:'Extra Clean Patterns (one regex per line)',
    ntPrefixPh:'e.g. 【RioTV】', ntSuffixPh:'e.g.  · Curated',
    ntPromoReplacePh:'e.g. Premium', ntExtraPatternsPh:'e.g. sponsor[：:]\\\\S+',
    cronInterval:'Aggregation Schedule',
    speedTestToggle:'Site Speed Test', speedTestLabel:'Enable site speed test and unreachable filtering', speedTestDesc:'When disabled, all sites are kept without testing reachability',
    edgeProxies:'Edge Function Proxies', edgeProxiesDesc:'Configure edge function URLs for proxy fallback (fetch retry + image CDN). Local Docker mode only.',
    refreshing:'Refreshing...', loading:'Loading...',
    cronEvery1h:'Every 1 hour', cronEvery3h:'Every 3 hours', cronEvery6h:'Every 6 hours',
    cronEvery12h:'Every 12 hours', cronEveryDay:'Once a day',
    save:'Save', saving:'Saving...', saved:'Saved', saveFailed:'Save failed',
    noHealthData:'No data yet', healthFails:'Fails',
    healthLastOk:'Last OK',
    searchQuota:'Search Quota',
    maxSearchable:'Max searchable', searchQuotaDesc:'Limit searchable sources to reduce TVBox crashes. 0 = unlimited. Manage pinned sources in the Search tab.',
    tabSearchQuota:'Search',
    sqSelected:'Active Search Sources', sqNoData:'Run aggregation to see results',
    sqKey:'Key', sqName:'Name', sqSource:'Source', sqReason:'Reason', sqAction:'Action',
    sqPin:'Pin', sqUnpin:'Unpin',
    sqPinned:'Pinned', sqPinnedDesc:'Drag to reorder. Top sources are searched first in TVBox.', sqOtherSources:'Other Sources',
    sqHttp:'http', sqMainJar:'main jar', sqIndepJar:'indep jar',
    channelProbeTitle:'Channel Speed Probe (Node/Docker)',
    channelProbeEnable:'Enable scheduled channel speed test (every 12h)',
    channelProbeTrigger:'Run Now',
    channelProbeIdle:'Idle', channelProbeRunning:'Running', channelProbeDone:'Completed', channelProbeError:'Error',
    channelProbeState:'State', channelProbeProgress:'Progress', channelProbeCoverage:'Coverage',
    channelProbeChannels:'Channels', channelProbeDuration:'Duration', channelProbeFinished:'Finished at',
    channelProbeStarted:'Probe started', channelProbeDisabledFirst:'Enable probe first', channelProbeAlreadyRunning:'Already running',
    channelProbeCfOnly:'Only Node/Docker supports channel probing',
    liveToggleTitle:'Live Feature Toggle', liveToggleLabel:'Disable live aggregation (skip live merge, output empty lives)',
    smartBaseUrlTitle:'Smart Base URL', smartBaseUrlLabel:'Auto-detect client host for JAR/image URLs (LAN only, set DMZ=0 to allow public)',
    siteProbeTitle:'Site Probe & Auto Clean', probeDepthLabel:'Probe depth:',
    probeDeep:'Deep (validate content)', probeShallow:'Shallow (HTTP only)',
    autoCleanLabel:'Auto-blacklist after 5 consecutive failures (max 5/run)',
    siteProbeDesc:'Deep mode validates CMS categories, remote APIs/rules and shared JAR dependencies. Failed sites are filtered; recurrent failures get [⚠].',
    footer:'TVBox Source Aggregator &middot; Admin Console',
  },
  zh: {
    pageTitle:'TVBox 聚合源管理台',
    loginTitle:'管理登录', loginSubtitle:'TVBox 聚合器管理',
    invalidToken:'无效的令牌', enterToken:'请输入管理令牌', login:'登录',
    connectionFailed:'连接失败',
    headerTitle:'聚合源 <span>管理台</span>', navBuilder:'配置构建器', tabCloud:'网盘账号',
    urlApiHeader:'地址 / 接口', loadingSources:'正在加载聚合源...', loadingMacCMS:'正在加载 MacCMS 源...', loadingLives:'正在加载直播源...',
    configKeyPh:'解密密钥（可选，用于 AES ECB 解密）', credentialValuePh:'粘贴浏览器登录信息；账号平台可填写 用户名:密码',
    siteType:'类型', siteOrderTitle:'已选站点排序', siteOrderDesc:'拖动整行或点击上移、下移按钮调整顺序；保存后立即生效，以后每次聚合都会沿用这个顺序。',
    applyOrder:'保存站点顺序', orderSaved:'站点顺序已保存并应用', moveUp:'上移', moveDown:'下移', dragToOrder:'拖动排序', noSelectedSites:'暂无已勾选站点，请先在上方选择。',
    cloudLogin:'网盘账号登录', cloudManualPaste:'手动填写登录凭证', cloudPlatform:'网盘平台', cloudCredentialValue:'登录凭证（浏览器登录信息或 JSON）',
    cloudRiskManagement:'凭证安全管理', cloudLoadReport:'生成风险报告', cloudRiskName:'站点名称', cloudRiskLevel:'风险等级', cloudRiskPlatforms:'需要的网盘账号', cloudRiskDomains:'第三方服务器', cloudRiskAction:'操作',
    spiderHeader:'爬虫脚本', edgeCfLabel:'Cloudflare Worker 地址', edgeVercelLabel:'Vercel 代理地址',
    unmatchedAfter:'未匹配的分组排在后面', unmatchedBefore:'未匹配的分组排在前面', bgDefault:'默认背景', bgImage:'图片背景', bgSolid:'纯色背景', bgGradient:'渐变背景',
    cloudStatusActive:'有效', cloudStatusExpired:'已过期', cloudStatusNotSet:'未登录', scanQr:'扫码登录', logout:'退出登录', cancel:'取消',
    qrFailed:'二维码生成失败', qrGenerateFailed:'二维码生成失败：', qrWaiting:'等待扫码...', qrExpired:'二维码已过期',
    loginSuccessful:'登录成功', qrScanned:'已扫码，请在手机上确认登录...', qrExpiredRetry:'二维码已过期，请关闭后重新扫码。', qrCodeAlt:'登录二维码',
    usernameEmail:'用户名或邮箱', password:'密码', platformSaved:'登录信息已保存', loginFailed:'登录失败', confirmLogout:'确定退出 ', loggedOut:'已退出登录', credentialRequired:'请输入登录凭证',
    riskLevelSafe:'安全', riskLevelLow:'低风险', riskLevelHigh:'高风险', riskLevelUnaudited:'未检查', riskAllow:'允许', riskRevoke:'撤销允许', riskDenied:'已拒绝',
    confirmAllowHighRisk:'确定允许向这个站点提供登录凭证吗？登录信息可能被发送到第三方服务器：', riskAllowed:'已允许', riskRevoked:'已撤销',
    operationFailed:'操作失败', loadFailed:'加载失败', unnamed:'未命名', errorPrefix:'错误：', maccmsAdded:'已添加 MacCMS 源', sourcesImported:'已导入源数量',
    noGroupRules:'暂无分组规则', groupNamePh:'分组名称', groupKeywordsPh:'关键词，用逗号分隔',
    noAggLogs:'暂无聚合日志。', logSources:'聚合源', logSites:'站点', logParses:'解析', logLives:'直播组', logFailed:'失败源', logError:'错误', confirmClearLogs:'确定清空全部聚合日志吗？',
    jsExcluded:'已排除脚本源', searchable:'可搜索', truncated:'超出上限', pinned:'已置顶',
    headerLabel:'管理控制台', navConfigEditor:'配置编辑', navDashboard:'仪表盘',
    tabSources:'源', tabMacCMS:'MacCMS', tabLive:'直播', tabOptimize:'聚合优化', tabSettings:'设置', tabAggLogs:'日志',
    optimizerSelectionTitle:'聚合后站点选择', optimizerSelectionDesc:'在验活和自动优化后的候选站点中勾选保留项，操作立即生效，并在后续聚合中持续应用。',
    optimizerBase:'验活站点', optimizerCandidates:'候选站点', optimizerOutput:'当前输出', optimizerSimilar:'相似组',
    optimizerSearchPh:'搜索名称、标识或接口地址', selectAll:'全选', deselectAll:'全不选', applySelection:'应用站点选择',
    noOptimizerData:'暂无聚合站点，请先点击顶部“刷新”。', selectionSaved:'站点选择已应用',
    applySimilar:'按选择合并', similarMergeDesc:'每组单选一个保留站点，默认推荐测速最快者，也可手动指定；后续聚合会沿用该选择。',
    noSimilarGroups:'当前阈值下没有相似站点组。', recommended:'最快',
    cloudDriveGroup:'按网盘类型归类', cloudDriveGroupDesc:'归类模式添加网盘类型前缀并集中排序，不会强行合并不兼容的站点接口。', noCloudGroups:'未识别到网盘类站点。',
    purgeAllCache:'全部彻底删除', confirmClearCache:'确定彻底删除所选范围的缓存吗？', confirmPurgeCache:'确定彻底删除全部派生缓存吗？源地址、登录凭证和用户设置会保留。', cacheDeletedCount:'项缓存已删除',
    aggLogsTitle:'聚合日志', clearLogs:'清空',
    dedupConfigTitle:'相似站点提纯合并', similarDedupLabel:'启用相似站点自动提纯合并', dedupThreshold:'阈值',
    groupOrderTitle:'站点分组排序', groupOrderEnabled:'启用分组排序', groupOrderAdd:'+ 添加规则',
    bgSettingsTitle:'背景设置',
    addSource:'添加源', aggregation:'聚合', sourcesList:'源列表',
    addMacCMS:'添加 MacCMS 源', macCMSSources:'MacCMS 源列表',
    addLiveSource:'添加直播源', liveSources:'直播源列表',
    nameOptional:'名称（可选）', configJsonUrl:'TVBox 配置 JSON 地址',
    mcKeyPh:'站点标识（如 hongniuzy）', mcNamePh:'名称', mcApiPh:'MacCMS 接口地址',
    liveNamePh:'名称（如 iptv365）', liveUrlPh:'m3u/txt 地址',
    add:'添加', adding:'添加中...', batchImport:'批量导入',
    submitBatch:'提交批量',
    refresh:'刷新', running:'运行中...', remove:'删除', test:'测试',
    loadingStatus:'加载中...',
    lastUpdate:'上次更新: ', neverUpdated:'从未更新 — 点击刷新',
    failedLoadStatus:'获取状态失败',
    noSources:'暂无源。请在上方添加。',
    noMacCMS:'暂无 MacCMS 源。请在上方添加。',
    noLives:'暂无直播源。请在上方添加。',
    failedLoad:'加载源失败',
    failedLoadMacCMS:'加载 MacCMS 源失败',
    failedLoadLives:'加载直播源失败',
    sourceAdded:'源已添加', sourceRemoved:'源已删除',
    networkError:'网络错误', testing:'测试中...',
    valid:'有效', invalidUnreachable:'无效/不可达',
    liveSourceAdded:'直播源已添加', removed:'已删除',
    invalidJson:'无效的 JSON', mustBeArray:'必须是 JSON 数组',
    allFieldsRequired:'所有字段必填', importFailed:'导入失败',
    aggregationStarted:'聚合已开始', refreshFailed:'刷新失败',
    importConfig:'导入配置', import:'导入', importing:'导入中...',
    importPlaceholder:'粘贴 TVBox JSON、多仓地址，或每行一个聚合源...',
    batchPanelTitle:'批量导入聚合源', batchPanelDesc:'上传或粘贴配置后逐条预览，只导入勾选的聚合源。',
    uploadImportFile:'选择或拖入 JSON / TXT 文件', uploadImportHint:'最大 2 MiB；文件先在本地读取，再生成预览',
    previewSources:'生成逐条预览', previewing:'正在生成预览...', clear:'清空',
    importReady:'可导入', importSelected:'已勾选', importSelectedAction:'导入选中项', importNoSelection:'请至少勾选一条可导入的源',
    importProgress:'导入进度', importComplete:'导入完成', importTooLarge:'文件超过 2 MiB', importReadFailed:'文件读取失败', importPreviewFailed:'预览失败',
    importInline:'内联 JSON', importStatusReady:'可导入', importStatusDuplicate:'重复', importStatusInvalid:'无效', importStatusAdded:'已添加', importStatusFailed:'失败',
    recommendedSources:'推荐优质源', importRecommended:'一键导入推荐',
    recommendedAllAdded:'已全部添加', recommendedAdded:'推荐源已添加',
    tplSingle:'单仓配置', tplMulti:'多仓索引', tplList:'源地址列表',
    insertTemplate:'插入模板', templateInserted:'模板已插入',
    importInvalid:'无效',
    filterRulesTitle:'过滤规则', openFilterEditor:'打开规则编辑器',
    filterHint:'黑名单与正则规则在聚合时生效',
    cloudDriveTitle:'网盘站点归类整合',
    cloudDriveKeep:'保留原始顺序', cloudDriveExclude:'从输出中过滤',
    cacheTitle:'缓存管理',
    cacheScopeConfig:'配置、报告和代理映射', cacheScopeHealth:'健康与测速数据', cacheScopeLogs:'日志',
    clearCache:'彻底删除所选', clearCacheHint:'真实删除缓存条目，包括爬虫包和直播代理映射；源地址、登录凭证和用户设置会保留。',
    cacheCleared:'缓存已彻底删除',
    importMulti:'检测到多仓', importSingle:'检测到单仓',
    importAdded:'已添加', importDuplicates:'重复跳过', importParseFailed:'解析失败',
    nameTransform:'名称定制',
    contentPreferencesTitle:'内容净化与跑马灯', contentRemoveMarquee:'移除聚合来源接口的跑马灯', contentRemoveAds:'移除宣传、广告展示字段',
    contentAdFilterNote:'保留原有广告过滤规则，不会降低去广告能力。', customMarqueeLabel:'自定义跑马灯（留空表示不设置）',
    customMarqueePlaceholder:'填写后会作为页面警告文字，并覆盖所有来源跑马灯', customMarqueePriority:'自定义内容优先级最高，即使开启移除来源跑马灯也会保留。',
    saveApply:'保存并立即应用', contentSavedApplied:'已保存并应用到当前聚合接口', contentSavedNext:'已保存；当前尚无配置，将在下次聚合后生效', ntPrefix:'前缀', ntSuffix:'后缀',
    ntPromoReplace:'推广替换文字（留空则删除）', ntExtraPatterns:'额外清洗正则（每行一条）',
    ntPrefixPh:'如 【RioTV】', ntSuffixPh:'如  · 精选',
    ntPromoReplacePh:'如 精选推荐', ntExtraPatternsPh:'如 sponsor[：:]\\\\S+',
    cronInterval:'聚合频率',
    speedTestToggle:'站点测速', speedTestLabel:'启用站点测速与不可达剔除', speedTestDesc:'关闭后保留所有站点，不进行可达性检测',
    edgeProxies:'边缘函数代理', edgeProxiesDesc:'配置边缘函数地址，用于本地 Docker 模式的请求代理回退和图片加速',
    refreshing:'刷新中...', loading:'加载中...',
    cronEvery1h:'每 1 小时', cronEvery3h:'每 3 小时', cronEvery6h:'每 6 小时',
    cronEvery12h:'每 12 小时', cronEveryDay:'每天一次',
    save:'保存', saving:'保存中...', saved:'已保存', saveFailed:'保存失败',
    noHealthData:'暂无数据', healthFails:'失败',
    healthLastOk:'最后成功',
    searchQuota:'搜索配额',
    maxSearchable:'可搜索源上限', searchQuotaDesc:'限制可搜索源数量，减少 TVBox 搜索崩溃。0 = 不限制。置顶源在搜索页签管理。',
    tabSearchQuota:'搜索',
    sqSelected:'活跃搜索源', sqNoData:'执行聚合后查看结果',
    sqKey:'标识', sqName:'名称', sqSource:'来源', sqReason:'原因', sqAction:'操作',
    sqPin:'置顶', sqUnpin:'取消置顶',
    sqPinned:'置顶源', sqPinnedDesc:'上下移动排序，排在前面的源在 TVBox 搜索时优先执行', sqOtherSources:'其他源',
    sqHttp:'网页接口', sqMainJar:'主爬虫包', sqIndepJar:'独立爬虫包',
    channelProbeTitle:'频道级测速（仅本地服务或 Docker）',
    channelProbeEnable:'启用定时频道测速（每 12 小时）',
    channelProbeTrigger:'立即执行',
    channelProbeIdle:'空闲', channelProbeRunning:'运行中', channelProbeDone:'已完成', channelProbeError:'失败',
    channelProbeState:'状态', channelProbeProgress:'进度', channelProbeCoverage:'覆盖率',
    channelProbeChannels:'频道数', channelProbeDuration:'耗时', channelProbeFinished:'完成时间',
    channelProbeStarted:'测速已启动', channelProbeDisabledFirst:'请先启用测速', channelProbeAlreadyRunning:'已在运行',
    channelProbeCfOnly:'仅本地服务或 Docker 支持频道级测速',
    liveToggleTitle:'直播功能', liveToggleLabel:'禁用直播聚合（跳过直播合并，输出空直播列表）',
    smartBaseUrlTitle:'智能地址响应', smartBaseUrlLabel:'根据客户端访问地址自动生成资源链接（仅局域网，设置 DMZ=0 允许公网）',
    siteProbeTitle:'站点验活与自动清理', probeDepthLabel:'验活深度：',
    probeDeep:'深度（验证内容有效性）', probeShallow:'浅层（仅检查能否连接）',
    autoCleanLabel:'连续失败 5 次自动屏蔽（每次最多 5 个）',
    siteProbeDesc:'深度模式验证内容分类、远程接口和规则及共享爬虫依赖；失败站点会被过滤，连续失败 3 次会标记 [⚠]。',
    footer:'TVBox 源聚合器 &middot; 管理控制台',
  }
};

function t(key) { const l = getLang(); return translations[l]?.[key] || translations.en[key] || key; }

function doToggleLang() {
  const next = getLang() === 'zh' ? 'en' : 'zh';
  localStorage.setItem('lang', next);
  applyLang(translations, next);
  loadAll();
}

// --- Auth ---
const auth = initAuth('loginInput', 'loginError', 'loginOverlay', 'mainContent', '/admin/sources', loadAll);

// --- Tab switching ---
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => {
    const id = 'panel' + tab.charAt(0).toUpperCase() + tab.slice(1);
    p.classList.toggle('active', p.id === id);
  });
}

// --- Source health ---
let healthMap = {};

async function loadSourceHealth() {
  try {
    const res = await fetch('/source-status');
    const records = await res.json();
    healthMap = {};
    records.forEach(r => { healthMap[r.url] = r; });
  } catch {
    healthMap = {};
  }
}

// --- Load data ---
async function loadAll() {
  await loadSourceHealth();
  loadSources();
  loadRecommended();
  loadMacCMS();
  loadLives();
  loadStatus();
  loadNameTransform();
  loadContentPreferences();
  loadCronInterval();
  loadSpeedTest();
  loadEdgeProxies();
  loadSearchQuota();
  loadCloudCredentials();
  loadChannelProbe();
  loadSiteOptimizer();
  loadGroupOrder();
  loadBgSettings();
  loadAggLogs();
  loadFilterSummary();
  loadCacheInfo();
}

async function loadStatus() {
  try {
    const res = await fetch('/status-data');
    const d = await res.json();
    if (d.lastUpdate && d.lastUpdate !== 'never') {
      const date = new Date(d.lastUpdate);
      const fmt = date.toLocaleString('zh-CN', {
        year:'numeric', month:'2-digit', day:'2-digit',
        hour:'2-digit', minute:'2-digit', second:'2-digit',
        hour12: false
      });
      $('aggStatus').textContent = t('lastUpdate') + fmt + ' | ' + d.sites + ' ' + t('logSites') + ', ' + d.parses + ' ' + t('logParses') + ', ' + d.lives + ' ' + t('logLives') + (d.liveSourceCount ? ', ' + d.liveSourceCount + ' ' + t('tabLive') : '');
      $('aggStatus').className = 'status-text';
    } else {
      $('aggStatus').textContent = t('neverUpdated');
      $('aggStatus').className = 'status-text error';
    }
  } catch {
    $('aggStatus').textContent = t('failedLoadStatus');
    $('aggStatus').className = 'status-text error';
  }
}

async function loadSources() {
  const list = $('sourceList');
  try {
    const res = await auth.authFetch('/admin/sources');
    const sources = await res.json();
    $('sourceCount').textContent = sources.length;
    $('badgeSources').textContent = sources.length;

    if (sources.length === 0) {
      list.innerHTML = '<div class="empty">' + t('noSources') + '</div>';
      return;
    }

    list.innerHTML = sources.map(s => {
      const h = healthMap[s.url];
      const level = !h ? 'unknown'
        : h.consecutiveFailures >= 5 ? 'error'
        : h.consecutiveFailures >= 3 ? 'warn' : 'ok';
      const tip = !h ? t('noHealthData')
        : h.latestStatus + ' | ' + t('healthFails') + ': ' + h.consecutiveFailures +
          (h.lastSuccessTime ? ' | ' + t('healthLastOk') + ': ' + new Date(h.lastSuccessTime).toLocaleString() : '');

      return \`<div class="source-item">
        <span class="source-health-dot \${level}" data-tooltip="\${esc(tip)}"></span>
        <div class="source-info">
          <div class="source-name">\${esc(s.name || t('unnamed'))}\${s.configKey ? ' 🔑' : ''}</div>
          <div class="source-url">\${esc(s.url)}</div>
        </div>
        <div class="source-actions">
          <button class="btn btn-sm btn-danger" onclick="removeSource('\${esc(s.url)}')">\${t('remove')}</button>
        </div>
      </div>\`;
    }).join('');
  } catch {
    list.innerHTML = '<div class="empty">' + t('failedLoad') + '</div>';
  }
}

// --- Add source ---
async function addSource() {
  const url = $('addUrl').value.trim();
  if (!url) { $('addUrl').focus(); return; }
  const name = $('addName').value.trim() || '';
  const configKey = $('addConfigKey').value.trim() || '';

  const btn = $('addBtn');
  btn.textContent = t('adding');
  btn.className = 'btn loading';

  try {
    const payload = { name, url };
    if (configKey) payload.configKey = configKey;
    const res = await auth.authFetch('/admin/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await res.json();
    if (res.ok) {
      toast(t('sourceAdded'));
      $('addUrl').value = '';
      $('addName').value = '';
      $('addConfigKey').value = '';
      loadSources();
    } else {
      toast(d.error || t('failedLoad'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  }

  btn.textContent = t('add');
  btn.className = 'btn';
}

// --- Recommended sources ---
async function loadRecommended() {
  try {
    const res = await auth.authFetch('/admin/sources/recommended');
    if (!res.ok) return;
    const list = await res.json();
    const pending = list.filter(item => !item.added);
    const hint = $('recommendedHint');
    const btn = $('recommendedBtn');
    if (hint) {
      hint.textContent = pending.length
        ? pending.map(item => item.name + '（' + item.tag + '）').join(' · ')
        : t('recommendedAllAdded');
    }
    if (btn) btn.disabled = pending.length === 0;
  } catch {
    // 推荐入口失败不影响主流程
  }
}

async function addRecommendedSources() {
  const btn = $('recommendedBtn');
  if (btn) {
    btn.textContent = t('adding');
    btn.className = 'btn btn-sm loading';
  }
  try {
    const res = await auth.authFetch('/admin/sources/recommended', { method: 'POST' });
    const d = await res.json();
    if (res.ok) {
      toast(t('recommendedAdded') + (d.added ? ' +' + d.added : ''));
      loadSources();
      loadRecommended();
    } else {
      toast(d.error || t('importFailed'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  } finally {
    if (btn) {
      btn.textContent = t('importRecommended');
      btn.className = 'btn btn-sm';
    }
  }
}

// --- Import templates ---
function insertImportTemplate() {
  const kind = $('importTemplate').value;
  const templates = {
    single: JSON.stringify({
      spider: '',
      wallpaper: 'https://example.com/bg.jpg',
      sites: [
        { key: 'example', name: '示例站点', type: 1, api: 'https://example.com/api.php/provide/vod/', searchable: 1, quickSearch: 1 },
      ],
      parses: [
        { name: '示例解析', type: 1, url: 'https://example.com/parse?url=', ext: { flag: ['qq', 'qiyi', 'youku'] } },
      ],
      lives: [
        { name: '示例直播', type: 0, url: 'https://example.com/live.m3u', playerType: 2 },
      ],
    }, null, 2),
    multi: JSON.stringify({
      urls: [
        { name: '优质接口 A', url: 'http://www.饭太硬.cc/tv' },
        { name: '优质接口 B', url: 'http://肥猫.net/' },
      ],
    }, null, 2),
    list: [
      '饭太硬,http://www.饭太硬.cc/tv',
      '肥猫,http://肥猫.net/',
      'https://example.com/config.json',
    ].join('\\n'),
  };

  $('importInput').value = templates[kind] || '';
  invalidateImportPreview();
  $('importInput').focus();
  toast(t('templateInserted'));
}

// --- Filter rules ---
async function loadFilterSummary() {
  const el = $('filterSummary');
  if (!el) return;
  try {
    const res = await auth.authFetch('/admin/filter-summary');
    if (!res.ok) return;
    const d = await res.json();
    el.textContent = '站点 ' + d.sites + ' · 解析 ' + d.parses + ' · 直播 ' + d.lives
      + ' · 正则 ' + d.regexEnabled + '/' + d.regexTotal
      + (d.overrides ? ' · 例外 ' + d.overrides : '');
  } catch {
    el.textContent = t('failedLoad');
  }
}

// --- Aggregation site optimizer ---
let optimizerData = null;
let optimizerSelected = new Set();
let optimizerOrderKeys = [];
let optimizerDragIndex = null;

async function loadSiteOptimizer() {
  try {
    const res = await auth.authFetch('/admin/site-optimizer');
    if (!res.ok) throw new Error(t('loadFailed'));
    const d = await res.json();
    optimizerData = d;
    optimizerSelected = new Set((d.candidates || []).filter(site => site.selected !== false).map(site => site.key));
    optimizerOrderKeys = (d.candidates || []).filter(site => optimizerSelected.has(site.key)).map(site => site.key);
    $('similarDedupCheck').checked = !d.dedup || d.dedup.similarDedup !== false;
    const pct = Math.round(((d.dedup && d.dedup.similarDedupThreshold) || 0.85) * 100);
    $('dedupThreshold').value = pct;
    $('dedupThresholdVal').textContent = pct + '%';
    $('cloudDriveMode').value = d.cloudMode || 'exclude';
    $('badgeOptimize').textContent = d.totals ? d.totals.output : 0;
    renderOptimizer();
  } catch {
    optimizerData = null;
    optimizerSelected = new Set();
    optimizerOrderKeys = [];
    renderOptimizer();
  }
}

function renderOptimizer() {
  const d = optimizerData;
  const available = !!(d && d.available);
  const totals = d && d.totals ? d.totals : { base:0, candidates:0, output:0, similarGroups:0 };
  $('optBaseCount').textContent = totals.base;
  $('optCandidateCount').textContent = totals.candidates;
  $('optOutputCount').textContent = totals.output;
  $('optSimilarCount').textContent = totals.similarGroups;
  $('badgeOptimize').textContent = totals.output;
  $('siteSelectionApplyBtn').disabled = !available;
  renderSiteSelection();
  renderSiteOrder();
  renderSimilarGroups();
  renderCloudGroups();
}

function renderSiteSelection() {
  const list = $('siteSelectionList');
  const candidates = optimizerData && optimizerData.available ? optimizerData.candidates : [];
  if (!candidates.length) {
    list.innerHTML = '<div class="empty">' + t('noOptimizerData') + '</div>';
    updateSiteSelectionCount();
    return;
  }
  const query = ($('optimizerSearch').value || '').trim().toLowerCase();
  const rows = candidates.map((site, index) => ({ site, index })).filter(({ site }) =>
    !query || ((site.name || '') + ' ' + site.key + ' ' + (site.api || '')).toLowerCase().includes(query)
  );
  if (!rows.length) {
    list.innerHTML = '<div class="empty">' + t('noOptimizerData') + '</div>';
    updateSiteSelectionCount();
    return;
  }
  list.innerHTML = rows.map(({ site, index }) => {
    const selected = optimizerSelected.has(site.key);
    return '<div class="optimizer-site-row' + (selected ? '' : ' excluded') + '">'
      + '<input type="checkbox" data-index="' + index + '" onchange="toggleOptimizerSite(this)"' + (selected ? ' checked' : '') + '>'
      + '<div><div class="optimizer-site-name">' + esc(site.name || site.key) + '</div>'
      + '<div class="optimizer-site-api">' + esc(site.key) + ' · ' + esc(site.api || '') + '</div></div>'
      + '<span class="optimizer-site-type">' + t('siteType') + ' ' + esc(String(site.type ?? 0)) + '</span></div>';
  }).join('');
  updateSiteSelectionCount();
}

function toggleOptimizerSite(input) {
  const site = optimizerData.candidates[Number(input.dataset.index)];
  if (!site) return;
  if (input.checked) optimizerSelected.add(site.key);
  else optimizerSelected.delete(site.key);
  if (input.checked && !optimizerOrderKeys.includes(site.key)) optimizerOrderKeys.push(site.key);
  if (!input.checked) optimizerOrderKeys = optimizerOrderKeys.filter(key => key !== site.key);
  input.closest('.optimizer-site-row').classList.toggle('excluded', !input.checked);
  updateSiteSelectionCount();
  renderSiteOrder();
}

function updateSiteSelectionCount() {
  const total = optimizerData && optimizerData.candidates ? optimizerData.candidates.length : 0;
  $('siteSelectionCount').textContent = optimizerSelected.size + ' / ' + total;
}

function setAllOptimizerSites(selected) {
  if (!optimizerData || !optimizerData.available) return;
  optimizerSelected = new Set(selected ? optimizerData.candidates.map(site => site.key) : []);
  optimizerOrderKeys = optimizerData.candidates.filter(site => optimizerSelected.has(site.key)).map(site => site.key);
  renderSiteSelection();
  renderSiteOrder();
}

function renderSiteOrder() {
  const list = $('siteOrderList');
  const btn = $('siteOrderApplyBtn');
  if (!list || !btn) return;
  const available = !!(optimizerData && optimizerData.available);
  const byKey = new Map((available ? optimizerData.candidates : []).map(site => [site.key, site]));
  btn.disabled = !available || optimizerOrderKeys.length === 0;
  if (!optimizerOrderKeys.length) {
    list.innerHTML = '<div class="empty">' + t('noSelectedSites') + '</div>';
    return;
  }
  list.innerHTML = optimizerOrderKeys.map((key, index) => {
    const site = byKey.get(key);
    if (!site) return '';
    return '<div class="optimizer-order-row" draggable="true" data-index="' + index + '"'
      + ' ondragstart="startSiteOrderDrag(event,' + index + ')" ondragover="overSiteOrder(event,this)"'
      + ' ondrop="dropSiteOrder(event,' + index + ')" ondragend="endSiteOrderDrag()">'
      + '<span class="optimizer-drag-handle" title="' + t('dragToOrder') + '">拖</span>'
      + '<span class="optimizer-order-index">' + (index + 1) + '</span>'
      + '<div><div class="optimizer-site-name">' + esc(site.name || site.key) + '</div>'
      + '<div class="optimizer-site-api">' + esc(site.key) + '</div></div>'
      + '<div class="optimizer-order-actions">'
      + '<button class="btn btn-sm" onclick="moveSiteOrder(' + index + ',-1)" aria-label="' + t('moveUp') + '"' + (index === 0 ? ' disabled' : '') + '>↑</button>'
      + '<button class="btn btn-sm" onclick="moveSiteOrder(' + index + ',1)" aria-label="' + t('moveDown') + '"' + (index === optimizerOrderKeys.length - 1 ? ' disabled' : '') + '>↓</button>'
      + '</div></div>';
  }).join('');
}

function moveSiteOrder(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= optimizerOrderKeys.length) return;
  [optimizerOrderKeys[index], optimizerOrderKeys[target]] = [optimizerOrderKeys[target], optimizerOrderKeys[index]];
  renderSiteOrder();
}

function startSiteOrderDrag(event, index) {
  optimizerDragIndex = index;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', String(index));
  event.currentTarget.classList.add('dragging');
}

function overSiteOrder(event, row) {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  document.querySelectorAll('.optimizer-order-row.drag-over').forEach(el => el.classList.remove('drag-over'));
  row.classList.add('drag-over');
}

function dropSiteOrder(event, targetIndex) {
  event.preventDefault();
  if (optimizerDragIndex === null || optimizerDragIndex === targetIndex) return;
  const [moved] = optimizerOrderKeys.splice(optimizerDragIndex, 1);
  optimizerOrderKeys.splice(targetIndex, 0, moved);
  optimizerDragIndex = null;
  renderSiteOrder();
}

function endSiteOrderDrag() {
  optimizerDragIndex = null;
  document.querySelectorAll('.optimizer-order-row').forEach(el => el.classList.remove('dragging', 'drag-over'));
}

async function applySiteOrder() {
  if (!optimizerData || !optimizerData.available || !optimizerOrderKeys.length) return;
  const btn = $('siteOrderApplyBtn');
  const status = $('siteOrderStatus');
  btn.disabled = true;
  status.textContent = t('saving');
  try {
    const res = await auth.authFetch('/admin/site-optimizer/order', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedKeys: optimizerOrderKeys }),
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('saveFailed'));
    toast(t('orderSaved') + ' · ' + d.after);
    status.textContent = '✓';
    await loadSiteOptimizer();
    loadStatus();
    loadCacheInfo();
  } catch (e) {
    status.textContent = e.message || t('networkError');
  } finally {
    btn.disabled = false;
  }
}

async function applySiteSelection() {
  if (!optimizerData || !optimizerData.available) return;
  const btn = $('siteSelectionApplyBtn');
  const status = $('siteSelectionStatus');
  btn.disabled = true;
  status.textContent = t('saving');
  const excludedKeys = optimizerData.candidates.filter(site => !optimizerSelected.has(site.key)).map(site => site.key);
  try {
    const res = await auth.authFetch('/admin/site-optimizer/selection', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ excludedKeys })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('saveFailed'));
    toast(t('selectionSaved') + ' · ' + d.after);
    status.textContent = '✓';
    await loadSiteOptimizer();
    loadStatus();
    loadCacheInfo();
  } catch (e) {
    status.textContent = e.message || t('networkError');
  } finally {
    btn.disabled = false;
  }
}

function renderSimilarGroups() {
  const container = $('similarGroups');
  const groups = optimizerData && optimizerData.available ? optimizerData.similarGroups : [];
  $('similarApplyBtn').disabled = !groups.length;
  if (!groups.length) {
    container.innerHTML = '<div class="empty" style="margin-top:10px">' + t('noSimilarGroups') + '</div>';
    return;
  }
  container.innerHTML = groups.map((group, gi) => '<div class="similar-group">'
    + '<div class="similar-group-title">' + t('dedupConfigTitle') + ' #' + (gi + 1) + ' · ' + group.sites.length + '</div>'
    + '<div class="similar-options">' + group.sites.map((site, si) => {
      const recommended = site.key === group.recommendedKey;
      const speed = site.speedMs == null ? '—' : site.speedMs + 'ms';
      return '<label class="similar-option"><input class="similar-radio" type="radio" name="similar-group-' + gi + '"'
        + ' data-group="' + gi + '" data-site="' + si + '"' + (site.key === group.selectedKey ? ' checked' : '') + '>'
        + '<span><span class="similar-option-name">' + esc(site.name || site.key)
        + (recommended ? '<span class="recommended-tag">' + t('recommended') + '</span>' : '') + '</span>'
        + '<div class="similar-option-meta">' + esc(site.key) + ' · ' + speed + '<br>' + esc(site.api || '') + '</div></span></label>';
    }).join('') + '</div></div>').join('');
}

function collectSimilarPreferences() {
  if (!optimizerData || !optimizerData.similarGroups) return [];
  const preferred = [];
  document.querySelectorAll('.similar-radio:checked').forEach(input => {
    const group = optimizerData.similarGroups[Number(input.dataset.group)];
    const site = group && group.sites[Number(input.dataset.site)];
    if (site && site.key !== group.recommendedKey) preferred.push(site.key);
  });
  return preferred;
}

async function persistDedupConfig(forceEnabled) {
  const status = $('dedupStatus');
  status.textContent = t('saving');
  const cfg = {
    similarDedup: forceEnabled ? true : $('similarDedupCheck').checked,
    similarDedupThreshold: parseInt($('dedupThreshold').value) / 100,
    preferredKeys: forceEnabled
      ? collectSimilarPreferences()
      : ((optimizerData && optimizerData.dedup && optimizerData.dedup.preferredKeys) || []),
  };
  try {
    const res = await auth.authFetch('/admin/dedup-config', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg)
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('saveFailed'));
    status.textContent = '✓';
    toast(t('saved') + (d.applied ? ' · ' + d.after : ''));
    await loadSiteOptimizer();
    loadStatus();
    loadCacheInfo();
  } catch (e) {
    status.textContent = e.message || t('networkError');
  }
}

async function applySimilarMerges() {
  await persistDedupConfig(true);
}

function renderCloudGroups() {
  const groups = optimizerData && optimizerData.available ? optimizerData.cloudGroups : [];
  const summary = optimizerData && optimizerData.cloudSummary;
  $('cloudDriveSummary').textContent = summary && summary.total
    ? Object.entries(summary.byKind).map(([kind, count]) => kind + ' ' + count).join(' · ')
    : t('noCloudGroups');
  $('cloudKindGrid').innerHTML = groups.map(group => '<div class="cloud-kind-card">'
    + '<div class="cloud-kind-title"><span>' + esc(group.kind) + '</span><span class="count">' + group.sites.length + '</span></div>'
    + '<div class="cloud-kind-sites">' + group.sites.map(site => '<div class="cloud-kind-site">' + esc(site.name || site.key) + '</div>').join('') + '</div></div>').join('');
}

async function saveCloudDriveMode() {
  const status = $('cloudDriveStatus');
  const mode = $('cloudDriveMode').value;
  status.textContent = t('saving');
  try {
    const res = await auth.authFetch('/admin/cloud-drive', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('saveFailed'));
    await loadSiteOptimizer();
    status.textContent = '✓';
    loadStatus();
    loadCacheInfo();
  } catch (e) {
    status.textContent = e.message || t('networkError');
  }
}

// --- Cache ---
async function loadCacheInfo() {
  const el = $('cacheInfo');
  if (!el) return;
  try {
    const res = await auth.authFetch('/admin/cache-info');
    if (!res.ok) return;
    const d = await res.json();
    const updated = d.lastUpdate ? new Date(d.lastUpdate).toLocaleString('zh-CN', { hour12: false }) : '—';
    el.textContent = '最近聚合 ' + updated
      + ' · 站点 ' + d.sites + ' · 解析 ' + d.parses + ' · 直播组 ' + d.lives
      + ' · 配置源 ' + d.sources + ' · 健康记录 ' + d.healthRecords + ' · ' + (d.cacheEntries || 0) + ' KV';
  } catch {
    el.textContent = t('failedLoad');
  }
}

async function clearCache(all) {
  const status = $('cacheStatus');
  const scopes = all === true
    ? ['config', 'health', 'logs']
    : Array.from(document.querySelectorAll('.cache-scope:checked')).map(el => el.value);
  if (scopes.length === 0) {
    if (status) status.textContent = '请至少选择一项';
    return;
  }
  if (!window.confirm(t(all === true ? 'confirmPurgeCache' : 'confirmClearCache'))) return;
  status.textContent = t('loading');
  try {
    const res = await auth.authFetch('/admin/cache/clear', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scopes })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('networkError'));
    const message = (d.cleared ? d.cleared.length : 0) + ' ' + t('cacheDeletedCount');
    toast(t('cacheCleared'));
    status.textContent = message;
    loadCacheInfo();
    loadSiteOptimizer();
    loadStatus();
    if (scopes.includes('logs')) loadAggLogs();
  } catch (e) {
    status.textContent = e.message || t('networkError');
  }
}

function purgeAllCache() {
  clearCache(true);
}

// --- Remove source ---
async function removeSource(url) {
  try {
    const res = await auth.authFetch('/admin/sources', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (res.ok) {
      toast(t('sourceRemoved'));
      loadSources();
    } else {
      const d = await res.json();
      toast(d.error || t('remove'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  }
}

// --- MacCMS ---
async function loadMacCMS() {
  const list = $('mcList');
  try {
    const res = await auth.authFetch('/admin/maccms');
    const sources = await res.json();
    $('mcCount').textContent = sources.length;
    $('badgeMacCMS').textContent = sources.length;

    if (sources.length === 0) {
      list.innerHTML = '<div class="empty">' + t('noMacCMS') + '</div>';
      return;
    }

    list.innerHTML = sources.map(s => \`
      <div class="source-item">
        <span class="source-tag manual">\${esc(s.key)}</span>
        <div class="source-info">
          <div class="source-name">\${esc(s.name)}</div>
          <div class="source-url">\${esc(s.api)}</div>
        </div>
        <div class="source-actions" style="display:flex;gap:6px">
          <button class="btn btn-sm" onclick="validateMC('\${esc(s.api)}')">\${t('test')}</button>
          <button class="btn btn-sm btn-danger" onclick="removeMC('\${esc(s.key)}')">\${t('remove')}</button>
        </div>
      </div>
    \`).join('');
  } catch {
    list.innerHTML = '<div class="empty">' + t('failedLoadMacCMS') + '</div>';
  }
}

async function addMacCMS() {
  const key = $('mcKey').value.trim();
  const name = $('mcName').value.trim();
  const api = $('mcApi').value.trim();
  if (!key || !name || !api) { toast(t('allFieldsRequired'), 'error'); return; }

  const btn = $('mcAddBtn');
  btn.textContent = t('adding');
  btn.className = 'btn loading';

  try {
    const res = await auth.authFetch('/admin/maccms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, name, api })
    });
    const d = await res.json();
    if (res.ok) {
      toast(t('maccmsAdded') + ' × ' + (d.added || 1));
      $('mcKey').value = '';
      $('mcName').value = '';
      $('mcApi').value = '';
      loadMacCMS();
    } else {
      toast(d.error || t('operationFailed'), 'error');
    }
  } catch { toast(t('networkError'), 'error'); }

  btn.textContent = t('add');
  btn.className = 'btn';
}

async function removeMC(key) {
  try {
    const res = await auth.authFetch('/admin/maccms', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key })
    });
    if (res.ok) { toast(t('removed')); loadMacCMS(); }
    else { const d = await res.json(); toast(d.error || t('operationFailed'), 'error'); }
  } catch { toast(t('networkError'), 'error'); }
}

async function validateMC(api) {
  toast(t('testing'));
  try {
    const res = await auth.authFetch('/admin/maccms/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api })
    });
    const d = await res.json();
    toast(d.valid ? t('valid') : t('invalidUnreachable'), d.valid ? 'success' : 'error');
  } catch { toast(t('networkError'), 'error'); }
}

async function batchImportMacCMS() {
  const raw = $('mcBatchInput').value.trim();
  if (!raw) return;
  let data;
  try { data = JSON.parse(raw); } catch { toast(t('invalidJson'), 'error'); return; }
  if (!Array.isArray(data)) { toast(t('mustBeArray'), 'error'); return; }

  try {
    const res = await auth.authFetch('/admin/maccms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const d = await res.json();
    if (res.ok) {
      toast(t('sourcesImported') + ': ' + (d.added || 0));
      $('mcBatchInput').value = '';
      loadMacCMS();
    } else {
      toast(d.error || t('importFailed'), 'error');
    }
  } catch { toast(t('networkError'), 'error'); }
}

// --- Live Sources ---
async function loadLives() {
  const list = $('liveList');
  try {
    const res = await auth.authFetch('/admin/lives');
    const entries = await res.json();
    $('liveCount').textContent = entries.length;
    $('badgeLive').textContent = entries.length;

    if (entries.length === 0) {
      list.innerHTML = '<div class="empty">' + t('noLives') + '</div>';
      return;
    }

    list.innerHTML = entries.map(s => \`
      <div class="source-item">
        <span class="source-tag manual">\${t('tabLive')}</span>
        <div class="source-info">
          <div class="source-name">\${esc(s.name || t('unnamed'))}</div>
          <div class="source-url">\${esc(s.url)}</div>
        </div>
        <div class="source-actions">
          <button class="btn btn-sm btn-danger" onclick="removeLive('\${esc(s.url)}')">\${t('remove')}</button>
        </div>
      </div>
    \`).join('');
  } catch {
    list.innerHTML = '<div class="empty">' + t('failedLoadLives') + '</div>';
  }
}

async function addLive() {
  const url = $('liveUrl').value.trim();
  if (!url) { $('liveUrl').focus(); return; }
  const name = $('liveName').value.trim() || '';

  const btn = $('liveAddBtn');
  btn.textContent = t('adding');
  btn.className = 'btn loading';

  try {
    const res = await auth.authFetch('/admin/lives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, url })
    });
    const d = await res.json();
    if (res.ok) {
      toast(t('liveSourceAdded'));
      $('liveUrl').value = '';
      $('liveName').value = '';
      loadLives();
    } else {
      toast(d.error || t('operationFailed'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  }

  btn.textContent = t('add');
  btn.className = 'btn';
}

async function removeLive(url) {
  try {
    const res = await auth.authFetch('/admin/lives', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (res.ok) { toast(t('removed')); loadLives(); }
    else { const d = await res.json(); toast(d.error || t('operationFailed'), 'error'); }
  } catch { toast(t('networkError'), 'error'); }
}

// --- Graphical batch source import ---
let importEntries = [];
let importRunning = false;

function handleImportFile(input) {
  const file = input.files && input.files[0];
  if (file) readImportFile(file);
  input.value = '';
}

function dropImportFile(event) {
  event.preventDefault();
  $('importUploadZone').classList.remove('dragging');
  if (importRunning) return;
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) readImportFile(file);
}

async function readImportFile(file) {
  if (file.size > 2 * 1024 * 1024) {
    toast(t('importTooLarge'), 'error');
    return;
  }
  try {
    const text = await file.text();
    $('importInput').value = text;
    $('importFileName').textContent = file.name + ' · ' + file.size + ' B';
    invalidateImportPreview();
    await previewImportSources();
  } catch {
    toast(t('importReadFailed'), 'error');
  }
}

function invalidateImportPreview() {
  if (importRunning) return;
  importEntries = [];
  $('importPreviewPanel').style.display = 'none';
  $('importProgress').style.display = 'none';
  $('importResult').textContent = '';
}

function clearImportPanel() {
  if (importRunning) return;
  $('importInput').value = '';
  $('importFile').value = '';
  $('importFileName').textContent = t('uploadImportHint');
  invalidateImportPreview();
  $('importInput').focus();
}

async function previewImportSources() {
  if (importRunning) return;
  const input = $('importInput').value.trim();
  if (!input) { $('importInput').focus(); return; }
  const btn = $('importPreviewBtn');
  const result = $('importResult');
  $('importProgress').style.display = 'none';
  btn.disabled = true;
  btn.textContent = t('previewing');
  result.textContent = '';
  result.className = 'status-text';
  try {
    const res = await auth.authFetch('/admin/sources/import/preview', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('importPreviewFailed'));
    importEntries = (d.entries || []).map(entry => ({
      ...entry,
      selected: entry.status === 'ready',
      resultStatus: '',
      importError: '',
    }));
    renderImportPreview();
    result.textContent = (d.ready || 0) + ' ' + t('importReady')
      + (d.duplicates ? ' · ' + d.duplicates + ' ' + t('importDuplicates') : '')
      + (d.invalid ? ' · ' + d.invalid + ' ' + t('importInvalid') : '');
  } catch (e) {
    importEntries = [];
    renderImportPreview();
    result.textContent = e.message || t('importPreviewFailed');
    result.className = 'status-text error';
  } finally {
    btn.disabled = false;
    btn.textContent = t('previewSources');
  }
}

function importStatusLabel(state) {
  const key = state.charAt(0).toUpperCase() + state.slice(1);
  return t('importStatus' + key);
}

function renderImportPreview() {
  const panel = $('importPreviewPanel');
  panel.style.display = importEntries.length ? 'block' : 'none';
  const ready = importEntries.filter(entry => entry.status === 'ready' && !entry.resultStatus).length;
  const duplicates = importEntries.filter(entry => entry.status === 'duplicate').length;
  const invalid = importEntries.filter(entry => entry.status === 'invalid').length;
  $('importReadyCount').textContent = ready;
  $('importDuplicateCount').textContent = duplicates;
  $('importInvalidCount').textContent = invalid;
  $('importPreviewRows').innerHTML = importEntries.map((entry, index) => {
    const state = entry.resultStatus || (entry.importError ? 'failed' : entry.status);
    const selectable = entry.status === 'ready' && !entry.resultStatus && !importRunning;
    const checked = selectable && entry.selected;
    const address = entry.kind === 'inline' ? t('importInline') : entry.url;
    const reason = entry.importError || entry.reason;
    return '<div class="import-preview-row ' + esc(state) + '">'
      + '<input type="checkbox" data-index="' + index + '" onchange="toggleImportEntry(this)"'
      + (checked ? ' checked' : '') + (selectable ? '' : ' disabled') + '>'
      + '<div class="import-preview-name">' + esc(entry.name || 'Imported') + '</div>'
      + '<div class="import-preview-url">' + esc(address || '—') + (reason ? '<span class="import-preview-reason">' + esc(reason) + '</span>' : '') + '</div>'
      + '<span class="import-status ' + esc(state) + '">' + esc(importStatusLabel(state)) + '</span></div>';
  }).join('');
  $('importSelectAllBtn').disabled = importRunning || ready === 0;
  $('importDeselectAllBtn').disabled = importRunning || ready === 0;
  $('importInput').disabled = importRunning;
  $('importPreviewBtn').disabled = importRunning;
  $('importFile').disabled = importRunning;
  $('importTemplateBtn').disabled = importRunning;
  $('importClearBtn').disabled = importRunning;
  $('importUploadZone').style.pointerEvents = importRunning ? 'none' : 'auto';
  updateImportSelection();
}

function updateImportSelection() {
  const selected = importEntries.filter(entry => entry.status === 'ready' && !entry.resultStatus && entry.selected).length;
  $('importSelectedCount').textContent = selected;
  $('importSelectedBtn').disabled = importRunning || selected === 0;
}

function toggleImportEntry(input) {
  const entry = importEntries[Number(input.dataset.index)];
  if (!entry || importRunning) return;
  entry.selected = input.checked;
  updateImportSelection();
}

function setAllImportEntries(selected) {
  if (importRunning) return;
  importEntries.forEach(entry => {
    if (entry.status === 'ready' && !entry.resultStatus) entry.selected = selected;
  });
  renderImportPreview();
}

function setImportProgress(processed, total) {
  const percent = total ? Math.round(processed * 100 / total) : 0;
  $('importProgress').style.display = total ? 'block' : 'none';
  $('importProgressBar').style.width = percent + '%';
  $('importProgressTrack').setAttribute('aria-valuenow', String(percent));
  $('importProgressText').textContent = t('importProgress') + ': ' + processed + ' / ' + total + ' (' + percent + '%)';
}

async function importSelectedPreviewSources() {
  if (importRunning) return;
  const selected = importEntries.filter(entry => entry.status === 'ready' && !entry.resultStatus && entry.selected);
  if (!selected.length) {
    toast(t('importNoSelection'), 'error');
    return;
  }

  importRunning = true;
  importEntries.forEach(entry => { entry.importError = ''; });
  setImportProgress(0, selected.length);
  renderImportPreview();
  let added = 0;
  let duplicates = 0;
  let failed = 0;
  let processed = 0;

  for (const entry of selected) {
    try {
      const res = await auth.authFetch('/admin/sources/import/selected', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entries: [entry] })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('importFailed'));
      const detail = d.details && d.details[0];
      if (!detail) throw new Error(t('importFailed'));
      if (detail.status === 'added') {
        entry.resultStatus = 'added';
        entry.selected = false;
        if (detail.url) entry.url = detail.url;
        added++;
      } else if (detail.status === 'duplicate') {
        entry.status = 'duplicate';
        entry.reason = detail.reason || '';
        entry.selected = false;
        duplicates++;
      } else {
        entry.status = 'invalid';
        entry.reason = detail.reason || t('importFailed');
        entry.selected = false;
        failed++;
      }
    } catch (e) {
      entry.importError = e.message || t('networkError');
      failed++;
    }
    processed++;
    setImportProgress(processed, selected.length);
    renderImportPreview();
  }

  importRunning = false;
  renderImportPreview();
  const result = $('importResult');
  result.textContent = t('importComplete') + ': ' + added + ' ' + t('importAdded')
    + (duplicates ? ' · ' + duplicates + ' ' + t('importDuplicates') : '')
    + (failed ? ' · ' + failed + ' ' + t('importStatusFailed') : '');
  result.className = 'status-text ' + (failed ? 'error' : 'success');
  if (added > 0) {
    loadSources();
    loadRecommended();
  }
}

// --- Name Transform ---
async function loadNameTransform() {
  try {
    const res = await auth.authFetch('/admin/name-transform');
    if (!res.ok) return;
    const d = await res.json();
    $('ntPrefix').value = d.prefix || '';
    $('ntSuffix').value = d.suffix || '';
    $('ntPromoReplace').value = d.promoReplacement || '';
    $('ntExtraPatterns').value = (d.extraCleanPatterns || []).join('\\n');
  } catch {}
}

async function saveNameTransform() {
  const btn = $('ntSaveBtn');
  const status = $('ntStatus');
  btn.textContent = t('saving');
  btn.className = 'btn loading';
  status.textContent = '';

  const extraRaw = $('ntExtraPatterns').value.trim();
  const extraCleanPatterns = extraRaw ? extraRaw.split('\\n').map(s => s.trim()).filter(Boolean) : [];

  try {
    const res = await auth.authFetch('/admin/name-transform', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prefix: $('ntPrefix').value || '',
        suffix: $('ntSuffix').value || '',
        promoReplacement: $('ntPromoReplace').value || '',
        extraCleanPatterns
      })
    });
    const d = await res.json();
    if (res.ok) {
      status.textContent = t('saved');
      status.className = 'status-text success';
    } else {
      status.textContent = d.error || t('saveFailed');
      status.className = 'status-text error';
    }
  } catch {
    status.textContent = t('networkError');
    status.className = 'status-text error';
  }

  btn.textContent = t('save');
  btn.className = 'btn';
  setTimeout(() => { status.textContent = ''; }, 3000);
}

// --- Content cleanup and custom marquee ---
async function loadContentPreferences() {
  try {
    const res = await auth.authFetch('/admin/content-preferences');
    if (!res.ok) return;
    const d = await res.json();
    $('contentRemoveMarquee').checked = d.removeMarquee === true;
    $('contentRemoveAds').checked = d.removeAds === true;
    $('contentCustomMarquee').value = d.customMarquee || '';
  } catch {}
}

async function saveContentPreferences() {
  const btn = $('contentSaveBtn');
  const status = $('contentPreferencesStatus');
  btn.disabled = true;
  btn.textContent = t('saving');
  btn.className = 'btn btn-sm loading';
  status.textContent = '';
  try {
    const res = await auth.authFetch('/admin/content-preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        removeMarquee: $('contentRemoveMarquee').checked,
        removeAds: $('contentRemoveAds').checked,
        customMarquee: $('contentCustomMarquee').value,
      })
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || t('saveFailed'));
    status.textContent = d.applied && d.applied.updated ? t('contentSavedApplied') : t('contentSavedNext');
    status.className = 'status-text success';
  } catch (e) {
    status.textContent = e.message || t('networkError');
    status.className = 'status-text error';
  } finally {
    btn.disabled = false;
    btn.textContent = t('saveApply');
    btn.className = 'btn btn-sm';
  }
}

// --- Cron Interval ---
async function loadCronInterval() {
  try {
    const res = await auth.authFetch('/admin/cron-interval');
    if (!res.ok) return;
    const d = await res.json();
    $('cronSelect').value = String(d.interval || 1440);
  } catch {}
}

async function saveCronInterval() {
  const btn = $('cronSaveBtn');
  const status = $('cronStatus');
  btn.textContent = t('saving');
  btn.className = 'btn btn-sm loading';
  status.textContent = '';

  try {
    const res = await auth.authFetch('/admin/cron-interval', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interval: parseInt($('cronSelect').value) })
    });
    const d = await res.json();
    if (res.ok) {
      status.textContent = t('saved');
      status.className = 'status-text success';
    } else {
      status.textContent = d.error || t('saveFailed');
      status.className = 'status-text error';
    }
  } catch {
    status.textContent = t('networkError');
    status.className = 'status-text error';
  }

  btn.textContent = t('save');
  btn.className = 'btn btn-sm';
  setTimeout(() => { status.textContent = ''; }, 3000);
}

// --- Speed Test Toggle ---
async function loadSpeedTest() {
  try {
    const res = await auth.authFetch('/admin/speed-test');
    if (res.ok) {
      const d = await res.json();
      $('speedTestCheck').checked = d.enabled;
    }
  } catch {}
}

async function saveSpeedTest() {
  const status = $('speedTestStatus');
  const enabled = $('speedTestCheck').checked;
  status.textContent = '';

  try {
    const res = await auth.authFetch('/admin/speed-test', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled })
    });
    if (res.ok) {
      status.textContent = t('saved');
      status.className = 'status-text success';
    } else {
      const d = await res.json();
      status.textContent = d.error || t('saveFailed');
      status.className = 'status-text error';
    }
  } catch {
    status.textContent = t('networkError');
    status.className = 'status-text error';
  }

  setTimeout(() => { status.textContent = ''; }, 3000);
}

// --- Channel Probe (Node/Docker) ---
async function loadChannelProbe() {
  const box = $('channelProbeStatus');
  try {
    const res = await auth.authFetch('/admin/channel-probe/status');
    if (res.status === 404) {
      $('channelProbeSection').style.display = 'none';
      return;
    }
    if (!res.ok) {
      box.textContent = t('channelProbeCfOnly');
      return;
    }
    const d = await res.json();
    $('channelProbeCheck').checked = !!d.enabled;
    const s = d.status || {};
    const stateLabel = { idle: t('channelProbeIdle'), running: t('channelProbeRunning'), done: t('channelProbeDone'), error: t('channelProbeError') }[s.state] || s.state || '-';
    const lines = [];
    lines.push(t('channelProbeState') + ': ' + stateLabel + (d.running ? ' ⏳' : ''));
    if (s.totalUrls) {
      lines.push(t('channelProbeProgress') + ': ' + (s.probed || 0) + ' / ' + s.totalUrls + ' | ' + t('channelProbeCoverage') + ': ' + (s.coverage || 0) + '% | ' + t('channelProbeChannels') + ': ' + (s.totalChannels || 0));
    }
    if (s.durationMs) {
      lines.push(t('channelProbeDuration') + ': ' + (s.durationMs / 1000).toFixed(1) + 's');
    }
    if (s.finishedAt) {
      lines.push(t('channelProbeFinished') + ': ' + new Date(s.finishedAt).toLocaleString());
    }
    if (s.error) {
      lines.push('⚠️ ' + s.error);
    }
    box.innerHTML = lines.map(l => '<div>' + l.replace(/</g,'&lt;') + '</div>').join('');
  } catch {
    box.textContent = t('networkError');
  }
}

async function toggleChannelProbe() {
  const enabled = $('channelProbeCheck').checked;
  try {
    await auth.authFetch('/admin/channel-probe/toggle', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled })
    });
    toast(t('saved'));
    loadChannelProbe();
  } catch {
    toast(t('networkError'), 'error');
  }
}

async function triggerChannelProbe() {
  const btn = $('channelProbeTriggerBtn');
  btn.disabled = true;
  try {
    const res = await auth.authFetch('/admin/channel-probe/trigger', { method: 'POST' });
    const d = await res.json();
    if (res.ok) {
      toast(t('channelProbeStarted'));
      setTimeout(loadChannelProbe, 500);
    } else {
      toast(d.error || t('operationFailed'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  } finally {
    btn.disabled = false;
  }
}

// --- Edge Proxies ---
async function loadEdgeProxies() {
  try {
    const res = await auth.authFetch('/admin/edge-proxies');
    if (res.ok) {
      const d = await res.json();
      $('edgeCfUrl').value = d.cf || '';
      $('edgeVercelUrl').value = d.vercel || '';
    }
  } catch {}
}

async function saveEdgeProxies() {
  const status = $('edgeProxiesStatus');
  try {
    const res = await auth.authFetch('/admin/edge-proxies', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cf: $('edgeCfUrl').value.trim(), vercel: $('edgeVercelUrl').value.trim() })
    });
    if (res.ok) {
      status.textContent = t('saved');
      status.className = 'status-text success';
    } else {
      status.textContent = t('saveFailed');
      status.className = 'status-text error';
    }
  } catch {
    status.textContent = t('networkError');
    status.className = 'status-text error';
  }
  setTimeout(() => { status.textContent = ''; }, 3000);
}


// --- Search Quota ---
let sqPinnedKeys = new Set();

async function loadSearchQuota() {
  try {
    const res = await auth.authFetch('/admin/search-quota');
    if (!res.ok) return;
    const d = await res.json();
    $('maxSearchableInput').value = d.maxSearchable;
    sqPinnedKeys = new Set(d.pinnedKeys || []);
    loadSearchQuotaReport();
  } catch {}
}

async function saveSearchQuota() {
  const status = $('searchQuotaStatus');
  status.textContent = '';
  const data = {
    maxSearchable: parseInt($('maxSearchableInput').value) || 0,
    pinnedKeys: [...sqPinnedKeys],
  };
  try {
    const res = await auth.authFetch('/admin/search-quota', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      status.textContent = t('saved');
      status.className = 'status-text success';
    } else {
      status.textContent = t('saveFailed');
      status.className = 'status-text error';
    }
  } catch {
    status.textContent = t('networkError');
    status.className = 'status-text error';
  }
  setTimeout(() => { status.textContent = ''; }, 3000);
}

async function loadSearchQuotaReport() {
  try {
    const res = await auth.authFetch('/admin/search-quota/report');
    if (!res.ok) return;
    const d = await res.json();
    if (d.searchable == null) return;

    // 显示 Search 页签
    $('tabSearchQuota').style.display = '';
    $('sqSelectedInfo').textContent = d.totalSites + ' ' + t('logSites') + ' → ' + d.jsExcluded + ' ' + t('jsExcluded') + ' → ' + d.searchable + ' ' + t('searchable') + (d.truncated > 0 ? ' (' + d.truncated + ' ' + t('truncated') + ')' : '') + (d.pinnedCount > 0 ? ', ' + d.pinnedCount + ' ' + t('pinned') : '');
    $('badgeSearchQuota').textContent = d.searchable;

    // 加载站点列表
    const cfgRes = await fetch('/');
    if (!cfgRes.ok) return;
    const cfg = await cfgRes.json();
    const allSites = (cfg.sites || []).filter(s => s.searchable === 1);
    sqAllSites = allSites;
    renderSearchSources();
  } catch {}
}

let sqAllSites = [];

function renderSearchSources() {
  const pinnedArr = [...sqPinnedKeys];
  const siteMap = new Map(sqAllSites.map(s => [s.key, s]));
  let html = '';

  // 1. Pinned 源（有序，可排序）
  if (pinnedArr.length > 0) {
    html += '<div style="margin-bottom:12px"><strong style="color:var(--primary)">' + t('sqPinned') + ' (' + pinnedArr.length + ')</strong>';
    html += ' <span style="font-size:0.75rem;color:var(--text-secondary)">— ' + t('sqPinnedDesc') + '</span></div>';
    html += '<table style="width:100%;border-collapse:collapse;font-size:0.8rem">';
    pinnedArr.forEach((key, i) => {
      const s = siteMap.get(key);
      const name = s ? (s.name || s.key) : key;
      html += '<tr style="border-bottom:1px solid var(--border);background:var(--bg-hover)">';
      html += '<td style="padding:4px;width:30px;color:var(--text-secondary)">' + (i + 1) + '</td>';
      html += '<td style="padding:4px;font-family:var(--mono);font-size:0.75rem">' + escHtml(key) + '</td>';
      html += '<td style="padding:4px">' + escHtml(name) + '</td>';
      html += '<td style="padding:4px;width:100px;text-align:right;white-space:nowrap">';
      if (i > 0) html += '<button class="btn btn-sm" style="padding:1px 6px;font-size:0.7rem" onclick="movePinned(' + i + ',-1)">▲</button> ';
      if (i < pinnedArr.length - 1) html += '<button class="btn btn-sm" style="padding:1px 6px;font-size:0.7rem" onclick="movePinned(' + i + ',1)">▼</button> ';
      html += '<button class="btn btn-sm" style="padding:1px 6px;font-size:0.7rem;color:var(--red)" onclick="togglePin(&quot;' + escHtml(key) + '&quot;)">' + t('sqUnpin') + '</button>';
      html += '</td></tr>';
    });
    html += '</table>';
  }

  // 2. 其他源（可 pin）
  const unpinned = sqAllSites.filter(s => !sqPinnedKeys.has(s.key));
  html += '<div style="margin-top:16px;margin-bottom:8px"><strong>' + t('sqOtherSources') + ' (' + unpinned.length + ')</strong></div>';
  html += '<table style="width:100%;border-collapse:collapse;font-size:0.8rem">';
  unpinned.slice(0, 200).forEach(s => {
    html += '<tr style="border-bottom:1px solid var(--border)">';
    html += '<td style="padding:4px;font-family:var(--mono);font-size:0.75rem">' + escHtml(s.key) + '</td>';
    html += '<td style="padding:4px">' + escHtml(s.name || s.key) + '</td>';
    html += '<td style="padding:4px;width:50px;text-align:right"><button class="btn btn-sm" style="padding:1px 6px;font-size:0.7rem" onclick="togglePin(&quot;' + escHtml(s.key) + '&quot;)">' + t('sqPin') + '</button></td>';
    html += '</tr>';
  });
  if (unpinned.length > 200) html += '<tr><td colspan="3" style="padding:4px;color:var(--text-secondary)">... +' + (unpinned.length - 200) + ' more</td></tr>';
  html += '</table>';

  $('sqSelectedTable').innerHTML = html;
}

async function movePinned(index, direction) {
  const arr = [...sqPinnedKeys];
  const target = index + direction;
  if (target < 0 || target >= arr.length) return;
  [arr[index], arr[target]] = [arr[target], arr[index]];
  try {
    const res = await auth.authFetch('/admin/search-quota/pinned', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: arr }),
    });
    if (res.ok) {
      const d = await res.json();
      sqPinnedKeys = new Set(d.pinnedKeys);
      renderSearchSources();
    }
  } catch {}
}

function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

async function togglePin(key) {
  const isPinned = sqPinnedKeys.has(key);
  try {
    const res = await auth.authFetch('/admin/search-quota/pinned', {
      method: isPinned ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: [key] }),
    });
    if (res.ok) {
      const d = await res.json();
      sqPinnedKeys = new Set(d.pinnedKeys);
      renderSearchSources();
    }
  } catch {}
}

// --- Refresh ---
async function triggerRefresh() {
  const btn = $('refreshBtn');
  btn.textContent = t('running');
  btn.className = 'btn btn-sm loading';

  try {
    const res = await auth.authFetch('/refresh', { method: 'POST' });
    const d = await res.json();
    if (d.success) {
      toast(t('aggregationStarted'));
      setTimeout(loadStatus, 3000);
    } else {
      toast(t('refreshFailed'), 'error');
    }
  } catch {
    toast(t('networkError'), 'error');
  }

  setTimeout(() => {
    btn.textContent = t('refresh');
    btn.className = 'btn btn-sm';
  }, 3000);
}

// --- Cloud Credentials ---
const PLATFORM_NAMES = {
  aliyun:'阿里云盘', bilibili:'Bilibili', quark:'夸克网盘', uc:'UC 网盘',
  pan115:'115 网盘', tianyi:'天翼云盘', baidu:'百度网盘', pan123:'123 网盘',
  thunder:'迅雷', pikpak:'PikPak'
};
const QR_PLATFORMS = ['bilibili','aliyun','quark','uc','pan115','tianyi','baidu','pan123'];
const PW_PLATFORMS = ['thunder','pikpak'];
let cloudCredentials = {};

async function loadCloudCredentials() {
  try {
    const res = await auth.authFetch('/admin/cloud-credentials');
    if (!res.ok) return;
    const data = await res.json();
    cloudCredentials = data.credentials || {};
    renderCloudCards();
    renderPlatformSelect();
  } catch {}
}

function renderCloudCards() {
  const grid = $('cloudLoginGrid');
  grid.innerHTML = '';
  const allPlatforms = [...QR_PLATFORMS, ...PW_PLATFORMS];

  for (const p of allPlatforms) {
    const cred = cloudCredentials[p];
    const isLoggedIn = cred && cred.hasCredential;
    const statusClass = isLoggedIn ? (cred.status === 'expired' ? 'expired' : 'valid') : 'none';
    const statusText = isLoggedIn ? t(cred.status === 'expired' ? 'cloudStatusExpired' : 'cloudStatusActive') : t('cloudStatusNotSet');
    const isQR = QR_PLATFORMS.includes(p);
    const timeStr = cred?.obtainedAt ? new Date(cred.obtainedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}) : '';

    const card = document.createElement('div');
    card.className = 'cloud-card';
    card.innerHTML =
      '<div class="cloud-card-header">' +
        '<span class="cloud-card-name">' + (PLATFORM_NAMES[p]||p) + '</span>' +
        '<span class="cloud-badge ' + statusClass + '">' + statusText + '</span>' +
      '</div>' +
      (timeStr ? '<div class="cloud-card-time">' + timeStr + '</div>' : '') +
      '<div class="cloud-card-actions">' +
        (isQR ? '<button class="btn btn-sm" onclick="startQRLogin(\\''+p+'\\')">' + t('scanQr') + '</button>' :
                '<button class="btn btn-sm" onclick="showPasswordLogin(\\''+p+'\\')">' + t('login') + '</button>') +
        (isLoggedIn ? '<button class="btn btn-sm btn-danger" onclick="logoutPlatform(\\''+p+'\\')">' + t('logout') + '</button>' : '') +
      '</div>';
    grid.appendChild(card);
  }
}

function renderPlatformSelect() {
  const sel = $('manualPlatform');
  sel.innerHTML = '';
  for (const [k,v] of Object.entries(PLATFORM_NAMES)) {
    const opt = document.createElement('option');
    opt.value = k; opt.textContent = v;
    sel.appendChild(opt);
  }
}

let qrPollTimer = null;

async function startQRLogin(platform) {
  try {
    const res = await auth.authFetch('/admin/cloud-login/' + platform + '/qr', { method: 'POST' });
    if (!res.ok) { const e = await res.json(); toast(e.error || t('qrFailed'), 'error'); return; }
    const data = await res.json();
    showQRModal(platform, data.qrUrl, data.token);
  } catch (e) {
    toast(t('qrGenerateFailed') + e.message, 'error');
  }
}

function showQRModal(platform, qrUrl, token) {
  closeQRModal();
  const overlay = document.createElement('div');
  overlay.className = 'qr-modal-overlay';
  overlay.id = 'qrModalOverlay';
  overlay.onclick = function(e) { if(e.target===overlay) closeQRModal(); };

  const qrImgUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' + encodeURIComponent(qrUrl);

  overlay.innerHTML =
    '<div class="qr-modal">' +
    '<h3>' + (PLATFORM_NAMES[platform]||platform) + ' - ' + t('scanQr') + '</h3>' +
    '<img src="' + qrImgUrl + '" alt="' + t('qrCodeAlt') + '" onerror="this.alt=\\'' + t('qrCodeAlt') + ': '+qrUrl.substring(0,60)+'...\\'">' +
    '<div class="qr-status" id="qrPollStatus">' + t('qrWaiting') + '</div>' +
    '<div style="margin-top:14px;display:flex;gap:8px;justify-content:center">' +
    '<button class="btn btn-sm" onclick="closeQRModal()">' + t('cancel') + '</button>' +
    '</div></div>';

  document.body.appendChild(overlay);
  startQRPolling(platform, token);
}

function startQRPolling(platform, token) {
  if (qrPollTimer) clearInterval(qrPollTimer);
  let attempts = 0;
  const maxAttempts = 120; // 4 minutes at 2s intervals

  qrPollTimer = setInterval(async () => {
    attempts++;
    if (attempts > maxAttempts) { closeQRModal(); toast(t('qrExpired'), 'error'); return; }

    try {
      const res = await auth.authFetch('/admin/cloud-login/' + platform + '/poll?token=' + encodeURIComponent(token));
      const data = await res.json();
      const statusEl = $('qrPollStatus');
      if (!statusEl) { clearInterval(qrPollTimer); return; }

      if (data.status === 'confirmed') {
        statusEl.className = 'qr-status confirmed';
        statusEl.textContent = t('loginSuccessful');
        clearInterval(qrPollTimer);
        setTimeout(() => { closeQRModal(); loadCloudCredentials(); toast(PLATFORM_NAMES[platform] + ' ' + t('loginSuccessful'), 'success'); }, 1000);
      } else if (data.status === 'scanned') {
        statusEl.className = 'qr-status scanned';
        statusEl.textContent = t('qrScanned');
      } else if (data.status === 'expired') {
        statusEl.className = 'qr-status expired';
        statusEl.textContent = t('qrExpiredRetry');
        clearInterval(qrPollTimer);
      } else if (data.status === 'error') {
        statusEl.className = 'qr-status expired';
        statusEl.textContent = data.message || t('operationFailed');
        clearInterval(qrPollTimer);
      }
    } catch {}
  }, 2000);
}

function closeQRModal() {
  if (qrPollTimer) { clearInterval(qrPollTimer); qrPollTimer = null; }
  const overlay = $('qrModalOverlay');
  if (overlay) overlay.remove();
}

async function showPasswordLogin(platform) {
  const username = prompt(PLATFORM_NAMES[platform] + ' - ' + t('usernameEmail') + ':');
  if (!username) return;
  const password = prompt(PLATFORM_NAMES[platform] + ' - ' + t('password') + ':');
  if (!password) return;

  try {
    const res = await auth.authFetch('/admin/cloud-login/' + platform + '/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (data.success) {
      toast(PLATFORM_NAMES[platform] + ' ' + t('platformSaved'), 'success');
      loadCloudCredentials();
    } else {
      toast(data.message || t('loginFailed'), 'error');
    }
  } catch (e) {
    toast(t('errorPrefix') + e.message, 'error');
  }
}

async function logoutPlatform(platform) {
  if (!confirm(t('confirmLogout') + (PLATFORM_NAMES[platform]||platform) + '?')) return;
  try {
    const res = await auth.authFetch('/admin/cloud-credentials/' + platform, { method: 'DELETE' });
    if (res.ok) {
      toast(t('loggedOut'), 'success');
      loadCloudCredentials();
    }
  } catch {}
}

async function manualPasteCredential() {
  const platform = $('manualPlatform').value;
  const rawValue = $('manualCredValue').value.trim();
  if (!rawValue) { toast(t('credentialRequired'), 'error'); return; }

  // 智能解析：尝试 JSON，否则按 cookie string 处理
  let credential;
  try {
    credential = JSON.parse(rawValue);
    if (typeof credential !== 'object') throw 0;
  } catch {
    // 账号密码平台
    if (PW_PLATFORMS.includes(platform) && rawValue.includes(':')) {
      const [u, ...rest] = rawValue.split(':');
      credential = { username: u, password: rest.join(':') };
    } else {
      credential = { cookie: rawValue };
    }
  }

  try {
    const res = await auth.authFetch('/admin/cloud-credentials/' + platform, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    if (res.ok) {
      $('manualCredValue').value = '';
      toast(PLATFORM_NAMES[platform] + ' ' + t('platformSaved'), 'success');
      loadCloudCredentials();
    } else {
      const e = await res.json();
      toast(e.error || t('saveFailed'), 'error');
    }
  } catch (e) {
    toast(t('errorPrefix') + e.message, 'error');
  }
}

// --- Risk Report ---
async function loadRiskReport() {
  const container = $('riskReportContainer');
  const summary = $('riskSummary');

  try {
    const res = await auth.authFetch('/admin/credential-risk-report');
    if (!res.ok) { const e = await res.json(); toast(e.error || t('operationFailed'), 'error'); return; }
    const data = await res.json();

    summary.textContent = t('riskLevelSafe') + ': ' + data.summary.safe + ' | ' + t('riskLevelLow') + ': ' + data.summary.low +
      ' | ' + t('riskLevelHigh') + ': ' + data.summary.high + ' | ' + t('riskLevelUnaudited') + ': ' + data.summary.unaudited;

    const tbody = $('riskReportBody');
    tbody.innerHTML = '';

    // 只显示需要凭证的源（非 safe-A 类）
    const relevant = data.assessments.filter(a => a.neededPlatforms.length > 0 || a.riskLevel !== 'safe');
    const allowedSet = new Set(data.policy.allowedHighRiskKeys || []);
    const deniedSet = new Set(data.policy.deniedKeys || []);

    for (const a of relevant) {
      const tr = document.createElement('tr');
      const isAllowed = allowedSet.has(a.siteKey);
      const isDenied = deniedSet.has(a.siteKey);
      const needsAction = a.riskLevel === 'high' || a.riskLevel === 'unaudited';

      tr.innerHTML =
        '<td style="font-size:0.75rem">' + a.siteKey + '</td>' +
        '<td style="font-family:var(--mono);font-size:0.7rem">' + a.api + '</td>' +
        '<td><span class="risk-badge ' + a.riskLevel + '">' + t('riskLevel' + a.riskLevel.charAt(0).toUpperCase() + a.riskLevel.slice(1)) + '</span></td>' +
        '<td style="font-size:0.7rem">' + (a.neededPlatforms||[]).join(', ') + '</td>' +
        '<td style="font-size:0.7rem;color:' + (a.thirdPartyDomains.length ? 'var(--red)' : 'var(--text-dim)') + '">' +
          (a.thirdPartyDomains.join(', ') || '-') + '</td>' +
        '<td>' +
          (needsAction && !isAllowed ? '<button class="btn btn-sm" onclick="allowHighRisk(\\''+a.siteKey+'\\')">' + t('riskAllow') + '</button>' : '') +
          (isAllowed ? '<button class="btn btn-sm btn-danger" onclick="revokeHighRisk(\\''+a.siteKey+'\\')">' + t('riskRevoke') + '</button>' : '') +
          (isDenied ? '<span style="color:var(--red);font-size:0.7rem">' + t('riskDenied') + '</span>' : '') +
        '</td>';
      tbody.appendChild(tr);
    }

    container.style.display = 'block';
  } catch (e) {
    toast(t('loadFailed') + ': ' + e.message, 'error');
  }
}

async function allowHighRisk(siteKey) {
  if (!confirm(t('confirmAllowHighRisk') + siteKey)) return;
  try {
    const res = await auth.authFetch('/admin/credential-policy');
    const policy = await res.json();
    if (!policy.allowedHighRiskKeys) policy.allowedHighRiskKeys = [];
    if (!policy.allowedHighRiskKeys.includes(siteKey)) policy.allowedHighRiskKeys.push(siteKey);
    await auth.authFetch('/admin/credential-policy', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(policy),
    });
    loadRiskReport();
    toast(t('riskAllowed') + ': ' + siteKey, 'success');
  } catch (e) {
    toast(t('errorPrefix') + e.message, 'error');
  }
}

async function revokeHighRisk(siteKey) {
  try {
    const res = await auth.authFetch('/admin/credential-policy');
    const policy = await res.json();
    policy.allowedHighRiskKeys = (policy.allowedHighRiskKeys||[]).filter(k => k !== siteKey);
    await auth.authFetch('/admin/credential-policy', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(policy),
    });
    loadRiskReport();
    toast(t('riskRevoked') + ': ' + siteKey, 'success');
  } catch (e) {
    toast(t('errorPrefix') + e.message, 'error');
  }
}

// ─── 去重配置 ──────────────────────────────────────────────
async function saveDedupConfig() {
  await persistDedupConfig(false);
}

// ─── 分组排序 ──────────────────────────────────────────────
let groupRules = [];
async function loadGroupOrder() {
  try {
    const res = await auth.authFetch('/admin/group-order');
    const cfg = await res.json();
    $('groupOrderEnabled').checked = cfg.enabled;
    $('groupOrderUnmatched').value = cfg.unmatchedPosition || 'after';
    groupRules = cfg.rules || [];
    renderGroupRules();
  } catch {}
}
function renderGroupRules() {
  const container = $('groupOrderRules');
  if (groupRules.length === 0) { container.innerHTML = '<div style="color:var(--text-dim);font-size:0.85rem">' + t('noGroupRules') + '</div>'; return; }
  let html = '';
  groupRules.forEach((rule, i) => {
    html += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;padding:6px 8px;background:var(--surface-2);border-radius:4px">';
    html += '<span style="font-family:var(--mono);font-size:0.8rem;min-width:20px;color:var(--text-dim)">#' + (i+1) + '</span>';
    html += '<input type="text" value="' + esc(rule.name) + '" onchange="updateGroupRule(' + i + ',\\'name\\',this.value)" class="nt-input" style="width:80px" placeholder="' + t('groupNamePh') + '">';
    html += '<input type="text" value="' + esc(rule.keywords.join(',')) + '" onchange="updateGroupRule(' + i + ',\\'keywords\\',this.value)" class="nt-input" style="flex:1" placeholder="' + t('groupKeywordsPh') + '">';
    if (i > 0) html += '<button class="btn btn-sm" onclick="moveGroupRule(' + i + ',-1)">▲</button>';
    if (i < groupRules.length - 1) html += '<button class="btn btn-sm" onclick="moveGroupRule(' + i + ',1)">▼</button>';
    html += '<button class="btn btn-sm" style="color:var(--red)" onclick="removeGroupRule(' + i + ')">✕</button>';
    html += '</div>';
  });
  container.innerHTML = html;
}
function addGroupRule() {
  groupRules.push({ name: '', keywords: [] });
  renderGroupRules();
}
function removeGroupRule(i) { groupRules.splice(i, 1); renderGroupRules(); saveGroupOrder(); }
function moveGroupRule(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= groupRules.length) return;
  [groupRules[i], groupRules[j]] = [groupRules[j], groupRules[i]];
  renderGroupRules(); saveGroupOrder();
}
function updateGroupRule(i, field, value) {
  if (field === 'name') groupRules[i].name = value;
  else if (field === 'keywords') groupRules[i].keywords = value.split(',').map(s => s.trim()).filter(Boolean);
  saveGroupOrder();
}
async function saveGroupOrder() {
  try {
    const cfg = {
      enabled: $('groupOrderEnabled').checked,
      unmatchedPosition: $('groupOrderUnmatched').value,
      rules: groupRules,
    };
    const res = await auth.authFetch('/admin/group-order', {
      method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(cfg)
    });
    if (res.ok) { $('groupOrderStatus').textContent = '✓'; setTimeout(() => $('groupOrderStatus').textContent = '', 2000); }
  } catch {}
}

// ─── 背景设置 ──────────────────────────────────────────────
function onBgTypeChange() {
  const t = $('bgType').value;
  $('bgImageGroup').style.display = t === 'image' ? 'block' : 'none';
  $('bgSolidGroup').style.display = t === 'solid' ? 'block' : 'none';
  $('bgGradientGroup').style.display = t === 'gradient' ? 'block' : 'none';
}
async function loadBgSettings() {
  try {
    const res = await auth.authFetch('/admin/bg-settings');
    if (!res.ok) return;
    const cfg = await res.json();
    $('bgType').value = cfg.type || 'default';
    if (cfg.imageUrl) $('bgImageUrl').value = cfg.imageUrl;
    if (cfg.solidColor) $('bgSolidColor').value = cfg.solidColor;
    if (cfg.gradient) $('bgGradient').value = cfg.gradient;
    onBgTypeChange();
  } catch {}
}
async function saveBgSettings() {
  try {
    const cfg = {
      type: $('bgType').value,
      imageUrl: $('bgImageUrl').value,
      solidColor: $('bgSolidColor').value,
      gradient: $('bgGradient').value,
    };
    const res = await auth.authFetch('/admin/bg-settings', {
      method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(cfg)
    });
    if (res.ok) {
      $('bgStatus').textContent = '✓'; setTimeout(() => $('bgStatus').textContent = '', 2000);
      loadBgFromServer();
loadVersion();
    }
  } catch {}
}

// ─── 聚合日志 ──────────────────────────────────────────────
async function loadAggLogs() {
  try {
    const res = await auth.authFetch('/admin/agg-logs?limit=50');
    const data = await res.json();
    const logs = data.logs || [];
    if (logs.length === 0) {
      $('aggLogsList').innerHTML = '<div style="color:var(--text-dim)">' + t('noAggLogs') + '</div>';
      return;
    }
    let html = '';
    logs.forEach(log => {
      const status = log.success ? '<span style="color:var(--green)">✓</span>' : '<span style="color:var(--red)">✕</span>';
      const time = new Date(log.startTime).toLocaleString();
      const dur = (log.durationMs / 1000).toFixed(1) + 's';
      html += '<div style="padding:8px;margin-bottom:6px;background:var(--surface-2);border-radius:4px;border-left:3px solid ' + (log.success ? 'var(--green)' : 'var(--red)') + '">';
      html += '<div style="display:flex;justify-content:space-between;align-items:center">';
      html += '<span>' + status + ' ' + time + '</span>';
      html += '<span style="font-family:var(--mono);font-size:0.8rem;color:var(--text-dim)">' + dur + '</span>';
      html += '</div>';
      html += '<div style="font-size:0.8rem;color:var(--text-dim);margin-top:4px">';
      html += t('logSources') + ': ' + log.okSources + '/' + log.totalSources;
      html += ' &middot; ' + t('logSites') + ': ' + log.finalSiteCount + ' &middot; ' + t('logParses') + ': ' + log.finalParseCount + ' &middot; ' + t('logLives') + ': ' + log.finalLiveCount;
      html += '</div>';
      if (log.addedSites && log.addedSites.length > 0) {
        html += '<div style="font-size:0.8rem;color:var(--green);margin-top:2px">+ ' + log.addedSites.map(s => s.name || s.key).join(', ') + '</div>';
      }
      if (log.removedSites && log.removedSites.length > 0) {
        html += '<div style="font-size:0.8rem;color:var(--red);margin-top:2px">- ' + log.removedSites.map(s => s.name || s.key).join(', ') + '</div>';
      }
      if (log.failedSources && log.failedSources.length > 0) {
        html += '<div style="font-size:0.75rem;color:var(--amber);margin-top:2px">' + t('logFailed') + ': ' + log.failedSources.map(s => s.name).join(', ') + '</div>';
      }
      if (log.errorMessage) {
        html += '<div style="font-size:0.75rem;color:var(--red);margin-top:2px">' + t('logError') + ': ' + esc(log.errorMessage) + '</div>';
      }
      html += '</div>';
    });
    $('aggLogsList').innerHTML = html;
  } catch {}
}
async function clearAggLogs() {
  if (!confirm(t('confirmClearLogs'))) return;
  await auth.authFetch('/admin/agg-logs', { method: 'DELETE' });
  loadAggLogs();
}

// ─── 直播禁用 ──────────────
async function loadLiveDisabled() {
  try {
    const r = await auth.authFetch('/admin/live-disabled');
    const d = await r.json();
    $('liveDisabledCheck').checked = d.disabled;
  } catch {}
}
async function saveLiveDisabled() {
  const disabled = $('liveDisabledCheck').checked;
  await auth.authFetch('/admin/live-disabled', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({disabled}) });
  $('liveDisabledStatus').textContent = '✓';
  setTimeout(() => $('liveDisabledStatus').textContent = '', 2000);
}

// ─── 直播合并模式 ──────────
async function loadLiveMergeMode() {
  try {
    const r = await auth.authFetch('/admin/live-merge-mode');
    const d = await r.json();
    const mode = d.mode || 'separated';
    $('liveMergeSeparated').classList.toggle('active', mode === 'separated');
    $('liveMergeMerged').classList.toggle('active', mode === 'merged');
  } catch {}
}
async function setLiveMergeMode(mode) {
  $('liveMergeSeparated').classList.toggle('active', mode === 'separated');
  $('liveMergeMerged').classList.toggle('active', mode === 'merged');
  $('liveMergeModeStatus').textContent = '⏳';
  try {
    await auth.authFetch('/admin/live-merge-mode', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({mode}) });
    $('liveMergeModeStatus').textContent = '✓ 已切换并刷新';
    setTimeout(() => $('liveMergeModeStatus').textContent = '', 3000);
  } catch(e) {
    $('liveMergeModeStatus').textContent = '✗ 失败';
  }
}

// ─── 智能 Base URL ──────────
async function loadSmartBaseUrl() {
  try {
    const r = await auth.authFetch('/admin/smart-base-url');
    const d = await r.json();
    $('smartBaseUrlCheck').checked = d.enabled;
  } catch {}
}
async function saveSmartBaseUrl() {
  const enabled = $('smartBaseUrlCheck').checked;
  await auth.authFetch('/admin/smart-base-url', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({enabled}) });
  $('smartBaseUrlStatus').textContent = '✓';
  setTimeout(() => $('smartBaseUrlStatus').textContent = '', 2000);
}

// ─── 验活深度 ────────────────
async function loadProbeDepth() {
  try {
    const r = await auth.authFetch('/admin/site-probe-depth');
    const d = await r.json();
    $('probeDepthSelect').value = d.depth || 'deep';
  } catch {}
}
async function saveProbeDepth() {
  const depth = $('probeDepthSelect').value;
  await auth.authFetch('/admin/site-probe-depth', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({depth}) });
  $('probeDepthStatus').textContent = '✓';
  setTimeout(() => $('probeDepthStatus').textContent = '', 2000);
}

// ─── 自动清理 ────────────────
async function loadAutoClean() {
  try {
    const r = await auth.authFetch('/admin/site-auto-clean');
    const d = await r.json();
    $('autoCleanCheck').checked = d.enabled;
  } catch {}
}
async function saveAutoClean() {
  const enabled = $('autoCleanCheck').checked;
  await auth.authFetch('/admin/site-auto-clean', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({enabled}) });
  $('autoCleanStatus').textContent = '✓';
  setTimeout(() => $('autoCleanStatus').textContent = '', 2000);
}

// ─── Init new settings ───────
loadLiveDisabled();
loadLiveMergeMode();
loadSmartBaseUrl();
loadProbeDepth();
loadAutoClean();

applyTheme(getTheme());
initThemeDropdown();
loadBgFromServer();
loadVersion();
applyLang(translations, getLang());
</script>
</body>
</html>`;
