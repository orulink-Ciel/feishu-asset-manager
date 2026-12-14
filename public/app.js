(() => {
  'use strict';

  const state = {
    stats: null,
    devices: [],
    loans: [],
    users: [],
    groupMessages: [],
    selectedTopics: {
      checkout: { messageId: '', link: '' },
      return: { messageId: '', link: '' },
      consoleCheckout: { messageId: '', link: '' },
      consoleReturn: { messageId: '', link: '' },
      consoleRepair: { messageId: '', link: '' },
      consoleStatus: { messageId: '', link: '' },
    },
    activeFilter: 'all',
    searchQuery: '',
    currentPreset: 'unit',
    inboundTab: 'range',
    inboundPreset: 'unit',
    returnPhotoBase64: null,
    returnPhotoName: null,
    isLoading: false,
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    appTitle: $('appTitle'),
    appVersionBadge: $('appVersionBadge'),
    syncStatus: $('syncStatus'),
    authStatus: $('authStatus'),
    btnSwitchAuth: $('btnSwitchAuth'),
    btnOpenOta: $('btnOpenOta'),
    otaUpdateDot: $('otaUpdateDot'),
    btnOpenBatchInbound: $('btnOpenBatchInbound'),
    btnOpenPrinter: $('btnOpenPrinter'),
    btnOpenGroup: $('btnOpenGroup'),
    btnRefresh: $('btnRefresh'),

    unitTotal: $('unitTotal'),
    unitUsed: $('unitUsed'),
    unitFree: $('unitFree'),
    unitProgress: $('unitProgress'),
    nextUnitText: $('nextUnitText'),
    btnQuickCheckoutUnit: $('btnQuickCheckoutUnit'),

    dockTotal: $('dockTotal'),
    dockUsed: $('dockUsed'),
    dockFree: $('dockFree'),
    dockProgress: $('dockProgress'),
    nextDockText: $('nextDockText'),
    btnQuickCheckoutDock: $('btnQuickCheckoutDock'),

    scannerInput: $('scannerInput'),
    btnScanSubmit: $('btnScanSubmit'),

    countAll: $('countAll'),
    countUnit: $('countUnit'),
    countDock: $('countDock'),
    tabFilterPc: $('tabFilterPc'),
    countPc: $('countPc'),
    tabFilterCamera: $('tabFilterCamera'),
    countCamera: $('countCamera'),
    tabFilterOther: $('tabFilterOther'),
    countOther: $('countOther'),
    countLoaned: $('countLoaned'),
    countIdle: $('countIdle'),
    searchInput: $('searchInput'),
    deviceTableBody: $('deviceTableBody'),

    checkoutModal: $('checkoutModal'),
    checkoutForm: $('checkoutForm'),
    checkoutDeviceId: $('checkoutDeviceId'),
    checkoutDeviceSummary: $('checkoutDeviceSummary'),
    checkoutUser: $('checkoutUser'),
    checkoutPurpose: $('checkoutPurpose'),
    checkoutReturnDate: $('checkoutReturnDate'),
    checkoutPrintLabel: $('checkoutPrintLabel'),
    checkoutPrintExtra: $('checkoutPrintExtra'),
    checkoutWarnText: $('checkoutWarnText'),
    checkoutNotifyGroup: $('checkoutNotifyGroup'),
    checkoutTopicBox: $('checkoutTopicBox'),
    checkoutTopicSelected: $('checkoutTopicSelected'),
    checkoutTopicPanel: $('checkoutTopicPanel'),
    checkoutTopicSearch: $('checkoutTopicSearch'),
    checkoutTopicList: $('checkoutTopicList'),
    btnCheckoutRefreshTopics: $('btnCheckoutRefreshTopics'),
    btnCheckoutSubmit: $('btnCheckoutSubmit'),

    returnModal: $('returnModal'),
    returnForm: $('returnForm'),
    returnDeviceId: $('returnDeviceId'),
    returnDeviceSummary: $('returnDeviceSummary'),
    returnNote: $('returnNote'),
    returnPhoto: $('returnPhoto'),
    returnPhotoPreview: $('returnPhotoPreview'),
    returnPhotoImg: $('returnPhotoImg'),
    btnClearPhoto: $('btnClearPhoto'),
    returnNotifyGroup: $('returnNotifyGroup'),
    returnTopicBox: $('returnTopicBox'),
    returnTopicSelected: $('returnTopicSelected'),
    returnTopicPanel: $('returnTopicPanel'),
    returnTopicSearch: $('returnTopicSearch'),
    returnTopicList: $('returnTopicList'),
    btnReturnRefreshTopics: $('btnReturnRefreshTopics'),
    btnReturnSubmit: $('btnReturnSubmit'),

    deviceDetailModal: $('deviceDetailModal'),
    detailModalTitle: $('detailModalTitle'),
    detailStatusBadge: $('detailStatusBadge'),
    detailDeviceCode: $('detailDeviceCode'),
    detailCategory: $('detailCategory'),
    detailUser: $('detailUser'),
    detailExpectedReturn: $('detailExpectedReturn'),
    detailPurpose: $('detailPurpose'),
    deviceDetailForm: $('deviceDetailForm'),
    detailDeviceId: $('detailDeviceId'),
    detailModel: $('detailModel'),
    detailSn: $('detailSn'),
    detailAccessories: $('detailAccessories'),
    detailNote: $('detailNote'),
    detailNoteLinks: $('detailNoteLinks'),
    btnDetailSave: $('btnDetailSave'),
    detailLoansList: $('detailLoansList'),

    deviceConsoleModal: $('deviceConsoleModal'),
    consoleStatusBadge: $('consoleStatusBadge'),
    consoleDeviceSummary: $('consoleDeviceSummary'),
    consoleCurrentUser: $('consoleCurrentUser'),
    consoleCurrentPurpose: $('consoleCurrentPurpose'),
    consoleCurrentNoteWrap: $('consoleCurrentNoteWrap'),
    consoleCurrentNote: $('consoleCurrentNote'),
    consoleDeviceId: $('consoleDeviceId'),

    consoleCheckoutForm: $('consoleCheckoutForm'),
    consoleCheckoutUser: $('consoleCheckoutUser'),
    consoleCheckoutPurpose: $('consoleCheckoutPurpose'),
    consoleCheckoutReturnDate: $('consoleCheckoutReturnDate'),
    consoleCheckoutPrintLabel: $('consoleCheckoutPrintLabel'),
    consoleCheckoutPrintExtra: $('consoleCheckoutPrintExtra'),
    consoleCheckoutWarnText: $('consoleCheckoutWarnText'),
    consoleCheckoutNotifyGroup: $('consoleCheckoutNotifyGroup'),
    consoleCheckoutTopicBox: $('consoleCheckoutTopicBox'),
    consoleCheckoutTopicSelected: $('consoleCheckoutTopicSelected'),
    consoleCheckoutTopicPanel: $('consoleCheckoutTopicPanel'),
    consoleCheckoutTopicSearch: $('consoleCheckoutTopicSearch'),
    consoleCheckoutTopicList: $('consoleCheckoutTopicList'),
    btnConsoleCheckoutRefreshTopics: $('btnConsoleCheckoutRefreshTopics'),
    btnConsoleCheckoutSubmit: $('btnConsoleCheckoutSubmit'),

    consoleReturnForm: $('consoleReturnForm'),
    consoleReturnNote: $('consoleReturnNote'),
    consoleReturnNotifyGroup: $('consoleReturnNotifyGroup'),
    consoleReturnTopicBox: $('consoleReturnTopicBox'),
    consoleReturnTopicSelected: $('consoleReturnTopicSelected'),
    consoleReturnTopicPanel: $('consoleReturnTopicPanel'),
    consoleReturnTopicSearch: $('consoleReturnTopicSearch'),
    consoleReturnTopicList: $('consoleReturnTopicList'),
    btnConsoleReturnRefreshTopics: $('btnConsoleReturnRefreshTopics'),
    btnConsoleReturnSubmit: $('btnConsoleReturnSubmit'),

    consoleRepairForm: $('consoleRepairForm'),
    consoleRepairNote: $('consoleRepairNote'),
    consoleRepairNotifyGroup: $('consoleRepairNotifyGroup'),
    consoleRepairTopicBox: $('consoleRepairTopicBox'),
    consoleRepairTopicSelected: $('consoleRepairTopicSelected'),
    consoleRepairTopicPanel: $('consoleRepairTopicPanel'),
    consoleRepairTopicSearch: $('consoleRepairTopicSearch'),
    consoleRepairTopicList: $('consoleRepairTopicList'),
    btnConsoleRepairRefreshTopics: $('btnConsoleRepairRefreshTopics'),
    btnConsoleRepairSubmit: $('btnConsoleRepairSubmit'),

    consoleStatusForm: $('consoleStatusForm'),
    consoleTargetStatus: $('consoleTargetStatus'),
    consoleStatusNote: $('consoleStatusNote'),
    consoleStatusNotifyGroup: $('consoleStatusNotifyGroup'),
    consoleStatusTopicBox: $('consoleStatusTopicBox'),
    consoleStatusTopicSelected: $('consoleStatusTopicSelected'),
    consoleStatusTopicPanel: $('consoleStatusTopicPanel'),
    consoleStatusTopicSearch: $('consoleStatusTopicSearch'),
    consoleStatusTopicList: $('consoleStatusTopicList'),
    btnConsoleStatusRefreshTopics: $('btnConsoleStatusRefreshTopics'),
    btnConsoleStatusSubmit: $('btnConsoleStatusSubmit'),

    batchInboundModal: $('batchInboundModal'),
    batchInboundForm: $('batchInboundForm'),
    inboundPanelRange: $('inboundPanelRange'),
    inboundPanelPaste: $('inboundPanelPaste'),
    inboundBatchTagRow: $('inboundBatchTagRow'),
    inboundBatchTag: $('inboundBatchTag'),
    inboundYmRow: $('inboundYmRow'),
    inboundUseYm: $('inboundUseYm'),
    inboundYmLabel: $('inboundYmLabel'),
    inboundSeqHint: $('inboundSeqHint'),
    inboundRangeCategory: $('inboundRangeCategory'),
    inboundRangeModel: $('inboundRangeModel'),
    inboundNamePrefix: $('inboundNamePrefix'),
    inboundCodePrefix: $('inboundCodePrefix'),
    inboundStartNum: $('inboundStartNum'),
    inboundCount: $('inboundCount'),
    inboundPadWidth: $('inboundPadWidth'),
    inboundRangeAccessories: $('inboundRangeAccessories'),
    inboundRangeNote: $('inboundRangeNote'),
    inboundRangePreview: $('inboundRangePreview'),
    inboundPasteCategory: $('inboundPasteCategory'),
    inboundPasteLines: $('inboundPasteLines'),
    inboundPastePreview: $('inboundPastePreview'),
    inboundPrintLabels: $('inboundPrintLabels'),
    inboundNotifyGroup: $('inboundNotifyGroup'),
    btnBatchInboundSubmit: $('btnBatchInboundSubmit'),

    otaModal: $('otaModal'),
    otaCurrentVersion: $('otaCurrentVersion'),
    otaLatestVersion: $('otaLatestVersion'),
    otaStatusText: $('otaStatusText'),
    otaReleaseLink: $('otaReleaseLink'),
    otaReleaseNotes: $('otaReleaseNotes'),
    btnOtaRecheck: $('btnOtaRecheck'),
    btnOtaUpgrade: $('btnOtaUpgrade'),

    printerDrawer: $('printerDrawer'),
    printWarnText: $('printWarnText'),
    printBatchLines: $('printBatchLines'),
    btnFillBatchSample: $('btnFillBatchSample'),
    printPreviewBox: $('printPreviewBox'),
    printPreviewContent: $('printPreviewContent'),
    btnPrintDryRun: $('btnPrintDryRun'),
    btnPrintExecute: $('btnPrintExecute'),

    groupDrawer: $('groupDrawer'),
    btnFetchGroupMessages: $('btnFetchGroupMessages'),
    groupMessagesList: $('groupMessagesList'),

    toastContainer: $('toastContainer'),
  };

  // --- 工具函数 ---
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRichTextWithLinks(text) {
    if (!text) return '—';
    const str = String(text);
    const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s]+)/g;
    let out = '';
    let lastIndex = 0;
    let match;

    while ((match = tokenRe.exec(str)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(str.slice(lastIndex, match.index));
      }
      if (match[1] && match[2]) {
        const label = match[1].trim() || '查看链接';
        const url = match[2].trim();
        out += `<a class="inline-link-pill" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>`;
      } else if (match[3]) {
        const url = match[3].trim();
        out += `<a class="inline-link-pill" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">查看链接 ↗</a>`;
      }
      lastIndex = tokenRe.lastIndex;
    }

    if (lastIndex < str.length) {
      out += escapeHtml(str.slice(lastIndex));
    }
    return out || '—';
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast is-${type}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  function setButtonLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalText = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span>${escapeHtml(loadingText || '处理中…')}`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalText) {
        btn.innerHTML = btn.dataset.originalText;
      }
    }
  }

  async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || data.message || `请求失败 (${res.status})`);
    }
    return data;
  }

  // --- 字段兼容标准化 ---
  function extractUserName(val) {
    if (!val) return '';
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val)) {
      return val.map(extractUserName).filter(Boolean).join('、');
    }
    if (typeof val === 'object') {
      return String(val.name || val.displayName || val.id || '').trim();
    }
    return String(val).trim();
  }

  function normalizeDevice(raw) {
    const code = String(raw.code || raw.assetCode || raw['资产编号'] || '').trim();
    const assetCode = String(raw.assetCode || raw.code || raw['资产编号'] || '').trim();
    const name = String(raw.name || raw.deviceName || raw['设备名称'] || code || '未命名设备').trim();
    const category = String(raw.category || raw['分类'] || '').trim();
    const status = String(raw.status || raw['状态'] || '在库').trim();
    const user = extractUserName(raw.user ?? raw.currentUser ?? raw['当前使用人']);
    const model = String(raw.model || raw['型号'] || raw['型号 / SN / 版本'] || '').trim();
    const sn = String(raw.sn || raw['SN'] || '').trim();
    const purpose = String(raw.purpose || raw['用途'] || '').trim();
    const accessories = String(raw.accessories || raw['关键配件'] || '').trim();
    const expectedReturnDate = String(raw.expectedReturnDate || raw['预计归还日期'] || '').trim();
    const note = String(raw.note || raw['备注'] || '').trim();
    const recordId = raw.recordId || raw.id || raw.record_id || '';

    return {
      recordId,
      code,
      assetCode,
      name,
      category,
      status,
      user,
      model,
      sn,
      purpose,
      accessories,
      expectedReturnDate,
      note,
      raw,
    };
  }

  function normalizeUser(raw) {
    const id = raw.userId || raw.id || raw.open_id || raw.openId || '';
    const name = raw.name || raw.displayName || raw.en_name || id;
    return { id, name };
  }

  function isUnitDevice(dev) {
    const c = dev.category;
    const code = dev.code.toUpperCase();
    return c.includes('主机') || c.includes('机子') || code.startsWith('T1-UNIT') || code.startsWith('T0-UNIT');
  }

  function isDockDevice(dev) {
    const c = dev.category;
    const code = dev.code.toUpperCase();
    return c.includes('底座') || code.startsWith('T1-DOCK');
  }

  function isLoanedStatus(status) {
    return status === '借出' || status === '使用中' || status === '已借出' || status === '借用中';
  }

  function isIdleStatus(status) {
    return status === '在库' || status === '空闲' || status === '空闲未分配' || status === '';
  }

  function getStatusBadgeClass(status) {
    if (isIdleStatus(status)) return 'status-idle';
    if (isLoanedStatus(status)) return 'status-loaned';
    if (status.includes('维修') || status.includes('异常') || status.includes('故障')) return 'status-warn';
    return 'status-muted';
  }

  function formatSuggestionLabel(val, type) {
    if (!val && val !== 0) return '暂无空闲编号';
    const str = String(val).trim();
    if (/^\d+$/.test(str)) {
      const padded = str.padStart(2, '0');
      return type === 'unit' ? `T1机子-${padded}号` : `T1底座-${padded}号`;
    }
    return str;
  }

  function deriveTitleFromCode(code) {
    const upper = code.trim().toUpperCase();
    let m = upper.match(/^T1-UNIT-(\d+)$/);
    if (m) return `T1机子-${m[1].padStart(2, '0')}号`;
    m = upper.match(/^T1-DOCK-(\d+)$/);
    if (m) return `T1底座-${m[1].padStart(2, '0')}号`;
    return code.trim();
  }

  function formatAssetLabelItem(device) {
    const rawCode = String(device.code || device.assetCode || '').trim();
    const rawName = String(device.name || '').trim();
    const upperCode = rawCode.toUpperCase();

    let m = upperCode.match(/^(?:TMP-)?T1-UNIT-(\d+)$/);
    if (!m) m = rawName.match(/^T1(?:机子|主机)-?(\d+)号?$/);
    if (m) {
      const num = m[1].padStart(2, '0');
      return {
        title: `T1机子-${num}号`,
        code: `T1-UNIT-${num}`,
        badgeText: '固定资产',
      };
    }

    m = upperCode.match(/^(?:TMP-)?T1-DOCK-(\d+)$/);
    if (!m) m = rawName.match(/^T1底座-?(\d+)号?$/);
    if (m) {
      const num = m[1].padStart(2, '0');
      return {
        title: `T1底座-${num}号`,
        code: `T1-DOCK-${num}`,
        badgeText: '固定资产',
      };
    }

    const code = rawCode || rawName;
    const title = rawName || deriveTitleFromCode(code);
    return {
      title,
      code,
      badgeText: '固定资产',
    };
  }

  // --- 数据加载与渲染 ---
  async function loadOverview(silent = false) {
    state.isLoading = true;
    els.syncStatus.textContent = '正在同步台账…';
    els.syncStatus.className = 'sync-pill';

    try {
      const data = await apiRequest('/api/overview');
      if (data.appTitle) {
        document.title = data.appTitle;
        if (els.appTitle) els.appTitle.textContent = data.appTitle;
      }
      if (data.version && els.appVersionBadge) {
        els.appVersionBadge.textContent = `v${String(data.version).replace(/^v/i, '')}`;
      }
      state.stats = data.stats || {};
      state.devices = Array.isArray(data.devices) ? data.devices.map(normalizeDevice) : [];
      state.loans = Array.isArray(data.loans) ? data.loans : [];
      state.users = Array.isArray(data.users) ? data.users.map(normalizeUser) : [];

      renderDashboard();
      renderUserSelect();
      renderDeviceTable();

      els.syncStatus.textContent = `台账已同步 · ${state.devices.length} 台设备`;
      els.syncStatus.className = 'sync-pill is-ok';

      if (data.auth && data.auth.userName && data.auth.tokenStatus !== 'invalid') {
        els.authStatus.textContent = `飞书登录：${data.auth.userName}`;
        els.authStatus.className = 'sync-pill is-ok';
      } else {
        els.authStatus.textContent = '飞书未登录';
        els.authStatus.className = 'sync-pill is-error';
      }
      els.authStatus.hidden = false;

      if (!silent) {
        showToast('台账数据已更新', 'success');
      }
    } catch (err) {
      els.syncStatus.textContent = '同步失败';
      els.syncStatus.className = 'sync-pill is-error';
      showToast(`读取台账失败：${err.message}`, 'error');
      if (state.devices.length === 0) {
        els.deviceTableBody.innerHTML = `
          <tr>
            <td colspan="7" class="table-empty">
              加载失败：${escapeHtml(err.message)}，请点击右上角「刷新台账」重试。
            </td>
          </tr>
        `;
      }
    } finally {
      state.isLoading = false;
    }
  }

  function renderDashboard() {
    const s = state.stats || {};
    const unitTotal = Number(s.unitTotal ?? 40);
    const unitUsed = Number(s.unitUsed ?? 0);
    const unitFree = Number(s.unitFree ?? Math.max(0, unitTotal - unitUsed));

    const dockTotal = Number(s.dockTotal ?? 40);
    const dockUsed = Number(s.dockUsed ?? 0);
    const dockFree = Number(s.dockFree ?? Math.max(0, dockTotal - dockUsed));

    els.unitTotal.textContent = unitTotal;
    els.unitUsed.textContent = unitUsed;
    els.unitFree.textContent = unitFree;
    els.unitProgress.style.width = `${unitTotal > 0 ? Math.min(100, Math.round((unitUsed / unitTotal) * 100)) : 0}%`;

    els.dockTotal.textContent = dockTotal;
    els.dockUsed.textContent = dockUsed;
    els.dockFree.textContent = dockFree;
    els.dockProgress.style.width = `${dockTotal > 0 ? Math.min(100, Math.round((dockUsed / dockTotal) * 100)) : 0}%`;

    const nextUnitLabel = formatSuggestionLabel(s.nextUnitNum, 'unit');
    const nextDockLabel = formatSuggestionLabel(s.nextDockNum, 'dock');
    els.nextUnitText.textContent = nextUnitLabel;
    els.nextDockText.textContent = nextDockLabel;

    const idleUnit = findSuggestedDevice('unit', s.nextUnitNum);
    const idleDock = findSuggestedDevice('dock', s.nextDockNum);

    els.btnQuickCheckoutUnit.disabled = !idleUnit;
    els.btnQuickCheckoutUnit.dataset.recordId = idleUnit ? idleUnit.recordId : '';

    els.btnQuickCheckoutDock.disabled = !idleDock;
    els.btnQuickCheckoutDock.dataset.recordId = idleDock ? idleDock.recordId : '';
  }

  function findSuggestedDevice(type, nextNum) {
    const candidates = state.devices.filter((d) =>
      (type === 'unit' ? isUnitDevice(d) : isDockDevice(d)) && isIdleStatus(d.status)
    );
    if (candidates.length === 0) return null;
    if (nextNum) {
      const targetStr = String(nextNum).trim();
      const matched = candidates.find(
        (d) =>
          d.name.includes(targetStr) ||
          d.code.toUpperCase().includes(targetStr.toUpperCase())
      );
      if (matched) return matched;
    }
    return candidates[0];
  }

  function renderUserSelect() {
    const options = ['<option value="">请选择借用人…</option>'];
    state.users.forEach((u) => {
      options.push(
        `<option value="${escapeHtml(u.id)}" data-name="${escapeHtml(u.name)}">${escapeHtml(u.name)}</option>`
      );
    });
    const html = options.join('');
    [els.checkoutUser, els.consoleCheckoutUser].forEach((sel) => {
      if (!sel) return;
      const current = sel.value;
      sel.innerHTML = html;
      if (current) sel.value = current;
    });
  }

  function isPcDevice(dev) {
    return dev.category === '电脑' || dev.category.includes('电脑');
  }

  function isCameraDevice(dev) {
    return dev.category === '拍摄设备' || dev.category.includes('拍摄');
  }

  function isOtherDevice(dev) {
    return (
      !isUnitDevice(dev) &&
      !isDockDevice(dev) &&
      !isPcDevice(dev) &&
      !isCameraDevice(dev)
    );
  }

  function renderDeviceTable() {
    const all = state.devices;
    const units = all.filter(isUnitDevice);
    const docks = all.filter(isDockDevice);
    const pcs = all.filter(isPcDevice);
    const cameras = all.filter(isCameraDevice);
    const others = all.filter(isOtherDevice);
    const loaned = all.filter((d) => isLoanedStatus(d.status));
    const idle = all.filter((d) => isIdleStatus(d.status));

    els.countAll.textContent = all.length;
    els.countUnit.textContent = units.length;
    els.countDock.textContent = docks.length;
    els.countPc.textContent = pcs.length;
    els.tabFilterPc.hidden = pcs.length === 0;
    els.countCamera.textContent = cameras.length;
    els.tabFilterCamera.hidden = cameras.length === 0;
    els.countOther.textContent = others.length;
    els.tabFilterOther.hidden = others.length === 0;
    els.countLoaned.textContent = loaned.length;
    els.countIdle.textContent = idle.length;

    if (
      (state.activeFilter === 'pc' && pcs.length === 0) ||
      (state.activeFilter === 'camera' && cameras.length === 0) ||
      (state.activeFilter === 'other' && others.length === 0)
    ) {
      state.activeFilter = 'all';
      document.querySelectorAll('.filter-tab').forEach((t) => {
        t.classList.toggle('is-active', t.dataset.filter === 'all');
      });
    }

    let filtered = all;
    if (state.activeFilter === 'unit') filtered = units;
    else if (state.activeFilter === 'dock') filtered = docks;
    else if (state.activeFilter === 'pc') filtered = pcs;
    else if (state.activeFilter === 'camera') filtered = cameras;
    else if (state.activeFilter === 'other') filtered = others;
    else if (state.activeFilter === 'loaned') filtered = loaned;
    else if (state.activeFilter === 'idle') filtered = idle;

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((d) =>
        [d.name, d.code, d.assetCode, d.user, d.purpose, d.model, d.sn, d.note, d.accessories, d.category]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    if (filtered.length === 0) {
      els.deviceTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="table-empty">没有找到符合条件的设备记录</td>
        </tr>
      `;
      return;
    }

    els.deviceTableBody.innerHTML = filtered
      .map((d) => {
        const idleFlag = isIdleStatus(d.status);
        const canReturnFlag = isLoanedStatus(d.status) || d.status === '维修中';
        const badgeCls = getStatusBadgeClass(d.status);
        const purposeHtml = d.purpose ? formatRichTextWithLinks(d.purpose) : '—';

        const primaryActionBtn = idleFlag
          ? `<button
              type="button"
              class="btn btn-ghost btn-sm"
              data-action="checkout"
              data-id="${escapeHtml(d.recordId)}"
            >借出</button>`
          : canReturnFlag
          ? `<button
              type="button"
              class="btn btn-secondary btn-sm"
              data-action="return"
              data-id="${escapeHtml(d.recordId)}"
            >归还</button>`
          : '';

        return `
          <tr data-record-id="${escapeHtml(d.recordId)}">
            <td class="col-device">
              <button type="button" class="device-name-btn" data-action="detail" data-id="${escapeHtml(d.recordId)}">
                <span>${escapeHtml(d.name)}</span>
                <span class="device-detail-hint">详情</span>
              </button>
              <div><span class="device-code">${escapeHtml(d.code || '无编号')}</span></div>
            </td>
            <td class="col-category">${escapeHtml(d.category || '—')}</td>
            <td class="col-status"><span class="status-badge ${badgeCls}">${escapeHtml(d.status || '在库')}</span></td>
            <td class="col-user">${escapeHtml(d.user || '—')}</td>
            <td class="col-purpose">${purposeHtml}</td>
            <td class="col-return-date">${escapeHtml(d.expectedReturnDate || '—')}</td>
            <td class="col-actions">
              <div class="row-actions">
                ${primaryActionBtn}
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="console"
                  data-id="${escapeHtml(d.recordId)}"
                >管理</button>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-action="print"
                  data-id="${escapeHtml(d.recordId)}"
                >打标签</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // --- 扫码枪识别（物理按键直输，防中文输入法吃数字） ---
  function mapPhysicalScanChar(e) {
    const code = e.code || '';
    let m = code.match(/^Key([A-Z])$/);
    if (m) return m[1];
    m = code.match(/^(?:Digit|Numpad)([0-9])$/);
    if (m) return m[1];
    if (code === 'Minus' || code === 'NumpadSubtract') {
      return e.shiftKey ? '_' : '-';
    }
    return null;
  }

  function handleScannerKeydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(e.key)) {
      return;
    }

    const input = els.scannerInput;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter') {
      e.preventDefault();
      handleScanInput(input.value);
      return;
    }

    if (e.code === 'Delete' || e.key === 'Delete') {
      e.preventDefault();
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      if (start !== end) {
        input.value = input.value.slice(0, start) + input.value.slice(end);
        input.setSelectionRange(start, start);
      } else if (start < input.value.length) {
        input.value = input.value.slice(0, start) + input.value.slice(start + 1);
        input.setSelectionRange(start, start);
      }
      return;
    }

    if (e.code === 'Backspace' || e.key === 'Backspace') {
      e.preventDefault();
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      if (start !== end) {
        input.value = input.value.slice(0, start) + input.value.slice(end);
        input.setSelectionRange(start, start);
      } else if (start > 0) {
        input.value = input.value.slice(0, start - 1) + input.value.slice(start);
        input.setSelectionRange(start - 1, start - 1);
      }
      return;
    }

    const ch = mapPhysicalScanChar(e);
    if (ch !== null) {
      e.preventDefault();
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + ch + input.value.slice(end);
      const nextPos = start + ch.length;
      input.setSelectionRange(nextPos, nextPos);
    }
  }

  function handleScannerPaste(e) {
    e.preventDefault();
    const pasted = (e.clipboardData ? e.clipboardData.getData('text') : '').trim();
    if (!pasted) return;
    const input = els.scannerInput;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, start) + pasted + input.value.slice(end);
    const nextPos = start + pasted.length;
    input.setSelectionRange(nextPos, nextPos);
  }

  async function handleSwitchAuth() {
    if (!window.confirm('确认退出当前飞书账号并打开扫码登录窗口吗？')) {
      return;
    }
    setButtonLoading(els.btnSwitchAuth, true, '正在打开…');
    try {
      await apiRequest('/api/auth/switch', { method: 'POST', body: JSON.stringify({}) });
      els.authStatus.textContent = '飞书登录：等待扫码…';
      els.authStatus.className = 'sync-pill';
      showToast('已打开飞书扫码登录窗口，完成扫码后请点击「刷新台账」更新登录状态', 'info');
    } catch (err) {
      showToast(`切换账号失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnSwitchAuth, false);
    }
  }

  function handleScanInput(rawValue) {
    const code = String(rawValue || '').trim();
    if (!code) {
      showToast('请输入或扫描资产编号', 'error');
      return;
    }

    const upper = code.toUpperCase();
    const matched = state.devices.find(
      (d) =>
        d.code.toUpperCase() === upper ||
        d.assetCode.toUpperCase() === upper ||
        d.name.toUpperCase() === upper ||
        (d.sn && d.sn.toUpperCase() === upper)
    );

    els.scannerInput.value = '';

    if (!matched) {
      showToast(`未找到编号「${code}」对应的设备`, 'error');
      return;
    }

    openDeviceConsoleModal(matched);
    showToast(`已识别设备：${matched.name}（${matched.status || '在库'}）`, 'info');
  }

  // --- 卡片式群话题选择器 ---
  function formatShortTime(timeStr) {
    const str = String(timeStr || '').trim();
    const m = str.match(/(\d{2}-\d{2}\s+\d{2}:\d{2}|\d{2}:\d{2})/);
    return m ? m[1] : str.slice(0, 16);
  }

  function cleanTopicText(raw) {
    if (!raw) return '';
    return String(raw)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[Image:\s*[^\]]*\]/gi, ' ')
      .replace(/\[Invalid\s+(?:text|image)\s+JSON\]/gi, ' ')
      .replace(/\bimg_v3_[a-zA-Z0-9_-]+\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractTopicSummary(msg) {
    const mainClean = cleanTopicText(msg.text || msg.content || '');
    const replies = Array.isArray(msg.replies) ? msg.replies : [];
    const replyTexts = replies.map((r) => cleanTopicText(r.text || '')).filter(Boolean);

    if (!mainClean && replyTexts.length === 0) {
      return null;
    }

    const preferredReply =
      replyTexts.find((t) => /(?:申请人|申请设备|借用|用途)/.test(t)) || replyTexts[0] || '';
    const primaryText = mainClean || preferredReply;
    const combinedText = [mainClean, ...replyTexts].filter(Boolean).join('\n');

    const sender = String(msg.sender || msg.senderName || '群成员').trim();
    const applicantMatch = combinedText.match(/(?:申请人|借用人|姓名)[：:\s]+([^\s，,；;]+)/);
    const applicant = applicantMatch ? applicantMatch[1].trim() : sender;

    const deviceFieldMatch = combinedText.match(/(?:申请设备|借用设备|设备名称|设备)[：:\s]+([^\n\r，,；;]+)/);
    const deviceCodeMatch = combinedText.match(/(T1(?:机子|主机|底座)-\d+号?|T1-(?:UNIT|DOCK)-\d+)/i);
    const device = deviceFieldMatch
      ? deviceFieldMatch[1].trim()
      : deviceCodeMatch
      ? deviceCodeMatch[1].trim()
      : primaryText.length > 22
      ? `${primaryText.slice(0, 22)}…`
      : primaryText;

    const purposeMatch = combinedText.match(/(?:用途|借用用途|原因|事由)[：:\s]+([^\n\r]+)/);
    let purpose = purposeMatch ? purposeMatch[1].trim() : primaryText;
    if (purpose.length > 48) {
      purpose = `${purpose.slice(0, 48)}…`;
    }

    return {
      messageId: msg.messageId,
      messageAppLink: msg.messageAppLink || '',
      sender,
      applicant,
      device,
      purpose,
      time: formatShortTime(msg.time || msg.createTime),
      replyCount: replies.length,
      haystack: `${sender} ${applicant} ${device} ${purpose} ${combinedText}`.toLowerCase(),
    };
  }

  function getTopicPickerElements(mode) {
    const map = {
      checkout: {
        selectedBtn: els.checkoutTopicSelected,
        panel: els.checkoutTopicPanel,
        searchInput: els.checkoutTopicSearch,
        listEl: els.checkoutTopicList,
        refreshBtn: els.btnCheckoutRefreshTopics,
      },
      return: {
        selectedBtn: els.returnTopicSelected,
        panel: els.returnTopicPanel,
        searchInput: els.returnTopicSearch,
        listEl: els.returnTopicList,
        refreshBtn: els.btnReturnRefreshTopics,
      },
      consoleCheckout: {
        selectedBtn: els.consoleCheckoutTopicSelected,
        panel: els.consoleCheckoutTopicPanel,
        searchInput: els.consoleCheckoutTopicSearch,
        listEl: els.consoleCheckoutTopicList,
        refreshBtn: els.btnConsoleCheckoutRefreshTopics,
      },
      consoleReturn: {
        selectedBtn: els.consoleReturnTopicSelected,
        panel: els.consoleReturnTopicPanel,
        searchInput: els.consoleReturnTopicSearch,
        listEl: els.consoleReturnTopicList,
        refreshBtn: els.btnConsoleReturnRefreshTopics,
      },
      consoleRepair: {
        selectedBtn: els.consoleRepairTopicSelected,
        panel: els.consoleRepairTopicPanel,
        searchInput: els.consoleRepairTopicSearch,
        listEl: els.consoleRepairTopicList,
        refreshBtn: els.btnConsoleRepairRefreshTopics,
      },
      consoleStatus: {
        selectedBtn: els.consoleStatusTopicSelected,
        panel: els.consoleStatusTopicPanel,
        searchInput: els.consoleStatusTopicSearch,
        listEl: els.consoleStatusTopicList,
        refreshBtn: els.btnConsoleStatusRefreshTopics,
      },
    };
    return map[mode];
  }

  function getContextKeywords(mode) {
    if (mode === 'checkout') {
      const opt = els.checkoutUser.selectedOptions[0];
      const userName = opt && els.checkoutUser.value ? opt.dataset.name || opt.textContent : '';
      return [userName, els.checkoutModal.dataset.deviceName, els.checkoutModal.dataset.deviceCode];
    }
    if (mode === 'consoleCheckout') {
      const opt = els.consoleCheckoutUser.selectedOptions[0];
      const userName = opt && els.consoleCheckoutUser.value ? opt.dataset.name || opt.textContent : '';
      return [userName, els.deviceConsoleModal.dataset.deviceName, els.deviceConsoleModal.dataset.deviceCode];
    }
    if (mode.startsWith('console')) {
      return [
        els.deviceConsoleModal.dataset.borrower,
        els.deviceConsoleModal.dataset.deviceName,
        els.deviceConsoleModal.dataset.deviceCode,
      ];
    }
    return [
      els.returnModal.dataset.borrower,
      els.returnModal.dataset.deviceName,
      els.returnModal.dataset.deviceCode,
    ];
  }

  function updateTopicSummaryBar(mode, parsedItems) {
    const { selectedBtn, panel } = getTopicPickerElements(mode);
    const sel = state.selectedTopics[mode];
    const mainSpan = selectedBtn.querySelector('.topic-selected-main');
    const toggleSpan = selectedBtn.querySelector('.topic-selected-toggle');

    if (!sel.messageId) {
      mainSpan.textContent = '➕ 新开话题（发送一条新消息）';
    } else {
      const found = parsedItems.find((item) => item.messageId === sel.messageId);
      mainSpan.textContent = found
        ? `已选：${found.device} · ${found.applicant}${found.time ? ` (${found.time})` : ''}`
        : `已选话题 (${sel.messageId})`;
    }
    toggleSpan.textContent = panel.hidden ? '展开 ▾' : '收起 ▴';
    selectedBtn.setAttribute('aria-expanded', String(!panel.hidden));
  }

  function renderTopicPicker(mode) {
    const { searchInput, listEl } = getTopicPickerElements(mode);
    const sel = state.selectedTopics[mode];
    const keywords = getContextKeywords(mode)
      .map((k) => String(k || '').trim().toLowerCase())
      .filter((k) => k.length >= 2);
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

    const parsedAll = state.groupMessages
      .filter((m) => m && m.messageId && m.msgType !== 'system')
      .map(extractTopicSummary)
      .filter(Boolean);

    updateTopicSummaryBar(mode, parsedAll);

    const scored = parsedAll
      .filter((item) => !query || item.haystack.includes(query))
      .map((item, idx) => ({
        item,
        matched: keywords.some((kw) => item.haystack.includes(kw)),
        idx,
      }));

    scored.sort((a, b) => {
      if (a.matched !== b.matched) return a.matched ? -1 : 1;
      return a.idx - b.idx;
    });

    const newCardHtml = `
      <button type="button" class="topic-card ${!sel.messageId ? 'is-selected' : ''}" data-topic-id="" data-topic-link="">
        <div class="topic-card-row1">
          <div class="topic-card-left">
            <strong class="topic-device">➕ 新开话题（发送一条新消息）</strong>
          </div>
          <div class="topic-card-right">
            ${!sel.messageId ? '<span class="topic-check">✓</span>' : ''}
          </div>
        </div>
        <div class="topic-card-row2">
          <span class="topic-purpose">在飞书群内直接发起一条新的借还通知话题</span>
        </div>
      </button>
    `;

    const topicCardsHtml = scored
      .map(({ item, matched }) => {
        const isSelected = sel.messageId === item.messageId;
        return `
          <button
            type="button"
            class="topic-card ${isSelected ? 'is-selected' : ''}"
            data-topic-id="${escapeHtml(item.messageId)}"
            data-topic-link="${escapeHtml(item.messageAppLink)}"
          >
            <div class="topic-card-row1">
              <div class="topic-card-left">
                <strong class="topic-device">${escapeHtml(item.device)}</strong>
                <span class="topic-person-pill">${escapeHtml(item.applicant)}</span>
                ${matched ? '<span class="topic-recommend-badge">★ 推荐关联</span>' : ''}
              </div>
              <div class="topic-card-right">
                ${item.time ? `<span class="topic-time">${escapeHtml(item.time)}</span>` : ''}
                ${isSelected ? '<span class="topic-check">✓</span>' : ''}
              </div>
            </div>
            <div class="topic-card-row2">
              <span class="topic-purpose">用途：${escapeHtml(item.purpose)}</span>
              ${item.replyCount > 0 ? `<span class="topic-replies-count">${item.replyCount} 条回复</span>` : ''}
            </div>
          </button>
        `;
      })
      .join('');

    listEl.innerHTML = newCardHtml + topicCardsHtml;
  }

  async function loadGroupTopics(mode, force = false) {
    const { refreshBtn } = getTopicPickerElements(mode);
    if (force && refreshBtn) setButtonLoading(refreshBtn, true, '刷新中…');
    try {
      if (force || state.groupMessages.length === 0) {
        const data = await apiRequest('/api/group/messages');
        state.groupMessages = Array.isArray(data.messages || data.items) ? (data.messages || data.items) : [];
      }
      renderTopicPicker(mode);
      if (force) showToast('群话题列表已刷新', 'success');
    } catch (err) {
      if (force) showToast(`读取群话题失败：${err.message}`, 'error');
    } finally {
      if (force && refreshBtn) setButtonLoading(refreshBtn, false);
    }
  }

  function setupTopicPicker(mode) {
    const { selectedBtn, panel, searchInput, listEl, refreshBtn } = getTopicPickerElements(mode);

    selectedBtn.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      renderTopicPicker(mode);
    });

    searchInput.addEventListener('input', () => renderTopicPicker(mode));

    listEl.addEventListener('click', (e) => {
      const card = e.target.closest('.topic-card');
      if (!card) return;
      state.selectedTopics[mode] = {
        messageId: card.dataset.topicId || '',
        link: card.dataset.topicLink || '',
      };
      renderTopicPicker(mode);
    });

    refreshBtn.addEventListener('click', () => loadGroupTopics(mode, true));
  }

  // --- 借出弹窗 ---
  function openCheckoutModal(device) {
    els.checkoutDeviceId.value = device.recordId;
    els.checkoutDeviceSummary.textContent = `${device.name}${device.code ? `（${device.code}）` : ''}`;
    els.checkoutModal.dataset.deviceName = device.name;
    els.checkoutModal.dataset.deviceCode = device.code || '';
    els.checkoutPurpose.value = '';
    els.checkoutReturnDate.value = '';
    els.checkoutPrintLabel.checked = false;
    els.checkoutPrintExtra.hidden = true;
    els.checkoutWarnText.value = '';
    els.checkoutNotifyGroup.checked = true;
    els.checkoutTopicBox.hidden = false;
    els.checkoutTopicPanel.hidden = false;
    els.checkoutTopicSearch.value = '';
    state.selectedTopics.checkout = { messageId: '', link: '' };
    renderTopicPicker('checkout');
    els.checkoutModal.hidden = false;
    els.checkoutUser.focus();
    loadGroupTopics('checkout', false);
  }

  async function submitCheckout(e) {
    e.preventDefault();
    const deviceRecordId = els.checkoutDeviceId.value;
    const userId = els.checkoutUser.value;
    const selectedOpt = els.checkoutUser.selectedOptions[0];
    const userName = selectedOpt ? (selectedOpt.dataset.name || selectedOpt.textContent) : '';
    const purpose = els.checkoutPurpose.value.trim();

    if (!userId) {
      showToast('请选择借用人', 'error');
      return;
    }
    if (!purpose) {
      showToast('请填写借用用途', 'error');
      return;
    }

    const selTopic = state.selectedTopics.checkout;
    const replyMessageId = els.checkoutNotifyGroup.checked ? selTopic.messageId || undefined : undefined;
    const replyTopicLink = replyMessageId ? selTopic.link || undefined : undefined;

    const payload = {
      deviceRecordId,
      userId,
      userName,
      purpose,
      expectedReturnDate: els.checkoutReturnDate.value || undefined,
      printLabel: els.checkoutPrintLabel.checked,
      badgeText: '固定资产',
      warnText: els.checkoutPrintLabel.checked ? els.checkoutWarnText.value.trim() || undefined : undefined,
      notifyGroup: els.checkoutNotifyGroup.checked,
      replyMessageId,
      replyTopicLink,
    };

    setButtonLoading(els.btnCheckoutSubmit, true, '提交中…');
    try {
      await apiRequest('/api/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      els.checkoutModal.hidden = true;
      showToast('借出登记成功', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`借出失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnCheckoutSubmit, false);
    }
  }

  // --- 归还弹窗 ---
  function openReturnModal(device) {
    els.returnDeviceId.value = device.recordId;
    const borrower = device.user ? ` · 当前借用人：${device.user}` : '';
    els.returnDeviceSummary.textContent = `${device.name}${device.code ? `（${device.code}）` : ''}${borrower}`;
    els.returnModal.dataset.borrower = device.user || '';
    els.returnModal.dataset.deviceName = device.name;
    els.returnModal.dataset.deviceCode = device.code || '';

    const firstRadio = els.returnForm.querySelector('input[name="partsCheck"][value="齐全"]');
    if (firstRadio) firstRadio.checked = true;
    els.returnNote.value = '';
    clearReturnPhoto();
    els.returnNotifyGroup.checked = true;
    els.returnTopicBox.hidden = false;
    els.returnTopicPanel.hidden = false;
    els.returnTopicSearch.value = '';
    state.selectedTopics.return = { messageId: '', link: '' };
    renderTopicPicker('return');
    els.returnModal.hidden = false;
    loadGroupTopics('return', false);
  }

  function clearReturnPhoto() {
    state.returnPhotoBase64 = null;
    state.returnPhotoName = null;
    els.returnPhoto.value = '';
    els.returnPhotoPreview.hidden = true;
    els.returnPhotoImg.removeAttribute('src');
  }

  function handlePhotoSelect(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      clearReturnPhoto();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      state.returnPhotoBase64 = base64;
      state.returnPhotoName = file.name;
      els.returnPhotoImg.src = result;
      els.returnPhotoPreview.hidden = false;
    };
    reader.readAsDataURL(file);
  }

  async function submitReturn(e) {
    e.preventDefault();
    const deviceRecordId = els.returnDeviceId.value;
    const checkedRadio = els.returnForm.querySelector('input[name="partsCheck"]:checked');
    const partsCheck = checkedRadio ? checkedRadio.value : '齐全';
    const note = els.returnNote.value.trim();

    const selTopic = state.selectedTopics.return;
    const replyMessageId = els.returnNotifyGroup.checked ? selTopic.messageId || undefined : undefined;
    const replyTopicLink = replyMessageId ? selTopic.link || undefined : undefined;

    const payload = {
      deviceRecordId,
      partsCheck,
      note: note || undefined,
      photoBase64: state.returnPhotoBase64 || undefined,
      photoName: state.returnPhotoName || undefined,
      notifyGroup: els.returnNotifyGroup.checked,
      replyMessageId,
      replyTopicLink,
    };

    setButtonLoading(els.btnReturnSubmit, true, '提交中…');
    try {
      await apiRequest('/api/return', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      els.returnModal.hidden = true;
      showToast('归还登记成功', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`归还失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnReturnSubmit, false);
    }
  }

  // --- 设备详情弹窗 ---
  function renderDetailNoteLinks(noteText) {
    const str = String(noteText || '').trim();
    if (!str || (!str.includes('http://') && !str.includes('https://'))) {
      els.detailNoteLinks.hidden = true;
      els.detailNoteLinks.innerHTML = '';
      return;
    }
    els.detailNoteLinks.hidden = false;
    els.detailNoteLinks.innerHTML = `备注链接：${formatRichTextWithLinks(str)}`;
  }

  function openDeviceDetailModal(device) {
    els.detailDeviceId.value = device.recordId;
    els.detailModalTitle.textContent = device.name;
    els.detailStatusBadge.textContent = device.status || '在库';
    els.detailStatusBadge.className = `status-badge ${getStatusBadgeClass(device.status)}`;
    els.detailDeviceCode.textContent = device.assetCode || device.code || '无资产编号';

    els.detailCategory.textContent = device.category || '—';
    els.detailUser.textContent = device.user || '—';
    els.detailExpectedReturn.textContent = device.expectedReturnDate || '—';
    els.detailPurpose.innerHTML = device.purpose ? formatRichTextWithLinks(device.purpose) : '—';

    els.detailModel.value = device.model || '';
    els.detailSn.value = device.sn || '';
    els.detailAccessories.value = device.accessories || '';
    els.detailNote.value = device.note || '';
    renderDetailNoteLinks(device.note);

    const relatedLoans = state.loans.filter(
      (loan) => Array.isArray(loan.deviceIds) && loan.deviceIds.includes(device.recordId)
    );
    if (relatedLoans.length === 0) {
      els.detailLoansList.innerHTML = '<div class="empty-state">暂无历史借还记录</div>';
    } else {
      els.detailLoansList.innerHTML = relatedLoans
        .map((loan) => {
          const borrowerName = extractUserName(loan.borrower) || '未知';
          const loanStatus = loan.status || '未知';
          const statusCls = loanStatus === '借用中' ? 'status-loaned' : 'status-idle';
          const dateRange = [
            loan.loanDate ? `借出：${loan.loanDate}` : '',
            loan.returnDate
              ? `归还：${loan.returnDate}`
              : loan.expectedReturnDate
              ? `预计归还：${loan.expectedReturnDate}`
              : '',
          ]
            .filter(Boolean)
            .join(' · ');
          const extra = [
            loan.partsCheck ? `配件：${loan.partsCheck}` : '',
            loan.issueNote ? `说明：${loan.issueNote}` : '',
          ]
            .filter(Boolean)
            .join(' · ');

          return `
            <div class="loan-history-item">
              <div class="loan-history-top">
                <strong>${escapeHtml(borrowerName)}${loan.purpose ? ` · ${escapeHtml(loan.purpose)}` : ''}</strong>
                <span class="status-badge ${statusCls}">${escapeHtml(loanStatus)}</span>
              </div>
              <div class="loan-history-meta">
                ${dateRange ? `<span>${escapeHtml(dateRange)}</span>` : ''}
                ${extra ? `<span>${escapeHtml(extra)}</span>` : ''}
              </div>
            </div>
          `;
        })
        .join('');
    }

    els.deviceDetailModal.hidden = false;
  }

  async function submitDeviceDetailUpdate(e) {
    e.preventDefault();
    const deviceRecordId = els.detailDeviceId.value;
    if (!deviceRecordId) return;

    const payload = {
      deviceRecordId,
      model: els.detailModel.value.trim(),
      sn: els.detailSn.value.trim(),
      accessories: els.detailAccessories.value.trim(),
      note: els.detailNote.value.trim(),
    };

    setButtonLoading(els.btnDetailSave, true, '保存中…');
    try {
      await apiRequest('/api/device/update', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('设备信息已保存并同步飞书', 'success');
      await loadOverview(true);
      const updated = state.devices.find((d) => d.recordId === deviceRecordId);
      if (updated) {
        openDeviceDetailModal(updated);
      }
    } catch (err) {
      showToast(`保存失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnDetailSave, false);
    }
  }

  // --- 设备状态控制台弹窗 ---
  function switchConsoleTab(tabName) {
    document.querySelectorAll('.console-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.consoleTab === tabName);
    });
    document.querySelectorAll('.console-panel').forEach((panel) => {
      panel.hidden = panel.dataset.consolePanel !== tabName;
    });
  }

  function openDeviceConsoleModal(device) {
    els.consoleDeviceId.value = device.recordId;
    els.consoleDeviceSummary.textContent = `${device.name}${device.code ? `（${device.code}）` : ''}`;
    els.consoleStatusBadge.textContent = device.status || '在库';
    els.consoleStatusBadge.className = `status-badge ${getStatusBadgeClass(device.status)}`;
    els.consoleCurrentUser.textContent = device.user || '—';
    els.consoleCurrentPurpose.textContent = device.purpose || '—';
    if (device.note) {
      els.consoleCurrentNoteWrap.hidden = false;
      els.consoleCurrentNote.innerHTML = formatRichTextWithLinks(device.note);
    } else {
      els.consoleCurrentNoteWrap.hidden = true;
      els.consoleCurrentNote.textContent = '';
    }

    els.deviceConsoleModal.dataset.deviceName = device.name;
    els.deviceConsoleModal.dataset.deviceCode = device.code || '';
    els.deviceConsoleModal.dataset.borrower = device.user || '';

    // 重置 4 个页签表单
    els.consoleCheckoutPurpose.value = '';
    els.consoleCheckoutReturnDate.value = '';
    els.consoleCheckoutPrintLabel.checked = false;
    els.consoleCheckoutPrintExtra.hidden = true;
    els.consoleCheckoutWarnText.value = '';
    els.consoleCheckoutNotifyGroup.checked = true;
    els.consoleCheckoutTopicBox.hidden = false;
    els.consoleCheckoutTopicPanel.hidden = true;
    state.selectedTopics.consoleCheckout = { messageId: '', link: '' };

    const radioOk = els.consoleReturnForm.querySelector('input[name="consolePartsCheck"][value="齐全"]');
    if (radioOk) radioOk.checked = true;
    els.consoleReturnNote.value = '';
    els.consoleReturnNotifyGroup.checked = true;
    els.consoleReturnTopicBox.hidden = false;
    els.consoleReturnTopicPanel.hidden = true;
    state.selectedTopics.consoleReturn = { messageId: '', link: '' };

    els.consoleRepairNote.value = '';
    els.consoleRepairNotifyGroup.checked = true;
    els.consoleRepairTopicBox.hidden = false;
    els.consoleRepairTopicPanel.hidden = true;
    state.selectedTopics.consoleRepair = { messageId: '', link: '' };

    els.consoleTargetStatus.value = device.status === '维修中' ? '已报废' : '维修中';
    els.consoleStatusNote.value = '';
    els.consoleStatusNotifyGroup.checked = true;
    els.consoleStatusTopicBox.hidden = false;
    els.consoleStatusTopicPanel.hidden = true;
    state.selectedTopics.consoleStatus = { messageId: '', link: '' };

    let defaultTab = 'changeStatus';
    if (isIdleStatus(device.status)) defaultTab = 'checkout';
    else if (isLoanedStatus(device.status)) defaultTab = 'return';
    else if (device.status === '维修中') defaultTab = 'repairDone';

    switchConsoleTab(defaultTab);
    els.deviceConsoleModal.hidden = false;

    ['consoleCheckout', 'consoleReturn', 'consoleRepair', 'consoleStatus'].forEach((m) => {
      loadGroupTopics(m, false);
    });
  }

  async function submitConsoleCheckout(e) {
    e.preventDefault();
    const deviceRecordId = els.consoleDeviceId.value;
    const userId = els.consoleCheckoutUser.value;
    const selectedOpt = els.consoleCheckoutUser.selectedOptions[0];
    const userName = selectedOpt ? selectedOpt.dataset.name || selectedOpt.textContent : '';
    const purpose = els.consoleCheckoutPurpose.value.trim();

    if (!userId) return showToast('请选择借用人', 'error');
    if (!purpose) return showToast('请填写借用用途', 'error');

    const selTopic = state.selectedTopics.consoleCheckout;
    const replyMessageId = els.consoleCheckoutNotifyGroup.checked ? selTopic.messageId || undefined : undefined;
    const replyTopicLink = replyMessageId ? selTopic.link || undefined : undefined;

    setButtonLoading(els.btnConsoleCheckoutSubmit, true, '提交中…');
    try {
      await apiRequest('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          deviceRecordId,
          userId,
          userName,
          purpose,
          expectedReturnDate: els.consoleCheckoutReturnDate.value || undefined,
          printLabel: els.consoleCheckoutPrintLabel.checked,
          badgeText: '固定资产',
          warnText: els.consoleCheckoutPrintLabel.checked
            ? els.consoleCheckoutWarnText.value.trim() || undefined
            : undefined,
          notifyGroup: els.consoleCheckoutNotifyGroup.checked,
          replyMessageId,
          replyTopicLink,
        }),
      });
      els.deviceConsoleModal.hidden = true;
      showToast('借出登记成功', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`借出失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnConsoleCheckoutSubmit, false);
    }
  }

  async function submitConsoleReturn(e) {
    e.preventDefault();
    const deviceRecordId = els.consoleDeviceId.value;
    const checkedRadio = els.consoleReturnForm.querySelector('input[name="consolePartsCheck"]:checked');
    const partsCheck = checkedRadio ? checkedRadio.value : '齐全';
    const note = els.consoleReturnNote.value.trim();

    const selTopic = state.selectedTopics.consoleReturn;
    const replyMessageId = els.consoleReturnNotifyGroup.checked ? selTopic.messageId || undefined : undefined;
    const replyTopicLink = replyMessageId ? selTopic.link || undefined : undefined;

    setButtonLoading(els.btnConsoleReturnSubmit, true, '提交中…');
    try {
      await apiRequest('/api/return', {
        method: 'POST',
        body: JSON.stringify({
          deviceRecordId,
          partsCheck,
          note: note || undefined,
          notifyGroup: els.consoleReturnNotifyGroup.checked,
          replyMessageId,
          replyTopicLink,
        }),
      });
      els.deviceConsoleModal.hidden = true;
      showToast('归还入库成功', 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`归还失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnConsoleReturnSubmit, false);
    }
  }

  async function submitConsoleStatusChange({ deviceRecordId, status, note, notifyGroup, topicMode, btn }) {
    const selTopic = state.selectedTopics[topicMode];
    const replyMessageId = notifyGroup ? selTopic.messageId || undefined : undefined;
    const replyTopicLink = replyMessageId ? selTopic.link || undefined : undefined;

    setButtonLoading(btn, true, '提交中…');
    try {
      await apiRequest('/api/device/status', {
        method: 'POST',
        body: JSON.stringify({
          deviceRecordId,
          status,
          note: note || undefined,
          notifyGroup,
          replyMessageId,
          replyTopicLink,
        }),
      });
      els.deviceConsoleModal.hidden = true;
      showToast(`设备状态已更新为「${status}」`, 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`状态更新失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  }

  // --- 新设备批量入库弹窗 ---
  function getCurrentYmTag() {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    return `${yy}${mm}`;
  }

  function calcNextSeqForPrefix(codePrefix) {
    const prefix = String(codePrefix || '').trim().toUpperCase();
    if (!prefix) return { nextSeq: 1, maxSeq: 0, count: 0 };
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escaped}(\\d+)$`, 'i');

    let maxSeq = 0;
    let count = 0;
    state.devices.forEach((dev) => {
      const candidates = [dev.code, String(dev.assetCode || '').replace(/^TMP-/i, '')];
      for (const c of candidates) {
        const m = String(c || '').trim().match(re);
        if (m) {
          const num = parseInt(m[1], 10);
          if (!Number.isNaN(num)) {
            count += 1;
            if (num > maxSeq) maxSeq = num;
          }
          break;
        }
      }
    });

    return { nextSeq: maxSeq + 1, maxSeq, count };
  }

  function applyAutoSequence() {
    const prefix = els.inboundCodePrefix.value.trim().toUpperCase();
    const { nextSeq, maxSeq, count } = calcNextSeqForPrefix(prefix);
    els.inboundStartNum.value = nextSeq;
    const padWidth = parseInt(els.inboundPadWidth.value, 10) || 2;
    const fmt = (n) => (padWidth > 1 ? String(n).padStart(padWidth, '0') : String(n));

    if (count > 0) {
      els.inboundSeqHint.textContent = `台账已有 ${prefix} 记录 ${count} 条（最大 ${fmt(maxSeq)}），已自动顺延至 ${fmt(nextSeq)}`;
    } else {
      els.inboundSeqHint.textContent = `新前缀/新批次，从 ${fmt(nextSeq)} 开始`;
    }
    renderInboundPreview();
  }

  function applyInboundPreset(preset) {
    state.inboundPreset = preset;
    document.querySelectorAll('.inbound-preset-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.inboundPreset === preset);
    });

    const isSample = preset === 'unit' || preset === 'dock';
    const isEquip = preset === 'pc' || preset === 'camera';
    els.inboundBatchTagRow.hidden = !isSample;
    els.inboundYmRow.hidden = !isEquip;

    const ym = getCurrentYmTag();
    els.inboundYmLabel.textContent = `带当前年月前缀（如 ${ym}）`;

    if (preset === 'unit') {
      const tag = (els.inboundBatchTag.value.trim() || 'T2').toUpperCase();
      els.inboundRangeCategory.value = '产品样机';
      els.inboundNamePrefix.value = `${tag}机子-`;
      els.inboundCodePrefix.value = `${tag}-UNIT-`;
    } else if (preset === 'dock') {
      const tag = (els.inboundBatchTag.value.trim() || 'T2').toUpperCase();
      els.inboundRangeCategory.value = '产品样机';
      els.inboundNamePrefix.value = `${tag}底座-`;
      els.inboundCodePrefix.value = `${tag}-DOCK-`;
    } else if (preset === 'pc') {
      els.inboundRangeCategory.value = '电脑';
      els.inboundNamePrefix.value = '办公电脑-';
      els.inboundCodePrefix.value = els.inboundUseYm.checked ? `PC-${ym}-` : 'PC-';
    } else if (preset === 'camera') {
      els.inboundRangeCategory.value = '拍摄设备';
      els.inboundNamePrefix.value = '拍摄设备-';
      els.inboundCodePrefix.value = els.inboundUseYm.checked ? `CAM-${ym}-` : 'CAM-';
    }

    applyAutoSequence();
  }

  function switchInboundTab(tabName) {
    state.inboundTab = tabName;
    document.querySelectorAll('.inbound-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.inboundTab === tabName);
    });
    els.inboundPanelRange.hidden = tabName !== 'range';
    els.inboundPanelPaste.hidden = tabName !== 'paste';
    renderInboundPreview();
  }

  function buildRangeInboundDevices() {
    const category = els.inboundRangeCategory.value;
    const namePrefix = els.inboundNamePrefix.value.trim();
    const codePrefix = els.inboundCodePrefix.value.trim().toUpperCase();
    const startNum = Math.max(1, parseInt(els.inboundStartNum.value, 10) || 1);
    const count = Math.min(200, Math.max(1, parseInt(els.inboundCount.value, 10) || 1));
    const padWidth = parseInt(els.inboundPadWidth.value, 10) || 2;
    const model = els.inboundRangeModel.value.trim() || undefined;
    const accessories = els.inboundRangeAccessories.value.trim() || undefined;
    const note = els.inboundRangeNote.value.trim() || undefined;

    if (!namePrefix || !codePrefix) return [];

    const list = [];
    for (let i = 0; i < count; i++) {
      const seq = String(startNum + i);
      const numStr = padWidth > 1 ? seq.padStart(padWidth, '0') : seq;
      list.push({
        name: `${namePrefix}${numStr}`,
        assetCode: `${codePrefix}${numStr}`,
        category,
        model,
        accessories,
        note,
      });
    }
    return list;
  }

  function buildPasteInboundDevices() {
    const category = els.inboundPasteCategory.value;
    const lines = els.inboundPasteLines.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const list = [];
    lines.forEach((line) => {
      const parts = line.split('|').map((p) => p.trim());
      const name = parts[0] || '';
      const assetCode = (parts[1] || '').toUpperCase();
      if (!name || !assetCode) return;
      list.push({
        name,
        assetCode,
        category,
        model: parts[2] || undefined,
        sn: parts[3] || undefined,
        accessories: parts[4] || undefined,
      });
    });
    return list;
  }

  function renderInboundPreview() {
    if (state.inboundTab === 'range') {
      const list = buildRangeInboundDevices();
      if (list.length === 0) {
        els.inboundRangePreview.textContent = '请填写名称前缀和条码编号前缀以生成预览。';
        return;
      }
      const samples =
        list.length <= 4
          ? list.map((d) => `${d.name} (${d.assetCode})`).join('、')
          : `${list[0].name} (${list[0].assetCode})、${list[1].name} (${list[1].assetCode}) … ${list[list.length - 1].name} (${list[list.length - 1].assetCode})`;
      els.inboundRangePreview.innerHTML = `<strong>将生成 ${list.length} 台「${escapeHtml(list[0].category)}」设备：</strong>${escapeHtml(samples)}`;
    } else {
      const list = buildPasteInboundDevices();
      if (list.length === 0) {
        els.inboundPastePreview.textContent = '请在上方粘贴设备清单（每行至少包含「设备名称 | 资产编号」）。';
        return;
      }
      const samples = list
        .slice(0, 3)
        .map((d) => `${d.name} (${d.assetCode})`)
        .join('、');
      els.inboundPastePreview.innerHTML = `<strong>已解析 ${list.length} 台「${escapeHtml(list[0].category)}」设备：</strong>${escapeHtml(samples)}${list.length > 3 ? '…' : ''}`;
    }
  }

  function openBatchInboundModal() {
    switchInboundTab('range');
    applyInboundPreset(state.inboundPreset || 'unit');
    els.inboundPrintLabels.checked = false;
    els.inboundNotifyGroup.checked = true;
    els.batchInboundModal.hidden = false;
  }

  async function submitBatchInbound(e) {
    e.preventDefault();
    const devices =
      state.inboundTab === 'range' ? buildRangeInboundDevices() : buildPasteInboundDevices();
    if (devices.length === 0) {
      showToast('请至少填写 1 台有效设备信息（含设备名称与资产编号）', 'error');
      return;
    }

    setButtonLoading(els.btnBatchInboundSubmit, true, `正在入库 ${devices.length} 台…`);
    try {
      const res = await apiRequest('/api/devices/batch-inbound', {
        method: 'POST',
        body: JSON.stringify({
          devices,
          printLabels: els.inboundPrintLabels.checked,
          notifyGroup: els.inboundNotifyGroup.checked,
        }),
      });
      els.batchInboundModal.hidden = true;
      showToast(`已成功入库 ${res.createdCount ?? devices.length} 台设备`, 'success');
      await loadOverview(true);
    } catch (err) {
      showToast(`批量入库失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnBatchInboundSubmit, false);
    }
  }

  // --- 检查更新 / OTA 在线升级 ---
  async function checkOtaUpdate(silent = false) {
    if (!silent) {
      setButtonLoading(els.btnOtaRecheck, true, '检查中…');
      els.otaStatusText.textContent = '正在检查…';
      els.otaStatusText.className = 'status-badge status-muted';
    }
    try {
      const data = await apiRequest('/api/ota/check');
      const current = String(data.currentVersion || '0.1.0').replace(/^v/i, '');
      const latest = String(data.latestVersion || current).replace(/^v/i, '');
      const hasUpdate = Boolean(data.hasUpdate);

      if (els.appVersionBadge) els.appVersionBadge.textContent = `v${current}`;
      els.otaCurrentVersion.textContent = `v${current}`;
      els.otaLatestVersion.textContent = `v${latest}`;
      els.otaUpdateDot.hidden = !hasUpdate;
      els.btnOtaUpgrade.hidden = !hasUpdate;

      if (hasUpdate) {
        els.otaStatusText.textContent = '发现新版本';
        els.otaStatusText.className = 'status-badge status-loaned';
      } else {
        els.otaStatusText.textContent = '已是最新版本';
        els.otaStatusText.className = 'status-badge status-idle';
      }

      els.otaReleaseNotes.textContent = data.releaseNotes || (hasUpdate ? '有可用更新，点击下方按钮立即升级。' : '当前已是最新版本。');
      if (data.releaseUrl) {
        els.otaReleaseLink.href = data.releaseUrl;
        els.otaReleaseLink.hidden = false;
      } else {
        els.otaReleaseLink.hidden = true;
      }
    } catch (err) {
      if (!silent) {
        els.otaStatusText.textContent = '检查失败';
        els.otaStatusText.className = 'status-badge status-warn';
        els.otaReleaseNotes.textContent = `检查更新失败：${err.message}`;
        showToast(`检查更新失败：${err.message}`, 'error');
      }
    } finally {
      if (!silent) {
        setButtonLoading(els.btnOtaRecheck, false);
      }
    }
  }

  function openOtaModal() {
    els.otaModal.hidden = false;
    checkOtaUpdate(false);
  }

  async function waitForServerHealthz(timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      await new Promise((r) => setTimeout(r, 600));
      try {
        const res = await fetch('/healthz', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.ok) return true;
        }
      } catch {
        // 服务重启期间连接拒绝属正常现象，继续轮询
      }
    }
    return false;
  }

  async function performOtaUpgradeAndRestart() {
    setButtonLoading(els.btnOtaUpgrade, true, '正在拉取更新…');
    els.btnOtaRecheck.disabled = true;
    try {
      const upRes = await apiRequest('/api/ota/upgrade', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      showToast(upRes.message || '代码更新成功，正在重启后台服务…', 'info');

      setButtonLoading(els.btnOtaUpgrade, true, '正在重启服务…');
      try {
        await apiRequest('/api/ota/restart', {
          method: 'POST',
          body: JSON.stringify({}),
        });
      } catch {
        // 重启过程可能立即断开当前请求
      }

      const ready = await waitForServerHealthz(15000);
      if (ready) {
        showToast('升级完成，正在刷新页面…', 'success');
        setTimeout(() => window.location.reload(), 400);
      } else {
        showToast('后台服务重启超时，请手动刷新页面或重新打开应用', 'error');
      }
    } catch (err) {
      showToast(`在线升级失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnOtaUpgrade, false);
      els.btnOtaRecheck.disabled = false;
    }
  }

  // --- 行内一键直打 ---
  async function printSingleDeviceDirect(device, btn) {
    const item = formatAssetLabelItem(device);
    setButtonLoading(btn, true, '打印中…');
    try {
      await apiRequest('/api/print', {
        method: 'POST',
        body: JSON.stringify({ items: [item], dryRun: false }),
      });
      showToast(`已发送打印：${item.title}`, 'success');
    } catch (err) {
      showToast(`打印失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  }

  // --- 独立打标签 ---
  function openPrinterDrawer() {
    els.printPreviewBox.hidden = true;
    els.printPreviewContent.innerHTML = '';

    if (!els.printBatchLines.value.trim()) {
      fillBatchSample();
    }
    els.printerDrawer.hidden = false;
  }

  function setPrinterPreset(preset, updateSample = true) {
    state.currentPreset = preset;
    document.querySelectorAll('.template-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === preset);
    });
    if (updateSample) {
      fillBatchSample();
    }
  }

  function fillBatchSample() {
    if (state.currentPreset === 'unit') {
      els.printBatchLines.value = 'T1-UNIT-18\nT1-UNIT-19';
    } else if (state.currentPreset === 'dock') {
      els.printBatchLines.value = 'T1-DOCK-05\nT1-DOCK-06';
    } else {
      els.printBatchLines.value = '测试设备-01|TEST-001';
    }
  }

  function parsePrintItems() {
    const badgeText = '固定资产';
    const warnText = els.printWarnText.value.trim() || undefined;
    const lines = els.printBatchLines.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    return lines.map((line) => {
      if (line.includes('|')) {
        const [title, code] = line.split('|').map((s) => s.trim());
        return { title: title || code, code: code || title, badgeText, warnText };
      }
      return {
        title: deriveTitleFromCode(line),
        code: line,
        badgeText,
        warnText,
      };
    });
  }

  async function executePrint(dryRun) {
    const items = parsePrintItems();
    if (items.length === 0) {
      showToast('请至少输入一行要打印的编号', 'error');
      return;
    }

    const btn = dryRun ? els.btnPrintDryRun : els.btnPrintExecute;
    setButtonLoading(btn, true, dryRun ? '生成预览中…' : '正在打印…');
    try {
      const res = await apiRequest('/api/print', {
        method: 'POST',
        body: JSON.stringify({ items, dryRun }),
      });

      if (dryRun) {
        els.printPreviewBox.hidden = false;
        const dataUrls = Array.isArray(res.previewDataUrls) ? res.previewDataUrls : [];
        const previews = res.previews || res.files || [];
        const imgData = res.previewBase64 || res.imageBase64;
        if (dataUrls.length > 0) {
          els.printPreviewContent.innerHTML =
            `<div>已生成 ${dataUrls.length} 张标签预览：</div>` +
            dataUrls
              .map((u, idx) => `<img src="${escapeHtml(u)}" alt="标签预览 ${idx + 1}" />`)
              .join('');
        } else if (imgData) {
          els.printPreviewContent.innerHTML = `<div>已生成 ${items.length} 张标签预览：</div><img src="data:image/png;base64,${imgData}" alt="标签预览" />`;
        } else if (Array.isArray(previews) && previews.length > 0) {
          els.printPreviewContent.innerHTML = `已生成 ${previews.length} 张预览图：${escapeHtml(previews.join('、'))}`;
        } else {
          els.printPreviewContent.textContent = `已完成 ${items.length} 张标签预览校验（未实际出纸）。`;
        }
        showToast('标签预览已生成', 'success');
      } else {
        showToast(`已发送 ${items.length} 张标签到打印机`, 'success');
      }
    } catch (err) {
      showToast(`${dryRun ? '预览' : '打印'}失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  }

  // --- 飞书群消息 ---
  async function fetchGroupMessages() {
    setButtonLoading(els.btnFetchGroupMessages, true, '读取中…');
    try {
      const data = await apiRequest('/api/group/messages');
      const messages = data.messages || data.items || [];
      if (!Array.isArray(messages) || messages.length === 0) {
        els.groupMessagesList.innerHTML = '<div class="empty-state">暂无近期群消息</div>';
        return;
      }

      els.groupMessagesList.innerHTML = messages
        .map((msg) => {
          const sender = msg.sender || msg.senderName || msg.userName || '群成员';
          const time = msg.time || msg.createTime || msg.createdAt || '';
          const text = msg.text || msg.content || msg.body || '';
          const replies = Array.isArray(msg.replies) ? msg.replies : [];
          const repliesHtml = replies.length
            ? `<div class="message-replies">${replies
                .map(
                  (r) => `
                    <div class="message-reply-item">
                      <span class="message-sender">${escapeHtml(r.sender || '回复')}</span>
                      <span class="message-time">${escapeHtml(r.time || '')}</span>
                      <div class="message-body">${escapeHtml(r.text || '')}</div>
                    </div>
                  `
                )
                .join('')}</div>`
            : '';
          return `
            <article class="message-card">
              <div class="message-meta">
                <span class="message-sender">${escapeHtml(sender)}</span>
                <span class="message-time">${escapeHtml(time)}</span>
              </div>
              <p class="message-body">${escapeHtml(text)}</p>
              ${repliesHtml}
            </article>
          `;
        })
        .join('');
    } catch (err) {
      showToast(`读取群消息失败：${err.message}`, 'error');
    } finally {
      setButtonLoading(els.btnFetchGroupMessages, false);
    }
  }

  // --- 事件绑定 ---
  function bindEvents() {
    els.btnRefresh.addEventListener('click', () => loadOverview(false));
    if (els.btnSwitchAuth) {
      els.btnSwitchAuth.addEventListener('click', handleSwitchAuth);
    }

    els.btnQuickCheckoutUnit.addEventListener('click', () => {
      const id = els.btnQuickCheckoutUnit.dataset.recordId;
      const dev = state.devices.find((d) => d.recordId === id);
      if (dev) openCheckoutModal(dev);
    });

    els.btnQuickCheckoutDock.addEventListener('click', () => {
      const id = els.btnQuickCheckoutDock.dataset.recordId;
      const dev = state.devices.find((d) => d.recordId === id);
      if (dev) openCheckoutModal(dev);
    });

    els.scannerInput.addEventListener('keydown', handleScannerKeydown);
    els.scannerInput.addEventListener('paste', handleScannerPaste);
    els.btnScanSubmit.addEventListener('click', () => handleScanInput(els.scannerInput.value));

    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeFilter = tab.dataset.filter || 'all';
        document.querySelectorAll('.filter-tab').forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        renderDeviceTable();
      });
    });

    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderDeviceTable();
    });

    els.deviceTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const dev = state.devices.find((d) => d.recordId === btn.dataset.id);
      if (!dev) return;

      const action = btn.dataset.action;
      if (action === 'detail') openDeviceDetailModal(dev);
      else if (action === 'console') openDeviceConsoleModal(dev);
      else if (action === 'checkout') openCheckoutModal(dev);
      else if (action === 'return') openReturnModal(dev);
      else if (action === 'print') printSingleDeviceDirect(dev, btn);
    });

    // 快捷填充 chip
    document.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip[data-fill-target]');
      if (chip) {
        const target = $(chip.dataset.fillTarget);
        if (target) {
          target.value = chip.dataset.fillValue || '';
          target.focus();
        }
      }

      const closeModalId = e.target.dataset.closeModal;
      if (closeModalId && $(closeModalId)) {
        $(closeModalId).hidden = true;
      }

      const closeDrawerId = e.target.dataset.closeDrawer;
      if (closeDrawerId && $(closeDrawerId)) {
        $(closeDrawerId).hidden = true;
      }
    });

    // 点击遮罩关闭弹窗/抽屉
    [els.checkoutModal, els.returnModal, els.deviceDetailModal, els.deviceConsoleModal, els.batchInboundModal, els.otaModal, els.printerDrawer, els.groupDrawer].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.hidden = true;
        }
      });
    });

    els.deviceDetailForm.addEventListener('submit', submitDeviceDetailUpdate);
    els.detailNote.addEventListener('input', () => renderDetailNoteLinks(els.detailNote.value));

    setupTopicPicker('checkout');
    setupTopicPicker('return');
    setupTopicPicker('consoleCheckout');
    setupTopicPicker('consoleReturn');
    setupTopicPicker('consoleRepair');
    setupTopicPicker('consoleStatus');

    document.querySelectorAll('.console-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchConsoleTab(tab.dataset.consoleTab));
    });
    els.consoleCheckoutPrintLabel.addEventListener('change', () => {
      els.consoleCheckoutPrintExtra.hidden = !els.consoleCheckoutPrintLabel.checked;
    });
    els.consoleCheckoutNotifyGroup.addEventListener('change', () => {
      els.consoleCheckoutTopicBox.hidden = !els.consoleCheckoutNotifyGroup.checked;
    });
    els.consoleCheckoutUser.addEventListener('change', () => renderTopicPicker('consoleCheckout'));
    els.consoleCheckoutForm.addEventListener('submit', submitConsoleCheckout);

    els.consoleReturnNotifyGroup.addEventListener('change', () => {
      els.consoleReturnTopicBox.hidden = !els.consoleReturnNotifyGroup.checked;
    });
    els.consoleReturnForm.addEventListener('submit', submitConsoleReturn);

    els.consoleRepairNotifyGroup.addEventListener('change', () => {
      els.consoleRepairTopicBox.hidden = !els.consoleRepairNotifyGroup.checked;
    });
    els.consoleRepairForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitConsoleStatusChange({
        deviceRecordId: els.consoleDeviceId.value,
        status: '在库',
        note: els.consoleRepairNote.value.trim(),
        notifyGroup: els.consoleRepairNotifyGroup.checked,
        topicMode: 'consoleRepair',
        btn: els.btnConsoleRepairSubmit,
      });
    });

    els.consoleStatusNotifyGroup.addEventListener('change', () => {
      els.consoleStatusTopicBox.hidden = !els.consoleStatusNotifyGroup.checked;
    });
    els.consoleStatusForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitConsoleStatusChange({
        deviceRecordId: els.consoleDeviceId.value,
        status: els.consoleTargetStatus.value,
        note: els.consoleStatusNote.value.trim(),
        notifyGroup: els.consoleStatusNotifyGroup.checked,
        topicMode: 'consoleStatus',
        btn: els.btnConsoleStatusSubmit,
      });
    });

    els.checkoutPrintLabel.addEventListener('change', () => {
      els.checkoutPrintExtra.hidden = !els.checkoutPrintLabel.checked;
    });
    els.checkoutNotifyGroup.addEventListener('change', () => {
      els.checkoutTopicBox.hidden = !els.checkoutNotifyGroup.checked;
    });
    els.checkoutUser.addEventListener('change', () => {
      renderTopicPicker('checkout');
    });
    els.checkoutForm.addEventListener('submit', submitCheckout);

    els.returnNotifyGroup.addEventListener('change', () => {
      els.returnTopicBox.hidden = !els.returnNotifyGroup.checked;
    });
    els.returnPhoto.addEventListener('change', handlePhotoSelect);
    els.btnClearPhoto.addEventListener('click', clearReturnPhoto);
    els.returnForm.addEventListener('submit', submitReturn);

    els.btnOpenOta.addEventListener('click', openOtaModal);
    els.btnOtaRecheck.addEventListener('click', () => checkOtaUpdate(false));
    els.btnOtaUpgrade.addEventListener('click', performOtaUpgradeAndRestart);

    els.btnOpenBatchInbound.addEventListener('click', openBatchInboundModal);
    document.querySelectorAll('.inbound-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchInboundTab(tab.dataset.inboundTab));
    });
    document.querySelectorAll('.inbound-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyInboundPreset(btn.dataset.inboundPreset));
    });
    document.querySelectorAll('.inbound-tag-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        els.inboundBatchTag.value = chip.dataset.tag || 'T2';
        applyInboundPreset(state.inboundPreset);
      });
    });
    els.inboundBatchTag.addEventListener('input', () => {
      if (state.inboundPreset === 'unit' || state.inboundPreset === 'dock') {
        applyInboundPreset(state.inboundPreset);
      }
    });
    els.inboundUseYm.addEventListener('change', () => {
      if (state.inboundPreset === 'pc' || state.inboundPreset === 'camera') {
        applyInboundPreset(state.inboundPreset);
      }
    });
    els.inboundCodePrefix.addEventListener('input', applyAutoSequence);
    [
      els.inboundRangeCategory,
      els.inboundNamePrefix,
      els.inboundStartNum,
      els.inboundCount,
      els.inboundPadWidth,
      els.inboundPasteCategory,
      els.inboundPasteLines,
    ].forEach((el) => {
      el.addEventListener('input', renderInboundPreview);
      el.addEventListener('change', renderInboundPreview);
    });
    els.batchInboundForm.addEventListener('submit', submitBatchInbound);

    els.btnOpenPrinter.addEventListener('click', () => openPrinterDrawer());
    document.querySelectorAll('.template-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPrinterPreset(btn.dataset.preset, true));
    });
    els.btnFillBatchSample.addEventListener('click', fillBatchSample);
    els.btnPrintDryRun.addEventListener('click', () => executePrint(true));
    els.btnPrintExecute.addEventListener('click', () => executePrint(false));

    els.btnOpenGroup.addEventListener('click', () => {
      els.groupDrawer.hidden = false;
    });
    els.btnFetchGroupMessages.addEventListener('click', fetchGroupMessages);

    // 全局快捷键：/ 聚焦扫码框，Esc 关闭弹窗
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        els.checkoutModal.hidden = true;
        els.returnModal.hidden = true;
        els.deviceDetailModal.hidden = true;
        els.deviceConsoleModal.hidden = true;
        els.batchInboundModal.hidden = true;
        els.otaModal.hidden = true;
        els.printerDrawer.hidden = true;
        els.groupDrawer.hidden = true;
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        els.scannerInput.focus();
      }
    });
  }

  // --- 初始化 ---
  bindEvents();
  loadOverview(true);
  checkOtaUpdate(true);
  els.scannerInput.focus();
})();
