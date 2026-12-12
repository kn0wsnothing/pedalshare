const $ = (id) => document.getElementById(id);
const prices = { basic: 75, pro: 90 };
const planNames = { basic: 'Basic', pro: 'PRO' };
const modal = $('modal');
const dialogBody = $('dialog-body');
let membership = readPreference('plan');
let checkoutTimer;

function readPreference(key) {
  try {
    return localStorage.getItem('pedalshare-' + key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem('pedalshare-' + key, value);
  } catch {
    // The demo can still run when browser storage is unavailable.
  }
}

const stockPhoto = (id) =>
  'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=720&q=80';

const bikes = [
  ['Harbour City Bike', 'Upright frame for errands and waterfront rides.', 'HK$850 to buy · HK$60/day to rent', stockPhoto('photo-1485965120184-e220f721d03e')],
  ['Peak Trail Bike', 'Wide tyres for rougher surfaces and weekend trails.', 'HK$1,450 to buy · HK$95/day to rent', stockPhoto('photo-1511994298241-608e28f14fde')],
  ['Coast Road Bike', 'Drop handlebars and a light frame for longer rides.', 'HK$1,200 to buy · HK$80/day to rent', stockPhoto('photo-1532298229144-0ec0c57515c7')],
];

const mechanics = [
  ['Harbour Cycle Repair', 'Puncture repairs and routine tune-ups in Kennedy Town.', 'From HK$120', 'https://immaterieelerfgoed.be/files/attachments/.5036/wl1200hp1200q85_fietsenmaker_C_Jorge_Royan_CC_BY_SA_3_0.jpg', 'Two mechanics repairing a bicycle'],
  ['Kowloon Bike Bench', 'Brake adjustments, gear indexing, and drivetrain service.', 'From HK$150', 'https://bikeclinique.com/cdn/shop/files/DSC_9063.webp?width=1000', 'Mechanic inspecting a bicycle in a workshop'],
  ['New Territories Cycle Works', 'Wheel checks and maintenance for bikes that see regular trail use.', 'From HK$180', 'https://www.newground.at/bikestoriesvbg/img/bike%26vbg/radwerk_l.haemmerle.jpg', 'Mechanics at work in a bike repair shop'],
];

function renderCards(target, entries, actions) {
  $(target).innerHTML = entries.map(([name, description, price, photo, alt]) => `
    <article>
      <img class="card-image" src="${photo}" alt="${alt ?? name}" loading="lazy">
      <div class="card-body">
        <h3>${name}</h3>
        <p>${description}</p>
        <p><strong>${price}</strong></p>
        <div class="actions">${actions.map((action) =>
          `<button data-action="complete" data-level="basic">${action}</button>`).join('')}</div>
      </div>
    </article>`).join('');
}

function applyTheme() {
  document.documentElement.dataset.theme = $('theme').value;
  savePreference('theme', $('theme').value);
}

function formatPrice(plan, interval) {
  const amount = interval === 'yearly' ? prices[plan] * 12 * 0.85 : prices[plan];
  return 'HK$' + amount.toLocaleString('en-HK') + (interval === 'yearly' ? ' / year' : ' / month');
}

function renderMembership() {
  $('membership').textContent = planNames[membership]
    ? 'Current membership: ' + planNames[membership]
    : 'Subscribe to buy, rent, book mechanics, or use the studio.';
  $('studio-lock').hidden = membership === 'pro';
  $('studio-content').hidden = membership !== 'pro';
  for (const plan of Object.keys(prices)) {
    $(plan + '-price').textContent = formatPrice(plan, $('billing').value);
    const button = document.querySelector('[data-plan="' + plan + '"]');
    button.disabled = membership === plan;
    button.textContent = membership === plan ? 'Current plan' : 'Choose ' + planNames[plan];
  }
}

function showDialog(title, content) {
  $('dialog-title').textContent = title;
  dialogBody.innerHTML = content;
  if (!modal.open) modal.showModal();
}

function showProjectNotice() {
  showDialog('Class project', '<p>Sorry, this is built for a business project for a class, thanks for using this website though!</p>');
}

function checkout(plan) {
  const interval = $('billing').value;
  showDialog('Simulated checkout', `
    <p>${planNames[plan]} · ${formatPrice(plan, interval)}</p>
    <p>No payment details are needed for this demo.</p>
    <button id="purchase">Buy membership</button>`);
  $('purchase').addEventListener('click', () => {
    $('purchase').disabled = true;
    $('purchase').textContent = 'Loading...';
    checkoutTimer = window.setTimeout(() => {
      if (!modal.open) return;
      membership = plan;
      savePreference('plan', plan);
      renderMembership();
      showDialog('Purchase complete!', '<p role="status">Your simulated membership is active.</p>');
    }, 650);
  });
}

function runAction(action, level) {
  if (membership !== 'pro' && (membership !== 'basic' || level === 'pro')) {
    const required = level === 'pro' ? 'PRO' : 'Basic or PRO';
    showDialog('Membership required', `<p>Choose ${required} to use this feature.</p><a class="button" href="#plans" id="view-plans">View membership</a>`);
    $('view-plans').addEventListener('click', () => modal.close());
    return;
  }

  if (action === 'complete') {
    showProjectNotice();
    return;
  }

  const isBike = action === 'bike-listing';
  showDialog(isBike ? 'List a bike' : 'List as a mechanic', `
    <form id="listing-form">
      <label>${isBike ? 'Bike name' : 'Service name'} <input required></label>
      <label>Price in HKD <input type="number" min="1" required></label>
      <button type="submit">Confirm listing</button>
    </form>`);
  $('listing-form').addEventListener('submit', (event) => {
    event.preventDefault();
    showProjectNotice();
  });
}

function drawBike() {
  const canvas = $('preview');
  const ctx = canvas.getContext('2d');
  const base = $('base').value;
  const front = 398;
  const rear = 122;
  const axle = 209;
  const seat = [211, base === 'Trail' ? 121 : 107];
  const head = [343, base === 'City' ? 131 : 106];
  const crank = [252, 209];

  function line(points, color, width) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }

  function ring(x, y, radius, color, width) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  for (const wheel of [rear, front]) {
    ring(wheel, axle, 65, '#edf0e7', base === 'Trail' ? 12 : 6);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
      line([[wheel, axle], [wheel + Math.cos(angle) * 60, axle + Math.sin(angle) * 60]], '#9eaaa3', 1);
    }
  }
  line([[rear, axle], seat, [head[0], head[1] + (base === 'City' ? 29 : 0)], crank, [rear, axle]], '#151b19', 15);
  line([seat, crank], '#151b19', 15);
  const frame = [[rear, axle], seat, [head[0], head[1] + (base === 'City' ? 29 : 0)], crank, [rear, axle]];
  line(frame, $('paint').value, 10);
  line([seat, crank], $('paint').value, 10);
  if ($('pattern').value === 'Striped') {
    ctx.setLineDash([6, 11]);
    line(frame, '#fff', 3);
    line([seat, crank], '#fff', 3);
    ctx.setLineDash([]);
  }
  line([[front, axle], head, [325, 75], [base === 'Road' ? 366 : 351, 75]], '#edf0e7', 7);
  if (base === 'Road') line([[366, 75], [374, 91], [360, 99]], '#edf0e7', 7);
  line([seat, [202, 78]], '#edf0e7', 6);
  line([[180, 78], [221, 78]], '#edf0e7', 10);
  ring(...crank, 17, '#edf0e7', 4);
  if ($('rack').checked) line([[100, 125], [189, 125], [rear, axle]], '#edf0e7', 5);
  if ($('light').checked) line([[350, 104], [372, 104]], '#ffe26b', 9);
}

renderCards('bike-cards', bikes, ['Buy bike', 'Rent bike']);
renderCards('mechanic-cards', mechanics, ['Book mechanic']);
const theme = readPreference('theme');
if (['light', 'dark', 'sporty'].includes(theme)) $('theme').value = theme;
applyTheme();
$('theme').addEventListener('change', applyTheme);
$('billing').addEventListener('change', renderMembership);
modal.addEventListener('close', () => window.clearTimeout(checkoutTimer));

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.plan) checkout(button.dataset.plan);
  if (button.dataset.action) runAction(button.dataset.action, button.dataset.level);
});

$('studio-content').addEventListener('input', drawBike);
renderMembership();
drawBike();
