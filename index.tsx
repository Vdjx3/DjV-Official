import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot, addDoc, Firestore, Auth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Type Declarations for Global Variables ---
declare const __app_id: string | undefined;
declare const __firebase_config: string | undefined;
declare const __initial_auth_token: string | undefined;
declare const AOS: any;

// --- Firebase Initialization ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

const getFirebaseConfig = () => {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
        try {
            const config = JSON.parse(__firebase_config);
            if (config.projectId && config.apiKey) {
                return config;
            }
        } catch (e) {
            console.error("Error parsing injected Firebase config:", e);
        }
    }
    return { projectId: "your-project-id" }; // Return a placeholder to indicate invalid config
};

const firebaseConfig = getFirebaseConfig();
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let db: Firestore;
let auth: Auth;
let userId: string;

// --- Placeholder Data for Static Mode ---
const placeholderGigs = [
    { venue: 'Club Inferno', location: 'Verona, IT', date: '31 OCT' },
    { venue: 'The Void', location: 'Bucharest, RO', date: '15 NOV' },
    { venue: 'Techno Temple', location: 'Milan, IT', date: '28 DEC' },
];
const placeholderMixes = [
    { title: 'Dark Matter Sessions #1', url: '#' },
    { title: 'Live at The Void', url: '#' },
    { title: 'Midnight Techno Mix', url: '#' },
];
const placeholderSkills = [
    { text: 'Dark & Industrial Techno' },
    { text: 'Vinyl & Digital Mixing' },
    { text: 'Crowd Energy Reading' },
    { text: 'Live Remixing & Effects' },
];


const initializeFirebaseOnline = async () => {
    try {
        const app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        auth = getAuth(app);

        onAuthStateChanged(auth, (user) => {
            if (user) {
                userId = user.uid;
                console.log("User is signed in:", userId);
                showLoggedInState();
            } else {
                console.log("User is signed out.");
                showLoggedOutState();
            }
        });

        if (initialAuthToken) {
            await signInWithCustomToken(auth, initialAuthToken);
        } else {
            await signInAnonymously(auth);
        }

        console.log("Firebase initialized and authenticated.");
        listenForGigs();
        listenForMixes();
        listenForSkills();
    } catch (e) {
        console.error("Error initializing Firebase:", e);
        runInStaticMode(); // Fallback to static mode if online init fails
    }
};

// --- DOM Element Selection ---
const gigsContainer = document.getElementById('gigs-container') as HTMLDivElement;
const mixesContainer = document.getElementById('mixes-container') as HTMLDivElement;
const skillsContainer = document.getElementById('skills-container') as HTMLDivElement;
const mixesErrorMessage = document.getElementById('mix-error-message') as HTMLDivElement;

const runInStaticMode = () => {
    console.warn("Firebase is not configured. Running in static/demo mode.");

    // Populate with placeholder content
    gigsContainer.innerHTML = '';
    placeholderGigs.forEach((gig, index) => {
        const gigCard = createGigCard(gig);
        gigCard.setAttribute('data-aos-delay', `${index * 100}`);
        gigsContainer.appendChild(gigCard);
    });

    mixesContainer.innerHTML = '';
    placeholderMixes.forEach((mix, index) => {
        const mixCard = createMixCard(mix);
        mixCard.setAttribute('data-aos-delay', `${index * 100}`);
        mixesContainer.appendChild(mixCard);
    });

    skillsContainer.innerHTML = '';
    const skillList = document.createElement('ul');
    skillList.className = 'list-none space-y-4';
    placeholderSkills.forEach((skill, index) => {
        const skillLi = createSkillListItem(skill);
        skillLi.setAttribute('data-aos-delay', `${index * 100}`);
        skillList.appendChild(skillLi);
    });
    skillsContainer.appendChild(skillList);
    
    // Visually disable admin buttons and provide feedback
    const adminCards = document.querySelectorAll('#manage-skills, #manage-gigs, #manage-mixes');
    adminCards.forEach(card => {
        const btn = card.querySelector('button') as HTMLButtonElement;
        const message = card.querySelector('p');
        if (btn) {
            btn.disabled = true;
            btn.style.cursor = 'not-allowed';
            btn.style.opacity = '0.5';
        }
        if (message) {
            message.textContent = "Admin features disabled. Backend not configured.";
        }
    });

    showLoggedOutState();
};


// --- Dynamic Gig Section ---
const addGig = async (gigData: { venue: string; location: string; date: string; }) => {
    if (!db) throw new Error("Firestore is not initialized.");
    const gigsCollection = collection(db, 'artifacts/' + appId + '/public/data/gigs');
    await addDoc(gigsCollection, gigData);
    console.log("Gig added successfully!");
};

const createGigCard = (gig: any) => {
    const gigCard = document.createElement('div');
    gigCard.className = 'card p-6 flex flex-col space-y-3';
    gigCard.setAttribute('data-aos', 'fade-up');
    
    gigCard.innerHTML = `
        <div class="flex items-center space-x-4">
            <div class="flex-1">
                <p class="text-xl font-semibold accent-gradient-text">${gig.venue}</p>
                <p class="text-gray-400">${gig.location}</p>
            </div>
            <div class="flex-shrink-0 text-right">
                <span class="block text-2xl font-bold accent-gradient-text">${gig.date.split(' ')[0]}</span>
                <span class="block text-lg">${gig.date.split(' ')[1]}</span>
            </div>
        </div>
    `;
    return gigCard;
};

const listenForGigs = () => {
    if (!db) return;
    const gigsCollection = collection(db, 'artifacts/' + appId + '/public/data/gigs');
    onSnapshot(gigsCollection, (snapshot) => {
        gigsContainer.innerHTML = '';
        snapshot.docs.forEach((doc, index) => {
            const gig = doc.data();
            const gigCard = createGigCard(gig);
            gigCard.setAttribute('data-aos-delay', `${index * 100}`);
            gigsContainer.appendChild(gigCard);
        });
    }, (error) => {
        console.error("Error listening to gigs:", error);
    });
};

// --- Dynamic Mix Section ---
const addMix = async (mixData: { title: string; url: string; }) => {
    if (!db) throw new Error("Firestore is not initialized.");
    const mixesCollection = collection(db, 'artifacts/' + appId + '/public/data/mixes');
    await addDoc(mixesCollection, mixData);
    console.log("Mix added successfully!");
};

const createMixCard = (mix: any) => {
    const mixCard = document.createElement('div');
    mixCard.className = 'card p-6 flex flex-col items-center justify-center text-center space-y-4';
    mixCard.setAttribute('data-aos', 'fade-up');
    
    mixCard.innerHTML = `
        <h3 class="text-xl font-semibold accent-gradient-text">${mix.title}</h3>
        <a href="${mix.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary flex items-center space-x-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6">
                <path fill-rule="evenodd" d="M12.44 2.016a.75.75 0 01.378.118l7.5 4.5a.75.75 0 01.372.648V19.5a.75.75 0 01-.372.648l-7.5 4.5a.75.75 0 01-.756 0l-7.5-4.5A.75.75 0 014.5 19.5V7.282a.75.75 0 01.372-.648l7.5-4.5a.75.75 0 01.218-.118zM6.542 7.749L11.25 10.5v8.718l-4.708-2.825V7.749zm6.205 0v10.58l4.708-2.825V7.749l-4.708-.001z" clip-rule="evenodd" />
            </svg>
            <span>Listen Now</span>
        </a>
    `;
    return mixCard;
};

const listenForMixes = () => {
    if (!db) return;
    const mixesCollection = collection(db, 'artifacts/' + appId + '/public/data/mixes');
    onSnapshot(mixesCollection, (snapshot) => {
        mixesContainer.innerHTML = '';
        snapshot.docs.forEach((doc, index) => {
            const mix = doc.data();
            const mixCard = createMixCard(mix);
            mixCard.setAttribute('data-aos-delay', `${index * 100}`);
            mixesContainer.appendChild(mixCard);
        });
    }, (error) => {
        console.error("Error listening to mixes:", error);
    });
};

// --- Dynamic Skills Section ---
const addSkill = async (skillData: { text: string; }) => {
    if (!db) throw new Error("Firestore is not initialized.");
    const skillsCollection = collection(db, 'artifacts/' + appId + '/public/data/skills');
    await addDoc(skillsCollection, skillData);
    console.log("Skill added successfully!");
};

const createSkillListItem = (skill: any) => {
    const skillLi = document.createElement('li');
    skillLi.className = 'flex items-center space-x-2';
    skillLi.setAttribute('data-aos', 'fade-right');
    
    skillLi.innerHTML = `
        <span class="accent-gradient-text mr-3 text-2xl">&#10003;</span>
        <span class="text-lg text-gray-300">${skill.text}</span>
    `;
    return skillLi;
};

const listenForSkills = () => {
    if (!db) return;
    const skillsCollection = collection(db, 'artifacts/' + appId + '/public/data/skills');
    onSnapshot(skillsCollection, (snapshot) => {
        const skillList = document.createElement('ul');
        skillList.className = 'list-none space-y-4';
        skillsContainer.innerHTML = '';
        snapshot.docs.forEach((doc, index) => {
            const skill = doc.data();
            const skillLi = createSkillListItem(skill);
            skillLi.setAttribute('data-aos-delay', `${index * 100}`);
            skillList.appendChild(skillLi);
        });
        skillsContainer.appendChild(skillList);
    }, (error) => {
        console.error("Error listening to skills:", error);
    });
};

// --- Photo Gallery ---
const galleryGrid = document.getElementById('gallery-grid') as HTMLDivElement;
const lightbox = document.getElementById('gallery-lightbox') as HTMLDivElement;
const lightboxImage = document.getElementById('lightbox-image') as HTMLImageElement;
const lightboxClose = document.getElementById('lightbox-close') as HTMLButtonElement;
const lightboxNext = document.getElementById('lightbox-next') as HTMLButtonElement;
const lightboxPrev = document.getElementById('lightbox-prev') as HTMLButtonElement;

const galleryImages = [
    { small: 'https://images.unsplash.com/photo-1582732325398-51a1e27a1a44?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1582732325398-51a1e27a1a44?q=80&w=800', alt: 'DJ performing with vibrant lights' },
    { small: 'https://images.unsplash.com/photo-1516223725357-628a1b584a83?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1516223725357-628a1b584a83?q=80&w=800', alt: 'Close-up of DJ decks' },
    { small: 'https://images.unsplash.com/photo-1542037104-924250092ab3?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1542037104-924250092ab3?q=80&w=800', alt: 'Energetic crowd at a music festival' },
    { small: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?q=80&w=800', alt: 'Silhouette of a crowd with hands up' },
    { small: 'https://images.unsplash.com/photo-1557822432-f669a0a037b5?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1557822432-f669a0a037b5?q=80&w=800', alt: 'Smoke and laser lights at a concert' },
    { small: 'https://images.unsplash.com/photo-1581452277063-547e735497a7?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1581452277063-547e735497a7?q=80&w=800', alt: 'DJ wearing headphones in a dark room' },
    { small: 'https://images.unsplash.com/photo-1563821430907-74404948dd67?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1563821430907-74404948dd67?q=80&w=800', alt: 'Abstract pattern of sound waves' },
    { small: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=400&h=400&fit=crop', large: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800', alt: 'People dancing at a live music event' },
];

let currentImageIndex = 0;

function populateGallery() {
    if (!galleryGrid) return;
    galleryGrid.innerHTML = ''; // Clear existing content
    galleryImages.forEach((image, index) => {
        const img = document.createElement('img');
        img.src = image.small; // Fallback for older browsers
        img.srcset = `${image.small} 400w, ${image.large} 800w`;
        img.sizes = `(max-width: 639px) 50vw, (max-width: 1023px) 33.3vw, 25vw`;
        img.alt = image.alt;
        img.loading = 'lazy'; // Defer loading of off-screen images
        img.dataset.index = index.toString();
        galleryGrid.appendChild(img);
    });
}

function openLightbox(index: number) {
    currentImageIndex = index;
    lightboxImage.src = galleryImages[currentImageIndex].large;
    lightboxImage.alt = galleryImages[currentImageIndex].alt;
    lightbox.classList.add('visible');
    document.body.style.overflow = 'hidden'; // Prevent scrolling
}

function closeLightbox() {
    lightbox.classList.remove('visible');
    document.body.style.overflow = ''; // Restore scrolling
}

function showNextImage() {
    currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
    lightboxImage.src = galleryImages[currentImageIndex].large;
    lightboxImage.alt = galleryImages[currentImageIndex].alt;
}

function showPrevImage() {
    currentImageIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
    lightboxImage.src = galleryImages[currentImageIndex].large;
    lightboxImage.alt = galleryImages[currentImageIndex].alt;
}

function setupGalleryListeners() {
    if (!galleryGrid || !lightbox || !lightboxClose || !lightboxNext || !lightboxPrev) return;

    galleryGrid.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'IMG' && target.dataset.index) {
            openLightbox(parseInt(target.dataset.index, 10));
        }
    });

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) {
            closeLightbox();
        }
    });
    lightboxNext.addEventListener('click', showNextImage);
    lightboxPrev.addEventListener('click', showPrevImage);

    document.addEventListener('keydown', (e) => {
        if (lightbox.classList.contains('visible')) {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') showNextImage();
            if (e.key === 'ArrowLeft') showPrevImage();
        }
    });
}


// --- Modals Setup ---
function setupModal(modalId: string, openBtnId: string, cancelBtnId: string, formId: string, submitCallback: (data: any) => Promise<void>) {
    const modal = document.getElementById(modalId) as HTMLDivElement;
    const openBtn = document.getElementById(openBtnId) as HTMLButtonElement;
    const cancelBtn = document.getElementById(cancelBtnId) as HTMLButtonElement;
    const form = document.getElementById(formId) as HTMLFormElement;

    if (!modal || !openBtn || !cancelBtn || !form) return;

    const closeModal = () => {
        modal.classList.remove('visible');
        form.reset();
    };

    openBtn.addEventListener('click', () => modal.classList.add('visible'));
    cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => e.target === modal && closeModal());
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data: { [key: string]: any } = {};
        formData.forEach((value, key) => { data[key] = value.toString().trim() });
        
        try {
            if (firebaseConfig.projectId === "your-project-id") {
                throw new Error("Backend not configured.");
            }
            await submitCallback(data);
            closeModal();
        } catch(error) {
            console.error(`Error submitting ${formId}:`, error);
            if (modalId === 'add-mix-modal' && mixesErrorMessage) {
                mixesErrorMessage.classList.remove('hidden');
            }
        }
    });
}

function setupAllModals() {
    setupModal('add-gig-modal', 'add-gig-btn', 'cancel-gig-btn', 'add-gig-form', async (data) => addGig({ venue: data.venue, location: data.location, date: data.date.toUpperCase() }));
    setupModal('add-mix-modal', 'add-mix-btn', 'cancel-mix-btn', 'add-mix-form', async (data) => addMix({ title: data['mix-title'], url: data['mix-url'] }));
    setupModal('add-skill-modal', 'add-skill-btn', 'cancel-skill-btn', 'add-skill-form', async (data) => addSkill({ text: data['skill-text'] }));

    // Special handling for booking modal (no Firebase submission)
    const bookingModal = document.getElementById('booking-modal') as HTMLDivElement;
    const bookNowBtn = document.getElementById('book-now-btn') as HTMLButtonElement;
    const cancelBookingBtn = document.getElementById('cancel-booking-btn') as HTMLButtonElement;
    const bookingForm = document.getElementById('booking-form') as HTMLFormElement;
    const bookingFormContainer = document.getElementById('booking-form-container') as HTMLDivElement;
    const bookingSuccessMessage = document.getElementById('booking-success-message') as HTMLDivElement;

    bookNowBtn.addEventListener('click', () => bookingModal.classList.add('visible'));

    const closeBookingModal = () => {
        bookingModal.classList.remove('visible');
        setTimeout(() => {
            bookingForm.reset();
            bookingFormContainer.classList.remove('hidden');
            bookingSuccessMessage.classList.add('hidden');
        }, 300);
    };

    cancelBookingBtn.addEventListener('click', closeBookingModal);
    bookingModal.addEventListener('click', (e) => e.target === bookingModal && closeBookingModal());

    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        bookingFormContainer.classList.add('hidden');
        bookingSuccessMessage.classList.remove('hidden');
        setTimeout(closeBookingModal, 4000);
    });
}

// --- UI Routing and Admin Panel ---
const mainContent = document.getElementById('main-content') as HTMLDivElement;
const adminPanel = document.getElementById('admin-panel') as HTMLDivElement;
const djvLogo = document.getElementById('djv-logo') as HTMLAnchorElement;
const backToSiteBtn = document.getElementById('back-to-site-btn') as HTMLButtonElement;
const loginFormContainer = document.getElementById('login-form-container') as HTMLDivElement;
const manageContentContainer = document.getElementById('manage-content-container') as HTMLDivElement;
const loginForm = document.getElementById('login-form') as HTMLFormElement;
const adminEmailInput = document.getElementById('admin-email') as HTMLInputElement;
const adminPasswordInput = document.getElementById('admin-password') as HTMLInputElement;
const passwordError = document.getElementById('password-error') as HTMLParagraphElement;
const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement;

const showAdminPanel = () => {
    mainContent.classList.add('is-hidden');
    adminPanel.classList.remove('is-hidden');
    window.scrollTo(0, 0);
};

const showMainContent = () => {
    mainContent.classList.remove('is-hidden');
    adminPanel.classList.add('is-hidden');
    window.scrollTo(0, 0);
};

const showLoggedInState = () => {
    loginFormContainer.classList.remove('is-visible');
    manageContentContainer.classList.add('is-visible');
    passwordError.classList.add('hidden');
};

const showLoggedOutState = () => {
    loginFormContainer.classList.add('is-visible');
    manageContentContainer.classList.remove('is-visible');
    adminEmailInput.value = '';
    adminPasswordInput.value = '';
};

function setupAdminPanelListeners() {
    djvLogo.addEventListener('click', (e) => {
        e.preventDefault();
        showAdminPanel();
    });

    backToSiteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showMainContent();
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (firebaseConfig.projectId === "your-project-id") {
             passwordError.textContent = "Admin login disabled. Backend is not configured.";
             passwordError.classList.remove('hidden');
             return;
        }
        try {
            await signInWithEmailAndPassword(auth, adminEmailInput.value, adminPasswordInput.value);
        } catch (error: any) {
            console.error("Login failed:", error.code);
            switch (error.code) {
                case 'auth/invalid-credential':
                case 'auth/user-not-found':
                case 'auth/wrong-password':
                    passwordError.textContent = "Invalid email or password.";
                    break;
                case 'auth/network-request-failed':
                    passwordError.textContent = "Network error, please try again later.";
                    break;
                default:
                    passwordError.textContent = "An unexpected error occurred. Please try again.";
                    break;
            }
            passwordError.classList.remove('hidden');
        }
    });

    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            await signInAnonymously(auth); // Revert to anonymous user
        } catch (error) {
            console.error("Logout failed:", error);
        }
    });
}

// --- Canvas Background Animation ---
const canvas = document.getElementById('canvas-bg') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
let W: number, H: number;
const particles: Particle[] = [];
const particleCount = 25;

const resizeCanvas = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
window.addEventListener('resize', resizeCanvas);

class Particle {
    x: number; y: number;
    vx: number; vy: number;
    size: number;

    constructor() {
        this.x = Math.random() * W; this.y = Math.random() * H;
        this.vx = (Math.random() - 0.5) * 0.5; this.vy = (Math.random() - 0.5) * 0.5;
        this.size = Math.random() * 2 + 1;
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        if (this.x > W + 5 || this.x < -5) this.vx *= -1;
        if (this.y > H + 5 || this.y < -5) this.vy *= -1;
    }
    draw() {
        ctx.fillStyle = `rgba(57, 255, 20, 0.5)`;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
    }
}

const animate = () => {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
        p.update(); p.draw();
        particles.forEach(p2 => {
            const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < 120) {
                ctx.beginPath();
                ctx.strokeStyle = `rgba(57, 255, 20, ${1 - dist / 120})`;
                ctx.moveTo(p.x, p.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
            }
        });
    });
    requestAnimationFrame(animate);
};

const initializeAppLogic = () => {
    if (firebaseConfig.projectId === "your-project-id") {
        runInStaticMode();
    } else {
        initializeFirebaseOnline();
    }
};

// --- Page Load ---
window.onload = () => {
    AOS.init({
        duration: 800,
        once: true,
    });
    resizeCanvas();
    for (let i = 0; i < particleCount; i++) particles.push(new Particle());
    animate();
    initializeAppLogic();
    setupAllModals();
    setupAdminPanelListeners();
    populateGallery();
    setupGalleryListeners();
    (document.getElementById('year') as HTMLSpanElement).textContent = new Date().getFullYear().toString();
};
