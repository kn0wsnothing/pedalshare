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
  ['Harbour City Bike', 'Upright frame for errands and waterfront rides.', 850, 60, 'Central and Western', 'photo-1485965120184-e220f721d03e'],
  ['Peak Trail Bike', 'Wide tyres for rougher surfaces and weekend trails.', 1450, 95, 'Central and Western', 'photo-1511994298241-608e28f14fde'],
  ['Coast Road Bike', 'Drop handlebars and a light frame for longer rides.', 1200, 80, 'Southern', 'photo-1532298229144-0ec0c57515c7'],
  ['Sha Tin Hybrid', 'Flat handlebars for riverside paths and daily trips.', 980, 65, 'Sha Tin', 'photo-1485965120184-e220f721d03e'],
  ['Tai Mo Shan Hardtail', 'Front suspension and grippy tyres for trail rides.', 1650, 105, 'Tsuen Wan', 'photo-1511994298241-608e28f14fde'],
  ['Tseung Kwan O Commuter', 'An upright everyday bike with room for a rear bag.', 920, 65, 'Sai Kung', 'photo-1485965120184-e220f721d03e'],
  ['Lantau Gravel Bike', 'Drop bars and wider tyres for mixed surfaces.', 1380, 90, 'Islands', 'photo-1532298229144-0ec0c57515c7'],
  ['Tolo Harbour Touring Bike', 'A steady ride for longer trips with luggage.', 1100, 75, 'Tai Po', 'photo-1532298229144-0ec0c57515c7'],
  ['Tai Po Trail Bike', 'A compact trail bike with low gearing for climbs.', 1280, 85, 'Tai Po', 'photo-1511994298241-608e28f14fde'],
].map(([name, description, buyPrice, dailyRate, district, photo]) => (
  { name, description, buyPrice, dailyRate, district, photo: stockPhoto(photo) }
));

const mechanics = [
  ['Harbour Cycle Repair', 'Puncture repairs and routine tune-ups in Kennedy Town.', 'From HK$120', 'https://immaterieelerfgoed.be/files/attachments/.5036/wl1200hp1200q85_fietsenmaker_C_Jorge_Royan_CC_BY_SA_3_0.jpg', 'Two mechanics repairing a bicycle'],
  ['Kowloon Bike Bench', 'Brake adjustments, gear indexing, and drivetrain service.', 'From HK$150', 'https://bikeclinique.com/cdn/shop/files/DSC_9063.webp?width=1000', 'Mechanic inspecting a bicycle in a workshop'],
  ['New Territories Cycle Works', 'Wheel checks and maintenance for bikes that see regular trail use.', 'From HK$180', 'https://www.newground.at/bikestoriesvbg/img/bike%26vbg/radwerk_l.haemmerle.jpg', 'Mechanics at work in a bike repair shop'],
];

mechanics.push(
  ['Tai Po Wheel Works', 'Wheel truing and spoke replacement near the cycle track.', 'From HK$140', ...mechanics[0].slice(3)],
  ['Sai Kung Bike Service', 'Hydraulic brake bleeding and pre-ride safety checks.', 'From HK$170', ...mechanics[1].slice(3)],
  ['Sha Tin Cycle Workshop', 'Chain replacements and seasonal tune-ups.', 'From HK$130', ...mechanics[2].slice(3)],
  ['Tsuen Wan Bike Care', 'Flat tyre repairs, cable replacements, and brake checks.', 'From HK$110', ...mechanics[0].slice(3)],
  ['Lantau Cycle Service', 'Drivetrain cleaning and repairs for touring bikes.', 'From HK$160', ...mechanics[1].slice(3)],
  ['Tseung Kwan O Bike Bench', 'Bike assembly and general servicing.', 'From HK$150', ...mechanics[2].slice(3)],
);

function setupCards(kind, renderCard) {
  const row = $(kind + '-cards');
  const more = document.createElement('div');
  more.className = 'more-cards';
  more.innerHTML = `<button type="button" class="secondary">Show more ${kind}s</button>`;
  const showMore = more.firstElementChild;
  let entries = [];
  let shown = 0;

  function appendBatch() {
    const scrollPosition = row.scrollLeft;
    const batch = entries.slice(shown, shown + 3);
    row.append(more);
    more.insertAdjacentHTML('beforebegin', batch.map(renderCard).join(''));
    if (shown > 0) {
      // The new batch occupies the former position of the button.
      row.focus({ preventScroll: true });
    }
    shown += batch.length;
    if (shown === entries.length) more.remove();
    row.scrollLeft = scrollPosition;
    $(kind + '-status').textContent = `Showing ${shown} of ${entries.length} ${kind}s.`;
    updateArrows();
  }

  const arrows = [...document.querySelectorAll(`[aria-controls="${row.id}"]`)];
  function updateArrows() {
    arrows[0].disabled = row.scrollLeft <= 1;
    arrows[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
  }

  for (const arrow of arrows) {
    arrow.addEventListener('click', () => {
      const card = row.firstElementChild;
      if (!card) return;
      const gap = parseFloat(getComputedStyle(row).columnGap);
      row.scrollLeft += Number(arrow.dataset.scroll) * (card.getBoundingClientRect().width + gap);
    });
  }
  row.addEventListener('scroll', updateArrows, { passive: true });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(updateArrows).observe(row);
  } else {
    window.addEventListener('resize', updateArrows);
  }
  showMore.addEventListener('click', appendBatch);
  return (results) => {
    entries = results;
    shown = 0;
    row.replaceChildren();
    row.scrollLeft = 0;
    appendBatch();
  };
}

const money = (amount) => 'HK$' + amount.toLocaleString('en-HK');

function renderCard({ name, description, photo, alt = name }, details, actions) {
  return `
    <article>
      <img class="card-image" src="${photo}" alt="${alt}" loading="lazy">
      <div class="card-body">
        <h3>${name}</h3>
        <p>${description}</p>
        ${details}
        <div class="actions">${actions.map((action) =>
          `<button data-action="complete" data-level="basic">${action}</button>`).join('')}</div>
      </div>
    </article>`;
}

const marketMode = $('market-mode');
const budget = $('market-budget');
const district = $('market-district');
const days = $('rental-days');

function rentalDays() {
  return Number(days.value) || 1;
}

function rentalTotal(rate) {
  const duration = rentalDays();
  return `${money(rate * duration)} for ${duration} ${duration === 1 ? 'day' : 'days'}`;
}

const showBikes = setupCards('bike', (bike) => renderCard(bike, `
  <dl class="bike-prices">
    <div><dt>Buy</dt><dd>${money(bike.buyPrice)}</dd></div>
    <div><dt>Rent</dt><dd>${money(bike.dailyRate)} / day</dd></div>
    <div><dt>Rental total</dt><dd data-daily-rate="${bike.dailyRate}">${rentalTotal(bike.dailyRate)}</dd></div>
  </dl>
  <p class="pickup">Pickup in ${bike.district}</p>`,
  marketMode.value === 'rent' ? ['Rent bike', 'Buy bike'] : ['Buy bike', 'Rent bike']));

function filterBikes() {
  const renting = marketMode.value === 'rent';
  const priceKey = renting ? 'dailyRate' : 'buyPrice';
  const limit = Number(budget.value);
  const results = bikes.filter((bike) =>
    (!limit || bike[priceKey] <= limit) && (!district.value || bike.district === district.value));
  showBikes(results);
  $('bike-empty').hidden = results.length > 0;
}

function updateBudget() {
  const renting = marketMode.value === 'rent';
  const limits = renting ? [65, 85, 100] : [900, 1100, 1400];
  budget.replaceChildren(new Option('Any budget', ''),
    ...limits.map((limit) => new Option(`Up to ${money(limit)}${renting ? ' / day' : ''}`, limit)));
  filterBikes();
}

for (const name of [...new Set(bikes.map((bike) => bike.district))].sort()) {
  district.add(new Option(name, name));
}
marketMode.addEventListener('change', updateBudget);
budget.addEventListener('change', filterBikes);
district.addEventListener('change', filterBikes);
days.addEventListener('change', () => {
  for (const total of $('bike-cards').querySelectorAll('[data-daily-rate]')) {
    total.textContent = rentalTotal(Number(total.dataset.dailyRate));
  }
});
updateBudget();

const showMechanics = setupCards('mechanic', ([name, description, price, photo, alt]) =>
  renderCard({ name, description, photo, alt }, `<p><strong>${price}</strong></p>`, ['Book mechanic']));
showMechanics(mechanics);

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
    : 'Subscribe to buy or rent bikes and book mechanics.';
  $('studio-pro-note').hidden = membership === 'pro';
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

const drawing = $('drawing');
const preview = $('preview');
const marks = document.createElement('canvas');
marks.width = drawing.width;
marks.height = drawing.height;
const strokes = [];
const undone = [];
let activeStroke = null;
let drawingTool = 'brush';
let studioFrame = 0;

function bikeGeometry() {
  const base = $('base').value;
  const front = 398;
  const rear = 122;
  const axle = 209;
  const seat = [211, base === 'Trail' ? 121 : 107];
  const head = [343, base === 'City' ? 131 : 106];
  const crank = [252, 209];
  const frame = [[rear, axle], seat, [head[0], head[1] + (base === 'City' ? 29 : 0)], crank, [rear, axle]];
  return { base, front, rear, axle, seat, head, crank, frame };
}

function drawSideView() {
  const ctx = drawing.getContext('2d');
  const { base, front, rear, axle, seat, head, crank, frame } = bikeGeometry();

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

  const seatTube = [seat, crank];
  ctx.clearRect(0, 0, drawing.width, drawing.height);
  ctx.lineCap = 'round';
  for (const wheel of [rear, front]) {
    ring(wheel, axle, 65, '#edf0e7', base === 'Trail' ? 12 : 6);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
      line([[wheel, axle], [wheel + Math.cos(angle) * 60, axle + Math.sin(angle) * 60]], '#9eaaa3', 1);
    }
  }
  line(frame, '#151b19', 15);
  line(seatTube, '#151b19', 15);
  line(frame, $('paint').value, 10);
  line(seatTube, $('paint').value, 10);
  const pattern = $('pattern').value;
  if (pattern === 'Striped' || pattern === 'Dotted') {
    ctx.setLineDash(pattern === 'Striped' ? [6, 11] : [1, 8]);
    line(frame, '#fff', 3);
    line(seatTube, '#fff', 3);
    ctx.setLineDash([]);
  }
  if (pattern === 'Two-tone') {
    line([seat, frame[2]], '#ffd75c', 8);
    line(seatTube, '#ffd75c', 8);
  }

  ctx.drawImage(marks, 0, 0);
  line([[front, axle], head, [325, 75], [base === 'Road' ? 366 : 351, 75]], '#edf0e7', 7);
  if (base === 'Road') line([[366, 75], [374, 91], [360, 99]], '#edf0e7', 7);
  line([seat, [202, 78]], '#edf0e7', 6);
  line([[180, 78], [221, 78]], '#edf0e7', 10);
  ring(...crank, 17, '#edf0e7', 4);
  if ($('rack').checked) line([[100, 125], [189, 125], [rear, axle]], '#edf0e7', 5);
  if ($('light').checked) line([[350, 104], [372, 104]], '#ffe26b', 9);
}

const rotation = $('rotation');
function renderPreview() {
  const ctx = preview.getContext('2d');
  const { base, front, rear, axle, seat, head, crank, frame } = bikeGeometry();
  const angle = Number(rotation.value) * Math.PI / 180;
  const yaw = Math.sin(angle);
  const facing = Math.cos(angle);
  const paint = $('paint').value;
  const pattern = $('pattern').value;
  const segments = [];

  // Rotate model coordinates around the vertical axis, then project from above.
  function project([x, y, z = 0]) {
    const horizontal = (x - 260) * facing + z * yaw;
    const depth = z * facing - (x - 260) * yaw;
    const scale = 620 / (620 - depth);
    return { x: 260 + horizontal * scale, y: 155 + (y - 155 + depth * 0.32) * scale, depth, scale };
  }

  function tube(points, width, color) {
    const projected = points.map(project);
    for (let index = 1; index < projected.length; index += 1) {
      const start = projected[index - 1];
      const end = projected[index];
      segments.push({ start, end, width, color, depth: (start.depth + end.depth) / 2 });
    }
  }

  const tireWidth = base === 'Trail' ? 14 : 8;
  for (const wheel of [rear, front]) {
    for (const side of [-1, 0, 1]) {
      const ring = Array.from({ length: 49 }, (_, step) => {
        const radians = step * Math.PI / 24;
        return [wheel + Math.cos(radians) * 64, axle + Math.sin(radians) * 64, side * tireWidth / 2];
      });
      tube(ring, side ? tireWidth / 2 : tireWidth, side ? '#7b8d88' : '#263735');
    }
    for (let step = 0; step < 12; step += 1) {
      const radians = step * Math.PI / 6;
      tube([[wheel, axle, step % 2 ? 11 : -11],
        [wheel + Math.cos(radians) * 60, axle + Math.sin(radians) * 60]], 1.4, '#c6d6cf');
    }
    tube([[wheel, axle, -16], [wheel, axle, 16]], 7, '#e7eee8');
    for (const side of [-1, 1]) {
      tube(wheel === front ? [head, [wheel, axle, side * 17]]
        : [seat, [wheel, axle, side * 17], crank], 7, paint);
    }
  }

  const frameTubes = [[seat, frame[2]], [frame[2], crank], [seat, crank]];
  for (const [index, [start, end]] of frameTubes.entries()) {
    tube([start, end], 11, pattern === 'Two-tone' && index !== 1 ? '#ffd75c' : paint);
    if (pattern === 'Striped' || pattern === 'Dotted') {
      for (let step = 1; step < 10; step += 1) {
        const t = step / 10;
        const x = start[0] + (end[0] - start[0]) * t;
        const y = start[1] + (end[1] - start[1]) * t;
        const length = pattern === 'Striped' ? 0.04 : 0.01;
        const offset = facing >= 0 ? 5 : -5;
        tube([[x, y, offset], [x + (end[0] - start[0]) * length, y + (end[1] - start[1]) * length, offset]], 3, '#fff');
      }
    }
  }

  tube([seat, [200, 80]], 6, '#c6d6cf');
  tube([[179, 78], [221, 78]], 11, '#293533');
  tube([head, [327, 78], [347, 76]], 7, '#c6d6cf');
  tube([[347, 76, -28], [339, 79], [347, 76, 28]], 7, '#d4e1db');
  for (const side of [-1, 1]) {
    if (base === 'Road') tube([[347, 76, side * 28], [358, 87, side * 29], [344, 97, side * 29]], 6, '#d4e1db');
    tube([[252, 209, side * 10], [252 + side * 12, 209 + side * 13, side * 16],
      [252 + side * 12, 209 + side * 13, side * 28]], 6, '#d4e1db');
    if ($('rack').checked) tube([[101, 125, side * 16], [188, 125, side * 16], [rear, axle, side * 16]], 5, '#d4e1db');
  }
  if ($('light').checked) tube([[350, 104], [368, 104]], 9, '#ffe26b');

  ctx.clearRect(0, 0, preview.width, preview.height);
  ctx.lineCap = 'round';
  segments.sort((a, b) => a.depth - b.depth);
  for (const { start, end, width, color } of segments) {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.lineWidth = width * (start.scale + end.scale) / 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  // Project the transparent ink layer with the same camera as the frame.
  for (let x = 0; x < marks.width; x += 2) {
    const left = project([x, 0]);
    const right = project([x + 2, 0]);
    ctx.save();
    ctx.transform((right.x - left.x) / 2, (right.y - left.y) / 2, 0, left.scale, left.x, left.y);
    ctx.drawImage(marks, x, 0, 2, marks.height, 0, 0, 2, marks.height);
    ctx.restore();
  }
}

let previewDrag = null;
preview.addEventListener('pointerdown', (event) => {
  if (previewDrag || event.button !== 0) return;
  preview.setPointerCapture(event.pointerId);
  previewDrag = { pointer: event.pointerId, x: event.clientX, angle: Number(rotation.value) };
});
preview.addEventListener('pointermove', (event) => {
  if (previewDrag?.pointer !== event.pointerId) return;
  const angle = Math.round(previewDrag.angle + (event.clientX - previewDrag.x) * 360 / preview.clientWidth);
  rotation.value = ((angle + 180) % 360 + 360) % 360 - 180;
  renderPreview();
});
preview.addEventListener('lostpointercapture', (event) => {
  if (previewDrag?.pointer === event.pointerId) previewDrag = null;
});

function renderStudio() {
  cancelAnimationFrame(studioFrame);
  studioFrame = 0;
  const ctx = marks.getContext('2d');
  ctx.clearRect(0, 0, marks.width, marks.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { tool, color, points } of strokes) {
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = tool === 'eraser' ? 20 : 6;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    if (points.length === 1) ctx.lineTo(points[0][0] + 0.01, points[0][1]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  drawSideView();
  renderPreview();
  $('undo').disabled = !strokes.length || Boolean(activeStroke);
  $('redo').disabled = !undone.length || Boolean(activeStroke);
}

function drawingPoint(event) {
  const bounds = drawing.getBoundingClientRect();
  return [
    (event.clientX - bounds.left) * drawing.width / bounds.width,
    (event.clientY - bounds.top) * drawing.height / bounds.height,
  ];
}

drawing.addEventListener('pointerdown', (event) => {
  if (activeStroke || event.button !== 0) return;
  drawing.setPointerCapture(event.pointerId);
  activeStroke = { pointer: event.pointerId, tool: drawingTool, color: $('ink').value, points: [drawingPoint(event)] };
  strokes.push(activeStroke);
  renderStudio();
});

drawing.addEventListener('pointermove', (event) => {
  if (activeStroke?.pointer !== event.pointerId) return;
  activeStroke.points.push(drawingPoint(event));
  if (!studioFrame) studioFrame = requestAnimationFrame(renderStudio);
});

function finishStroke(event) {
  if (activeStroke?.pointer !== event.pointerId) return;
  if (event.type === 'pointerup') {
    activeStroke.points.push(drawingPoint(event));
    undone.length = 0;
  } else {
    strokes.pop();
  }
  activeStroke = null;
  renderStudio();
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  drawing.addEventListener(type, finishStroke);
}

for (const tool of ['brush', 'eraser']) {
  $(tool).addEventListener('click', () => {
    drawingTool = tool;
    $('brush').setAttribute('aria-pressed', tool === 'brush');
    $('eraser').setAttribute('aria-pressed', tool === 'eraser');
    drawing.classList.toggle('erasing', tool === 'eraser');
  });
}

$('undo').addEventListener('click', () => {
  undone.push(strokes.pop());
  renderStudio();
});
$('redo').addEventListener('click', () => {
  strokes.push(undone.pop());
  renderStudio();
});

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

$('studio-content').addEventListener('input', (event) => {
  if (event.target === rotation) renderPreview();
  else renderStudio();
});
renderMembership();
renderStudio();
