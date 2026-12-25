function setupTeaser() {
  // Figure 1 plays two clips of one rollout on a shared clock. They stir alike, hold on
  // matched frames, then diverge. The diagram around them follows the early clip's time.
  const figure = document.querySelector('.ambiguity');
  const [early, final] = figure.querySelectorAll('video');
  const now = figure.querySelector('.now');
  const toggle = figure.querySelector('.playback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hold = Number(figure.dataset.hold);
  const action = Number(figure.dataset.action);
  const fade = Number(figure.dataset.fade);
  let stopped = reducedMotion.matches;
  let onScreen = false;
  let frame;

  function follow() {
    const time = early.currentTime;
    const length = early.duration;
    if (Number.isFinite(length) && final.readyState > 1 && !final.seeking) {
      // Compare around the loop point so a clip that has just restarted is not pulled back.
      // Seek only when the clips are far apart. Otherwise ease the second clip back in step.
      const drift = ((final.currentTime - time + length * 1.5) % length) - length / 2;
      if (Math.abs(drift) > .25) final.currentTime = time;
      else final.playbackRate = Math.abs(drift) < .03 ? 1 : drift > 0 ? .9 : 1.1;
    }
    const phase = time < hold ? 'observe' : time < action ? 'hold' : time < fade ? 'action' : 'fade';
    if (figure.dataset.phase !== phase) figure.dataset.phase = phase;
    // The markers on the time axis travel one chip before the hold and one chip after it.
    const offset = time < hold ? time / hold - 1 : Math.min(1, Math.max(0, (time - action) / (fade - action)));
    now.style.transform = `translateX(${(offset * 10).toFixed(2)}%)`;
    frame = requestAnimationFrame(follow);
  }

  function showStill() {
    // The paused figure is the paper’s: both frames matched and both actions shown.
    delete figure.dataset.phase;
    now.style.transform = '';
    [early, final].forEach(video => { if (video.readyState) video.currentTime = hold + .1; });
  }

  function update() {
    const playing = !stopped && onScreen && !document.hidden;
    cancelAnimationFrame(frame);
    figure.classList.toggle('playing', playing);
    if (playing) {
      Promise.all([early.play(), final.play()]).catch(error => {
        // A pause can interrupt an in-flight play request. Anything else means autoplay is refused.
        if (error.name === 'AbortError') return;
        stopped = true;
        update();
      });
      follow();
    } else {
      early.pause();
      final.pause();
      if (stopped) showStill();
    }
    toggle.classList.toggle('stopped', stopped);
    toggle.querySelector('span').textContent = stopped ? 'Play animation' : 'Pause animation';
  }

  reducedMotion.addEventListener('change', () => {
    stopped = reducedMotion.matches;
    update();
  });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    update();
  });
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    }, { threshold: .2 }).observe(figure.querySelector('.moments'));
  } else onScreen = true;
  toggle.hidden = false;
  update();
}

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
  const toggle = document.querySelector('.architecture .playback');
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

function playVideo(video, time) {
  if (time !== undefined) video.currentTime = time;
  video.play().catch(error => {
    // A task change can interrupt an in-flight play request.
    if (error.name !== 'AbortError') video.controls = true;
  });
}

function selectClip(video, name, title) {
  video.pause();
  const player = video.parentElement;
  player.querySelector('.transport').hidden = true;
  player.hidden = !name;
  if (!name) return;
  video.poster = `videos/${name}.jpg`;
  video.src = `videos/${name}.mp4`;
  video.setAttribute('aria-label', title);
  const start = player.querySelector('.start-video');
  start.setAttribute('aria-label', 'Play ' + title);
  start.hidden = false;
  video.controls = false;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) playVideo(video);
}

function setupNarration(video, bar, captions) {
  const sound = bar.querySelector('.audio-toggle');
  sound.hidden = false;
  const updateSound = () => {
    sound.title = video.muted ? 'Unmute narration' : 'Mute narration';
    sound.setAttribute('aria-label', sound.title);
    sound.classList.toggle('silent', video.muted);
  };
  sound.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', updateSound);
  updateSound();

  // Keep captions below the frame so they never cover the progress plots.
  const toggle = bar.querySelector('.caption-toggle');
  const strip = document.createElement('div');
  strip.className = 'narration';
  strip.hidden = true;
  bar.before(strip);
  const track = captions.track;
  function showCue() {
    strip.textContent = track.activeCues?.[0]?.text || '';
  }
  function display(enabled) {
    const native = document.fullscreenElement === video;
    track.mode = enabled ? (native ? 'showing' : 'hidden') : 'disabled';
    toggle.setAttribute('aria-pressed', String(enabled));
    strip.hidden = !enabled || native;
    showCue();
  }
  track.addEventListener('cuechange', showCue);
  toggle.hidden = false;
  toggle.addEventListener('click', () => display(track.mode === 'disabled'));
  video.addEventListener('fullscreenchange', () => display(track.mode !== 'disabled'));
  captions.addEventListener('error', () => {
    display(false);
    toggle.hidden = true;
  });
}

function setupTransport(video, start) {
  // Keep the graph and counters unobstructed when pausing on a particular frame.
  const bar = document.querySelector('#media-controls').content.firstElementChild.cloneNode(true);
  const toggle = bar.querySelector('.toggle-video');
  const scrubber = bar.querySelector('input');
  const time = bar.querySelector('.time');
  const expand = bar.querySelector('.expand');
  const format = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  video.parentElement.append(bar);
  const captions = video.querySelector('track[kind="captions"]');
  if (captions) setupNarration(video, bar, captions);

  function updateTime() {
    if (!Number.isFinite(video.duration)) return;
    scrubber.max = video.duration;
    scrubber.value = video.currentTime;
    time.textContent = format(video.currentTime) + ' / ' + format(video.duration);
    scrubber.setAttribute('aria-valuetext', time.textContent);
  }
  function togglePlayback() {
    if (video.paused) playVideo(video);
    else video.pause();
  }

  video.addEventListener('play', () => {
    const moveFocus = start === document.activeElement;
    start.hidden = true;
    bar.hidden = false;
    bar.querySelector('a').href = video.src;
    toggle.setAttribute('aria-label', 'Pause');
    if (moveFocus) toggle.focus({ preventScroll: true });
  });
  video.addEventListener('pause', () => toggle.setAttribute('aria-label', 'Play'));
  video.addEventListener('loadedmetadata', updateTime);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('click', () => { if (!video.controls) togglePlayback(); });
  toggle.addEventListener('click', togglePlayback);
  scrubber.addEventListener('input', () => { video.currentTime = scrubber.valueAsNumber; });

  if (document.fullscreenEnabled) {
    expand.addEventListener('click', () => video.requestFullscreen());
    video.addEventListener('fullscreenchange', () => {
      video.controls = document.fullscreenElement === video;
    });
  } else if (video.webkitEnterFullscreen) {
    expand.addEventListener('click', () => video.webkitEnterFullscreen());
  } else expand.hidden = true;
}

function setupVideos() {
  const videos = document.querySelectorAll('.player video');
  videos.forEach(video => {
    const start = document.createElement('button');
    start.type = 'button';
    start.className = 'start-video';
    start.setAttribute('aria-label', 'Play ' + video.getAttribute('aria-label'));
    video.controls = false;
    video.after(start);
    setupTransport(video, start);
    start.addEventListener('click', () => playVideo(video));
    video.addEventListener('play', () => {
      videos.forEach(other => { if (other !== video) other.pause(); });
    });
  });

  document.querySelector('.watch').addEventListener('click', () => {
    playVideo(document.querySelector('#video video'), 0);
  });
  document.querySelectorAll('.chapters, .sequence').forEach(group => {
    const video = group.closest('figure').querySelector('video');
    group.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', () => playVideo(video, Number(button.dataset.seek)));
    });
    group.hidden = false;
  });
  const steering = document.querySelector('.clip-switch');
  const video = document.querySelector('#steering-video');
  const note = document.querySelector('#steering-note');
  const choices = steering.querySelectorAll('button');
  note.textContent = steering.querySelector('[aria-pressed="true"]').dataset.note;
  choices.forEach(button => {
    button.addEventListener('click', () => {
      choices.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      note.textContent = button.dataset.note;
      selectClip(video, button.dataset.clip, button.getAttribute('aria-label'));
    });
  });
  steering.hidden = false;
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
  const rollout = document.querySelector('#rollout');
  buttons.forEach((button, task) => {
    button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const name = button.querySelector('span').textContent;
      const platform = button.querySelector('small').textContent;
      selectClip(rollout, button.dataset.clip, `${name} · ${platform} · SmolVLA without and with progress tokens`);
      metric.textContent = task ? `${name} · ${platform} · Success over ${task <= 3 ? 50 : 20} trials` : overview;
      rows.forEach((row, model) => {
        const value = rates[task][model].toFixed(1) + '%';
        row.style.setProperty('--rate', value);
        row.querySelector('b').textContent = value;
      });
    });
  });
  tasks.hidden = false;
  document.querySelector('.task-hint').hidden = false;
}

setupVideos();
setupResults();
setupTeaser();
setupFigure();
