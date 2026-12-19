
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
   07. INFINITE CAROUSEL CONFIGURATION
================================================== */

const track = document.querySelector('#project-track');

const cards = [
    ...track.querySelectorAll('.card')
];

const count = cards.length;

const dots = document.querySelector('.dots');

const prevButton = document.querySelector('#prev');
const nextButton = document.querySelector('#next');

const projectStatus =
    document.querySelector('#project-status');

const carouselControls =
    document.querySelector('.carousel-controls');


/* Carousel Settings */

const carouselConfig = {
    animationDuration: 600,
    autoplayInterval: 4500,

    cardSpacing: 0.48,
    scaleReduction: 0.18,

    dragThreshold: 5
};


/* Carousel Position */

let currentPosition = 0;
let targetPosition = 0;

let animationFrame = null;


/* Interaction State */

let isDragging = false;
let hasDragged = false;

let startX = 0;
let dragOrigin = 0;

let pointerId = null;


/* Autoplay State */

let autoplayTimer = null;

let isPaused = reduced.matches;
let isHovered = false;
let hasFocus = false;
let isInView = true;


/* ==================================================
   08. CIRCULAR POSITIONING UTILITIES
================================================== */

/*
   Keeps project indices within the valid range,
   including negative positions.
*/

function modulo(value, length) {
    return ((value % length) + length) % length;
}


/* Calculate Distance Between Overlapping Cards */

function getCardSpacing() {
    return (
        cards[0].offsetWidth *
        carouselConfig.cardSpacing
    );
}


/* Smooth Deceleration */

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}


/* ==================================================
   09. CREATE CONTINUOUS CARD SLOTS
================================================== */

/*
   Create repeated visual slots around the carousel.

   Unlike the previous scroll-reset implementation,
   these slots are positioned mathematically.

   Slots are recycled only when they are outside
   the visible carousel area.
*/

const slotCount = 7;

const slots = Array.from(
    { length: slotCount },
    () => {

        const slot = document.createElement('article');

        slot.className = 'card';
        slot.setAttribute('aria-hidden', 'true');

        track.appendChild(slot);

        return slot;
    }
);


/* Remove Original Cards from the Visible Track */

cards.forEach(card => card.remove());


/* Populate a Slot with the Correct Project */

function updateSlotContent(slot, logicalIndex) {

    const projectIndex = modulo(
        logicalIndex,
        count
    );

    if (
        slot.dataset.projectIndex ===
        String(projectIndex)
    ) {
        return;
    }

    slot.innerHTML = cards[projectIndex].innerHTML;

    slot.dataset.projectIndex =
        String(projectIndex);

    /*
       Avoid duplicate IDs when the same project
       appears in multiple visual slots.
    */

    slot.querySelectorAll('[id]').forEach(element => {
        element.removeAttribute('id');
    });
}


/* ==================================================
   10. RENDER CAROUSEL
================================================== */

function renderCarousel() {

    const baseIndex = Math.floor(currentPosition);

    const spacing =
        slots[0].offsetWidth *
        carouselConfig.cardSpacing;

    const activeLogicalIndex =
        Math.round(currentPosition);


    slots.forEach((slot, slotIndex) => {

        /*
           Assign each slot a continuous logical
           position around the active project.
        */

        const logicalIndex =
            baseIndex +
            slotIndex -
            Math.floor(slotCount / 2);

        const distance =
            logicalIndex - currentPosition;

        const absoluteDistance =
            Math.abs(distance);


        /* Update Project Content */

        updateSlotContent(slot, logicalIndex);

        slot.dataset.logicalIndex =
            String(logicalIndex);


        /* ------------------------------------------
           10.1 Horizontal Position
        ------------------------------------------ */

        // The fourth card emerges from behind a neighbour. Keep
        // distant cards inside the stack so none peek out at rest.
        const offset = clamp(distance, -1, 1) * spacing;
        const scale = 1 - carouselConfig.scaleReduction * Math.min(absoluteDistance, 2);
        slot.style.visibility = absoluteDistance >= 2 ? 'hidden' : 'visible';

        /* ------------------------------------------
           10.4 Stacking Order
        ------------------------------------------ */

        const depth =
            100 -
            Math.round(absoluteDistance * 20);


        /* Apply Visual Properties */

        slot.style.setProperty(
            '--offset',
            `${offset}px`
        );

        slot.style.setProperty(
            '--scale',
            scale
        );



        slot.style.setProperty(
            '--depth',
            depth
        );


        /* ------------------------------------------
           10.5 Active Card State
        ------------------------------------------ */

        const isActive =
            logicalIndex === activeLogicalIndex;

        slot.classList.toggle(
            'is-active',
            isActive
        );

        slot.setAttribute(
            'aria-hidden',
            String(!isActive)
        );

        slot.inert = !isActive;
    });


    /* Update Pagination and Project Counter */

    updateCarouselControls();
}


/* ==================================================
   11. SMOOTH CAROUSEL ANIMATION
================================================== */

function animateTo(position) {

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;
    }

    targetPosition = position;

    const startingPosition = currentPosition;

    const startingTime = performance.now();


    /* Respect Reduced Motion Preferences */

    if (reduced.matches) {

        currentPosition = targetPosition;

        renderCarousel();

        return;
    }


    /* Animation Loop */

    function animate(currentTime) {

        const elapsed =
            currentTime - startingTime;

        const progress = clamp(
            elapsed /
            carouselConfig.animationDuration
        );

        const easedProgress =
            easeOutCubic(progress);


        /* Interpolate Current Position */

        currentPosition =
            startingPosition +
            (
                targetPosition -
                startingPosition
            ) * easedProgress;


        renderCarousel();


        /* Continue Until Animation Completes */

        if (progress < 1) {

            animationFrame =
                requestAnimationFrame(animate);

        } else {

            currentPosition = targetPosition;

            animationFrame = null;

            renderCarousel();
        }
    }


    animationFrame =
        requestAnimationFrame(animate);
}


/* ==================================================
   12. CAROUSEL NAVIGATION
================================================== */

function moveCarousel(direction) {

    animateTo(
        Math.round(targetPosition) + direction
    );
}


/* Previous Project */

prevButton.addEventListener('click', () => {

    moveCarousel(-1);

    restartAutoplay();
});


/* Next Project */

nextButton.addEventListener('click', () => {

    moveCarousel(1);

    restartAutoplay();
});


/* Navigate to a Specific Project */

function goToProject(index) {

    const currentIndex = modulo(
        Math.round(targetPosition),
        count
    );

    let distance = index - currentIndex;


    /* Choose the Shortest Circular Direction */

    if (distance > count / 2) {

        distance -= count;

    } else if (distance < -count / 2) {

        distance += count;
    }

    animateTo(
        Math.round(targetPosition) + distance
    );

    restartAutoplay();
}


/* ==================================================
   13. PAGINATION DOTS
================================================== */

dots.replaceChildren();


cards.forEach((card, index) => {

    const button =
        document.createElement('button');

    button.type = 'button';

    const title =
        card.querySelector('h3').textContent;


    button.setAttribute(
        'aria-label',
        `Show ${title}`
    );


    button.addEventListener('click', () => {

        goToProject(index);
    });


    dots.appendChild(button);
});


/* Update Active Pagination Dot */

function updateCarouselControls() {

    const activeIndex = modulo(
        Math.round(currentPosition),
        count
    );


    [...dots.children].forEach((button, index) => {

        button.setAttribute(
            'aria-current',
            String(index === activeIndex)
        );
    });


    /* Format Project Counter */

    const currentNumber =
        String(activeIndex + 1).padStart(2, '0');

    const totalNumber =
        String(count).padStart(2, '0');

    projectStatus.textContent =
        `${currentNumber} / ${totalNumber}`;
}


/* ==================================================
   14. AUTOMATIC CAROUSEL ROTATION
================================================== */

function stopAutoplay() {

    clearInterval(autoplayTimer);

    autoplayTimer = null;
}


/* Start Automatic Rotation */

function startAutoplay() {

    stopAutoplay();

    if (
        isPaused ||
        isHovered ||
        hasFocus ||
        isDragging ||
        !isInView ||
        document.hidden ||
        reduced.matches
    ) {
        return;
    }


    autoplayTimer = setInterval(() => {

        moveCarousel(1);

    }, carouselConfig.autoplayInterval);
}


/* Restart Timer After Manual Interaction */

function restartAutoplay() {

    stopAutoplay();

    startAutoplay();
}


/* ==================================================
   15. PAUSE AND PLAY CONTROL
================================================== */

const autoplayButton =
    document.createElement('button');

autoplayButton.id = 'carousel-autoplay';
autoplayButton.type = 'button';

carouselControls.appendChild(autoplayButton);


/* Update Button Appearance */

function updateAutoplayButton() {

    autoplayButton.textContent =
        isPaused ? '▶' : 'Ⅱ';

    autoplayButton.setAttribute(
        'aria-label',
        isPaused
            ? 'Resume automatic rotation'
            : 'Pause automatic rotation'
    );

    autoplayButton.title =
        isPaused
            ? 'Resume automatic rotation'
            : 'Pause automatic rotation';
}


/* Toggle Automatic Rotation */

autoplayButton.addEventListener('click', () => {

    isPaused = !isPaused;

    updateAutoplayButton();

    restartAutoplay();
});


/* ==================================================
   16. PAUSE DURING USER INTERACTION
================================================== */

track.addEventListener('mouseenter', () => {

    isHovered = true;

    stopAutoplay();
});


track.addEventListener('mouseleave', () => {

    isHovered = false;

    startAutoplay();
});


/* Pause During Keyboard Navigation */

const carouselSection =
    document.querySelector('#projects');

carouselSection.addEventListener('focusin', () => {

    hasFocus = true;

    stopAutoplay();
});


carouselSection.addEventListener('focusout', event => {

    if (!carouselSection.contains(event.relatedTarget)) {

        hasFocus = false;

        startAutoplay();
    }
});


/* Pause When Browser Tab Is Hidden */

document.addEventListener('visibilitychange', () => {

    if (document.hidden) {

        stopAutoplay();

    } else {

        startAutoplay();
    }
});


/* Respect Changes to Motion Preferences */

reduced.addEventListener('change', () => {

    if (reduced.matches) {

        isPaused = true;

        animateTo(Math.round(currentPosition));
    }

    updateAutoplayButton();

    restartAutoplay();
});


/* ==================================================
   17. TOUCH AND MOUSE DRAGGING
================================================== */

track.addEventListener('pointerdown', event => {

    if (!event.isPrimary) {
        return;
    }

    if (
        event.pointerType === 'mouse' &&
        event.button !== 0
    ) {
        return;
    }

    if (
        event.target.closest(
            'a, button, input, select, textarea'
        )
    ) {
        return;
    }


    /* Stop Automatic Rotation */

    stopAutoplay();


    /* Stop Current Animation */

    if (animationFrame !== null) {

        cancelAnimationFrame(animationFrame);

        animationFrame = null;
    }


    /* Record Drag Starting Position */

    isDragging = true;
    hasDragged = false;

    startX = event.clientX;

    dragOrigin = currentPosition;

    targetPosition = currentPosition;

    pointerId = event.pointerId;
});


/* ----------------------------------------------
   17.1 Handle Pointer Movement
---------------------------------------------- */

track.addEventListener('pointermove', event => {

    if (
        !isDragging ||
        event.pointerId !== pointerId
    ) {
        return;
    }

    const movement =
        event.clientX - startX;


    /* Ignore Small Accidental Movements */

    if (
        !hasDragged &&
        Math.abs(movement) <
        carouselConfig.dragThreshold
    ) {
        return;
    }


    if (!hasDragged) {

        hasDragged = true;

        track.classList.add('dragging');

        track.setPointerCapture(event.pointerId);
    }


    /* Convert Drag Distance into Card Position */

    const spacing =
        slots[0].offsetWidth *
        carouselConfig.cardSpacing;

    currentPosition =
        dragOrigin - movement / spacing;

    targetPosition = currentPosition;


    renderCarousel();
});


/* ----------------------------------------------
   17.2 Finish Dragging
---------------------------------------------- */

function finishDragging(event) {

    if (
        !isDragging ||
        event.pointerId !== pointerId
    ) {
        return;
    }

    isDragging = false;

    track.classList.remove('dragging');


    /* Release Pointer Capture */

    if (track.hasPointerCapture(pointerId)) {

        track.releasePointerCapture(pointerId);
    }

    pointerId = null;


    /* Snap to the Nearest Project */

    animateTo(
        Math.round(currentPosition)
    );


    restartAutoplay();
}


/* Drag Completion Events */

window.addEventListener(
    'pointerup',
    finishDragging
);

window.addEventListener(
    'pointercancel',
    finishDragging
);


/* Prevent Accidental Clicks After Dragging */

track.addEventListener('click', event => {

    if (hasDragged) {

        event.preventDefault();

        event.stopPropagation();

        hasDragged = false;
    }

}, true);


/* ==================================================
   18. KEYBOARD NAVIGATION
================================================== */

track.tabIndex = 0;

track.addEventListener('keydown', event => {

    if (event.target !== track) {
        return;
    }

    if (event.key === 'ArrowLeft') {

        event.preventDefault();

        moveCarousel(-1);

    } else if (event.key === 'ArrowRight') {

        event.preventDefault();

        moveCarousel(1);

    } else if (event.key === 'Home') {

        event.preventDefault();

        goToProject(0);

    } else if (event.key === 'End') {

        event.preventDefault();

        goToProject(count - 1);
    }
});


/* ==================================================
   19. RESPONSIVE AND VISIBILITY HANDLING
================================================== */

/* Recalculate Positions on Window Resize */

window.addEventListener(
    'resize',
    renderCarousel
);


/* Pause When Carousel Is Outside the Viewport */

if ('IntersectionObserver' in window) {

    isInView = false;

    const carouselObserver =
        new IntersectionObserver(entries => {

            entries.forEach(entry => {

                isInView = entry.isIntersecting;

                if (isInView) {

                    startAutoplay();

                } else {

                    stopAutoplay();
                }
            });

        }, {
            threshold: 0.15
        });


    carouselObserver.observe(track);
}


/* ==================================================
   20. CAROUSEL INITIALISATION
================================================== */

requestAnimationFrame(() => {

    renderCarousel();

    updateAutoplayButton();

    startAutoplay();
});

/* Copy the international number without display spaces. */
const copyPhone = document.querySelector('#copy-phone');
let phoneFeedback;

copyPhone.addEventListener('click', async () => {
    const number = document.querySelector('#phone-number').getAttribute('href').slice(4);
    const label = copyPhone.querySelector('span');
    clearTimeout(phoneFeedback);
    try {
        await navigator.clipboard.writeText(number);
        label.textContent = 'Copied!';
    } catch {
        const field = document.createElement('textarea');
        field.value = number;
        field.style.cssText = 'position:fixed;top:0;left:-9999px';
        document.body.append(field);
        field.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch {}
        field.remove();
        copyPhone.focus({preventScroll:true});
        label.textContent = copied ? 'Copied!' : 'Copy failed';
        if (!copied) window.prompt('Copy phone number', number);
    }
    phoneFeedback = setTimeout(() => { label.textContent = 'Copy'; }, 2000);
});
