/* SmartStock frontend script
   Use only Supabase Project URL + Publishable key.
   Never use secret/service_role key in browser code.
*/

const SUPABASE_CONFIG = {
  url: 'https://gcgedwwizyhcrclwusty.supabase.co',
  key: 'sb_publishable_5u-aTW63vTipZGlXT6nIGw_9IwnaDp3'
};

const isConfigured = () => {
  const url = SUPABASE_CONFIG.url.trim();
  const key = SUPABASE_CONFIG.key.trim();

  return /^https:\/\/[^\s]+\.supabase\.co\/?$/.test(url) &&
    key.length > 20 &&
    !url.includes('PASTE_') &&
    !key.includes('PASTE_');
};

const sb = (window.supabase && isConfigured())
  ? window.supabase.createClient(
      SUPABASE_CONFIG.url.trim().replace(/\/$/, ''),
      SUPABASE_CONFIG.key.trim()
    )
  : null;

const $ = (id) => document.getElementById(id);

let mode = 'login';
let inventory = [];
let movements = [];
let currentUser = null;
let busy = false;

const money = n =>
  '₹' + Number(n || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  });

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function setAuthMsg(msg) {
  if ($('authMessage')) $('authMessage').textContent = msg;
}

function setMode(m) {
  mode = m;
  $('loginTab')?.classList.toggle('active', m === 'login');
  $('signupTab')?.classList.toggle('active', m === 'signup');

  if ($('authSubmit')) {
    $('authSubmit').textContent =
      m === 'login' ? 'Login' : 'Create account';
  }

  setAuthMsg('');
}

function setupMessage() {
  setAuthMsg(
    'Setup needed: add your Supabase Project URL and Publishable/Anon public key at the top of script.js, then commit the file.'
  );
}

$('loginTab')?.addEventListener('click', () => setMode('login'));
$('signupTab')?.addEventListener('click', () => setMode('signup'));

$('authForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  if (!sb) {
    setupMessage();
    return;
  }

  const email = $('email').value.trim();
  const password = $('password').value;

  $('authSubmit').disabled = true;

  try {
    const result = mode === 'login'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password });

    if (result.error) throw result.error;

    if (mode === 'signup' && !result.data.session) {
      setAuthMsg(
        'Account created. Check your email to confirm, then login. If email confirmation is disabled, you can log in now.'
      );
      return;
    }

    if (result.data.session) {
      await showApp(result.data.session.user);
    }
  } catch (err) {
    setAuthMsg(err.message || 'Authentication failed.');
  } finally {
    $('authSubmit').disabled = false;
  }
});

async function showApp(user) {
  currentUser = user;
  $('authView')?.classList.add('hidden');
  $('appView')?.classList.remove('hidden');

  if ($('userEmail')) {
    $('userEmail').textContent = user.email || '';
  }

  await loadData();
}

async function signOut() {
  if (sb) await sb.auth.signOut();

  currentUser = null;
  $('appView')?.classList.add('hidden');
  $('authView')?.classList.remove('hidden');
  setMode('login');
}

$('logoutBtn')?.addEventListener('click', signOut);

function stockStatus(item) {
  const q = Number(item.quantity || 0);
  const min = Number(item.minimum_stock || 0);

  return q <= 0 ? 'out' : q <= min ? 'low' : 'good';
}

function stockBadge(item) {
  const s = stockStatus(item);

  return `<span class="badge ${s}">
    ${s === 'out' ? 'OUT OF STOCK' :
      s === 'low' ? 'LOW STOCK' : 'IN STOCK'}
  </span>`;
}

function table(items, { actions = false } = {}) {
  if (!items.length) {
    return '<div class="empty">No ingredients found. Add your first ingredient.</div>';
  }

  return `
    <table>
      <thead>
        <tr>
          <th>Ingredient</th>
          <th>Category</th>
          <th>Quantity</th>
          <th>Minimum</th>
          <th>Status</th>
          ${actions ? '<th>Actions</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${items.map(x => `
          <tr>
            <td><strong>${esc(x.item_name)}</strong></td>
            <td>${esc(x.category || '—')}</td>
            <td>${Number(x.quantity || 0)} ${esc(x.unit || '')}</td>
            <td>${Number(x.minimum_stock || 0)} ${esc(x.unit || '')}</td>
            <td>${stockBadge(x)}</td>
            ${actions ? `
              <td>
                <div class="actions">
                  <button class="small-btn"
                    onclick="editItem('${esc(x.id)}')">Edit</button>
                  <button class="small-btn"
                    onclick="adjustItem('${esc(x.id)}')">Update</button>
                  <button class="small-btn danger"
                    onclick="deleteItem('${esc(x.id)}')">Delete</button>
                </div>
              </td>` : ''}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function loadData() {
  if (!sb || !currentUser) return;

  try {
    const [i, m] = await Promise.all([
      sb.from('inventory').select('*').order('item_name'),
      sb.from('stock_movements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)
    ]);

    if (i.error) throw i.error;
    if (m.error) throw m.error;

    inventory = i.data || [];
    movements = m.data || [];

    renderAll();
  } catch (err) {
    toast('Data load error: ' + err.message);
    console.error('SmartStock loadData:', err);
  }
}

function filtered() {
  const q = ($('search')?.value || '').trim().toLowerCase();

  return inventory.filter(x =>
    !q || [x.item_name, x.category]
      .join(' ')
      .toLowerCase()
      .includes(q)
  );
}

function renderAlerts() {
  let alerts = [];

  inventory
    .filter(x => stockStatus(x) === 'out')
    .forEach(x => alerts.push(`
      <div class="alert red">
        <strong>Out of stock:</strong> ${esc(x.item_name)} — please replenish.
      </div>
    `));

  inventory
    .filter(x => stockStatus(x) === 'low')
    .forEach(x => alerts.push(`
      <div class="alert">
        <strong>Low stock:</strong> ${esc(x.item_name)} —
        ${Number(x.quantity)} ${esc(x.unit)} remaining
        (minimum ${Number(x.minimum_stock)}).
      </div>
    `));

  if ($('alerts')) $('alerts').innerHTML = alerts.join('');
}

function renderHistory() {
  if (!$('historyTable')) return;

  if (!movements.length) {
    $('historyTable').innerHTML =
      '<div class="empty">No stock activity recorded yet.</div>';
    return;
  }

  $('historyTable').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Ingredient</th>
          <th>Action</th>
          <th>Qty</th>
          <th>Note</th>
        </tr>
      </thead>
      <tbody>
        ${movements.map(m => {
          const item = inventory.find(i => i.id === m.inventory_id);

          return `
            <tr>
              <td>${new Date(m.created_at).toLocaleString()}</td>
              <td>${esc(item?.item_name || 'Ingredient')}</td>
              <td>${esc(m.action)}</td>
              <td>${Number(m.quantity)} ${esc(m.unit || '')}</td>
              <td>${esc(m.note || '—')}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function renderAll() {
  const lows = inventory.filter(x => stockStatus(x) === 'low');
  const outs = inventory.filter(x => stockStatus(x) === 'out');

  if ($('totalItems')) $('totalItems').textContent = inventory.length;
  if ($('lowCount')) $('lowCount').textContent = lows.length;
  if ($('outCount')) $('outCount').textContent = outs.length;

  if ($('stockValue')) {
    $('stockValue').textContent = money(
      inventory.reduce(
        (sum, x) =>
          sum + Number(x.quantity || 0) * Number(x.unit_cost || 0),
        0
      )
    );
  }

  if ($('dashboardTable')) {
    $('dashboardTable').innerHTML = table(inventory.slice(0, 8));
  }

  if ($('inventoryTable')) {
    $('inventoryTable').innerHTML = table(filtered(), { actions: true });
  }

  if ($('reportCount')) $('reportCount').textContent = inventory.length;

  if ($('wasteTotal')) {
    $('wasteTotal').textContent = movements
      .filter(x => x.action === 'waste')
      .reduce((sum, x) => sum + Number(x.quantity || 0), 0)
      .toLocaleString();
  }

  if ($('reportTable')) $('reportTable').innerHTML = table(inventory);

  renderHistory();
  renderAlerts();
}

$('search')?.addEventListener('input', () => {
  if ($('inventoryTable')) {
    $('inventoryTable').innerHTML = table(filtered(), { actions: true });
  }
});

/* FIXED NAVIGATION */
function go(page) {
  const requested = String(page || '').trim();
  const pageName = requested.replace(/Page$/, '');
  const targetId = pageName + 'Page';

  document.querySelectorAll('.page').forEach(p => {
    p.classList.add('hidden');
  });

  const target = $(targetId);

  if (target) {
    target.classList.remove('hidden');
  } else {
    console.error('SmartStock: Page not found:', targetId);
    return;
  }

  document.querySelectorAll('.nav').forEach(n => {
    const navPage = String(n.dataset.page || '').replace(/Page$/, '');
    n.classList.toggle('active', navPage === pageName);
  });

  const titles = {
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    history: 'Stock History',
    reports: 'Reports'
  };

  if ($('pageTitle')) {
    $('pageTitle').textContent =
      titles[pageName] ||
      pageName.charAt(0).toUpperCase() + pageName.slice(1);
  }

  $('addItemBtn')?.classList.toggle(
    'hidden',
    pageName !== 'inventory'
  );

  if (pageName === 'inventory' && $('inventoryTable')) {
    $('inventoryTable').innerHTML = table(filtered(), { actions: true });
  }
}

document.querySelectorAll('.nav')
  .forEach(n => n.addEventListener('click', () => go(n.dataset.page)));

document.querySelectorAll('[data-go]')
  .forEach(n => n.addEventListener('click', () => go(n.dataset.go)));

$('addItemBtn')?.addEventListener('click', () => openItem());
$('closeDialog')?.addEventListener('click', () => $('itemDialog')?.close());
$('closeAdjust')?.addEventListener('click', () => $('adjustDialog')?.close());

function openItem(x) {
  $('itemForm')?.reset();
  $('itemId').value = x?.id || '';
  $('dialogTitle').textContent = x ? 'Edit ingredient' : 'Add ingredient';
  $('itemName').value = x?.item_name || '';
  $('itemCategory').value = x?.category || '';
  $('itemQuantity').value = x?.quantity ?? 0;
  $('itemUnit').value = x?.unit || '';
  $('itemMin').value = x?.minimum_stock ?? 5;
  $('itemCost').value = x?.unit_cost ?? 0;
  $('formMessage').textContent = '';
  $('itemDialog').showModal();
}

window.editItem = id => {
  const x = inventory.find(i => String(i.id) === String(id));
  if (x) openItem(x);
};

$('itemForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  if (!sb || !currentUser) {
    $('formMessage').textContent =
      'Please login and check Supabase configuration.';
    return;
  }

  const id = $('itemId').value;

  const payload = {
    item_name: $('itemName').value.trim(),
    category: $('itemCategory').value.trim(),
    quantity: Number($('itemQuantity').value),
    unit: $('itemUnit').value.trim(),
    minimum_stock: Number($('itemMin').value),
    unit_cost: Number($('itemCost').value)
  };

  try {
    const r = id
      ? await sb.from('inventory')
          .update(payload)
          .eq('id', id)
          .eq('owner_id', currentUser.id)
          .select()
          .single()
      : await sb.from('inventory')
          .insert({ ...payload, owner_id: currentUser.id })
          .select()
          .single();

    if (r.error) throw r.error;

    if (!id && payload.quantity > 0) {
      await addMovement(
        r.data.id,
        'initial',
        payload.quantity,
        payload.unit,
        'Initial quantity'
      );
    }

    $('itemDialog').close();
    await loadData();
    toast(id ? 'Ingredient updated' : 'Ingredient added');
  } catch (err) {
    $('formMessage').textContent = err.message;
    console.error(err);
  }
});

window.deleteItem = async id => {
  const x = inventory.find(i => String(i.id) === String(id));

  if (!x || !confirm(`Delete ${x.item_name}?`)) return;

  try {
    const r = await sb.from('inventory')
      .delete()
      .eq('id', id)
      .eq('owner_id', currentUser.id);

    if (r.error) throw r.error;

    await loadData();
    toast('Ingredient deleted');
  } catch (err) {
    toast('Delete failed: ' + err.message);
  }
};

window.adjustItem = id => {
  const x = inventory.find(i => String(i.id) === String(id));
  if (!x) return;

  $('adjustForm').reset();
  $('adjustId').value = id;
  $('adjustItemName').textContent =
    `${x.item_name} · current ${x.quantity} ${x.unit}`;
  $('adjustMessage').textContent = '';
  $('adjustDialog').showModal();
};

async function addMovement(inventoryId, action, quantity, unit, note) {
  const r = await sb.from('stock_movements').insert({
    inventory_id: inventoryId,
    owner_id: currentUser.id,
    action,
    quantity,
    unit,
    note
  });

  if (r.error) throw r.error;

  if (action === 'waste') {
    const w = await sb.from('waste_records').insert({
      inventory_id: inventoryId,
      owner_id: currentUser.id,
      quantity,
      unit,
      reason: note || 'Waste recorded'
    });

    if (w.error) throw w.error;
  }
}

$('adjustForm')?.addEventListener('submit', async e => {
  e.preventDefault();

  const id = $('adjustId').value;
  const x = inventory.find(i => String(i.id) === String(id));
  const qty = Number($('adjustQty').value);
  const action = $('adjustAction').value;

  if (!x) return;

  if (qty <= 0) {
    $('adjustMessage').textContent =
      'Enter a quantity greater than zero.';
    return;
  }

  if (action !== 'add' && qty > Number(x.quantity)) {
    $('adjustMessage').textContent =
      'Quantity cannot be greater than current stock.';
    return;
  }

  const newQty = action === 'add'
    ? Number(x.quantity) + qty
    : Number(x.quantity) - qty;

  try {
    const u = await sb.from('inventory')
      .update({
        quantity: newQty,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('owner_id', currentUser.id);

    if (u.error) throw u.error;

    await addMovement(
      id,
      action,
      qty,
      x.unit,
      $('adjustNote').value.trim()
    );

    $('adjustDialog').close();
    await loadData();
    toast('Stock quantity updated');
  } catch (err) {
    $('adjustMessage').textContent = err.message;
    console.error(err);
  }
});

/* STARTUP + AUTH SESSION */
(async () => {
  if (!sb) {
    setupMessage();
    console.warn(
      'SmartStock: Supabase configuration is missing or malformed.'
    );
    return;
  }

  try {
    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    if (data.session) {
      await showApp(data.session.user);
    }

    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        currentUser = null;
        $('appView')?.classList.add('hidden');
        $('authView')?.classList.remove('hidden');
      } else if (session && !currentUser) {
        showApp(session.user);
      }
    });
  } catch (err) {
    setAuthMsg('Supabase connection error: ' + err.message);
    console.error(err);
  }
})();
