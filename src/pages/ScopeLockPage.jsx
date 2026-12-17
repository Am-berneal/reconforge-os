import { useEffect } from "react";
import { useMotionLayer } from "../motion/useMotionLayer.js";

export default function ScopeLockPage() {
  useMotionLayer();

  useEffect(() => {
    document.title = "ReconForge OS — Scope Lock";
  }, []);

  useEffect(() => {
    
        (function () {
          var targetPattern = /^(\*\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$|^(\d{1,3}\.){3}\d{1,3}(\/([0-9]|[12][0-9]|3[0-2]))?$/;
    
          // Real backend (cmd/server in reconforge-safe-mode) — the same
          // scope.Evaluate/Gate code the Go demo and unit tests use, exposed
          // over HTTP so this page can call something real instead of only
          // editing its own DOM. If the backend isn't running, every call
          // below falls back to local-only behavior (same as before) rather
          // than breaking the page.
          var API_BASE = (window.RECONFORGE_API_BASE || 'http://localhost:8787');
          var backendLive = false;
    
          function apiFetch(path, opts) {
            return fetch(API_BASE + path, opts).then(function (res) {
              if (!res.ok) throw new Error('HTTP ' + res.status);
              return res.json();
            });
          }
    
          var isAuthorized = true;
          var isConfigValid = true;
    
          var inScopeList = document.getElementById('in-scope-list');
          var outScopeList = document.getElementById('out-scope-list');
          var inScopeCount = document.getElementById('in-scope-count');
          var outScopeCount = document.getElementById('out-scope-count');
    
          var authBadge = document.getElementById('auth-badge');
          var authBadgeText = document.getElementById('auth-badge-text');
          var authBadgeIcon = document.getElementById('auth-badge-icon');
          var authMeta = document.getElementById('auth-meta');
          var toggleAuthBtn = document.getElementById('toggle-auth-btn');
          var toggleValidBtn = document.getElementById('toggle-valid-btn');
    
          var failBar = document.getElementById('fail-closed-bar');
          var failIcon = document.getElementById('fail-closed-icon');
          var failText = document.getElementById('fail-closed-text');
    
          function updateCountsAndState() {
            var inCount = inScopeList.querySelectorAll('li').length;
            var outCount = outScopeList.querySelectorAll('li').length;
            inScopeCount.textContent = inCount + (inCount === 1 ? ' entry' : ' entries');
            outScopeCount.textContent = outCount + (outCount === 1 ? ' entry' : ' entries');
    
            var effectiveAuth = isAuthorized && isConfigValid && inCount > 0;
            var effectiveValid = isConfigValid && inCount > 0 && isAuthorized;
    
            if (effectiveAuth) {
              authBadge.className = 'p-gutter-lg rounded border border-light-success dark:border-dark-success bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container flex items-center justify-between gap-gutter-md';
              authBadgeText.textContent = 'AUTHORIZED';
              authBadgeIcon.textContent = 'verified_user';
              toggleAuthBtn.querySelector('span').textContent = 'Revoke';
            } else {
              authBadge.className = 'p-gutter-lg rounded border border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-between gap-gutter-md';
              authBadgeText.textContent = 'NOT AUTHORIZED';
              authBadgeIcon.textContent = 'gpp_bad';
              toggleAuthBtn.querySelector('span').textContent = 'Authorize';
            }
    
            authMeta.textContent = (effectiveAuth ? 'Signed manifest verified' : 'Manifest blocked') + ' · ' + inCount + ' allow · ' + outCount + ' deny';
    
            if (effectiveValid) {
              failBar.className = 'p-gutter-md rounded-md border border-light-success dark:border-dark-success bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm';
              failIcon.textContent = 'check_circle';
              failText.textContent = 'Config loaded — scans permitted';
            } else {
              failBar.className = 'p-gutter-md rounded-md border border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm';
              failIcon.textContent = 'error';
              failText.textContent = 'Config invalid — all scans blocked';
            }
          }
    
          var IN_BADGE = 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
          var OUT_BADGE = 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
    
          function buildLi(val, listTag, badgeLabel, badgeClasses) {
            var li = document.createElement('li');
            li.className = 'px-3 py-2.5 flex items-center justify-between gap-gutter-sm';
            li.dataset.list = listTag;
            li.innerHTML =
              '<span class="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code"></span>' +
              '<div class="flex items-center gap-gutter-sm shrink-0">' +
              '<span class="font-mono text-mono-label px-1.5 py-0.5 rounded-sm ' + badgeClasses + '" data-design-text-token="mono-label">' + badgeLabel + '</span>' +
              '<button type="button" class="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove target">' +
              '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>' +
              '</button></div>';
            li.querySelector('span').textContent = val;
            li.querySelector('button').setAttribute('aria-label', 'Remove ' + val);
            return li;
          }
    
          function bindRemoveButtons(root) {
            root.querySelectorAll('.remove-target').forEach(function (btn) {
              if (btn.dataset.bound) return;
              btn.dataset.bound = '1';
              btn.addEventListener('click', function () {
                var li = btn.closest('li');
                if (!li) return;
                var val = li.querySelector('span').textContent;
                var listTag = li.dataset.list || 'in';
    
                if (backendLive) {
                  apiFetch('/api/scope/rules', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ list: listTag, value: val })
                  }).then(renderFromScope).catch(function () {
                    markBackendOffline();
                    li.remove();
                    updateCountsAndState();
                  });
                } else {
                  li.remove();
                  updateCountsAndState();
                }
              });
            });
          }
    
          // Rebuilds both lists from the backend's current scope.yaml — used
          // after every successful add/remove/load, so the UI always shows
          // exactly what's actually persisted on disk, not a locally-guessed
          // copy of it.
          function renderFromScope(data) {
            backendLive = true;
            markBackendBadge(true);
            inScopeList.innerHTML = '';
            (data.inScope || []).forEach(function (val) {
              inScopeList.appendChild(buildLi(val, 'in', 'ALLOW', IN_BADGE));
            });
            outScopeList.innerHTML = '';
            (data.outOfScope || []).forEach(function (val) {
              outScopeList.appendChild(buildLi(val, 'out', 'DENY', OUT_BADGE));
            });
            bindRemoveButtons(inScopeList);
            bindRemoveButtons(outScopeList);
            isAuthorized = !!data.authorized;
            isConfigValid = !!data.loaded;
            updateCountsAndState();
          }
    
          function markBackendBadge(live) {
            var badge = document.getElementById('check-backend-badge');
            if (!badge) return;
            if (live) {
              badge.textContent = 'LIVE · reconforge-safe-mode API';
              badge.className = 'font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
            } else {
              badge.textContent = 'offline — run cmd/server (demo data shown)';
              badge.className = 'font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
            }
          }
    
          function markBackendOffline() {
            backendLive = false;
            markBackendBadge(false);
          }
    
          function setupForm(formId, inputId, errorId, listEl, listTag, badgeLabel, badgeClasses) {
            var form = document.getElementById(formId);
            var input = document.getElementById(inputId);
            var error = document.getElementById(errorId);
    
            form.addEventListener('submit', function (e) {
              e.preventDefault();
              var val = input.value.trim();
              if (!targetPattern.test(val)) {
                error.removeAttribute('hidden');
                return;
              }
              error.setAttribute('hidden', '');
    
              if (backendLive) {
                apiFetch('/api/scope/rules', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ list: listTag, value: val })
                }).then(function (data) {
                  renderFromScope(data);
                  input.value = '';
                }).catch(function () {
                  markBackendOffline();
                  listEl.appendChild(buildLi(val, listTag, badgeLabel, badgeClasses));
                  bindRemoveButtons(listEl);
                  input.value = '';
                  updateCountsAndState();
                });
              } else {
                listEl.appendChild(buildLi(val, listTag, badgeLabel, badgeClasses));
                bindRemoveButtons(listEl);
                input.value = '';
                updateCountsAndState();
              }
            });
          }
    
          setupForm('in-scope-form', 'in-scope-input', 'in-scope-error', inScopeList, 'in', 'ALLOW', IN_BADGE);
          setupForm('out-scope-form', 'out-scope-input', 'out-scope-error', outScopeList, 'out', 'DENY', OUT_BADGE);
    
          bindRemoveButtons(document);
    
          // Initial load: pull the real scope from the backend. If it's not
          // running, the hardcoded demo rows already in the HTML stay as-is
          // and every action above degrades to local-only editing.
          apiFetch('/api/scope').then(renderFromScope).catch(markBackendOffline);
    
          // Live Scope Check panel — a real POST to the gate's evaluation
          // path. Every result here is also a genuine new line in the Go
          // backend's audit.jsonl, which the Audit Log page polls.
          (function setupCheckForm() {
            var form = document.getElementById('check-form');
            var input = document.getElementById('check-input');
            var btn = document.getElementById('check-submit-btn');
            var result = document.getElementById('check-result');
            var verdictEl = document.getElementById('check-result-verdict');
            var ipEl = document.getElementById('check-result-ip');
            var reasonEl = document.getElementById('check-result-reason');
    
            form.addEventListener('submit', function (e) {
              e.preventDefault();
              var target = input.value.trim();
              if (!target) return;
              btn.disabled = true;
              apiFetch('/api/scope/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target: target })
              }).then(function (data) {
                backendLive = true;
                markBackendBadge(true);
                result.hidden = false;
                result.className = 'p-gutter-md rounded-md border flex flex-col gap-1 ' +
                  (data.allowed
                    ? 'border-light-success dark:border-dark-success bg-light-success-container dark:bg-dark-success-container'
                    : 'border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container');
                verdictEl.textContent = data.allowed ? 'ALLOWED' : 'BLOCKED';
                verdictEl.className = 'font-mono text-mono-label px-2 py-0.5 rounded-full ' +
                  (data.allowed
                    ? 'text-light-on-success-container dark:text-dark-on-success-container bg-light-success dark:bg-dark-success'
                    : 'text-light-on-error-container dark:text-dark-on-error-container bg-light-error dark:bg-dark-error');
                ipEl.textContent = data.resolvedIp ? ('resolved ' + data.resolvedIp) : '';
                reasonEl.textContent = data.reason;
              }).catch(function () {
                markBackendOffline();
                result.hidden = false;
                result.className = 'p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1';
                verdictEl.textContent = 'UNAVAILABLE';
                verdictEl.className = 'font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
                ipEl.textContent = '';
                reasonEl.textContent = 'Backend not reachable at ' + API_BASE + ' — start it with: go run ./cmd/server';
              }).finally(function () {
                btn.disabled = false;
              });
            });
          })();
    
          toggleAuthBtn.addEventListener('click', function () {
            isAuthorized = !isAuthorized;
            updateCountsAndState();
          });
    
          toggleValidBtn.addEventListener('click', function () {
            isConfigValid = !isConfigValid;
            toggleValidBtn.querySelector('span').textContent = isConfigValid ? 'Simulate Invalid Config' : 'Restore Valid Config';
            updateCountsAndState();
          });
    
          var slider = document.getElementById('rate-slider');
          var readout = document.getElementById('rate-readout');
    
          // Drive the filled portion of the track explicitly with a CSS
          // custom property instead of relying only on the browser's native
          // accent-color rendering of range inputs (inconsistent across
          // browsers, and can visually lag the thumb) — this guarantees the
          // fill always matches the value exactly, on every input event.
          function syncSliderFill() {
            var min = Number(slider.min) || 0;
            var max = Number(slider.max) || 100;
            var pct = ((Number(slider.value) - min) / (max - min)) * 100;
            slider.style.setProperty('--rf-range-fill', pct + '%');
          }
    
          slider.addEventListener('input', function () {
            readout.textContent = Number(slider.value).toLocaleString('en-US');
            syncSliderFill();
          });
          syncSliderFill();
        })();
      
  }, []);

  return (
    <>
<div className="min-h-[1024px] flex flex-col" data-stitch-vh="min-h-[1024px]===min-h-screen">{/* Top Application Bar */}<header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shrink-0"><div className="max-w-6xl mx-auto px-gutter-lg h-14 flex items-center justify-between gap-gutter-md"><div className="flex items-center gap-gutter-sm"><img src="/logo.webp" alt="ReconForge OS" data-rf-brand-icon="" className="h-5 w-5 rounded-[4px] object-cover shrink-0" /><span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">ReconForge OS</span><span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">/</span><span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Scope Lock</span></div><div className="flex items-center gap-gutter-md"><span className="hidden sm:inline-block font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">scope.signed.yaml</span><span className="font-mono text-mono-label px-2 py-0.5 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-label">SAFE_MODE=1</span></div></div></header>{/* Main Control Surface */}<main className="flex-1 max-w-6xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg"><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"><div><h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="headline-md">Scope Lock Configuration</h1><p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="body-md">Pre-flight CIDR and domain boundaries enforced before packet egress.</p></div><button id="toggle-valid-btn" type="button" className="self-start sm:self-auto px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change ease-state-change"><span data-design-text-token="mono-label">Simulate Invalid Config</span></button></div>{/* Two-Column Control Panel */}<div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">{/* Left Column: Live-Editable In-Scope & Out-of-Scope Targets */}<section aria-label="Target scope lists" className="lg:col-span-7 flex flex-col gap-gutter-lg">{/* In-Scope Targets */}<div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">In-Scope Targets (Allowlist)</h2><span id="in-scope-count" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-label">4 entries</span></div><form id="in-scope-form" className="flex flex-col gap-gutter-xs" novalidate=""><div className="flex items-stretch gap-gutter-sm"><label htmlFor="in-scope-input" className="sr-only">Add in-scope domain or CIDR</label><input id="in-scope-input" type="text" placeholder="Domain or CIDR (e.g. 198.51.100.0/24)" className="flex-1 min-w-0 px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:ring-0" /><button type="submit" className="px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg hover:bg-light-primary dark:hover:bg-dark-primary hover:text-light-on-primary dark:hover:text-dark-on-primary transition-colors duration-state-change ease-state-change shrink-0"><span data-design-text-token="label-lg">Add</span></button></div><p id="in-scope-error" className="font-mono text-mono-label text-light-error dark:text-dark-error" hidden="" data-design-text-token="mono-label">Invalid target: enter a valid domain (e.g. api.acme.corp) or IPv4 CIDR (e.g. 10.0.0.0/8).</p></form><ul id="in-scope-list" className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code">*.prod-edge.acme.corp</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container" data-design-text-token="mono-label">ALLOW</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove *.prod-edge.acme.corp"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">198.51.100.0/24</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container" data-design-text-token="mono-label">ALLOW</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove 198.51.100.0/24"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">203.0.113.0/24</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container" data-design-text-token="mono-label">ALLOW</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove 203.0.113.0/24"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code">api-v2.acme.corp</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container" data-design-text-token="mono-label">ALLOW</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove api-v2.acme.corp"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li></ul></div>{/* Out-of-Scope Targets */}<div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">Out-of-Scope Targets (Denylist)</h2><span id="out-scope-count" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-label">3 entries</span></div><form id="out-scope-form" className="flex flex-col gap-gutter-xs" novalidate=""><div className="flex items-stretch gap-gutter-sm"><label htmlFor="out-scope-input" className="sr-only">Add out-of-scope domain or CIDR</label><input id="out-scope-input" type="text" placeholder="Excluded domain or CIDR (e.g. 10.0.0.0/8)" className="flex-1 min-w-0 px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:ring-0" /><button type="submit" className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change shrink-0"><span data-design-text-token="label-lg">Add</span></button></div><p id="out-scope-error" className="font-mono text-mono-label text-light-error dark:text-dark-error" hidden="" data-design-text-token="mono-label">Invalid target: enter a valid domain or IPv4 CIDR.</p></form><ul id="out-scope-list" className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code">payments-gw.acme.corp</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container" data-design-text-token="mono-label">DENY</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove payments-gw.acme.corp"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">198.51.100.250/32</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container" data-design-text-token="mono-label">DENY</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove 198.51.100.250/32"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li><li className="px-3 py-2.5 flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">10.0.0.0/8</span><div className="flex items-center gap-gutter-sm shrink-0"><span className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container" data-design-text-token="mono-label">DENY</span><button type="button" className="remove-target p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors duration-state-change ease-state-change" aria-label="Remove 10.0.0.0/8"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span></button></div></li></ul></div></section>{/* Right Column: Authorization Status & Rate-Limit Control */}<aside aria-label="Authorization and rate limit controls" className="lg:col-span-5 flex flex-col gap-gutter-lg">{/* Authorization Status Badge Panel */}<div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">Authorization Status</h2><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">ed25519:7c2e..91a4</span></div><div id="auth-badge" className="p-gutter-lg rounded border border-light-success dark:border-dark-success bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container flex items-center justify-between gap-gutter-md"><span id="auth-badge-text" className="font-mono text-headline-md tracking-tight" data-design-text-token="headline-md">AUTHORIZED</span><span id="auth-badge-icon" className="material-symbols-outlined text-[28px]" aria-hidden="true">verified_user</span></div><div className="flex items-center justify-between gap-gutter-sm pt-1"><span id="auth-meta" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Signed manifest verified · 4 allow · 3 deny</span><button id="toggle-auth-btn" type="button" className="font-mono text-mono-label text-light-primary dark:text-dark-primary hover:underline shrink-0"><span data-design-text-token="mono-label">Revoke</span></button></div></div>{/* Rate-Limit Slider Panel */}<div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">Egress Rate Limit</h2><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">TOKEN BUCKET</span></div><div className="flex items-baseline justify-between gap-gutter-md"><span id="rate-readout" className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-metric">1,250</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-code">requests / sec</span></div><div className="flex flex-col gap-gutter-xs"><label htmlFor="rate-slider" className="sr-only">Egress rate limit in requests per second</label><input id="rate-slider" type="range" min="50" max="5000" step="50" value="1250" className="w-full accent-light-primary-container dark:accent-dark-primary-container cursor-pointer" /><div className="flex items-center justify-between font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"><span data-design-text-token="mono-label">50 req/s</span><span data-design-text-token="mono-label">2,500 req/s</span><span data-design-text-token="mono-label">5,000 req/s</span></div></div></div>{/* Live Scope Check Panel: hits the real Go backend's gate,
               the same code path the Go demo/CLI uses, so this isn't a
               mockup — a real decision comes back, and it's written to
               the real audit log that the Audit Log page reads from. */}<div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">Live Scope Check</h2><span id="check-backend-badge" className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">checking backend…</span></div><form id="check-form" className="flex items-center gap-gutter-sm"><label htmlFor="check-input" className="sr-only">Target to check against the live gate</label><input id="check-input" type="text" placeholder="e.g. localhost or example.com" autoComplete="off" className="flex-1 font-mono text-mono-code px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary" /><button type="submit" id="check-submit-btn" className="font-label text-label-md px-3 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">Check</button></form><div id="check-result" hidden="" className="p-gutter-md rounded-md border flex flex-col gap-1"><div className="flex items-center justify-between gap-gutter-sm"><span id="check-result-verdict" className="font-mono text-mono-label px-2 py-0.5 rounded-full" data-design-text-token="mono-label"></span><span id="check-result-ip" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label"></span></div><span id="check-result-reason" className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-code"></span></div></div></aside></div>{/* Below Both Columns: Fail-Closed Status Indicator */}<section aria-label="Fail-closed status indicator"><div id="fail-closed-bar" className="p-gutter-md rounded-md border border-light-success dark:border-dark-success bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"><div className="flex items-center gap-gutter-sm"><span id="fail-closed-icon" className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">check_circle</span><span id="fail-closed-text" className="font-label text-label-lg" data-design-text-token="label-lg">Config loaded — scans permitted</span></div><span className="font-mono text-mono-label shrink-0" data-design-text-token="mono-label">FAIL-CLOSED GATE</span></div></section></main></div>
    </>
  );
}
