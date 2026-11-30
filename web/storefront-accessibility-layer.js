(() => {
  'use strict';

  const root = document.querySelector('#storefrontRoot');
  if (!root) return;

  const setAttribute = (node, name, value) => {
    if (node && node.getAttribute(name) !== value) node.setAttribute(name, value);
  };

  function enhanceStorefront() {
    root.querySelectorAll('.capability-inspector,.equip-validation,.sf-atlas-dossier,.sf-compare-summary').forEach((node) => {
      setAttribute(node, 'role', 'status');
      setAttribute(node, 'aria-live', 'polite');
      setAttribute(node, 'aria-atomic', 'true');
    });

    root.querySelectorAll('.sf-compare-table thead th,.sf-atlas-table thead th').forEach((node) => setAttribute(node, 'scope', 'col'));
    root.querySelectorAll('.sf-compare-table tbody th,.sf-atlas-table tbody th').forEach((node) => setAttribute(node, 'scope', 'row'));
    root.querySelectorAll('.sf-compare-table [data-selected="true"]').forEach((node) => {
      setAttribute(node, 'tabindex', '-1');
      setAttribute(node, 'aria-selected', 'true');
    });

    const reducedData = globalThis.matchMedia?.('(prefers-reduced-data: reduce)').matches
      || globalThis.navigator?.connection?.saveData;
    if (reducedData) {
      root.querySelectorAll('[data-sf-video]').forEach((video) => {
        video.pause?.();
        setAttribute(video, 'preload', 'none');
      });
    }
  }

  function visibleTreeItems(tree) {
    return [...tree.querySelectorAll('[role="treeitem"]')].filter((node) => !node.hidden && node.getClientRects().length);
  }

  function moveTreeFocus(event, item) {
    const tree = item.closest('[role="tree"]');
    if (!tree) return false;
    const items = visibleTreeItems(tree);
    const index = items.indexOf(item);
    let target;
    if (event.key === 'Home') target = items[0];
    if (event.key === 'End') target = items.at(-1);
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') target = items[Math.min(items.length - 1, index + 1)];
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') target = items[Math.max(0, index - 1)];
    if (!target) return false;
    event.preventDefault();
    target.focus();
    return true;
  }

  function announce(message) {
    const status = document.querySelector('#sfStatus') || document.querySelector('#asyncStatus');
    if (status) status.textContent = message;
  }

  function escapeTarget(active) {
    if (active.closest('.capability-inspector')) {
      const entryId = root.querySelector('.capability-inspector [data-entry-id]')?.dataset.entryId;
      return (entryId && root.querySelector(`[data-deck-select-entry="${CSS.escape(entryId)}"]`))
        || root.querySelector('.capability-deck-v3 [data-deck-select-entry]');
    }
    if (active.closest('.equip-validation')) {
      return root.querySelector('.sf-equip-chamber [data-equip-candidate][data-state="selected"]')
        || root.querySelector('.sf-equip-chamber [data-equip-candidate]')
        || root.querySelector('.sf-equip-chamber [data-equip-slot]');
    }
    if (active.closest('.sf-atlas-dossier')) {
      return root.querySelector('.sf-lineage-atlas [data-atlas-node][data-selected="true"]')
        || root.querySelector('.sf-lineage-atlas [data-atlas-node]');
    }
    if (active.closest('.sf-compare-table')) {
      return root.querySelector('.sf-decision-studio [data-compare-select][aria-pressed="true"]')
        || root.querySelector('.sf-decision-studio [data-compare-select]');
    }
    return null;
  }

  document.addEventListener('keydown', (event) => {
    const active = document.activeElement;
    if (!(active instanceof Element) || !root.contains(active)) return;
    if (active.matches('.sf-lineage-atlas [role="treeitem"]') && moveTreeFocus(event, active)) return;
    if (event.key !== 'Escape') return;
    const target = escapeTarget(active);
    if (!target) return;
    event.preventDefault();
    target.focus();
    announce('Returned focus to the selected Storefront control.');
  });

  new MutationObserver(enhanceStorefront).observe(root, { childList: true, subtree: true });
  enhanceStorefront();
})();
