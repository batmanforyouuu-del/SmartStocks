function go(page) {
  // Normalize page names (inventory or inventoryPage both work)
  const requested = String(page || '').trim();
  const pageName = requested.replace(/Page$/, '');
  const targetId = pageName + 'Page';

  // Hide all pages
  document.querySelectorAll('.page').forEach(p => {
    p.classList.add('hidden');
  });

  // Show the selected page
  const target = $(targetId);

  if (target) {
    target.classList.remove('hidden');
  } else {
    console.error('SmartStock: Page not found:', targetId);
    return;
  }

  // Update navigation active state
  document.querySelectorAll('.nav').forEach(n => {
    const navPage = String(n.dataset.page || '').replace(/Page$/, '');
    n.classList.toggle('active', navPage === pageName);
  });

  // Update page title
  const titles = {
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    history: 'Stock History',
    reports: 'Reports'
  };

  if ($('pageTitle')) {
    $('pageTitle').textContent =
      titles[pageName] || pageName.charAt(0).toUpperCase() + pageName.slice(1);
  }

  // Show Add Ingredient button only on Inventory page
  $('addItemBtn')?.classList.toggle(
    'hidden',
    pageName !== 'inventory'
  );

  // Refresh inventory content when opening Inventory
  if (pageName === 'inventory' && $('inventoryTable')) {
    $('inventoryTable').innerHTML = table(filtered(), { actions: true });
  }
}
