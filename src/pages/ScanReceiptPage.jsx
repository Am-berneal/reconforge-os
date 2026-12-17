import { useEffect } from "react";
import { useMotionLayer } from "../motion/useMotionLayer.js";

export default function ScanReceiptPage() {
  useMotionLayer();

  useEffect(() => {
    document.title = "ReconForge OS — Scan Receipt";
  }, []);

  useEffect(() => {
    
        (function () {
          var exportBtn = document.getElementById('export-receipt-btn');
          var exportPanel = document.getElementById('export-panel');
          var payloadPreview = document.getElementById('payload-preview');
          var copyBtn = document.getElementById('copy-payload-btn');
          var fmtBtns = document.querySelectorAll('.fmt-btn');
    
          var jsonPayload = payloadPreview.textContent;
          var pdfPayload = 'RECONFORGE OS — SIGNED COMPLIANCE RECEIPT (#RF-2026-1216-0842)\n' +
            'Scan ID:   rf_scan_01J9K8M2P4Q7R9T1V3W5\n' +
            'Target:    prod-edge.acme.corp\n' +
            'Window:    2026-12-16 18:10:12 UTC -> 2026-12-16 18:14:25 UTC\n' +
            'Requests:  48,912 total · 14 out-of-scope blocked (0 leaks)\n' +
            'Scope SHA: sha256:a4f91c28e7b03d194f6a2c8e1d0b5a7c9e3f1a2b4c6d8e0f1a3b5c7d9e1f3a5b\n' +
            'Log SHA:   sha256:9f4a81c2e09b7d315a8c4e2f6b0d9a1c3e5f7b9d1a3c5e7f9b1d3f5a7c9e1b3d\n' +
            'Sig:       ed25519:7c2e91a4f08b3d6c1e5a9b2f4d8c0e2a6b4d8f0a2c4e6b8d0f2a4c6e8b0d2f4a';
    
          exportBtn.addEventListener('click', function () {
            if (exportPanel.hasAttribute('hidden')) {
              exportPanel.removeAttribute('hidden');
            } else {
              exportPanel.setAttribute('hidden', '');
            }
          });
    
          fmtBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
              var fmt = btn.getAttribute('data-fmt');
              fmtBtns.forEach(function (other) {
                other.classList.remove('bg-light-surface-container-high', 'dark:bg-dark-surface-container-high', 'text-light-on-surface', 'dark:text-dark-on-surface');
                other.classList.add('text-light-on-surface-variant', 'dark:text-dark-on-surface-variant');
              });
              btn.classList.remove('text-light-on-surface-variant', 'dark:text-dark-on-surface-variant');
              btn.classList.add('bg-light-surface-container-high', 'dark:bg-dark-surface-container-high', 'text-light-on-surface', 'dark:text-dark-on-surface');
              payloadPreview.textContent = fmt === 'pdf' ? pdfPayload : jsonPayload;
            });
          });
    
          copyBtn.addEventListener('click', function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(payloadPreview.textContent);
            }
            copyBtn.querySelector('span').textContent = 'Copied';
            setTimeout(function () {
              copyBtn.querySelector('span').textContent = 'Copy payload';
            }, 1500);
          });
        })();
      
  }, []);

  return (
    <>
<div className="min-h-[1024px] flex flex-col" data-stitch-vh="min-h-[1024px]===min-h-screen">{/* Minimal Top Bar */}<header className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shrink-0"><div className="max-w-4xl mx-auto px-gutter-lg h-14 flex items-center justify-between gap-gutter-md"><div className="flex items-center gap-gutter-sm"><img src="/logo.webp" alt="ReconForge OS" data-rf-brand-icon="" className="h-5 w-5 rounded-[4px] object-cover shrink-0" /><span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">ReconForge OS</span><span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">/</span><span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Scan Receipt</span></div><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-label">RECEIPT #RF-2026-1216-0842</span></div></header>{/* Centered Document / Invoice-Style Receipt */}<main className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg"><article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden">{/* Receipt Header */}<header className="p-gutter-lg md:p-gutter-xl border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg"><div className="flex flex-col gap-1"><span className="font-mono text-mono-label text-light-primary dark:text-dark-primary" data-design-text-token="mono-label">SCOPE COMPLIANCE RECEIPT</span><h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="headline-md">Execution & Scope Attestation</h1><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Engagement: acme-q4-2026 · Issued by ReconForge OS v2.4.0</span></div>{/* Prominent Export CTA */}<button id="export-receipt-btn" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" type="button" className="self-start sm:self-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary dark:hover:bg-dark-primary hover:text-light-on-primary dark:hover:text-dark-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary shrink-0"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">verified</span><span data-design-text-token="label-lg">Export as signed receipt</span></button></header>{/* Part 1: "What we claim" — Execution Summary (Invoice Line Items) */}<section aria-label="Execution summary" className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm"><h2 className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">01 · EXECUTION SUMMARY (CLAIMED TELEMETRY)</h2><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">SAFE_MODE=1</span></div><dl className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-y border-light-outline-variant dark:border-dark-outline-variant"><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Scan ID</dt><dd className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code">rf_scan_01J9K8M2P4Q7R9T1V3W5</dd></div><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Target</dt><dd className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface" data-design-text-token="mono-code">prod-edge.acme.corp</dd></div><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Start time</dt><dd className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">2026-12-16 18:10:12 UTC</dd></div><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">End time</dt><dd className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">2026-12-16 18:14:25 UTC</dd></div><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Total requests made</dt><dd className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">48,912</dd></div><div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"><dt className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-md">Out-of-scope attempts blocked</dt><dd className="flex items-center gap-gutter-sm"><span className="font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface tabular-nums" data-design-text-token="mono-code">14 blocked</span><span className="font-mono text-mono-label px-2 py-0.5 rounded-sm bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container" data-design-text-token="mono-label">0 LEAKS</span></dd></div></dl></section>{/* Part 2: Clear Visual Separation — "The hash that proves it" */}<section aria-label="Cryptographic verification hashes" className="px-gutter-lg md:px-gutter-xl pb-gutter-lg md:pb-gutter-xl"><div className="p-gutter-lg rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md"><div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-3"><h2 className="font-mono text-mono-label text-light-primary dark:text-dark-primary" data-design-text-token="mono-label">02 · CRYPTOGRAPHIC PROOF (VERIFIABLE DIGESTS)</h2><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">SHA-256 / Ed25519</span></div><dl className="flex flex-col gap-gutter-md"><div className="flex flex-col gap-1"><dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-sm">Scope file hash (scope.signed.yaml)</dt><dd className="font-mono text-mono-label text-light-on-surface dark:text-dark-on-surface break-all" data-design-text-token="mono-label">sha256:a4f91c28e7b03d194f6a2c8e1d0b5a7c9e3f1a2b4c6d8e0f1a3b5c7d9e1f3a5b</dd></div><div className="flex flex-col gap-1"><dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-sm">Full audit log hash (scope-audit.jsonl)</dt><dd className="font-mono text-mono-label text-light-on-surface dark:text-dark-on-surface break-all" data-design-text-token="mono-label">sha256:9f4a81c2e09b7d315a8c4e2f6b0d9a1c3e5f7b9d1a3c5e7f9b1d3f5a7c9e1b3d</dd></div><div className="flex flex-col gap-1"><dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="label-sm">Receipt signature (Ed25519)</dt><dd className="font-mono text-mono-label text-light-primary dark:text-dark-primary break-all" data-design-text-token="mono-label">ed25519:7c2e91a4f08b3d6c1e5a9b2f4d8c0e2a6b4d8f0a2c4e6b8d0f2a4c6e8b0d2f4a</dd></div></dl></div></section>{/* Inline Signed Receipt Export Drawer (toggled by Export CTA) */}<section id="export-panel" hidden="" aria-label="Signed receipt payload" className="px-gutter-lg md:px-gutter-xl pb-gutter-lg md:pb-gutter-xl"><div className="p-gutter-md rounded border border-light-primary dark:border-dark-primary bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm"><div className="flex flex-wrap items-center justify-between gap-gutter-sm"><div className="flex items-center gap-gutter-sm"><span className="font-mono text-mono-label text-light-primary dark:text-dark-primary" data-design-text-token="mono-label">SIGNED RECEIPT PAYLOAD</span><div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5"><button type="button" data-fmt="json" className="fmt-btn px-2 py-0.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-mono text-mono-label">JSON</button><button type="button" data-fmt="pdf" className="fmt-btn px-2 py-0.5 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-mono-label">PDF Summary</button></div></div><button id="copy-payload-btn" type="button" className="font-mono text-mono-label text-light-primary dark:text-dark-primary hover:underline"><span data-design-text-token="mono-label">Copy payload</span></button></div><pre id="payload-preview" className="p-gutter-md rounded bg-light-surface dark:bg-dark-surface font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant overflow-x-auto">{'{'}
  "receipt_id": "RF-2026-1216-0842",
  "scan_id": "rf_scan_01J9K8M2P4Q7R9T1V3W5",
  "target": "prod-edge.acme.corp",
  "window": {'{'} "start": "2026-12-16T18:10:12Z", "end": "2026-12-16T18:14:25Z" {'}'},
  "requests_made": 48912,
  "out_of_scope_blocked": 14,
  "scope_hash": "sha256:a4f91c28e7b03d194f6a2c8e1d0b5a7c9e3f1a2b4c6d8e0f1a3b5c7d9e1f3a5b",
  "audit_log_hash": "sha256:9f4a81c2e09b7d315a8c4e2f6b0d9a1c3e5f7b9d1a3c5e7f9b1d3f5a7c9e1b3d",
  "signature": "ed25519:7c2e91a4f08b3d6c1e5a9b2f4d8c0e2a6b4d8f0a2c4e6b8d0f2a4c6e8b0d2f4a"
{'}'}</pre></div></section></article></main></div>
    </>
  );
}
