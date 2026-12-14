document.addEventListener('DOMContentLoaded', () => {

  /* =====================================================================
     LIVE BACKGROUND — animated particle network + cursor spotlight.
     Runs on a <canvas> fixed behind all content. Particles drift slowly,
     draw connecting lines when close to each other, and gently drift
     toward the cursor when it's nearby, so the page feels alive rather
     than static. Fully paused when the tab isn't visible, and reduced
     to a single static frame for prefers-reduced-motion.
  ===================================================================== */
  function initBackgroundParticles() {
    const canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ACCENT = [107, 122, 58];   // star color A (deep olive — darkened for white bg)
    const ACCENT2 = [140, 138, 92];  // star color B (muted olive-gray)
    const LINK_DIST = 130;
    const MOUSE_RADIUS = 160;

    let width, height, dpr;
    let particles = [];
    let rafId = null;
    const mouse = { x: 0, y: 0, active: false };

    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticles() {
      const area = width * height;
      // scale particle count with viewport, capped for perf on large/small screens
      const count = Math.min(85, Math.max(26, Math.round(area / 17000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.5 + 0.6,
      }));
    }

    // Occasional diagonal comet streak — a nod to the .git-comet motif used
    // in the Projects section, echoed here so the whole page feels of a piece.
    let comet = null;
    function maybeSpawnComet() {
      if (comet || prefersReducedMotion) return;
      if (Math.random() > 0.0032) return; // roughly once every ~20-30s on average
      const fromLeft = Math.random() > 0.5;
      comet = {
        x: fromLeft ? -40 : width + 40,
        y: Math.random() * height * 0.6,
        vx: (fromLeft ? 1 : -1) * (3.2 + Math.random() * 1.6),
        vy: 1.1 + Math.random() * 0.6,
        life: 0,
        color: Math.random() > 0.5 ? ACCENT : ACCENT2,
      };
    }
    function drawComet() {
      if (!comet) return;
      comet.x += comet.vx;
      comet.y += comet.vy;
      comet.life++;

      const tailLen = 70;
      const tx = comet.x - comet.vx * (tailLen / 6);
      const ty = comet.y - comet.vy * (tailLen / 6);
      const grad = ctx.createLinearGradient(tx, ty, comet.x, comet.y);
      grad.addColorStop(0, `rgba(${comet.color.join(',')},0)`);
      grad.addColorStop(1, `rgba(${comet.color.join(',')},0.85)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(comet.x, comet.y);
      ctx.stroke();

      ctx.fillStyle = `rgba(${comet.color.join(',')},0.9)`;
      ctx.beginPath();
      ctx.arc(comet.x, comet.y, 1.6, 0, Math.PI * 2);
      ctx.fill();

      if (comet.x < -80 || comet.x > width + 80 || comet.y > height + 80 || comet.life > 400) {
        comet = null;
      }
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x <= 0 || p.x >= width) p.vx *= -1;
        if (p.y <= 0 || p.y >= height) p.vy *= -1;

        if (mouse.active) {
          const dx = mouse.x - p.x, dy = mouse.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < MOUSE_RADIUS && dist > 0.01) {
            p.x -= (dx / dist) * 0.22;
            p.y -= (dy / dist) * 0.22;
          }
        }
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < LINK_DIST) {
            const alpha = (1 - dist / LINK_DIST) * 0.16;
            ctx.strokeStyle = `rgba(${ACCENT.join(',')},${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      particles.forEach((p, i) => {
        const color = i % 3 === 0 ? ACCENT2 : ACCENT;
        ctx.fillStyle = `rgba(${color.join(',')},0.7)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      maybeSpawnComet();
      drawComet();
    }

    function loop() {
      drawFrame();
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (rafId || prefersReducedMotion) return;
      rafId = requestAnimationFrame(loop);
    }
    function stop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }

    sizeCanvas();
    makeParticles();
    drawFrame();       // always paint at least one frame
    start();

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        sizeCanvas();
        makeParticles();
        drawFrame();
      }, 150);
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });

    window.addEventListener('pointerleave', () => { mouse.active = false; });
    window.addEventListener('pointerup', () => { mouse.active = false; }, { passive: true });
    window.addEventListener('pointercancel', () => { mouse.active = false; }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
  }

  initBackgroundParticles();

  /* =====================================================================
     CUSTOM TERMINAL CURSOR
     An I-beam shape that tracks the pointer exactly — no lag, no blink,
     just a different shape for the same normal cursor behavior. Only on
     devices with a real mouse (pointer:fine); touch devices are untouched,
     and text inputs keep a normal text caret for usability.
  ===================================================================== */
  function initCustomCursor() {
    const block = document.getElementById('cursorBlock');
    if (!block) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    document.body.classList.add('custom-cursor');

    window.addEventListener('pointermove', (e) => {
      block.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
      document.body.classList.remove('cursor-hide');
    }, { passive: true });

    const hoverSelector = 'a, button, .term-input, [role="button"]';
    const textSelector = 'input, textarea, .term-input';

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(textSelector)) {
        document.body.classList.add('cursor-hide');
      } else if (e.target.closest(hoverSelector)) {
        document.body.classList.add('cursor-hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(textSelector)) document.body.classList.remove('cursor-hide');
      if (e.target.closest(hoverSelector)) document.body.classList.remove('cursor-hover');
    });

    document.addEventListener('mouseleave', () => document.body.classList.add('cursor-hide'));
    document.addEventListener('mouseenter', () => document.body.classList.remove('cursor-hide'));
  }

  initCustomCursor();

  /* =====================================================================
     LETTER ANIMATIONS
     Headings blur-focus into place, letter by letter. Paragraphs type out
     with a blinking cursor. Both scroll-triggered; both skip entirely for
     prefers-reduced-motion (text just appears normally). wrapLetters()
     walks the DOM rather than reading textContent, so embedded tags like
     the <em> in the About copy survive intact.
  ===================================================================== */
  function wrapLetters(root) {
    const original = root.textContent;
    root.setAttribute('aria-label', original);

    const chars = [];
    function walk(node) {
      Array.from(node.childNodes).forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          // Split on whitespace but KEEP the separators, so each word becomes
          // its own inline-block wrapper. Without this, per-letter inline-block
          // spans let the browser break a line between any two letters and
          // words split mid-word across lines.
          const tokens = child.textContent.split(/(\s+)/);
          tokens.forEach(token => {
            if (token === '') return;
            if (/^\s+$/.test(token)) {
              frag.appendChild(document.createTextNode(token));
              return;
            }
            const word = document.createElement('span');
            word.className = 'tw-word';
            for (const ch of token) {
              const span = document.createElement('span');
              span.className = 'tw-letter';
              span.setAttribute('aria-hidden', 'true');
              span.textContent = ch;
              word.appendChild(span);
              chars.push(span);
            }
            frag.appendChild(word);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    }
    walk(root);
    return chars;
  }

  function revealHeadingBlur(el) {
    const chars = wrapLetters(el);
    chars.forEach(c => c.classList.add('tw-blur'));
    chars.forEach((c, i) => setTimeout(() => c.classList.add('in'), i * 22));
  }

  function revealParagraphTypewriter(el) {
    const chars = wrapLetters(el);
    chars.forEach(c => c.classList.add('tw-type'));
    const cursor = document.createElement('span');
    cursor.className = 'tw-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    el.appendChild(cursor);
    chars.forEach((c, i) => {
      setTimeout(() => {
        c.classList.add('in');
        if (i === chars.length - 1) setTimeout(() => cursor.classList.add('done'), 500);
      }, i * 12);
    });
  }

  function initLetterAnimations() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const headingSelector = '.section-head h2, .project-body h3, .timeline-content h3, .skill-group h3, .education-main h3, .education-certs h3';
    const paragraphSelector = '.hero-sub, .about-text, .contact-sub';
    const START_DELAY = 260; // let the parent block-reveal settle first

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        setTimeout(() => {
          if (el.matches(headingSelector)) revealHeadingBlur(el);
          else revealParagraphTypewriter(el);
        }, START_DELAY);
      });
    }, { threshold: 0.25, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll(`${headingSelector}, ${paragraphSelector}`).forEach(el => io.observe(el));
  }

  /* =====================================================================
     SCROLL TO TOP
     Button fades in once the visitor has scrolled past the hero, and
     smooth-scrolls back to top on click.
  ===================================================================== */
  function initScrollTopButton() {
    const btn = document.getElementById('scrollTopBtn');
    if (!btn) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function toggle() {
      btn.classList.toggle('visible', window.scrollY > window.innerHeight * 0.6);
    }
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  initScrollTopButton();

  /* ---------- footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- nav: scrolled state + mobile toggle ---------- */
  const nav = document.querySelector('.nav');
  const navToggle = document.getElementById('navToggle');

  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    navToggle.classList.toggle('active', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelectorAll('.nav-links a, .nav-cta').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* =====================================================================
     PROJECTS — single source of truth.

     To add a new project later: copy the template below, fill it in,
     and push a new object into this array. Nothing else needs to change —
     the card in the Projects section AND the terminal's `projects`
     command both render from this same array.

     TEMPLATE:
     {
       id: 'short-slug',
       title: 'Project Name',
       date: '2026',
       tags: ['Tech', 'Tech', 'Tech'],
       description: 'One or two sentences on what it does.',
       detailLabel: 'Technical call',
       detail: 'The one interesting decision/tradeoff you made building it.',
       github: 'https://github.com/you/repo',
       live: '',              // optional — live demo URL, leave '' if none
       visual: 'chart'        // 'chart' | 'network' | 'grid' | 'code' (fallback)
     }
  ===================================================================== */
  const projects = [
    {
      id: 'titanic',
      title: 'Titanic Survival Prediction',
      date: '2026',
      tags: ['Python', 'Pandas', 'Scikit-Learn'],
      description: 'A classification model predicting Titanic passenger survival — cleaned and explored the raw dataset, engineered features, then compared logistic regression against decision trees.',
      detailLabel: 'Technical call',
      detail: 'feature engineering on missing age/cabin data mattered more than model choice — tuning that step took accuracy from the mid-70s to <strong>80%+</strong>.',
      github: 'https://github.com/abdulhadi128740-oss/Titanic-Project',
      live: '',
      visual: 'chart'
    },
    {
      id: 'donor-dsa',
      title: 'Donor-DSA — Blood Bank Management System',
      date: '2025',
      tags: ['C++', 'OOP', 'Data Structures'],
      description: 'Refactored a C++ blood bank system from a working prototype to an industry-standard build — full OOP redesign, safer memory handling, and real input validation.',
      detailLabel: 'Technical call',
      detail: 'replaced raw pointers with <code>std::unique_ptr</code> throughout to close a class of memory-leak bugs, and added blood-type compatibility logic as a first-class rule rather than a hardcoded check.',
      github: 'https://github.com/abdulhadi128740-oss/Donor-DSA',
      live: '',
      visual: 'network'
    },
    {
      id: 'simuos',
      title: 'SimuOS — Operating System Kernel Simulator',
      date: '2026',
      tags: ['Java', 'Swing', 'Operating Systems'],
      description: 'A desktop OS kernel simulator built in Java Swing — process management with full PCB lifecycle, CPU scheduling, paged memory, semaphore synchronisation, and inter-process messaging, all driven from a multi-panel GUI showing the process table, queues, memory frames, and a live system log.',
      detailLabel: 'Technical call',
      detail: 'implemented FCFS and Round Robin side by side with a Gantt chart so the scheduling trade-off is visible rather than described, and paired paging with LRU replacement to make page-fault behaviour observable in real time.',
      github: 'https://github.com/abdulhadi128740-oss/SimuOS',
      live: '',
      visual: 'grid'
    }

    // 👉 next projects (Unity roguelike, Chefolio, MERN app) go here when ready
  ];

  function projectVisualSVG(type) {
    switch (type) {
      case 'chart':
        return `<svg viewBox="0 0 400 240" class="project-svg" aria-hidden="true">
          <line x1="30" y1="200" x2="370" y2="200" class="axis"/>
          <line x1="30" y1="30" x2="30" y2="200" class="axis"/>
          <polyline class="curve curve-a" points="30,190 80,150 130,160 180,100 230,110 280,60 330,70 370,40"/>
          <polyline class="curve curve-b" points="30,195 80,185 130,140 180,150 230,90 280,95 330,50 370,55"/>
          <circle cx="330" cy="50" r="4" class="pt"/>
          <circle cx="370" cy="40" r="4" class="pt"/>
        </svg>`;
      case 'network':
        return `<svg viewBox="0 0 400 240" class="project-svg" aria-hidden="true">
          <rect x="60" y="40" width="90" height="60" rx="4" class="node"/>
          <rect x="250" y="40" width="90" height="60" rx="4" class="node"/>
          <rect x="60" y="150" width="90" height="60" rx="4" class="node"/>
          <rect x="250" y="150" width="90" height="60" rx="4" class="node"/>
          <line x1="150" y1="70" x2="250" y2="70" class="link"/>
          <line x1="105" y1="100" x2="105" y2="150" class="link"/>
          <line x1="295" y1="100" x2="295" y2="150" class="link"/>
          <line x1="150" y1="180" x2="250" y2="180" class="link"/>
        </svg>`;
      case 'grid': {
        let cells = '';
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 7; c++) {
            const isNode = (r + c) % 4 === 0;
            cells += `<rect x="${30 + c * 48}" y="${30 + r * 45}" width="38" height="33" rx="3" class="${isNode ? 'node' : 'grid-cell'}"/>`;
          }
        }
        return `<svg viewBox="0 0 400 240" class="project-svg" aria-hidden="true">${cells}</svg>`;
      }
      case 'code':
      default:
        return `<svg viewBox="0 0 400 240" class="project-svg" aria-hidden="true">
          <text x="36" y="110" class="code-glyph">&lt;/&gt;</text>
          <line x1="200" y1="70" x2="360" y2="70" class="axis"/>
          <line x1="200" y1="105" x2="330" y2="105" class="axis"/>
          <line x1="200" y1="140" x2="350" y2="140" class="axis"/>
          <line x1="200" y1="175" x2="280" y2="175" class="axis"/>
        </svg>`;
    }
  }

  function renderProjectCard(project, index) {
    const reverseClass = index % 2 === 1 ? ' reverse' : '';
    const liveLink = project.live
      ? `<a href="${project.live}" target="_blank" rel="noopener">Live demo →</a>`
      : '';
    return `
      <article class="project-card${reverseClass}">
        <div class="project-visual" data-visual="${project.id}">
          ${projectVisualSVG(project.visual)}
        </div>
        <div class="project-body">
          <div class="project-top">
            <h3>${project.title}</h3>
            <span class="project-date">${project.date}</span>
          </div>
          <p>${project.description}</p>
          <p class="project-detail"><span class="detail-label">${project.detailLabel}:</span> ${project.detail}</p>
          <div class="tag-row">
            ${project.tags.map(t => `<span class="tag">${t}</span>`).join('')}
          </div>
          <div class="project-links">
            <a href="${project.github}" target="_blank" rel="noopener">View on GitHub →</a>
            ${liveLink}
          </div>
        </div>
      </article>
    `;
  }

  function renderProjects() {
    const container = document.getElementById('projectList');
    if (!container) return;
    container.innerHTML = projects.map(renderProjectCard).join('');
  }

  renderProjects();
  initLetterAnimations();

  /* ---------- scroll reveal ---------- */
  const revealTargets = document.querySelectorAll(
    '.section-head, .about-copy, .about-facts, .project-card, .skill-group, .timeline-item, .contact-inner'
  );
  revealTargets.forEach(el => el.classList.add('reveal'));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    revealTargets.forEach(el => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach(el => io.observe(el));
  }

  /* =====================================================================
     INTERACTIVE TERMINAL
     Real command input instead of a scripted typing animation.
     Reuses the `projects` array above as its data source.
  ===================================================================== */
  function initTerminal() {
    const terminal = document.getElementById('terminal');
    const termLog = document.getElementById('termLog');
    const termInput = document.getElementById('termInput');
    if (!terminal || !termLog || !termInput) return;

    const history = [];
    let historyIndex = -1;

    const sectionAliases = ['about', 'projects', 'skills', 'experience', 'contact'];

    const commands = {
      help: () => [
        'available commands:',
        '&nbsp;&nbsp;whoami&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; who I am',
        '&nbsp;&nbsp;projects&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; list of projects',
        '&nbsp;&nbsp;skills&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; tech stack',
        '&nbsp;&nbsp;experience&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; work history',
        '&nbsp;&nbsp;contact&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; how to reach me',
        '&nbsp;&nbsp;cd &lt;section&gt;&nbsp;&nbsp;&nbsp;&mdash; jump to a section',
        '&nbsp;&nbsp;clear&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&mdash; clear this terminal',
      ],
      whoami: () => [
        'name&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Abdulhadi Kamran',
        'role&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Full Stack Developer (MERN) in training',
        'focus&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;web &middot; data structures &middot; applied ML',
        'status&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;open to internships &amp; entry-level roles',
      ],
      projects: () => projects.flatMap(p => [
        `<span class="hl">${p.title}</span> (${p.date})`,
        `&nbsp;&nbsp;${p.tags.join(' &middot; ')}`,
        `&nbsp;&nbsp;&rarr; ${p.github}`,
        '&nbsp;',
      ]),
      skills: () => [
        'languages&nbsp;&nbsp;&nbsp;&nbsp;JavaScript &middot; Java &middot; C++ &middot; Python',
        'web&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;React &middot; Node.js &middot; Express &middot; MongoDB',
        'data &amp; ml&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Pandas &middot; Scikit-Learn &middot; Neural Networks',
        'tools&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Git &middot; AWS &middot; Cloud Computing',
      ],
      experience: () => [
        'Dec 2025 &ndash; Mar 2026&nbsp;&nbsp;&nbsp;Sales &amp; Marketing Intern, DefensIQ',
        'Mar 2022 &ndash; Feb 2024&nbsp;&nbsp;&nbsp;Product Research Consultant, Freelance',
        'Since Oct 2023&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;BS Software Engineering, Riphah',
      ],
      contact: () => [
        'email&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;abdulhadi128740@gmail.com',
        'linkedin&nbsp;&nbsp;/in/abdulhadikamran-a9330429a',
        'github&nbsp;&nbsp;&nbsp;&nbsp;@abdulhadi128740-oss',
      ],
    };

    function escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    function print(html, cls) {
      const p = document.createElement('p');
      p.className = 'term-line' + (cls ? ' ' + cls : '');
      p.innerHTML = html;
      termLog.appendChild(p);
      termLog.scrollTop = termLog.scrollHeight;
    }

    function runCommand(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return;

      print(`<span class="prompt">visitor@recruiter</span><span class="colon">:~$</span> ${escapeHtml(trimmed)}`, 'echo');
      history.push(trimmed);
      historyIndex = history.length;

      const [cmd, ...args] = trimmed.split(/\s+/);
      const key = cmd.toLowerCase();

      if (key === 'clear') {
        termLog.innerHTML = '';
        return;
      }

      if (key === 'cd') {
        const target = (args[0] || '').toLowerCase();
        if (sectionAliases.includes(target)) {
          print(`&rarr; jumping to #${target}`);
          document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          print(`cd: no such section: ${escapeHtml(args[0] || '')}`);
          print(`try: cd ${sectionAliases.join(' | ')}`);
        }
        return;
      }

      if (commands[key]) {
        commands[key]().forEach(line => print(line));
        return;
      }

      print(`command not found: ${escapeHtml(cmd)}`);
      print(`type 'help' to see available commands`);
    }

    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        runCommand(termInput.value);
        termInput.value = '';
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIndex > 0) {
          historyIndex--;
          termInput.value = history[historyIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex < history.length - 1) {
          historyIndex++;
          termInput.value = history[historyIndex] || '';
        } else {
          historyIndex = history.length;
          termInput.value = '';
        }
      }
    });

    terminal.addEventListener('click', () => termInput.focus());
  }

  initTerminal();

  /* =====================================================================
     CONTACT FORM — client-side validation + Formspree submission.
     Validates on blur (so errors show as you leave a field) and again
     on submit. If every field is valid, it POSTs via fetch so the page
     never navigates away; the status line reports success/failure.
  ===================================================================== */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    if (!form || !status) return;

    const validators = {
      name: (v) => v.trim().length >= 2
        ? ''
        : 'Enter your name (at least 2 characters).',
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
        ? ''
        : 'Enter a valid email address.',
      message: (v) => v.trim().length >= 10
        ? ''
        : 'Message should be at least 10 characters.',
    };

    function showError(field, msg) {
      const inputEl = form.querySelector(`#cf-${field}`);
      const errorEl = form.querySelector(`[data-error-for="cf-${field}"]`);
      if (errorEl) errorEl.textContent = msg;
      if (inputEl) inputEl.classList.toggle('invalid', Boolean(msg));
    }

    function validateField(field) {
      const inputEl = form.querySelector(`#cf-${field}`);
      if (!inputEl) return '';
      const msg = validators[field](inputEl.value);
      showError(field, msg);
      return msg;
    }

    Object.keys(validators).forEach(field => {
      const inputEl = form.querySelector(`#cf-${field}`);
      if (!inputEl) return;
      inputEl.addEventListener('blur', () => validateField(field));
      inputEl.addEventListener('input', () => {
        if (inputEl.classList.contains('invalid')) validateField(field);
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const messages = Object.keys(validators).map(validateField);
      const hasError = messages.some(Boolean);

      if (hasError) {
        status.textContent = 'Please fix the highlighted fields.';
        status.className = 'form-status error';
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      status.textContent = 'Sending…';
      status.className = 'form-status';

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });

        if (response.ok) {
          status.textContent = "Message sent — thanks! I'll get back to you soon.";
          status.className = 'form-status success';
          form.reset();
        } else {
          throw new Error('Submission failed');
        }
      } catch (err) {
        status.textContent = 'Something went wrong — email me directly at abdulhadi128740@gmail.com instead.';
        status.className = 'form-status error';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  initContactForm();

  /* =====================================================================
     AI GUIDE — a small avatar-driven guide that narrates the page.
     Speaks using the browser's built-in SpeechSynthesis API (no external
     service, no API key, works offline). Speech only ever starts from a
     direct click — browsers block autoplayed audio without a user
     gesture, and starting speech on load would be poor form anyway.
  ===================================================================== */
  function initAIGuide() {
    const root = document.getElementById('aiGuide');
    const avatarBtn = document.getElementById('guideAvatarBtn');
    const panel = document.getElementById('guidePanel');
    const closeBtn = document.getElementById('guideCloseBtn');
    const textEl = document.getElementById('guideText');
    const tourBtn = document.getElementById('guideTourBtn');
    const muteBtn = document.getElementById('guideMuteBtn');
    const tourNav = document.getElementById('guideTourNav');
    const prevBtn = document.getElementById('guidePrevBtn');
    const nextBtn = document.getElementById('guideNextBtn');
    const stopBtn = document.getElementById('guideStopBtn');
    const stepLabel = document.getElementById('guideTourStep');
    if (!root || !avatarBtn || !panel) return;

    const synth = window.speechSynthesis;
    const canSpeak = 'speechSynthesis' in window;
    let muted = false;
    let voice = null;
    let resumeTimer = null;
    let currentAudio = null;

    // Recordings live in /voice, one file per guide.id below (e.g. voice/top.mp3).
    // If a recording is missing or fails to load, this falls back automatically
    // to the browser's built-in voice — nothing breaks while you're still recording.
    const VOICE_DIR = 'voice/';

    // Voices load async in most browsers — grab a natural male-sounding one
    // once available, as a fallback for whenever a recording isn't present.
    function pickVoice() {
      if (!canSpeak) return;
      const voices = synth.getVoices();
      if (!voices.length) return;
      voice =
        voices.find(v => /en-(US|GB)/.test(v.lang) && /male|david|guy|daniel|mark|alex|fred/i.test(v.name)) ||
        voices.find(v => /en-(US|GB)/.test(v.lang) && /Google|Natural|Microsoft/i.test(v.name)) ||
        voices.find(v => v.lang && v.lang.startsWith('en')) ||
        voices[0];
    }
    if (canSpeak) {
      pickVoice();
      synth.addEventListener('voiceschanged', pickVoice);
    }

    function speakSynth(text, onEnd) {
      if (!canSpeak) {
        if (onEnd) setTimeout(onEnd, 1800);
        return;
      }
      synth.cancel();
      const plain = text.replace(/\s+/g, ' ').trim();
      const utter = new SpeechSynthesisUtterance(plain);
      if (voice) utter.voice = voice;
      utter.rate = 1.02;
      utter.pitch = 1;

      const finish = () => {
        clearInterval(resumeTimer);
        resumeTimer = null;
        if (onEnd) onEnd();
      };
      utter.addEventListener('end', finish, { once: true });
      utter.addEventListener('error', (e) => {
        console.warn('Speech synthesis error — no system voice available?', e.error);
        finish();
      }, { once: true });

      synth.speak(utter);

      // Chrome has a long-standing bug where speech silently pauses after
      // ~15s unless resume() is called periodically. Harmless elsewhere.
      clearInterval(resumeTimer);
      resumeTimer = setInterval(() => {
        if (synth.speaking) synth.resume();
        else { clearInterval(resumeTimer); resumeTimer = null; }
      }, 4000);
    }

    // Tries the real recording first — in whatever format it happens to be
    // (mp3, m4a, wav, ogg — whatever your recorder or phone produced, no
    // conversion needed) — then falls back to the synthesized voice only if
    // none of those exist or the browser refuses to play them.
    const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'wav', 'ogg'];

    function speak(id, text, onEnd) {
      if (muted) {
        if (onEnd) setTimeout(onEnd, 1800);
        return;
      }
      stopSpeaking();

      let settled = false;
      const finishWithAudio = () => {
        if (settled) return;
        settled = true;
        currentAudio = null;
        if (onEnd) onEnd();
      };
      const finishWithFallback = () => {
        if (settled) return;
        settled = true;
        currentAudio = null;
        speakSynth(text, onEnd);
      };

      function tryExtension(i) {
        if (i >= AUDIO_EXTENSIONS.length) { finishWithFallback(); return; }
        const audio = new Audio(`${VOICE_DIR}${id}.${AUDIO_EXTENSIONS[i]}`);
        currentAudio = audio;
        audio.addEventListener('ended', finishWithAudio);
        audio.addEventListener('error', () => tryExtension(i + 1));
        audio.play().catch(() => tryExtension(i + 1));
      }
      tryExtension(0);
    }

    function stopSpeaking() {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
      }
      if (canSpeak) synth.cancel();
      if (resumeTimer) { clearInterval(resumeTimer); resumeTimer = null; }
    }

    /* ---- guide script, one entry per section — spoken in first person ---- */
    const guide = [
      {
        id: 'top',
        label: 'Welcome',
        text: "Welcome to my portfolio. I'm a software engineering student who's genuinely curious about how things get built — MERN is home base, but I'm just as likely to be poking around Unity, WordPress, Framer, Figma, Sketch, or Flutter to see how the other side works. Try clicking into the terminal below and typing help — it actually runs."
      },
      {
        id: 'about',
        label: 'About',
        text: "Before development, I spent two years doing independent product research for Amazon marketplace sellers. That habit of reading data carefully now shapes how I approach building software."
      },
      {
        id: 'projects',
        label: 'Projects',
        text: "Here's my shipped work — a Titanic survival prediction model in Python, and a C++ blood bank management system I rebuilt to industry standards with safe memory handling."
      },
      {
        id: 'skills',
        label: 'Skills',
        text: "My stack spans JavaScript, Java, C++, and Python, the MERN web stack, and applied machine learning with Pandas and Scikit-Learn."
      },
      {
        id: 'education',
        label: 'Education',
        text: "I'm a Software Engineering student at Riphah International University, with certifications in machine learning, data science, and systems fundamentals."
      },
      {
        id: 'experience',
        label: 'Experience',
        text: "On the experience side: a Sales and Marketing internship at DefensIQ, plus two years of freelance product research for Amazon sellers before that."
      },
      {
        id: 'contact',
        label: 'Contact',
        text: "That's the tour. If you'd like to reach out, the contact form right here sends straight to my inbox — internships and entry-level roles included."
      }
    ];

    let tourActive = false;
    let tourIndex = 0;

    function setText(msg) {
      textEl.textContent = msg;
    }

    function openPanel() {
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      avatarBtn.setAttribute('aria-expanded', 'true');
      root.classList.add('has-opened'); // stops the attention-ping permanently once used
    }

    function closePanel() {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
      avatarBtn.setAttribute('aria-expanded', 'false');
    }

    function togglePanel() {
      if (panel.classList.contains('open')) closePanel();
      else openPanel();
    }

    /* ---- guided tour: scrolls + narrates each section in sequence ---- */
    function goToStep(index) {
      if (index < 0 || index >= guide.length) return;
      tourIndex = index;
      const step = guide[tourIndex];
      const target = document.getElementById(step.id);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setText(step.text);
      stepLabel.textContent = `${tourIndex + 1} / ${guide.length}`;
      prevBtn.disabled = tourIndex === 0;
      nextBtn.textContent = tourIndex === guide.length - 1 ? 'restart ↻' : 'next →';
      speak(step.id, step.text);
    }

    function startTour() {
      tourActive = true;
      tourNav.hidden = false;
      tourBtn.hidden = true;
      openPanel();
      goToStep(0);
    }

    function stopTour() {
      tourActive = false;
      tourNav.hidden = true;
      tourBtn.hidden = false;
      stopSpeaking();
      setText("Tour stopped — click my avatar any time if you want to pick it back up, or use \"Take the tour\" to restart.");
    }

    tourBtn.addEventListener('click', startTour);
    stopBtn.addEventListener('click', stopTour);
    prevBtn.addEventListener('click', () => goToStep(tourIndex - 1));
    nextBtn.addEventListener('click', () => {
      if (tourIndex === guide.length - 1) goToStep(0);
      else goToStep(tourIndex + 1);
    });

    avatarBtn.addEventListener('click', () => {
      const wasOpen = panel.classList.contains('open');
      togglePanel();
      if (!wasOpen && !tourActive) {
        // first open outside of a tour: greet + offer the tour, spoken once
        speak(guide[0].id, guide[0].text);
      }
    });

    closeBtn.addEventListener('click', () => {
      closePanel();
      stopSpeaking();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        closePanel();
        stopSpeaking();
      }
    });

    muteBtn.addEventListener('click', () => {
      muted = !muted;
      muteBtn.textContent = muted ? '🔇' : '🔊';
      muteBtn.setAttribute('aria-pressed', String(muted));
      muteBtn.title = muted ? 'Unmute voice' : 'Mute voice';
      if (muted) stopSpeaking();
    });

    // Stop any speech in flight if the visitor navigates away/reloads.
    window.addEventListener('beforeunload', stopSpeaking);
  }

  initAIGuide();

});
