function setupStirring(diagram) {
  const line = diagram.querySelector('#progress-line');
  const reveal = diagram.querySelector('#progress-window rect');
  const dot = diagram.querySelector('.token circle');
  const readout = diagram.querySelector('.readout');
  const decimal = diagram.querySelector('#decimal');
  const action = diagram.querySelector('#action-description');

  // Figure 2 illustrates a normalized exponential ψ. Draw and sample the same curve.
  const transform = p => Math.expm1(2 * p) / Math.expm1(2);
  const points = Array.from({ length: 101 }, (_, i) =>
    `${190 * i / 100} ${48 * (1 - transform(i / 100))}`
  );
  const curve = 'M' + points.join(' L');
  line.setAttribute('d', curve);
  diagram.querySelector('#progress-area').setAttribute('d', curve + 'V48H0Z');

  // This illustrative run lasts one second per turn, with a hold at each end.
  const cycles = 12;
  const startHold = 1.5;
  const liftHold = 2.5;
  const duration = startHold + cycles + liftHold;
  let frame, previousFraction;

  function render(fraction) {
    if (fraction === previousFraction) return;
    previousFraction = fraction;
    const progress = transform(fraction);
    const x = 190 * fraction;
    const y = 48 * (1 - progress);
    reveal.setAttribute('width', x + 2);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);

    // Read the estimate from the tip of the curve. Reserve 0 and 100 for the holds.
    let value = Math.round(100 * progress);
    let label;
    if (fraction === 0) label = 'Start stirring';
    else if (fraction === 1) label = 'Lift up the ladle';
    else {
      value = Math.max(1, Math.min(99, value));
      label = 'Stirring cycle ' + Math.ceil(fraction * cycles);
    }
    const token = 'Progress: ' + value;
    if (readout.textContent !== token) {
      readout.textContent = token;
      decimal.textContent = (value / 100).toFixed(2);
    }
    if (action.textContent !== label) action.textContent = label;
  }

  function tick() {
    const elapsed = diagram.getCurrentTime() % duration;
    render(Math.max(0, Math.min(1, (elapsed - startHold) / cycles)));
    frame = requestAnimationFrame(tick);
  }

  // The static and reduced-motion views use the paper’s “Progress: 65”.
  render(Math.log1p(.65 * Math.expm1(2)) / 2);
  return function setPlaying(playing) {
    cancelAnimationFrame(frame);
    if (playing) tick();
  };
}

function setupFigure() {
  const diagram = document.querySelector('#pipeline');
  if (typeof diagram.pauseAnimations !== 'function') return;
  const toggle = document.querySelector('.playback');
  const narrow = matchMedia(document.querySelector('#still source').media);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = reducedMotion.matches;
  let onScreen = true;
  const wideView = diagram.getAttribute('viewBox');
  diagram.classList.add('ready');
  diagram.setCurrentTime(0);
  const playStirring = setupStirring(diagram);

  function layout() {
    diagram.setAttribute('viewBox', narrow.matches ? '0 0 740 1390' : wideView);
  }

  function updatePlayback() {
    const paused = stopped || !onScreen || document.hidden;
    diagram.classList.toggle('paused', paused);
    if (paused) diagram.pauseAnimations();
    else {
      diagram.classList.add('played');
      diagram.unpauseAnimations();
    }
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
