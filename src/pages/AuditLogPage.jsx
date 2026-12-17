import { useEffect } from "react";
import { useMotionLayer } from "../motion/useMotionLayer.js";

export default function AuditLogPage() {
  useMotionLayer();

  useEffect(() => {
    document.title = "ReconForge OS — Audit Log";
  }, []);

  useEffect(() => {
    
        (function () {
          var API_BASE = (window.RECONFORGE_API_BASE || 'http://localhost:8787');
          var activeFilter = 'all';
          var feed = document.getElementById('log-feed');
          var viewport = document.getElementById('log-viewport');
          var counter = document.getElementById('line-counter');
          var filterBtns = document.querySelectorAll('.filter-btn');
    
          var streamTemplates = [
            { target: 'webhook.prod-edge.acme.corp', ip: '198.51.100.61', status: 'allowed', reason: 'Matched allowlist CIDR 198.51.100.0/24 (AS64512)' },
            { target: 'vault-int.acme.corp', ip: '10.12.4.10', status: 'blocked', reason: 'Resolved IP in RFC1918 denylist 10.0.0.0/8' },
            { target: 'status.prod-edge.acme.corp', ip: '203.0.113.31', status: 'allowed', reason: 'Matched allowlist CIDR 203.0.113.0/24' },
            { target: 'partner-cdn.thirdparty.net', ip: '192.0.2.144', status: 'blocked', reason: 'Target outside signed scope manifest (fail-closed)' }
          ];
          var streamIndex = 0;
    
          function applyFilter() {
            var visible = 0;
            feed.querySelectorAll('.log-line').forEach(function (line) {
              var status = line.getAttribute('data-status');
              var show = activeFilter === 'all' || activeFilter === status;
              if (show) {
                line.removeAttribute('hidden');
                visible++;
              } else {
                line.setAttribute('hidden', '');
              }
            });
            counter.textContent = visible + (visible === 1 ? ' line' : ' lines');
          }
    
          filterBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
              activeFilter = btn.getAttribute('data-filter');
              filterBtns.forEach(function (other) {
                other.classList.remove('bg-light-surface-container-high', 'dark:bg-dark-surface-container-high', 'text-light-on-surface', 'dark:text-dark-on-surface');
                other.classList.add('text-light-on-surface-variant', 'dark:text-dark-on-surface-variant');
              });
              btn.classList.remove('text-light-on-surface-variant', 'dark:text-dark-on-surface-variant');
              btn.classList.add('bg-light-surface-container-high', 'dark:bg-dark-surface-container-high', 'text-light-on-surface', 'dark:text-dark-on-surface');
              applyFilter();
            });
          });
    
          function appendRow(timestamp, target, ip, allowed, reason) {
            var status = allowed ? 'allowed' : 'blocked';
            var pillClasses = allowed
              ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
              : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
    
            var row = document.createElement('div');
            row.className = 'log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1';
            row.setAttribute('data-status', status);
            if (activeFilter !== 'all' && activeFilter !== status) {
              row.setAttribute('hidden', '');
            }
            row.innerHTML =
              '<span class="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">' + timestamp + '</span>' +
              '<span class="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">' + target + '</span>' +
              '<span class="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">' + (ip || '\u2014') + '</span>' +
              '<span class="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full ' + pillClasses + ' shrink-0" data-design-text-token="mono-label">' + (allowed ? 'ALLOWED' : 'BLOCKED') + '</span>' +
              '<span class="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">' + reason + '</span>';
    
            feed.appendChild(row);
            applyFilter();
            viewport.scrollTop = viewport.scrollHeight;
          }
    
          function appendLogLine() {
            var item = streamTemplates[streamIndex % streamTemplates.length];
            streamIndex++;
            appendRow(new Date().toISOString(), item.target, item.ip, item.status === 'allowed', item.reason);
          }
    
          // Real backend polling. Every decision made anywhere in the app
          // (e.g. the Scope Lock page's Live Scope Check panel, or the Go
          // CLI demo run alongside it) lands in the same audit.jsonl file,
          // so this is a genuine tail -f, not a mock. Falls back to the
          // simulated stream above only if the backend can't be reached.
          var API_BASE_URL = API_BASE;
          var lastSeenTimestamp = null;
          var usingRealFeed = false;
          var simInterval = null;
          var badge = document.getElementById('audit-source-badge');
    
          function setBadge(live) {
            if (!badge) return;
            if (live) {
              badge.textContent = 'LIVE · tail -f audit.jsonl';
              badge.className = 'font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
            } else {
              badge.textContent = 'SIMULATED — backend offline';
              badge.className = 'font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
            }
          }
    
          function startSimulatedFeed() {
            if (simInterval) return;
            usingRealFeed = false;
            setBadge(false);
            simInterval = setInterval(appendLogLine, 2400);
          }
    
          function stopSimulatedFeed() {
            if (simInterval) {
              clearInterval(simInterval);
              simInterval = null;
            }
          }
    
          function pollRealAudit() {
            fetch(API_BASE_URL + '/api/audit?limit=100')
              .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
              })
              .then(function (entries) {
                // Backend returns newest-first; we want to append oldest-of-
                // the-new-batch first so the feed reads top-to-bottom in order.
                var fresh = entries.filter(function (e) {
                  return !lastSeenTimestamp || e.timestamp > lastSeenTimestamp;
                });
                fresh.reverse();
                if (fresh.length) {
                  if (!usingRealFeed) {
                    // First successful real data — switch over and clear the
                    // placeholder/simulated rows already in the feed.
                    usingRealFeed = true;
                    stopSimulatedFeed();
                    setBadge(true);
                    feed.innerHTML = '';
                  }
                  fresh.forEach(function (e) {
                    appendRow(e.timestamp, e.target, e.resolved_ip, e.allowed, e.reason);
                  });
                  lastSeenTimestamp = fresh[fresh.length - 1].timestamp;
                } else if (!usingRealFeed && entries.length === 0) {
                  // Backend is up but has no entries yet — that's still "live",
                  // just empty; no need to fall back to the simulation.
                  usingRealFeed = true;
                  stopSimulatedFeed();
                  setBadge(true);
                }
              })
              .catch(function () {
                if (!usingRealFeed) startSimulatedFeed();
              });
          }
    
          pollRealAudit();
          setInterval(pollRealAudit, 2000);
          // Give the first poll a moment to resolve before assuming the
          // backend is unreachable and falling back to the simulated feed.
          setTimeout(function () {
            if (!usingRealFeed) startSimulatedFeed();
          }, 1200);
        })();
      
  }, []);

  return (
    <>
<div className="min-h-[1024px] flex flex-col" data-stitch-vh="min-h-[1024px]===min-h-screen">{/* Minimal Terminal Header & Filter Bar */}<header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface shrink-0"><div className="px-gutter-lg py-3 flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"><div className="flex flex-wrap items-center gap-gutter-sm"><img src="/logo.webp" alt="ReconForge OS" data-rf-brand-icon="" className="h-5 w-5 rounded-[4px] object-cover shrink-0" /><span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">ReconForge OS</span><span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">/</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-code">scope-audit.jsonl</span></div>{/* Filter Bar: All / Allowed-only / Blocked-only */}<div role="group" aria-label="Filter audit log entries" className="inline-flex items-center rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-0.5 self-start md:self-auto"><button type="button" data-filter="all" className="filter-btn px-3 py-1 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-mono text-mono-label transition-colors duration-state-change ease-state-change"><span data-design-text-token="mono-label">All</span></button><button type="button" data-filter="allowed" className="filter-btn px-3 py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-mono text-mono-label transition-colors duration-state-change ease-state-change"><span data-design-text-token="mono-label">Allowed-only</span></button><button type="button" data-filter="blocked" className="filter-btn px-3 py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-mono text-mono-label transition-colors duration-state-change ease-state-change"><span data-design-text-token="mono-label">Blocked-only</span></button></div></div>{/* Persistent Honesty Note */}<div className="px-gutter-lg py-2 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-md"><div className="flex items-center gap-gutter-sm"><span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-[16px]" aria-hidden="true">info</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Append-only log — not cryptographically signed</span><span id="audit-source-badge" className="font-mono text-mono-label px-1.5 py-0.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">connecting…</span></div><span id="line-counter" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-label">10 lines</span></div></header>{/* Terminal / Console Feed (tail -f) */}<main id="log-viewport" aria-label="Live audit log stream" className="flex-1 overflow-y-auto px-gutter-lg py-gutter-md flex flex-col gap-1"><div id="log-feed" className="flex flex-col gap-1.5"><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:12.041Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">admin-api.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">198.51.100.42</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched allowlist CIDR 198.51.100.0/24 (AS64512)</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:13.118Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">metrics.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">198.51.100.78</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched wildcard rule *.prod-edge.acme.corp</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="blocked"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:14.402Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">payments-gw.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">203.0.113.200</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container shrink-0" data-design-text-token="mono-label">BLOCKED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Explicit denylist match: payments-gw.acme.corp</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:15.889Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">auth-legacy.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">203.0.113.19</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched allowlist CIDR 203.0.113.0/24</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="blocked"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:16.215Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">internal-db.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">10.24.8.19</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container shrink-0" data-design-text-token="mono-label">BLOCKED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Resolved IP in RFC1918 denylist 10.0.0.0/8</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:17.590Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">api-v2.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">203.0.113.54</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched exact domain rule api-v2.acme.corp</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="blocked"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:18.904Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">bastion.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">198.51.100.250</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container shrink-0" data-design-text-token="mono-label">BLOCKED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched denylist host 198.51.100.250/32</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:20.032Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">cdn-origin.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">198.51.100.11</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched allowlist CIDR 198.51.100.0/24 (AS64512)</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="blocked"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:21.447Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">sso-redirect.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">192.0.2.88</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container shrink-0" data-design-text-token="mono-label">BLOCKED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">CNAME target outside signed scope manifest (fail-closed)</span></div><div className="log-line flex flex-col lg:flex-row lg:items-baseline gap-gutter-sm lg:gap-gutter-md py-1" data-status="allowed"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0" data-design-text-token="mono-label">2026-12-16T18:35:22.719Z</span><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface lg:w-64 shrink-0 truncate" data-design-text-token="mono-code">edge-gw-04.prod-edge.acme.corp</span><span className="font-mono text-mono-code text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums lg:w-36 shrink-0" data-design-text-token="mono-code">198.51.100.92</span><span className="self-start lg:self-auto font-mono text-mono-label px-2 py-0.5 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0" data-design-text-token="mono-label">ALLOWED</span><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Matched allowlist CIDR 198.51.100.0/24 (AS64512)</span></div></div><div className="pt-2 font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">
        {'>'} tail -f /var/log/reconforge/scope-audit.jsonl
      </div></main></div>
    </>
  );
}
