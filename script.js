
/* ==================================================
   01. DOM ELEMENTS & CONFIGURATION
================================================== */

const root = document.documentElement;

const reduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
);

const sections = [
    ...document.querySelectorAll('[data-theme]')
];

const links = [
    ...document.querySelectorAll('.links a')
];


/* Primary Colour Palette (RGB) */

const cream = [243, 238, 227];
const ink = [17, 17, 17];


/* Animation State */

let pending = false;


/* ==================================================
   02. UTILITY FUNCTIONS
================================================== */

/**
 * Interpolates between two RGB colours.
 *
 * t = 0: First colour
 * t = 1: Second colour
 */

const mix = (a, b, t) =>
    a.map((v, i) =>
        Math.round(v + (b[i] - v) * t)
    );


/**
 * Converts an RGB array into a CSS colour string.
 */

const rgb = a => `rgb(${a.join(',')})`;


/**
 * Restricts a value within a specified range.
 */

const clamp = (v, min = 0, max = 1) =>
    Math.max(min, Math.min(max, v));


/**
 * Calculates the relative luminance of an RGB colour.
 * Used to determine readable foreground colours.
 */

const luminance = a =>
    a.map(v => {
        v /= 255;

        return v <= 0.04045
            ? v / 12.92
            : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce(
        (s, v, i) =>
            s + v * [0.2126, 0.7152, 0.0722][i],
        0
    );


/* ==================================================
   03. SCROLL-DRIVEN PAGE UPDATE
================================================== */

function updatePage() {

    pending = false;


    /* ----------------------------------------------
       03.1 Scroll Progress Indicator
    ---------------------------------------------- */

    const max = root.scrollHeight - innerHeight;

    document.querySelector('#progress').style.width =
        `${max > 0 ? clamp(scrollY / max) * 100 : 0}%`;


    /* ----------------------------------------------
       03.2 Background Colour Interpolation
    ---------------------------------------------- */

    const probe = innerHeight * 0.5;

    let theme =
        sections[0].dataset.theme === 'dark' ? 1 : 0;

    for (let i = 1; i < sections.length; i++) {

        const boundary =
            sections[i].getBoundingClientRect().top;

        const range = Math.min(
            innerHeight * 0.65,
            360
        );

        let t = clamp(
            (probe - boundary + range / 2) / range
        );


        /* Disable gradual transitions when requested */

        if (reduced.matches) {
            t = t >= 0.5 ? 1 : 0;
        }


        /* Smoothstep interpolation */

        t = t * t * (3 - 2 * t);


        /* Blend towards the next section's theme */

        theme =
            theme +
            (
                Number(
                    sections[i].dataset.theme === 'dark'
                ) - theme
            ) * t;
    }


    /* ----------------------------------------------
       03.3 Dynamic Theme Colours
    ---------------------------------------------- */

    const bg = mix(cream, ink, theme);

    /*
       Choose a dark or light foreground based on
       background luminance to improve readability.
    */

    const dark = luminance(bg) < 0.179;


    /* Background Colour */

    root.style.setProperty(
        '--bg',
        rgb(bg)
    );


    /* Primary Text Colour */

    root.style.setProperty(
        '--fg',
        dark ? '#ffffff' : '#111111'
    );


    /* Secondary Text Colour */

    root.style.setProperty(
        '--muted',
        dark ? '#ffffff' : '#111111'
    );


    /* Dynamic Accent Colour */

    root.style.setProperty(
        '--accent',
        theme < 0.15
            ? '#A83B15'
            : theme > 0.85
                ? '#F18B60'
                : dark
                    ? '#ffffff'
                    : '#111111'
    );


    /* Dynamic Card and Panel Background */

    root.style.setProperty(
        '--panel',
        rgb(
            mix(
                bg,
                dark ? [0, 0, 0] : [255, 255, 255],
                0.12
            )
        )
    );


    /* ----------------------------------------------
       03.4 Active Navigation Highlight
    ---------------------------------------------- */

    let active = 'home';

    for (const section of sections) {

        if (
            section.getBoundingClientRect().top
                <= innerHeight * 0.35 &&
            section.id
        ) {
            active = section.id;
        }
    }


    /* Highlight Contact at the bottom of the page */

    if (max > 0 && scrollY >= max - 5) {
        active = 'contact';
    }


    /* Update Navigation Links */

    links.forEach(a => {

        const on = a.hash === `#${active}`;

        a.classList.toggle('active', on);

        if (on) {
            a.setAttribute(
                'aria-current',
                'location'
            );
        } else {
            a.removeAttribute('aria-current');
        }
    });


    /* ----------------------------------------------
       03.5 Parallax Animation
    ---------------------------------------------- */

    document.querySelectorAll('.parallax')
        .forEach(el => {

            el.style.setProperty(
                '--parallax',
                `${
                    reduced.matches
                        ? 0
                        : clamp(scrollY * 0.08, 0, 65)
                }px`
            );
        });
}


/* ==================================================
   04. SCROLL EVENT SCHEDULING
================================================== */

/*
   Uses requestAnimationFrame to avoid unnecessary
   page updates during rapid scrolling.
*/

function schedule() {

    if (!pending) {

        pending = true;

        requestAnimationFrame(updatePage);
    }
}


/* Page Event Listeners */

addEventListener(
    'scroll',
    schedule,
    { passive: true }
);

addEventListener(
    'resize',
    schedule
);

reduced.addEventListener(
    'change',
    schedule
);


/* Initialise Page Theme */

updatePage();


/* ==================================================
   05. SCROLL REVEAL ANIMATIONS
================================================== */

/*
   Reveal elements when they enter the viewport.
   Each element is animated only once.
*/

if (
    'IntersectionObserver' in window &&
    !reduced.matches
) {

    root.classList.add('motion');

    const observer = new IntersectionObserver(

        entries => {

            entries.forEach(e => {

                if (e.isIntersecting) {

                    e.target.classList.add('visible');

                    observer.unobserve(e.target);
                }
            });
        },

        {
            threshold: 0.08
        }
    );


    /* Register All Reveal Elements */

    document.querySelectorAll('.reveal')
        .forEach(el => observer.observe(el));
}


/* ==================================================
   06. AUTOMATIC FOOTER YEAR
================================================== */

document.querySelector('#year').textContent =
    new Date().getFullYear();


/* ==================================================
   07. PROJECT CAROUSEL CONFIGURATION
================================================== */

/*
   Centre-focused carousel supporting:

   - Native touch scrolling
   - Mouse dragging
   - Keyboard navigation
   - Pagination dots
   - Previous and next buttons
   - Infinite looping
   - Dynamic card scaling
*/


/* Carousel DOM Elements */

const track = document.querySelector('#project-track');

const cards = [
    ...track.querySelectorAll('.card')
];

const count = cards.length;

const dots = document.querySelector('.dots');


/* Carousel State */

let active = 0;
let dragging = false;

let startX = 0;
let startScroll = 0;

let moved = false;
let targetIndex = null;


/* ==================================================
   08. CAROUSEL POSITIONING
================================================== */

/**
 * Calculates the horizontal scroll position required
 * to centre a particular project card.
 */

const center = card =>

    track.scrollLeft +

    card.getBoundingClientRect().left +

    card.getBoundingClientRect().width / 2 -

    track.getBoundingClientRect().left -

    track.clientWidth / 2;


/* ==================================================
   09. INFINITE CAROUSEL LOOPING
================================================== */

/*
   Clone the first and last cards so neighbouring
   projects remain visible at the carousel boundaries.
*/

function clone(card) {

    const c = card.cloneNode(true);

    c.removeAttribute('tabindex');

    c.setAttribute(
        'aria-hidden',
        'true'
    );

    c.dataset.clone = 'true';

    return c;
}


/* Insert Cloned Cards */

track.prepend(
    clone(cards[count - 1])
);

track.append(
    clone(cards[0])
);


/* Original and Cloned Cards */

const all = [
    ...track.querySelectorAll('.card')
];


/* ==================================================
   10. CAROUSEL NAVIGATION FUNCTION
================================================== */

/**
 * Scrolls the carousel to a specified card.
 */

function go(i, smooth = true) {

    targetIndex = i;

    track.scrollTo({

        left: center(all[i]),

        behavior:
            smooth && !reduced.matches
                ? 'smooth'
                : 'instant'
    });
}


/* ==================================================
   11. CAROUSEL PAGINATION DOTS
================================================== */

/*
   Automatically creates one navigation dot
   for every original project card.
*/

cards.forEach((card, i) => {

    const b = document.createElement('button');

    b.type = 'button';


    /* Accessible Button Description */

    b.setAttribute(
        'aria-label',
        `Show ${
            card.h3?.textContent ||
            card.querySelector('h3').textContent
        }`
    );


    /* Navigate to Selected Project */

    b.addEventListener(
        'click',
        () => go(i + 1)
    );


    /* Add Button to Pagination Container */

    dots.append(b);
});


/* ==================================================
   12. DYNAMIC PROJECT CARD SCALING
================================================== */

/*
   Determines which project is closest to the centre.

   The centre project is displayed at full size,
   while neighbouring projects gradually shrink
   and become less prominent.
*/

function paint() {

    const mid =
        track.getBoundingClientRect().left +
        track.clientWidth / 2;

    let nearest = 0;
    let dist = Infinity;


    /* ----------------------------------------------
       12.1 Calculate Card Distance from Centre
    ---------------------------------------------- */

    all.forEach((card, i) => {

        const r = card.getBoundingClientRect();

        const d = Math.abs(
            r.left + r.width / 2 - mid
        );


        /* Identify the Nearest Card */

        if (d < dist) {

            dist = d;
            nearest = i;
        }


        /* Normalised Distance */

        const t = clamp(
            d / (card.offsetWidth + 18)
        );


        /* ------------------------------------------
           12.2 Dynamic Scale
        ------------------------------------------ */

        card.style.setProperty(
            '--scale',
            1 - 0.22 * t
        );


        /* ------------------------------------------
           12.3 Dynamic Opacity
        ------------------------------------------ */

        card.style.setProperty(
            '--opacity',
            1 - 0.35 * t
        );


        /* Highlight the Centre Card */

        card.classList.toggle(
            'is-active',
            d < 20
        );
    });


    /* ----------------------------------------------
       12.4 Determine Active Project
    ---------------------------------------------- */

    active =
        (nearest - 1 + count) % count;


    /* ----------------------------------------------
       12.5 Update Pagination Dots
    ---------------------------------------------- */

    [...dots.children].forEach((b, i) => {

        b.setAttribute(
            'aria-current',
            String(i === active)
        );
    });


    /* ----------------------------------------------
       12.6 Update Project Counter
    ---------------------------------------------- */

    document.querySelector('#project-status')
        .textContent =
            `0${active + 1} / 0${count}`;


    return nearest;
}


/* ==================================================
   13. CAROUSEL SCROLL & LOOP HANDLING
================================================== */

let timer;

track.addEventListener(

    'scroll',

    () => {

        paint();

        clearTimeout(timer);


        /*
           Wait until scrolling settles before
           repositioning cloned boundary cards.
        */

        timer = setTimeout(() => {

            if (dragging) {
                return;
            }

            const i = paint();

            targetIndex = null;


            /* Wrap from First Clone to Last Project */

            if (i === 0) {

                go(count, false);

            /* Wrap from Last Clone to First Project */

            } else if (i === count + 1) {

                go(1, false);
            }

        }, 150);
    },

    { passive: true }
);


/* ==================================================
   14. PREVIOUS & NEXT BUTTONS
================================================== */

/**
 * Moves the carousel by one project.
 */

function step(delta) {

    const i = targetIndex ?? paint();

    go(
        Math.max(
            0,
            Math.min(count + 1, i + delta)
        )
    );
}


/* Previous Project */

document.querySelector('#prev')
    .addEventListener(
        'click',
        () => step(-1)
    );


/* Next Project */

document.querySelector('#next')
    .addEventListener(
        'click',
        () => step(1)
    );


/* ==================================================
   15. KEYBOARD NAVIGATION
================================================== */

track.addEventListener('keydown', e => {


    /* Left and Right Arrow Keys */

    if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
    ) {

        e.preventDefault();

        step(
            e.key === 'ArrowLeft' ? -1 : 1
        );


    /* Home and End Keys */

    } else if (
        e.key === 'Home' ||
        e.key === 'End'
    ) {

        e.preventDefault();

        go(
            e.key === 'Home' ? 1 : count
        );
    }
});


/* ==================================================
   16. MOUSE DRAG INTERACTION
================================================== */

/* ----------------------------------------------
   16.1 Start Dragging
---------------------------------------------- */

track.addEventListener('pointerdown', e => {

    /*
       Native scrolling handles touch gestures.
       Custom dragging is only needed for a mouse.
    */

    if (
        e.pointerType !== 'mouse' ||
        e.button !== 0
    ) {
        return;
    }

    dragging = true;
    moved = false;

    startX = e.clientX;
    startScroll = track.scrollLeft;
});


/* ----------------------------------------------
   16.2 Handle Mouse Movement
---------------------------------------------- */

track.addEventListener('pointermove', e => {

    if (!dragging) {
        return;
    }

    const dx = e.clientX - startX;


    /* Prevent Accidental Dragging */

    if (Math.abs(dx) > 5) {

        moved = true;

        track.classList.add('dragging');

        track.setPointerCapture(e.pointerId);

        track.scrollLeft = startScroll - dx;
    }
});


/* ----------------------------------------------
   16.3 Finish Dragging
---------------------------------------------- */

function finish() {

    if (!dragging) {
        return;
    }

    dragging = false;

    track.classList.remove('dragging');


    /* Snap to the Nearest Project */

    if (moved) {

        go(paint());
    }
}


/* Drag Completion Event Listeners */

track.addEventListener(
    'pointerup',
    finish
);

track.addEventListener(
    'pointercancel',
    finish
);

window.addEventListener(
    'pointerup',
    finish
);


/* ==================================================
   17. PROJECT CARD CLICK INTERACTION
================================================== */

/*
   Clicking a neighbouring card moves it into
   the centre of the carousel.
*/

all.forEach((card, i) => {

    card.addEventListener('click', () => {

        if (!moved) {

            go(i);
        }

        moved = false;
    });
});


/* ==================================================
   18. RESPONSIVE CAROUSEL HANDLING
================================================== */

/*
   Keep the active project centred when
   the browser window changes size.
*/

addEventListener(
    'resize',
    () => go(active + 1, false)
);


/* ==================================================
   19. CAROUSEL INITIALISATION
================================================== */

/*
   Position the first original project in the centre
   after the browser prepares the initial layout.
*/

requestAnimationFrame(() => {

    go(1, false);

    paint();
});