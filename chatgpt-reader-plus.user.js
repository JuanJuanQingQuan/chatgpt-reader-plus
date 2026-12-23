// ==UserScript==
// @name         ChatGPT Reader Plus
// @namespace    https://github.com/JuanJuanQingQuan/chatgpt-reader-plus
// @version      1.8.2
// @description  Unofficial ChatGPT reading enhancement: wide layout, conversation and Space outlines, draggable panel.
// @description:zh-CN  非官方 ChatGPT 阅读增强：宽屏阅读、会话与资料空间目录、悬浮拖拽。
// @author       JuanJuanQingQuan
// @license      MIT
// @homepageURL  https://github.com/JuanJuanQingQuan/chatgpt-reader-plus
// @supportURL   https://github.com/JuanJuanQingQuan/chatgpt-reader-plus/issues
// @match        https://chatgpt.com/*
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
    'use strict';
    if (location.origin !== 'https://chatgpt.com' || document.getElementById('crp-panel')) return;

    const CONFIG = {
        contentWidth: 1440, tocWidth: 240, tocGap: 16, tocTop: 80,
        maxHeight: '70vh', questionLength: 32, scanInterval: 700,
        defaultExpanded: true, autoOpenWidth: 1200
    };
    function isSpacePage(path = location.pathname) {
        return path.startsWith('/space/page_');
    }
    function positionStorageKey() {
        return isSpacePage() ? 'crp-floating-position-space' : 'crp-floating-position';
    }
    const style = document.createElement('style');
    style.textContent = `
        @media (min-width: 1024px) {
            main, [role="main"], [class*="--thread-content-max-width"] {
                --thread-content-max-width: ${CONFIG.contentWidth}px !important;
            }
            main [class*="max-w-"][class*="--thread-content-max-width"],
            [role="main"] [class*="max-w-"][class*="--thread-content-max-width"],
            main article .max-w-3xl, main article .max-w-2xl {
                max-width: min(100%, ${CONFIG.contentWidth}px) !important;
            }
        }
        #crp-panel {
            position: fixed; top: ${CONFIG.tocTop}px;
            width: ${CONFIG.tocWidth}px; max-height: ${CONFIG.maxHeight};
            z-index: 9000; box-sizing: border-box;
            display: flex; flex-direction: column; padding: 10px;
            background: var(--main-surface-primary, Canvas);
            color: var(--text-primary, CanvasText);
            border: 1px solid rgba(128,128,128,.15); border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,.06); font: inherit;
            font-size: 12px; line-height: 1.6;
        }
        #crp-panel[hidden], #crp-toggle[hidden], #crp-panel [hidden] {
            display: none !important;
        }
        #crp-header {
            display: flex; align-items: center; justify-content: space-between;
            flex-shrink: 0; padding: 3px 4px 10px; margin-bottom: 6px;
            border-bottom: 1px solid rgba(128,128,128,.12);
            cursor: grab; user-select: none; touch-action: none;
        }
        #crp-panel.crp-dragging #crp-header { cursor: grabbing; }
        #crp-panel.crp-dragging { user-select: none; }
        #crp-title { font-size: 13px; font-weight: 650; }
        #crp-controls { display: flex; gap: 2px; flex-shrink: 0; }
        #crp-panel button {
            background: transparent; border: 0; color: inherit;
            font: inherit; cursor: pointer; text-align: left;
            padding: 4px; border-radius: 5px;
        }
        #crp-panel button:hover { background: rgba(128,128,128,.08); }
        #crp-controls button { opacity: .55; }
        #crp-controls button:hover { opacity: 1; }
        #crp-list {
            min-height: 0; overflow-y: auto; overscroll-behavior: contain;
            scrollbar-width: thin; scrollbar-color: rgba(128,128,128,.2) transparent;
        }
        .crp-group { margin-bottom: 5px; }
        .crp-row { display: flex; align-items: center; gap: 2px; }
        #crp-panel .crp-expand {
            flex: 0 0 16px; text-align: center; opacity: .45;
        }
        #crp-panel .crp-expand:disabled { cursor: default; opacity: .25; }
        #crp-panel .crp-question {
            flex: 1; min-width: 0; white-space: nowrap;
            overflow: hidden; text-overflow: ellipsis; font-weight: 600;
            font-size: 12px;
        }
        .crp-count { flex-shrink: 0; font-size: 10px; opacity: .4; }
        .crp-chapters {
            margin: 2px 0 7px 9px; padding-left: 8px;
            border-left: 1px solid rgba(128,128,128,.17);
        }
        #crp-panel .crp-chapter {
            display: block; width: 100%; white-space: nowrap;
            overflow: hidden; text-overflow: ellipsis;
            font-size: 11.5px; line-height: 1.6; opacity: .8; padding: 4px 6px;
        }
        #crp-panel .crp-active {
            background: rgba(16,163,127,.09); color: #10a37f; opacity: 1;
        }
        #crp-empty { padding: 6px; opacity: .6; }
        #crp-toggle {
            position: fixed; top: ${CONFIG.tocTop}px; z-index: 9001;
            border: 1px solid rgba(128,128,128,.18); border-radius: 8px;
            background: var(--main-surface-primary, Canvas);
            color: var(--text-primary, CanvasText);
            box-shadow: 0 2px 10px rgba(0,0,0,.05);
            padding: 7px 10px; cursor: pointer; font: inherit; font-size: 12px;
        }
        #crp-panel.crp-manual-position, #crp-toggle.crp-manual-position {
            left: var(--crp-drag-x) !important; top: var(--crp-drag-y) !important;
            right: auto !important; bottom: auto !important;
        }
        #crp-panel.crp-manual-position {
            width: var(--crp-drag-width) !important;
            max-height: min(${CONFIG.maxHeight}, calc(100vh - var(--crp-drag-y) - 12px)) !important;
        }
        .BQZwFn7g, .BQZwFn7g :is(h1,h2,h3,h4,h5,h6),
        [data-markdown-text-style="assistant-message"] :is(h1,h2,h3,h4,h5,h6) {
            scroll-margin-top: 84px;
        }
    `;
    document.head.appendChild(style);

    const panel = document.createElement('aside');
    panel.id = 'crp-panel';
    panel.innerHTML = `
        <div id="crp-header">
            <span id="crp-title">会话目录</span>
            <div id="crp-controls">
                <button id="crp-expand-all" title="全部展开">⊞</button>
                <button id="crp-collapse-all" title="全部折叠">⊟</button>
                <button id="crp-refresh" title="重新扫描当前会话">↻</button>
                <button id="crp-close" title="收起">×</button>
            </div>
        </div>
        <div id="crp-empty">等待识别对话…</div>
        <nav id="crp-list" aria-label="会话目录"></nav>
    `;
    const toggle = document.createElement('button');
    toggle.id = 'crp-toggle';
    toggle.textContent = '☰ 目录';
    document.body.append(panel, toggle);

    const list = panel.querySelector('#crp-list');
    const title = panel.querySelector('#crp-title');
    const empty = panel.querySelector('#crp-empty');
    const header = panel.querySelector('#crp-header');
    header.title = '拖动移动目录，双击恢复自动定位';

    const views = new Map();
    let turns = [], activeButtons = [];
    let opened = innerWidth >= CONFIG.autoOpenWidth;
    let route = location.pathname;
    let pendingPrevious = null;
    let timer = null, firstPending = null, frame = null;
    let observedRoot = null, manualPosition = null, dragState = null;
    let autoAnchor = null;

    function readPosition() {
        try {
            const value = JSON.parse(localStorage.getItem(positionStorageKey()));
            return value && Number.isFinite(value.x) && Number.isFinite(value.y)
                ? value : null;
        } catch { return null; }
    }
    manualPosition = readPosition();

    const normalize = text => (text || '').replace(/\s+/g, ' ').trim();
    const shorten = text => {
        const chars = Array.from(text);
        return chars.length > CONFIG.questionLength
            ? chars.slice(0, CONFIG.questionLength).join('') + '…' : text;
    };
    function updateText(el, value) {
        if (el.textContent !== value) el.textContent = value;
    }
    function rendered(el) {
        if (!el || !el.getClientRects().length ||
            el.closest('[hidden],[aria-hidden="true"],[inert]')) return false;
        const s = getComputedStyle(el);
        return s.visibility !== 'hidden' && s.visibility !== 'collapse' &&
            s.display !== 'none';
    }

    // 选择当前可见的会话正文，而非整页扫描。
    function getActiveConversationRoot() {
        const candidates = Array.from(document.querySelectorAll('main,[role="main"]'))
            .filter(el => {
                if (!rendered(el)) return false;
                const r = el.getBoundingClientRect();
                return r.width > 80 && r.height > 80 &&
                    r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
            });
        const hit = document.elementFromPoint(innerWidth * .65, innerHeight * .5);
        const active = hit?.closest('main,[role="main"]');
        if (active && candidates.includes(active)) return active;
        return candidates.sort((a, b) => {
            const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
            return y.width * y.height - x.width * x.height;
        })[0] || null;
    }
    function roleOf(el) {
        if (!el.classList.contains('sr-only')) return null;
        const t = normalize(el.textContent);
        if (/^(你说[：:]|您说[：:]|You said\s*:)/i.test(t)) return 'user';
        if (/^(ChatGPT\s*说[：:]|ChatGPT\s*said\s*:)/i.test(t)) return 'assistant';
        return null;
    }
    function messageRoot(marker) {
        return marker.closest('.BQZwFn7g,[data-message-author-role]') || marker.parentElement;
    }
    function questionText(root) {
        const clone = root.cloneNode(true);
        clone.querySelectorAll('.sr-only,[aria-hidden="true"],button,[role="button"],svg,script,style')
            .forEach(el => el.remove());
        const text = normalize(clone.textContent);
        return text || (root.querySelector('img') ? '图片提问' : '附件或无文本提问');
    }

    // 文档模式：复用轮次视图，将章节映射为分组。
    const pageHeadingIds = new WeakMap();
    let nextPageHeadingId = 0;
    function extractPageSections(root) {
        function collect(scope) {
            return Array.from(scope.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]'))
                .filter(el => rendered(el) && !panel.contains(el) &&
                    !el.classList.contains('sr-only') &&
                    !el.closest('nav,aside,header,footer,pre,code,[role="navigation"],[role="dialog"]'))
                .map(el => ({
                    el, text: normalize(el.textContent),
                    level: Number(el.tagName.slice(1)) || Number(el.getAttribute('aria-level')) || 2
                }))
                .filter(h => h.text);
        }
        // 仅扫描当前正文；不要把全页面的残留会话或导航标题混入文档。
        const headings = root ? collect(root) : [];
        if (!headings.length) return [];
        const levels = [...new Set(headings.map(h => h.level))].sort((a, b) => a - b);
        let base = levels[0];
        if (headings[0].level === 1 && headings.filter(h => h.level === 1).length === 1 &&
            levels.length > 1) base = levels[1];
        const result = [];
        let current = null;
        for (const h of headings) {
            if (!current || h.level <= base) {
                if (!pageHeadingIds.has(h.el)) pageHeadingIds.set(h.el, ++nextPageHeadingId);
                current = {
                    key: location.pathname + ':' + pageHeadingIds.get(h.el),
                    question: h.text, questionRoot: h.el, answerRoot: h.el, headings: []
                };
                result.push(current);
            } else {
                current.headings.push(h);
            }
        }
        return result;
    }

    function extractTurns(root) {
        if (isSpacePage()) return extractPageSections(root);
        if (!root) return [];
        const result = [], counts = new Map();
        let current = null, inAssistant = false;
        for (const el of root.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')) {
            if (!rendered(el) || panel.contains(el)) continue;
            const role = roleOf(el);
            if (role === 'user') {
                const message = messageRoot(el);
                const question = questionText(message);
                const count = (counts.get(question) || 0) + 1;
                counts.set(question, count);
                current = {
                    key: JSON.stringify([question, count]), question,
                    questionRoot: message, answerRoot: null, headings: []
                };
                result.push(current);
                inAssistant = false;
                continue;
            }
            if (role === 'assistant') {
                if (current) {
                    current.answerRoot = messageRoot(el);
                    inAssistant = true;
                }
                continue;
            }
            if (!current || !inAssistant || el.classList.contains('sr-only') ||
                current.questionRoot.contains(el) ||
                el.closest('nav,aside,header,footer,pre,code,[role="dialog"]')) continue;
            if (!el.closest('.BQZwFn7g,[data-markdown-text-style="assistant-message"],[data-message-author-role="assistant"]')) continue;
            const card = el.closest('[data-d-component="card"]');
            if (card && el.closest('[data-dil-response]')?.contains(card)) continue;
            const text = normalize(el.textContent);
            if (text) current.headings.push({
                el, text, level: Number(el.tagName.slice(1)) ||
                    Number(el.getAttribute('aria-level')) || 2
            });
        }
        return result;
    }

    // 路由隔离：保留过渡过程中仍挂载的旧轮次。
    function turnSignature(turn) {
        return JSON.stringify([
            turn.question,
            turn.headings.map(h => [h.level, h.text]),
            normalize(turn.answerRoot?.textContent || '').slice(0, 512)
        ]);
    }
    function checkRoute() {
        const next = location.pathname;
        if (next === route) return false;
        const oldRoute = route;
        const old = pendingPrevious || new Map();
        for (const t of turns) old.set(t.questionRoot, t.signature || turnSignature(t));
        pendingPrevious = old.size ? old : null;
        const wasDragging = Boolean(dragState);
        if (dragState) {
            const pointerId = dragState.pointerId;
            dragState = null;
            panel.classList.remove('crp-dragging');
            if (header.hasPointerCapture(pointerId)) header.releasePointerCapture(pointerId);
        }
        route = next;
        if (wasDragging || isSpacePage(oldRoute) !== isSpacePage(next)) {
            manualPosition = readPosition();
            for (const el of [panel, toggle]) {
                el.classList.remove('crp-manual-position');
                el.style.removeProperty('--crp-drag-x');
                el.style.removeProperty('--crp-drag-y');
            }
            panel.style.removeProperty('--crp-drag-width');
        }
        turns = [];
        views.clear();
        activeButtons = [];
        list.replaceChildren();
        autoAnchor = null;
        updateText(title, isSpacePage() ? '文档目录' : '会话目录');
        updateText(empty, '正在加载当前页面…');
        empty.hidden = false;
        return true;
    }
    function isolateCurrentTurns(next) {
        if (!pendingPrevious) return next;
        for (const root of pendingPrevious.keys()) {
            if (!root.isConnected) pendingPrevious.delete(root);
        }
        const current = next.filter(t => {
            if (!pendingPrevious.has(t.questionRoot)) return true;
            if (pendingPrevious.get(t.questionRoot) === turnSignature(t)) return false;
            // DOM 节点复用，但消息内容发生变化，视作当前会话的新内容。
            pendingPrevious.delete(t.questionRoot);
            return true;
        });
        if (!pendingPrevious.size) pendingPrevious = null;
        return current;
    }

    // 自动位置与拖拽位置采用同一数据源，收起按钮同步定位。
    function applyManualPosition() {
        if (!manualPosition) return false;
        const width = Math.min(Math.max(120, Number.isFinite(manualPosition.width) ? manualPosition.width : CONFIG.tocWidth), innerWidth - 16);
        const x = Math.max(8, Math.min(manualPosition.x, innerWidth - width - 8));
        const y = Math.max(8, Math.min(manualPosition.y, innerHeight - 100));
        for (const el of [panel, toggle]) {
            el.classList.add('crp-manual-position');
            el.style.setProperty('--crp-drag-x', x + 'px');
            el.style.setProperty('--crp-drag-y', y + 'px');
        }
        panel.style.setProperty('--crp-drag-width', width + 'px');
        return true;
    }
    function clearManualPosition() {
        manualPosition = null;
        for (const el of [panel, toggle]) {
            el.classList.remove('crp-manual-position');
            el.style.removeProperty('--crp-drag-x');
            el.style.removeProperty('--crp-drag-y');
        }
        panel.style.removeProperty('--crp-drag-width');
        try { localStorage.removeItem(positionStorageKey()); } catch {}
        positionPanel();
    }
    function positionPanel() {
        if (applyManualPosition()) return;
        const root = getActiveConversationRoot();
        if (observedRoot !== root) {
            layoutObserver.disconnect();
            observedRoot = root;
            if (root) layoutObserver.observe(root);
        }
        if (!root) {
            for (const el of [panel, toggle]) {
                el.style.left = 'auto';
                el.style.right = '12px';
            }
            return;
        }
        const r = root.getBoundingClientRect();
        const candidates = turns.flatMap(t => isSpacePage()
            ? [{ el: t.questionRoot, level: 1 }, ...t.headings] : t.headings)
            .filter(h => h.level <= 3 && h.el.isConnected && (isSpacePage() || root.contains(h.el)))
            .map(h => h.el.getBoundingClientRect())
            .filter(h => h.width > 200).map(h => h.left).sort((a, b) => a - b);
        const contentLeft = candidates.length
            ? candidates[Math.floor(candidates.length / 2)]
            : r.left + Math.max(16, (r.width - Math.min(CONFIG.contentWidth, r.width)) / 2);
        const available = contentLeft - r.left - CONFIG.tocGap - 8;
        const width = available >= 180 ? Math.min(CONFIG.tocWidth, available)
            : Math.max(120, Math.min(CONFIG.tocWidth, r.width - 24));
        const left = Math.max(r.left + 8, contentLeft - width - CONFIG.tocGap);
        // 加载间隙无标题时，保留同一会话最后一次有效定位。
        if (candidates.length || !autoAnchor) autoAnchor = { left, width };
        const x = Math.max(r.left + 8, Math.min(autoAnchor.left, innerWidth - autoAnchor.width - 8));
        panel.style.width = autoAnchor.width + 'px';
        panel.style.left = toggle.style.left = x + 'px';
        panel.style.right = toggle.style.right = 'auto';
        panel.style.top = toggle.style.top = CONFIG.tocTop + 'px';
    }
    const layoutObserver = new ResizeObserver(positionPanel);

    function setOpen(value) {
        opened = value;
        panel.hidden = !value;
        toggle.hidden = value;
        positionPanel();
    }
    header.addEventListener('pointerdown', event => {
        if (dragState || event.button !== 0 || event.target.closest('button')) return;
        const r = panel.getBoundingClientRect();
        dragState = { pointerId: event.pointerId, dx: event.clientX - r.left, dy: event.clientY - r.top, width: r.width };
        manualPosition = { x: r.left, y: r.top, width: r.width };
        panel.classList.add('crp-dragging');
        applyManualPosition();
        header.setPointerCapture(event.pointerId);
    });
    header.addEventListener('pointermove', event => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        manualPosition = { x: event.clientX - dragState.dx, y: event.clientY - dragState.dy, width: dragState.width };
        applyManualPosition();
    });
    function finishDrag(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        dragState = null;
        panel.classList.remove('crp-dragging');
        const r = panel.getBoundingClientRect();
        manualPosition = { x: r.left, y: r.top, width: r.width };
        applyManualPosition();
        try { localStorage.setItem(positionStorageKey(), JSON.stringify(manualPosition)); } catch {}
    }
    header.addEventListener('pointerup', finishDrag);
    header.addEventListener('pointercancel', finishDrag);
    header.addEventListener('lostpointercapture', finishDrag);
    header.addEventListener('dblclick', event => {
        if (!event.target.closest('button')) clearManualPosition();
    });

    function jump(el) {
        if (!el?.isConnected) { scan(); return; }
        const target = el.getBoundingClientRect().height ? el :
            [...el.children].find(child => child.getBoundingClientRect().height > 0) || el;
        let parent = target.parentElement;
        while (parent) {
            if (/(auto|scroll|overlay)/.test(getComputedStyle(parent).overflowY) &&
                parent.scrollHeight > parent.clientHeight + 4) break;
            parent = parent.parentElement;
        }
        const scroll = parent || document.scrollingElement;
        if (!scroll) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        const top = scroll === document.scrollingElement ? 0 : scroll.getBoundingClientRect().top;
        scroll.scrollTo({
            top: Math.max(0, scroll.scrollTop + target.getBoundingClientRect().top - Math.max(84, top + 12)),
            behavior: 'smooth'
        });
    }
    function updateExpansion(view) {
        const has = view.turn.headings.length > 0;
        view.expand.disabled = !has;
        view.expand.setAttribute('aria-expanded', String(has && view.expanded));
        updateText(view.expand, has ? (view.expanded ? '▾' : '▸') : '·');
        view.chapters.hidden = !has || !view.expanded;
    }
    function makeView(turn) {
        const node = document.createElement('section');
        node.className = 'crp-group';
        node.innerHTML = `
            <div class="crp-row">
                <button class="crp-expand" title="展开或折叠章节">▾</button>
                <button class="crp-question"></button>
                <span class="crp-count"></span>
            </div>
            <div class="crp-chapters"></div>
        `;
        const view = {
            node, turn, expanded: CONFIG.defaultExpanded,
            expand: node.querySelector('.crp-expand'), question: node.querySelector('.crp-question'),
            count: node.querySelector('.crp-count'), chapters: node.querySelector('.crp-chapters'),
            items: []
        };
        view.expand.onclick = () => { view.expanded = !view.expanded; updateExpansion(view); };
        view.question.onclick = () => jump(view.turn.questionRoot);
        return view;
    }
    function updateView(view, turn, index) {
        view.turn = turn;
        updateText(view.question, isSpacePage() ? shorten(turn.question) : String(index + 1).padStart(2, '0') + ' · ' + shorten(turn.question));
        view.question.title = turn.question;
        updateText(view.count, turn.headings.length ? String(turn.headings.length) : '');
        const base = turn.headings.length ? Math.min(...turn.headings.map(h => h.level)) : 1;
        turn.headings.forEach((h, i) => {
            let item = view.items[i];
            if (!item) {
                const button = document.createElement('button');
                button.className = 'crp-chapter';
                item = { button, heading: h };
                button.onclick = () => jump(item.heading.el);
                view.chapters.append(button);
                view.items.push(item);
            }
            item.heading = h;
            updateText(item.button, h.text);
            item.button.title = h.text;
            const padding = (6 + Math.min(3, Math.max(0, h.level - base)) * 10) + 'px';
            if (item.button.style.paddingLeft !== padding) item.button.style.paddingLeft = padding;
        });
        while (view.items.length > turn.headings.length) view.items.pop().button.remove();
        updateExpansion(view);
    }
    function scan() {
        checkRoute();
        turns = isolateCurrentTurns(extractTurns(getActiveConversationRoot()));
        for (const turn of turns) turn.signature = turnSignature(turn);
        const keys = new Set(turns.map(t => t.key));
        for (const [key, view] of views) {
            if (!keys.has(key)) { view.node.remove(); views.delete(key); }
        }
        const scroll = list.scrollTop;
        turns.forEach((turn, index) => {
            let view = views.get(turn.key);
            if (!view) { view = makeView(turn); views.set(turn.key, view); }
            updateView(view, turn, index);
            if (list.children[index] !== view.node) list.insertBefore(view.node, list.children[index] || null);
        });
        updateText(title, (isSpacePage() ? '文档目录' : '会话目录') + ' (' + turns.length + ')');
        if (!turns.length && !pendingPrevious) updateText(empty, isSpacePage() ? '当前文档暂无可识别标题' : '当前会话暂无可识别轮次');
        empty.hidden = turns.length > 0;
        if (list.scrollTop !== scroll) list.scrollTop = scroll;
        positionPanel();
        highlight();
    }
    function highlight() {
        if (!opened || !turns.length) return;
        let current = turns[0];
        for (const t of turns) {
            if (t.questionRoot.getBoundingClientRect().top <= 120) current = t;
            else break;
        }
        const view = views.get(current.key);
        if (!view) return;
        let chapter = null;
        for (const item of view.items) {
            if (item.heading.el.getBoundingClientRect().top <= 120) chapter = item.button;
            else break;
        }
        const next = [view.question, chapter].filter(Boolean);
        activeButtons.forEach(button => {
            if (!next.includes(button)) button.classList.remove('crp-active');
        });
        next.forEach(button => button.classList.add('crp-active'));
        activeButtons = next;
    }
    function expandAll(value) {
        for (const view of views.values()) { view.expanded = value; updateExpansion(view); }
    }
    toggle.onclick = () => { setOpen(true); scan(); };
    panel.querySelector('#crp-close').onclick = () => setOpen(false);
    panel.querySelector('#crp-refresh').onclick = () => {
        // 用户明确刷新时读取活动正文，解除无法自动判定的相同内容隔离。
        checkRoute();
        pendingPrevious = null;
        scan();
    };
    panel.querySelector('#crp-expand-all').onclick = () => expandAll(true);
    panel.querySelector('#crp-collapse-all').onclick = () => expandAll(false);

    // 初次全量扫描；后续合并 DOM 变化，原地增量更新 UI。
    function scheduleScan() {
        const now = Date.now();
        if (firstPending === null) firstPending = now;
        clearTimeout(timer);
        const delay = Math.max(0, Math.min(CONFIG.scanInterval, 2000 - (now - firstPending)));
        timer = setTimeout(() => {
            timer = null; firstPending = null; scan();
        }, delay);
    }
    const observer = new MutationObserver(records => {
        if (records.some(r => !panel.contains(r.target) && !toggle.contains(r.target))) scheduleScan();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'inert'] });

    // SPA 路由变更独立监听，不依赖正文 DOM 是否发生变化。
    window.addEventListener('popstate', () => { if (checkRoute()) scheduleScan(); });
    setInterval(() => {
        if (checkRoute()) {
            scan();
            scheduleScan();
        }
    }, 250);
    window.addEventListener('resize', positionPanel);
    window.addEventListener('scroll', () => {
        if (frame !== null) return;
        frame = requestAnimationFrame(() => { frame = null; highlight(); });
    }, { capture: true, passive: true });

    setOpen(opened);
    scan();
    console.info('[ChatGPT Reader Plus] v1.8.2 已启动');
})();
