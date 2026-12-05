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


// ---- Hero: AI chip with circuit traces that feed a neural network ----
const aiCanvas = document.querySelector('.hero-ai');

if (aiCanvas) {
    const ctx = aiCanvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors = { cream: '#F6F1EB', wine: '#7B2D3B', ink: '#1F1E1C', stone: '#A39484', soft: '#D9A3AC' };
    const SIZE = 400;               // drawing is planned on a 400 x 400 grid
    const C = SIZE / 2;
    const traces = [];

    // 4 traces leave each side of the chip, bend once, and end in a "neuron"
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], side) => {
        const px = -dy, py = dx;                       // direction along the chip edge
        for (let k = 0; k < 4; k++) {
            const off = -33 + k * 22;
            const p0 = [C + dx * 46 + px * off, C + dy * 46 + py * off];
            const l1 = 18 + ((k + side) % 2) * 16;
            const p1 = [p0[0] + dx * l1, p0[1] + dy * l1];
            const bend = (k < 2 ? -1 : 1) * 26;
            const p2 = [p1[0] + dx * 26 + px * bend, p1[1] + dy * 26 + py * bend];
            // run straight out until the end sits on a ring around the chip
            const R = 150 + ((k * 7 + side * 3) % 3) * 8;
            const ox = p2[0] - C, oy = p2[1] - C;
            const b = ox * dx + oy * dy, cc = ox * ox + oy * oy - R * R;
            const t = -b + Math.sqrt(b * b - cc);
            const p3 = [p2[0] + dx * t, p2[1] + dy * t];
            traces.push({
                path: [p0, p1, p2, p3],
                hot: (k + side) % 3 === 0,
                pulse: ((k * 0.23 + side * 0.31) % 1),
                speed: 0.004 + ((k + side) % 3) * 0.0015,
                glow: 0
            });
        }
    });

    // neurons = trace ends, linked to their neighbours around the ring
    const nodes = traces.map(t => t.path[3]);
    const order = nodes.map((p, i) => i)
        .sort((a, b) => Math.atan2(nodes[a][1] - C, nodes[a][0] - C) - Math.atan2(nodes[b][1] - C, nodes[b][0] - C));
    const links = [];
    order.forEach((n, i) => {
        links.push([n, order[(i + 1) % order.length]]);
        links.push([n, order[(i + 3) % order.length]]);
    });

    function pointOnPath(path, t) {
        const lens = [];
        let total = 0;
        for (let i = 1; i < path.length; i++) {
            const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
            lens.push(l);
            total += l;
        }
        let d = t * total;
        for (let i = 0; i < lens.length; i++) {
            if (d <= lens[i]) {
                const f = d / lens[i];
                return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
            }
            d -= lens[i];
        }
        return path[path.length - 1];
    }

    function resize() {
        const box = aiCanvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        aiCanvas.width = box.width * dpr;
        aiCanvas.height = box.height * dpr;
        ctx.setTransform(aiCanvas.width / SIZE, 0, 0, aiCanvas.height / SIZE, 0, 0);
    }

    function draw() {
        ctx.clearRect(0, 0, SIZE, SIZE);

        // network links between neurons
        ctx.strokeStyle = colors.cream;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        links.forEach(([a, b]) => {
            ctx.beginPath();
            ctx.moveTo(nodes[a][0], nodes[a][1]);
            ctx.lineTo(nodes[b][0], nodes[b][1]);
            ctx.stroke();
        });
        ctx.globalAlpha = 1;

        // circuit traces
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        traces.forEach(tr => {
            ctx.strokeStyle = tr.hot ? colors.wine : colors.cream;
            ctx.beginPath();
            tr.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
        });

        // neurons light up when a pulse arrives
        traces.forEach(tr => {
            const [x, y] = tr.path[3];
            if (tr.glow > 0.01) {
                ctx.fillStyle = colors.wine;
                ctx.globalAlpha = tr.glow * 0.35;
                ctx.beginPath();
                ctx.arc(x, y, 7 + tr.glow * 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
            ctx.fillStyle = tr.glow > 0.3 || tr.hot ? colors.wine : colors.cream;
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fill();
        });

        // pulses travelling from the chip outwards
        traces.forEach(tr => {
            const [x, y] = pointOnPath(tr.path, tr.pulse);
            ctx.fillStyle = tr.hot ? colors.cream : colors.wine;
            ctx.beginPath();
            ctx.arc(x, y, 3.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // the chip
        ctx.fillStyle = colors.ink;
        ctx.fillRect(C - 46, C - 46, 92, 92);
        ctx.fillStyle = colors.ink;
        for (let i = 0; i < 4; i++) {
            const off = -33 + i * 22 - 2.5;
            ctx.fillRect(C + off, C - 54, 5, 8);
            ctx.fillRect(C + off, C + 46, 5, 8);
            ctx.fillRect(C - 54, C + off, 8, 5);
            ctx.fillRect(C + 46, C + off, 8, 5);
        }
        ctx.strokeStyle = colors.stone;
        ctx.lineWidth = 1;
        ctx.strokeRect(C - 37, C - 37, 74, 74);
        ctx.fillStyle = colors.cream;
        ctx.font = 'italic 40px Cardo, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AI', C, C + 2);
    }

    function step() {
        traces.forEach(tr => {
            tr.pulse += tr.speed;
            if (tr.pulse >= 1) {
                tr.pulse = 0;
                tr.glow = 1;
            }
            tr.glow *= 0.96;
        });
        draw();
        requestAnimationFrame(step);
    }

    resize();
    window.addEventListener('resize', () => { resize(); draw(); });

    if (reduceMotion) {
        draw();
    } else {
        requestAnimationFrame(step);
    }

    // redraw once the serif font has loaded, so "AI" uses Cardo
    if (document.fonts) {
        document.fonts.ready.then(draw);
    }
}
