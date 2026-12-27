'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Root-layout lifetime: route-local WorkspaceNav instances unmount on navigation.
export default function WorkspaceNavigationFocus() {
  const pathname = usePathname();
  const pending = useRef<string | null>(null);
  const cleanup = useRef<() => void>(() => {});
  const routeReady = useRef<() => void>(() => {});

  useEffect(() => {
    const cancel = () => {
      pending.current = null;
      cleanup.current();
    };
    const focusHeading = () => {
      cleanup.current();
      let frame = 0;
      let focusedHeading: HTMLElement | null = null;
      let transferringFocus = false;
      // Keep a bounded handoff when loaded content replaces the focused heading.
      // Any deliberate focus movement ends it; never pull the user back.
      const onFocusMove = () => {
        if (focusedHeading && !transferringFocus) cancel();
      };
      document.addEventListener('focusin', onFocusMove);
      const observer = new MutationObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(attempt);
      });
      const timer = window.setTimeout(cancel, 10000);
      function attempt() {
        if (pending.current !== window.location.pathname) return;
        // Onboarding (and other modal UI) owns focus, including when it opens
        // while destination data is loading. Discard, rather than defer, this handoff.
        const modal = Array.from(document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"]'))
          .find(element => element.getClientRects().length > 0);
        if (modal) { cancel(); return; }
        // The dashboard's first h1 is its brand, not its destination title.
        const selector = pending.current === '/dashboard' ? 'main [data-workspace-heading]' : 'main h1';
        const heading = Array.from(document.querySelectorAll<HTMLElement>(selector))
          .find(element => element.getClientRects().length > 0 && !element.closest('[inert], [hidden], [aria-busy="true"]'));
        if (focusedHeading?.isConnected) return;
        if (focusedHeading && document.activeElement !== document.body && document.activeElement !== document.documentElement) { cancel(); return; }
        if (!heading) return;
        // Do not add the heading to the normal Tab order or override its tab index.
        const temporaryTabIndex = !heading.hasAttribute('tabindex');
        if (temporaryTabIndex) heading.setAttribute('tabindex', '-1');
        transferringFocus = true;
        heading.focus();
        transferringFocus = false;
        if (document.activeElement !== heading) {
          if (temporaryTabIndex) heading.removeAttribute('tabindex');
          return; // A rejected focus call is not a successful handoff.
        }
        if (temporaryTabIndex) {
          heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
        }
        focusedHeading = heading;
      }
      cleanup.current = () => {
        observer.disconnect();
        document.removeEventListener('focusin', onFocusMove);
        clearTimeout(timer);
        cancelAnimationFrame(frame);
      };
      observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ['hidden', 'style', 'class', 'open', 'aria-modal', 'inert', 'aria-busy'],
      });
      frame = requestAnimationFrame(attempt);
    };
    const visibleModal = () => Array.from(document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"]'))
      .find(element => element.getClientRects().length > 0);
    const closeMenu = (details: HTMLDetailsElement) => {
      details.open = false;
      // A subsequently opened modal owns focus, even during pointer dismissal.
      if (!visibleModal()) details.querySelector<HTMLElement>('summary')?.focus();
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const details = target?.closest<HTMLDetailsElement>('.suite-mobile-header details');
      const openMenu = document.querySelector<HTMLDetailsElement>('.suite-workspace-menu[open]');
      // Non-modal disclosure: preserve ordinary Tab order and outside actions.
      if (openMenu && !openMenu.contains(target)) closeMenu(openMenu);
      if (!details || !details.open) return;
      if (target?.closest('[data-workspace-menu-close]')) {
        cancel();
        closeMenu(details);
        return;
      }
      const link = target?.closest<HTMLAnchorElement>('nav a[href]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
          event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const destination = new URL(link.href);
      if (destination.origin !== window.location.origin) {
        closeMenu(details);
        return;
      }
      cancel();
      // Restore the trigger first, then hand off to the committed route heading.
      closeMenu(details);
      pending.current = destination.pathname;
      // Wait for the route commit below; same-route links have no pathname change.
      if (destination.pathname === window.location.pathname) focusHeading();
      else {
        const expiry = window.setTimeout(cancel, 10000);
        cleanup.current = () => clearTimeout(expiry);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || visibleModal()) return;
      const focusedDetails = document.activeElement?.closest<HTMLDetailsElement>('.suite-mobile-header details[open]');
      const details = focusedDetails || document.querySelector<HTMLDetailsElement>('.suite-mobile-header details[open]');
      if (details) {
        cancel();
        closeMenu(details);
        event.preventDefault();
      }
    };
    const desktop = window.matchMedia('(min-width: 901px)');
    const onBreakpoint = () => {
      if (!desktop.matches) return;
      const header = document.querySelector<HTMLElement>('.suite-mobile-header');
      const hadFocus = !!header?.contains(document.activeElement);
      header?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(details => { details.open = false; });
      if (hadFocus) {
        document.querySelector<HTMLElement>('.d4-sidebar nav a[aria-current="page"]')?.focus();
      }
    };
    desktop.addEventListener('change', onBreakpoint);
    routeReady.current = () => {
      if (pending.current === window.location.pathname) focusHeading();
      else if (pending.current) cancel();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', cancel);
    return () => {
      cancel();
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', cancel);
      desktop.removeEventListener('change', onBreakpoint);
      routeReady.current = () => {};
    };
  }, []);

  useEffect(() => {
    routeReady.current();
  }, [pathname]);

  return null;
}
