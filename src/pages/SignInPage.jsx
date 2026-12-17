import { useEffect } from "react";
import { useMotionLayer } from "../motion/useMotionLayer.js";

export default function SignInPage() {
  useMotionLayer();

  useEffect(() => {
    document.title = "ReconForge OS — Sign In";
  }, []);

  useEffect(() => {
    
        (function () {
          var pwInput = document.getElementById('password-input');
          var togglePwBtn = document.getElementById('toggle-pw-btn');
          var togglePwIcon = document.getElementById('toggle-pw-icon');
    
          togglePwBtn.addEventListener('click', function () {
            var isHidden = pwInput.type === 'password';
            pwInput.type = isHidden ? 'text' : 'password';
            togglePwIcon.textContent = isHidden ? 'visibility_off' : 'visibility';
            togglePwBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Reveal password');
          });
    
          var loginView = document.getElementById('login-view');
          var sessionView = document.getElementById('session-view');
          var emailInput = document.getElementById('email-input');
          var sessionName = document.getElementById('session-name');
          var sessionEmail = document.getElementById('session-email');
          var sessionRoleBadge = document.getElementById('session-role-badge');
          var sessionRoleDesc = document.getElementById('session-role-desc');
    
          function showSession(email) {
            var normalized = (email || 'elena.vance@acme.corp').trim().toLowerCase();
            var role = 'Operator';
            var desc = 'Permitted to dispatch and inspect scans within approved scope manifests.';
            var badgeClasses = 'font-mono text-mono-label px-2 py-0.5 rounded-sm bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
    
            if (normalized.indexOf('admin') === 0) {
              role = 'Admin';
              desc = 'Permitted to configure scope manifests, authorization status, and rate limits.';
              badgeClasses = 'font-mono text-mono-label px-2 py-0.5 rounded-sm bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container';
            } else if (normalized.indexOf('viewer') === 0 || normalized.indexOf('client') === 0) {
              role = 'Viewer';
              desc = 'Read-only access to ranked findings and exported scan reports.';
              badgeClasses = 'font-mono text-mono-label px-2 py-0.5 rounded-sm bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
            }
    
            var localPart = normalized.split('@')[0] || 'elena.vance';
            var displayName = localPart.split('.').map(function (p) {
              return p.charAt(0).toUpperCase() + p.slice(1);
            }).join(' ');
    
            sessionName.textContent = displayName;
            sessionEmail.textContent = normalized;
            sessionRoleBadge.textContent = role;
            sessionRoleBadge.className = badgeClasses;
            sessionRoleDesc.textContent = desc;
    
            loginView.setAttribute('hidden', '');
            sessionView.removeAttribute('hidden');
          }
    
          document.getElementById('login-form').addEventListener('submit', function (e) {
            e.preventDefault();
            showSession(emailInput.value);
          });
    
          document.getElementById('sso-btn').addEventListener('click', function () {
            showSession(emailInput.value);
          });
    
          document.getElementById('sign-out-btn').addEventListener('click', function () {
            sessionView.setAttribute('hidden', '');
            loginView.removeAttribute('hidden');
          });
        })();
      
  }, []);

  return (
    <>
<main className="min-h-[1024px] flex flex-col items-center justify-center px-gutter-lg py-gutter-xl" data-stitch-vh="min-h-[1024px]===min-h-screen"><div className="w-full max-w-md flex flex-col gap-gutter-lg">{/* Monospace Product Wordmark */}<div className="flex items-center justify-center gap-gutter-sm"><img src="/logo.webp" alt="ReconForge OS" data-rf-brand-icon="" className="h-7 w-7 rounded-[5px] object-cover shrink-0" /><span className="font-mono text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-lg">RECONFORGE<span className="text-light-primary dark:text-dark-primary">_OS</span></span></div>{/* Center Auth Card */}<section aria-label="Authentication" className="p-gutter-lg md:p-gutter-xl rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-lg">{/* Pre-Login State */}<div id="login-view" className="flex flex-col gap-gutter-lg"><div className="flex flex-col gap-gutter-xs"><h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="headline-md">Sign in</h1><p className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">ENGAGEMENT CONSOLE · AUTHENTICATION REQUIRED</p></div><form id="login-form" className="flex flex-col gap-gutter-md" novalidate=""><div className="flex flex-col gap-gutter-xs"><label htmlFor="email-input" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="label-md">Email</label><input id="email-input" type="email" autoComplete="email" value="elena.vance@acme.corp" required="" className="w-full px-3 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-primary dark:focus:border-dark-primary focus:ring-0" /></div><div className="flex flex-col gap-gutter-xs"><label htmlFor="password-input" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="label-md">Password</label><div className="relative flex items-center"><input id="password-input" type="password" autoComplete="current-password" value="••••••••••••" required="" className="w-full pl-3 pr-10 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-mono text-mono-code text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:ring-0" /><button id="toggle-pw-btn" type="button" aria-label="Reveal password" className="absolute right-2 p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"><span id="toggle-pw-icon" className="material-symbols-outlined text-[18px]" aria-hidden="true">visibility</span></button></div></div>{/* COMPONENT: button-primary */}<button data-component-id="button-primary" data-component-type="button" data-component-variant="primary" type="submit" className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary dark:hover:bg-dark-primary hover:text-light-on-primary dark:hover:text-dark-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"><span data-design-text-token="label-lg">Sign in</span></button></form>{/* SSO Option Row */}<div className="flex flex-col gap-gutter-md"><div className="flex items-center gap-gutter-sm"><div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant"></div><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">OR</span><div className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant"></div></div><button id="sso-btn" type="button" className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change"><span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">key</span><span data-design-text-token="label-lg">Continue with OIDC / SAML SSO</span></button></div>{/* Read-Only Account Role Reference (not selectable at login) */}<div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"><span className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">ACCOUNT ROLES (ASSIGNED SERVER-SIDE)</span><div className="flex flex-col gap-1 font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant"><p data-design-text-token="mono-label"><span className="text-light-on-surface dark:text-dark-on-surface">Admin</span> — Sets scope and authorization</p><p data-design-text-token="mono-label"><span className="text-light-on-surface dark:text-dark-on-surface">Operator</span> — Runs scans within approved scope</p><p data-design-text-token="mono-label"><span className="text-light-on-surface dark:text-dark-on-surface">Viewer</span> — Read-only report access</p></div></div></div>{/* Post-Login Authenticated Session State (Read-only role badge tied to account) */}<div id="session-view" hidden="" className="flex flex-col gap-gutter-lg"><div className="flex items-center justify-between gap-gutter-sm"><span className="font-mono text-mono-label text-light-success dark:text-dark-success" data-design-text-token="mono-label">SESSION VERIFIED</span><button id="sign-out-btn" type="button" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline"><span data-design-text-token="mono-label">Sign out</span></button></div><div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm"><div className="flex items-center justify-between gap-gutter-sm"><div className="flex items-center gap-gutter-sm"><span id="session-name" className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface" data-design-text-token="title-md">Elena Vance</span><span id="session-role-badge" className="font-mono text-mono-label px-2 py-0.5 rounded-sm bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container" data-design-text-token="mono-label">Operator</span></div></div><span id="session-email" className="font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">elena.vance@acme.corp</span><p id="session-role-desc" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1" data-design-text-token="body-md">Permitted to dispatch and inspect scans within approved scope manifests.</p></div><div className="flex items-center justify-between gap-gutter-sm font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant"><span data-design-text-token="mono-label">Role bound to account</span><span data-design-text-token="mono-label">READ-ONLY</span></div></div></section>{/* Required Footnote */}<p className="text-center font-mono text-mono-label text-light-on-surface-variant dark:text-dark-on-surface-variant" data-design-text-token="mono-label">Access is scoped per engagement — ask an Admin for scope changes.</p></div></main>
    </>
  );
}
