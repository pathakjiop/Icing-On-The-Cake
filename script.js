document.addEventListener("DOMContentLoaded", () => {

    // =========================================================
    // --- Elements ---
    // =========================================================
    const loadingScreen = document.getElementById('loading');
    const progressText = document.getElementById('progress-text');
    const canvas = document.getElementById('hero-canvas');
    const context = canvas.getContext('2d');
    const container = document.querySelector('.fixed-background');
    const scrollContainer = document.querySelector('.scroll-container');
    const scrollHint = document.getElementById('scroll-hint');
    const backToTopBtn = document.getElementById('back-to-top');

    const frameCount = 26;
    const images = [];
    let imagesLoaded = 0;
    let imageErrors = 0;

    const getFramePath = index => `assets/ezgif-frame-${index.toString().padStart(3, '0')}.jpg`;

    // =========================================================
    // --- 1. Preload Images (with error handling) ---
    // =========================================================
    for (let i = 1; i <= frameCount; i++) {
        const img = new Image();
        img.src = getFramePath(i);

        img.onload = () => {
            imagesLoaded++;
            updateLoaderProgress();
        };

        img.onerror = () => {
            // Count errors so we don't hang; treat as "loaded"
            imageErrors++;
            imagesLoaded++;
            updateLoaderProgress();
        };

        images.push(img);
    }

    function updateLoaderProgress() {
        const percentage = Math.floor((imagesLoaded / frameCount) * 100);
        progressText.innerText = `${percentage}%`;

        if (imagesLoaded === frameCount) {
            setTimeout(() => {
                loadingScreen.style.opacity = '0';
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                    window.scrollTo(0, 0);
                    initScrollAnimation();
                }, 600);
            }, 350);
        }
    }

    // =========================================================
    // --- 2. Canvas & Scroll Setup ---
    // =========================================================
    function initScrollAnimation() {
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        bindScrollEvents();
        requestAnimationFrame(() => updateCanvas(0));
        setupRevealObserver();
    }

    function resizeCanvas() {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        if (images.length === frameCount) {
            updateCanvas(calculateScrollFrame());
        }
    }

    // FIX: Correct scroll fraction calculation using scrollContainer's top offset
    function calculateScrollFrame() {
        const scrollTop = window.scrollY;
        const scrollStart = scrollContainer.offsetTop;
        const scrollHeight = scrollContainer.scrollHeight;

        // Only progress through frames while inside the scroll container
        const progress = scrollTop - scrollStart;
        const maxScroll = scrollHeight - window.innerHeight;

        let scrollFraction = maxScroll > 0 ? progress / maxScroll : 0;
        scrollFraction = Math.max(0, Math.min(1, scrollFraction));

        return Math.floor(scrollFraction * (frameCount - 1));
    }

    function getScrollFraction() {
        const scrollTop = window.scrollY;
        const scrollStart = scrollContainer.offsetTop;
        const scrollHeight = scrollContainer.scrollHeight;
        const maxScroll = scrollHeight - window.innerHeight;
        let fraction = maxScroll > 0 ? (scrollTop - scrollStart) / maxScroll : 0;
        return Math.max(0, Math.min(1, fraction));
    }

    // Draw with object-fit: cover (fills entire canvas, no letterboxing)
    function updateCanvas(index) {
        const img = images[index];
        if (!img || !img.complete || img.naturalWidth === 0) return;

        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = img.naturalWidth / img.naturalHeight;

        let drawWidth, drawHeight, offsetX, offsetY;

        // object-fit: cover — always fills canvas
        if (canvasRatio > imgRatio) {
            drawWidth = canvas.width;
            drawHeight = drawWidth / imgRatio;
            offsetX = 0;
            offsetY = (canvas.height - drawHeight) / 2;
        } else {
            drawHeight = canvas.height;
            drawWidth = drawHeight * imgRatio;
            offsetX = (canvas.width - drawWidth) / 2;
            offsetY = 0;
        }

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = "#fdfbf7";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    }

    // =========================================================
    // --- 3. Text Overlays ---
    // =========================================================
    const scenes = [
        document.getElementById('scene-1'),
        document.getElementById('scene-2'),
        document.getElementById('scene-3')
    ];

    function updateTextOverlays(scrollFraction) {
        scenes.forEach(scene => { scene.style.opacity = '0'; });

        // Scene 1: 5%–28%
        if (scrollFraction >= 0.05 && scrollFraction <= 0.28) {
            const mapped = (scrollFraction - 0.05) / 0.23;
            scenes[0].style.opacity = Math.sin(mapped * Math.PI).toFixed(3);
        }
        // Scene 2: 35%–62%
        if (scrollFraction >= 0.35 && scrollFraction <= 0.62) {
            const mapped = (scrollFraction - 0.35) / 0.27;
            scenes[1].style.opacity = Math.sin(mapped * Math.PI).toFixed(3);
        }
        // Scene 3: 70%–97%
        if (scrollFraction >= 0.70 && scrollFraction <= 0.97) {
            const mapped = (scrollFraction - 0.70) / 0.27;
            scenes[2].style.opacity = Math.sin(mapped * Math.PI).toFixed(3);
        }
    }

    // =========================================================
    // --- 4. Scroll Events ---
    // =========================================================
    function bindScrollEvents() {
        const navbar = document.querySelector('.navbar');
        let ticking = false;

        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    const scrollTop = window.scrollY;
                    const scrollFraction = getScrollFraction();

                    // Canvas
                    updateCanvas(calculateScrollFrame());

                    // Overlays
                    updateTextOverlays(scrollFraction);

                    // Scroll hint hides after a little scroll
                    if (scrollTop > 80) {
                        scrollHint.classList.add('hidden');
                    } else {
                        scrollHint.classList.remove('hidden');
                    }

                    // Navbar
                    if (scrollTop > 50) {
                        navbar.classList.add('scrolled');
                    } else {
                        navbar.classList.remove('scrolled');
                    }

                    // Back to Top
                    if (scrollTop > 600) {
                        backToTopBtn.classList.add('visible');
                    } else {
                        backToTopBtn.classList.remove('visible');
                    }

                    ticking = false;
                });
                ticking = true;
            }
        });

        // Initial render
        updateTextOverlays(0);
    }

    // =========================================================
    // --- 5. Scroll Reveal (IntersectionObserver) ---
    // =========================================================
    function setupRevealObserver() {
        const revealEls = document.querySelectorAll('.reveal');

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, i) => {
                if (entry.isIntersecting) {
                    // Stagger cards within same parent
                    const siblings = entry.target.parentElement.querySelectorAll('.reveal');
                    siblings.forEach((el, idx) => {
                        if (el === entry.target) {
                            setTimeout(() => el.classList.add('visible'), idx * 80);
                        }
                    });
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        revealEls.forEach(el => observer.observe(el));
    }

    // =========================================================
    // --- 6. Mobile Navigation ---
    // =========================================================
    const menuToggle = document.getElementById('menu-toggle');
    const mobileOverlay = document.getElementById('mobile-nav-overlay');

    menuToggle.addEventListener('click', () => {
        const isOpen = mobileOverlay.classList.toggle('open');
        menuToggle.classList.toggle('open', isOpen);
        menuToggle.setAttribute('aria-expanded', isOpen);
        // Prevent body scroll when menu is open
        document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // =========================================================
    // --- 7. Back to Top ---
    // =========================================================
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

});

// Close mobile nav (called from inline onclick)
function closeMobileNav() {
    const overlay = document.getElementById('mobile-nav-overlay');
    const toggle = document.getElementById('menu-toggle');
    overlay.classList.remove('open');
    toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
}