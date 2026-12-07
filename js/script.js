// ---- Mobile menu ----
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

menuToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', isOpen);
});

// Close the menu after tapping a link
navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', false);
    });
});

// ---- Thin line under the navbar once you scroll ----
const navbar = document.querySelector('.navbar');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 10);
});

// ---- Highlight the current section in the menu ----
const sections = document.querySelectorAll('main section[id]');
const menuLinks = document.querySelectorAll('.nav-links a');

const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            menuLinks.forEach(link => {
                link.classList.toggle('active',
                    link.getAttribute('href') === '#' + entry.target.id);
            });
        }
    });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach(section => observer.observe(section));

// ---- Project cards tilt toward the cursor ----
const canTilt = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;

if (canTilt) {
    document.querySelectorAll('.project').forEach(card => {
        card.addEventListener('mousemove', e => {
            const box = card.getBoundingClientRect();
            const x = (e.clientX - box.left) / box.width - 0.5;   // -0.5 to 0.5
            const y = (e.clientY - box.top) / box.height - 0.5;
            card.style.transform =
                `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg) translateY(-6px)`;
            card.style.setProperty('--glow-x', `${(x + 0.5) * 100}%`);
            card.style.setProperty('--glow-y', `${(y + 0.5) * 100}%`);
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });
}


// ---- Hero: "BS" built from pixels that fly in and link up like a neural network ----
const aiCanvas = document.querySelector('.hero-ai');

if (aiCanvas) {
    const ctx = aiCanvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors = { cream: '#F6F1EB', wine: '#7B2D3B' };
    const SIZE = 400;                 // drawing is planned on a 400 x 400 grid
    const STEP = 12;                  // gap between pixels in the letters
    let nodes = [];
    let links = [];
    let floaters = [];
    let started = 0;
    const mouse = { x: -999, y: -999 };

    // 1. Find the pixel positions that make up "BS"
    function buildLetters() {
        const off = document.createElement('canvas');
        off.width = SIZE;
        off.height = SIZE;
        const o = off.getContext('2d');
        o.font = 'bold 230px Cardo, Georgia, serif';
        o.textAlign = 'center';
        o.textBaseline = 'middle';
        o.fillText('BS', SIZE / 2, SIZE / 2 + 10);
        const data = o.getImageData(0, 0, SIZE, SIZE).data;

        nodes = [];
        for (let y = 0; y < SIZE; y += STEP) {
            for (let x = 0; x < SIZE; x += STEP) {
                if (data[(y * SIZE + x) * 4 + 3] > 128) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = 120 + Math.random() * 120;
                    nodes.push({
                        tx: x, ty: y,                                  // home position
                        x: SIZE / 2 + Math.cos(angle) * dist,          // start scattered
                        y: SIZE / 2 + Math.sin(angle) * dist,
                        vx: 0, vy: 0,
                        glow: 0,
                        wine: Math.random() < 0.12
                    });
                }
            }
        }

        // 2. Link pixels that sit next to each other
        links = [];
        nodes.forEach((a, i) => {
            nodes.forEach((b, j) => {
                if (j > i && Math.hypot(a.tx - b.tx, a.ty - b.ty) <= STEP * 1.5) {
                    links.push([i, j]);
                }
            });
        });
        nodes.forEach(n => (n.near = []));
        links.forEach(([i, j]) => {
            nodes[i].near.push(j);
            nodes[j].near.push(i);
        });

        // a few loose pixels drifting around the letters
        floaters = Array.from({ length: 26 }, (_, i) => ({
            a: (i / 26) * Math.PI * 2,
            r: 150 + (i * 37) % 40,
            s: 0.0015 + (i % 5) * 0.0005,
            wine: i % 4 === 0
        }));

        if (reduceMotion) {
            nodes.forEach(n => { n.x = n.tx; n.y = n.ty; });
        }
        started = performance.now();
    }

    // 3. Every so often a signal fires and spreads through the letters
    function fire() {
        if (!nodes.length) return;
        let current = [Math.floor(Math.random() * nodes.length)];
        const seen = new Set(current);
        for (let depth = 0; depth < 7; depth++) {
            const delay = depth * 90;
            const batch = current;
            setTimeout(() => batch.forEach(i => (nodes[i].glow = 1)), delay);
            const next = [];
            batch.forEach(i => nodes[i].near.forEach(j => {
                if (!seen.has(j) && Math.random() < 0.7) {
                    seen.add(j);
                    next.push(j);
                }
            }));
            current = next;
            if (!current.length) break;
        }
    }

    function resize() {
        const box = aiCanvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        aiCanvas.width = box.width * dpr;
        aiCanvas.height = box.height * dpr;
        ctx.setTransform(aiCanvas.width / SIZE, 0, 0, aiCanvas.height / SIZE, 0, 0);
    }

    function draw(time) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        const settled = reduceMotion ? 1 : Math.min(1, Math.max(0, (time - started - 900) / 800));

        // links fade in once the pixels have arrived
        if (settled > 0) {
            ctx.lineWidth = 1;
            links.forEach(([i, j]) => {
                const a = nodes[i], b = nodes[j];
                const lit = Math.max(a.glow, b.glow);
                ctx.strokeStyle = lit > 0.2 ? colors.wine : colors.cream;
                ctx.globalAlpha = settled * (0.35 + lit * 0.6);
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            });
            ctx.globalAlpha = 1;
        }

        // drifting loose pixels
        floaters.forEach(f => {
            const a = f.a + (reduceMotion ? 0 : time * f.s * 0.06);
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = f.wine ? colors.wine : colors.cream;
            ctx.fillRect(SIZE / 2 + Math.cos(a) * f.r - 2.5, SIZE / 2 + Math.sin(a) * f.r - 2.5, 5, 5);
        });
        ctx.globalAlpha = 1;

        // the letter pixels
        nodes.forEach(n => {
            const size = 5 + n.glow * 3;
            ctx.fillStyle = n.wine || n.glow > 0.3 ? colors.wine : colors.cream;
            ctx.fillRect(n.x - size / 2, n.y - size / 2, size, size);
        });
    }

    function step(time) {
        nodes.forEach(n => {
            // spring back home
            n.vx += (n.tx - n.x) * 0.02;
            n.vy += (n.ty - n.y) * 0.02;
            // pushed away by the cursor
            const dx = n.x - mouse.x, dy = n.y - mouse.y;
            const d = Math.hypot(dx, dy);
            if (d < 45) {
                const force = (45 - d) / 45 * 2.2;
                n.vx += (dx / (d || 1)) * force;
                n.vy += (dy / (d || 1)) * force;
            }
            n.vx *= 0.82;
            n.vy *= 0.82;
            n.x += n.vx;
            n.y += n.vy;
            n.glow *= 0.95;
        });
        draw(time);
        requestAnimationFrame(step);
    }

    aiCanvas.addEventListener('pointermove', e => {
        const box = aiCanvas.getBoundingClientRect();
        mouse.x = (e.clientX - box.left) / box.width * SIZE;
        mouse.y = (e.clientY - box.top) / box.height * SIZE;
    });
    aiCanvas.addEventListener('pointerleave', () => {
        mouse.x = -999;
        mouse.y = -999;
    });
    aiCanvas.addEventListener('click', fire);

    function start() {
        resize();
        buildLetters();
        if (reduceMotion) {
            draw(performance.now());
        } else {
            requestAnimationFrame(step);
            setInterval(fire, 1400);
            setTimeout(fire, 1700);
        }
    }

    window.addEventListener('resize', () => {
        resize();
        if (reduceMotion) draw(performance.now());
    });

    // wait for the Cardo font so the letters use it
    if (document.fonts && document.fonts.load) {
        document.fonts.load('bold 230px Cardo').then(start, start);
    } else {
        start();
    }
}
// ---- Band: drifts slowly, speeds up and leans as you scroll ----
const marquee = document.querySelector('.marquee');

if (marquee && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const tracks = marquee.querySelectorAll('.marquee-track');
    let x = 0;            // how far the text has moved
    let direction = 1;    // 1 = moving left (scrolling down), -1 = moving right
    let boost = 0;        // extra speed from scrolling
    let lastY = window.scrollY;

    window.addEventListener('scroll', () => {
        const dy = window.scrollY - lastY;
        lastY = window.scrollY;
        if (dy !== 0) {
            direction = dy > 0 ? 1 : -1;
            boost += Math.min(Math.abs(dy), 80) * 0.12;
        }
    }, { passive: true });

    function moveBand() {
        const width = tracks[0].offsetWidth;
        const speed = (0.4 + boost) * direction;

        x -= speed;
        if (x <= -width) x += width;   // loop seamlessly
        if (x > 0) x -= width;

        boost *= 0.92;                 // calm down after scrolling stops

        const lean = Math.max(-12, Math.min(12, speed * 1.6));
        tracks.forEach(track => {
            track.style.transform = `translateX(${x}px) skewX(${lean}deg)`;
        });

        requestAnimationFrame(moveBand);
    }

    requestAnimationFrame(moveBand);
}
