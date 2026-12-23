// Each dashed return path represents repeated flow-matching updates. The model
// block occludes the middle of each path, leaving the upper and lower bends visible.
function drawFlow(group) {
  const svg = (name, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  [42, 103, 164, 225].forEach((center, index) => {
    const route = `M${center - 9} 0V-48a9 9 0 0 1 18 0V134a9 9 0 0 1 -18 0V85`;
    const particle = svg('circle', { r: 3.5, fill: '#254f30' });
    particle.append(svg('animateMotion', {
      path: route, dur: '3.8s', begin: `-${.45 + index * .95}s`, repeatCount: 'indefinite'
    }));
    group.append(svg('path', { d: route }), particle);
  });
}

function setupStirring(diagram) {
  const line = diagram.querySelector('#progress-line');
  const length = line.getTotalLength();
  const reveal = diagram.querySelector('#progress-window rect');
  const dot = diagram.querySelector('.token circle');
  const readout = diagram.querySelector('.readout');
  const action = diagram.querySelector('#action-description');
  diagram.querySelector('#progress-area').setAttribute('d', line.getAttribute('d') + 'V48H0Z');

  // This illustrative run lasts one second per turn, with a hold at each end.
  const cycles = 12;
  const startHold = 1.5;
  const liftHold = 2.5;
  const duration = startHold + cycles + liftHold;
  let frame, previousFraction;

  function render(fraction) {
    if (fraction === previousFraction) return;
    previousFraction = fraction;
    const { x, y } = line.getPointAtLength(fraction * length);
    reveal.setAttribute('width', x + 2);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);

    // Read the estimate from the tip of the curve. Reserve 0 and 100 for the holds.
    let value = Math.round(100 * (1 - y / 48));
    let label;
    if (fraction === 0) label = 'Start stirring';
    else if (fraction === 1) label = 'Lift up the ladle';
    else {
      value = Math.max(1, Math.min(99, value));
      label = 'Stirring cycle ' + Math.ceil(fraction * cycles);
    }
    const token = 'Progress: ' + value;
    if (readout.textContent !== token) readout.textContent = token;
    if (action.textContent !== label) action.textContent = label;
  }

  function tick() {
    const elapsed = diagram.getCurrentTime() % duration;
    render(Math.max(0, Math.min(1, (elapsed - startHold) / cycles)));
    frame = requestAnimationFrame(tick);
  }

  // Use a mid-stir view for the static figure and reduced-motion visitors.
  render(.5);
  return function setPlaying(playing) {
    cancelAnimationFrame(frame);
    if (playing) tick();
  };
}

function setupFigure() {
  const diagram = document.querySelector('#pipeline');
  if (typeof diagram.pauseAnimations !== 'function') return;
  const toggle = document.querySelector('.playback');
  const narrow = matchMedia('(max-width: 720px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = reducedMotion.matches;
  let onScreen = true;
  drawFlow(diagram.querySelector('#flow'));
  diagram.classList.add('ready');
  diagram.setCurrentTime(0);
  const playStirring = setupStirring(diagram);

  function layout() {
    diagram.setAttribute('viewBox', narrow.matches ? '0 0 530 784' : '0 0 1160 448');
  }

  function updatePlayback() {
    const paused = stopped || !onScreen || document.hidden;
    diagram.classList.toggle('paused', paused);
    if (paused) diagram.pauseAnimations();
    else diagram.unpauseAnimations();
    playStirring(!paused);
    toggle.classList.toggle('stopped', stopped);
    toggle.querySelector('span').textContent = stopped ? 'Play animation' : 'Pause animation';
  }

  layout();
  narrow.addEventListener('change', layout);
  reducedMotion.addEventListener('change', () => {
    stopped = reducedMotion.matches;
    updatePlayback();
  });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updatePlayback();
    }).observe(diagram);
  }
  document.querySelector('#still').hidden = true;
  toggle.hidden = false;
  updatePlayback();
}

function setupResults() {
  // Table I, one row per task in display order, followed left to right by
  // SmolVLA, ContextVLA, SeqVLA, and Progress Token on SmolVLA and π0.5.
  const rates = [
    [2.9, 15.4, 27.7, 64.4, 80.7],
    [0, 68, 56, 92, 90],
    [0, 10, 6, 68, 72],
    [0, 0, 12, 46, 48],
    [0, 10, 45, 60, 70],
    [0, 5, 70, 50, 90],
    [15, 15, 5, 55, 100],
    [5, 0, 0, 80, 95]
  ];
  const tasks = document.querySelector('.task-list');
  const buttons = tasks.querySelectorAll('button');
  const rows = document.querySelectorAll('.score');
  const metric = document.querySelector('#metric');
  const overview = metric.textContent;
  buttons.forEach((button, task) => {
    button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const name = button.querySelector('span').textContent;
      const platform = button.querySelector('small').textContent;
      metric.textContent = task ? `${name} · ${platform} · Success over ${task <= 3 ? 50 : 20} trials` : overview;
      rows.forEach((row, model) => {
        const value = rates[task][model].toFixed(1) + '%';
        row.style.setProperty('--rate', value);
        row.querySelector('b').textContent = value;
      });
    });
  });
  tasks.hidden = false;
}

setupResults();
setupFigure();
