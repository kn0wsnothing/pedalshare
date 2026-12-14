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

bikes.push(
  ['Sha Tin Hybrid', 'Flat handlebars for riverside paths and daily trips.', 'HK$980 to buy · HK$65/day to rent', bikes[0][3]],
  ['Tai Mo Shan Hardtail', 'Front suspension and grippy tyres for trail rides.', 'HK$1,650 to buy · HK$105/day to rent', bikes[1][3]],
  ['Tseung Kwan O Commuter', 'An upright everyday bike with room for a rear bag.', 'HK$920 to buy · HK$65/day to rent', bikes[0][3]],
  ['Lantau Gravel Bike', 'Drop bars and wider tyres for mixed surfaces.', 'HK$1,380 to buy · HK$90/day to rent', bikes[2][3]],
  ['Tolo Harbour Touring Bike', 'A steady ride for longer trips with luggage.', 'HK$1,100 to buy · HK$75/day to rent', bikes[2][3]],
  ['Tai Po Trail Bike', 'A compact trail bike with low gearing for climbs.', 'HK$1,280 to buy · HK$85/day to rent', bikes[1][3]],
);

mechanics.push(
  ['Tai Po Wheel Works', 'Wheel truing and spoke replacement near the cycle track.', 'From HK$140', ...mechanics[0].slice(3)],
  ['Sai Kung Bike Service', 'Hydraulic brake bleeding and pre-ride safety checks.', 'From HK$170', ...mechanics[1].slice(3)],
  ['Sha Tin Cycle Workshop', 'Chain replacements and seasonal tune-ups.', 'From HK$130', ...mechanics[2].slice(3)],
  ['Tsuen Wan Bike Care', 'Flat tyre repairs, cable replacements, and brake checks.', 'From HK$110', ...mechanics[0].slice(3)],
  ['Lantau Cycle Service', 'Drivetrain cleaning and repairs for touring bikes.', 'From HK$160', ...mechanics[1].slice(3)],
  ['Tseung Kwan O Bike Bench', 'Bike assembly and general servicing.', 'From HK$150', ...mechanics[2].slice(3)],
);

function setupCards(kind, entries, actions) {
  const row = $(kind + '-cards');
  const more = document.createElement('div');
  more.className = 'more-cards';
  more.innerHTML = `<button type="button" class="secondary">Show more ${kind}s</button>`;
  const showMore = more.firstElementChild;
  let shown = 0;

  function appendBatch() {
    const scrollPosition = row.scrollLeft;
    const batch = entries.slice(shown, shown + 3);
    row.append(more);
    more.insertAdjacentHTML('beforebegin', batch.map(([name, description, price, photo, alt]) => `
      <article>
        <img class="card-image" src="${photo}" alt="${alt ?? name}" loading="lazy">
        <div class="card-body">
          <h3>${name}</h3>
          <p>${description}</p>
          <p><strong>${price}</strong></p>
          <div class="actions">${actions.map((action) =>
            `<button data-action="complete" data-level="basic">${action}</button>`).join('')}</div>
        </div>
      </article>`).join(''));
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
      const gap = parseFloat(getComputedStyle(row).columnGap);
      row.scrollBy({
        left: Number(arrow.dataset.scroll) * (card.getBoundingClientRect().width + gap),
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
  }
  row.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(row);
  showMore.addEventListener('click', appendBatch);
  appendBatch();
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

const drawing = $('drawing');
const preview = $('preview');
const marks = document.createElement('canvas');
marks.width = drawing.width;
marks.height = drawing.height;
const strokes = [];
const undone = [];
let activeStroke = null;
let drawingTool = 'brush';

function drawBike(canvas, angle) {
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

  const frame = [[rear, axle], seat, [head[0], head[1] + (base === 'City' ? 29 : 0)], crank, [rear, axle]];
  const seatTube = [seat, crank];
  const turn = Math.sin(angle);
  // Project the side and its ink together, with a slight view from above.
  const scale = Math.cos(angle);
  const tilt = turn * 0.23;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const center = canvas.width / 2;
  const projectedX = (x) => center + (x - center) * scale;
  const projectedY = (x, y) => y + (x - center) * tilt;
  if (canvas === preview) {
    const tireWidth = base === 'Trail' ? 12 : 6;
    for (const wheel of [rear, front]) {
      for (const side of [-1, 1]) {
        const offset = side * tireWidth / 2;
        ctx.save();
        ctx.transform(scale, tilt, 0, 1, projectedX(0) + turn * offset, projectedY(0, 0));
        ring(wheel, axle, 65, '#aab8b2', tireWidth);
        ctx.restore();
      }
    }
  }
  ctx.save();
  ctx.transform(scale, tilt, 0, 1, projectedX(0), projectedY(0, 0));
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
  ctx.restore();

  if (canvas === preview) {
    // Show the handlebar, hubs and saddle across the width of the bike.
    for (const [x, y, width] of [[rear, axle, 13], [front, axle, 13], [325, 75, 25], [198, 78, 11]]) {
      const middle = projectedX(x);
      const half = Math.abs(turn) * width;
      const height = projectedY(x, y);
      line([[middle - half, height], [middle + half, height]], '#aab8b2', 5);
    }
    if (Math.abs(scale) < 0.08) {
      for (const wheel of [rear, front]) {
        line([[projectedX(wheel), projectedY(wheel, axle - 65)],
          [projectedX(wheel), projectedY(wheel, axle + 65)]], '#aab8b2', base === 'Trail' ? 12 : 6);
      }
    }
  }
}

const rotation = $('rotation');
function renderPreview() {
  drawBike(preview, Number(rotation.value) * Math.PI / 180);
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
  drawBike(drawing, 0);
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
  renderStudio();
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

setupCards('bike', bikes, ['Buy bike', 'Rent bike']);
setupCards('mechanic', mechanics, ['Book mechanic']);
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
