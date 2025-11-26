// Konfigurasi JSONBin
const JSONBIN_API_KEY = '$2a$10$sm4l0dfhKWXT2K/nCE6Wqu562o4hgs.KviyJZ1KULB0k7oTPYcK0m'; // Ganti dengan API key JSONBin Anda
const JSONBIN_BIN_ID = '6926e38043b1c97be9c64876'; // Ganti dengan ID bin Anda
const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`;

// Data awal jika bin kosong
const initialData = {
    "songs": [],
    "settings": {
        "maintenance": false,
        "maintenance_message": "Website sedang dalam maintenance. Silakan coba lagi nanti."
    }
};

// Global variables
let currentSongIndex = 0;
let songs = [];
let audio = new Audio();
let isPlaying = false;
let likedSongs = {};

// DOM Elements
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');
const navLinks = document.querySelectorAll('.nav-link');
const maintenanceOverlay = document.getElementById('maintenanceOverlay');
const refreshButton = document.getElementById('refreshButton');
const trendingSongsContainer = document.getElementById('trendingSongs');
const songsContainer = document.getElementById('songsContainer');
const nowPlayingContainer = document.getElementById('nowPlayingContainer');
const nowPlayingImage = document.getElementById('nowPlayingImage');
const nowPlayingTitle = document.getElementById('nowPlayingTitle');
const nowPlayingArtist = document.getElementById('nowPlayingArtist');
const playPauseBtn = document.getElementById('playPauseBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const progressBar = document.getElementById('progressBar');
const progress = document.getElementById('progress');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const closePlayer = document.getElementById('closePlayer');

// Admin elements
const showAddSongForm = document.getElementById('showAddSongForm');
const showManageSongs = document.getElementById('showManageSongs');
const showSettings = document.getElementById('showSettings');
const addSongSection = document.getElementById('addSongSection');
const manageSongsSection = document.getElementById('manageSongsSection');
const settingsSection = document.getElementById('settingsSection');
const addSongForm = document.getElementById('addSongForm');
const adminSongsList = document.getElementById('adminSongsList');
const maintenanceToggle = document.getElementById('maintenanceToggle');
const maintenanceMessage = document.getElementById('maintenanceMessage');
const saveSettings = document.getElementById('saveSettings');
const totalSongsEl = document.getElementById('totalSongs');
const popularSongEl = document.getElementById('popularSong');
const totalLikesEl = document.getElementById('totalLikes');

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
    // Check maintenance mode
    await checkMaintenanceMode();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load songs data
    await loadSongsData();
    
    // Render content based on current page
    renderPageContent();
});

// Check maintenance mode
async function checkMaintenanceMode() {
    try {
        const response = await fetch(JSONBIN_URL, {
            headers: {
                'X-Master-Key': JSONBIN_API_KEY
            }
        });
        
        if (!response.ok) throw new Error('Gagal memuat data');
        
        const data = await response.json();
        const maintenanceMode = data.record.settings.maintenance;
        
        if (maintenanceMode && !window.location.pathname.endsWith('admin.html')) {
            maintenanceOverlay.style.display = 'flex';
            document.getElementById('maintenanceText').textContent = data.record.settings.maintenance_message;
        }
    } catch (error) {
        console.error('Error:', error);
        // Jika gagal memuat, asumsikan tidak maintenance
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navbar hamburger menu
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }
    
    // Nav links
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
    
    // Refresh button
    if (refreshButton) {
        refreshButton.addEventListener('click', () => {
            location.reload();
        });
    }
    
    // Player controls
    if (playPauseBtn) {
        playPauseBtn.addEventListener('click', togglePlay);
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', prevSong);
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', nextSong);
    }
    
    if (progressBar) {
        progressBar.addEventListener('click', setProgress);
    }
    
    if (closePlayer) {
        closePlayer.addEventListener('click', closeNowPlaying);
    }
    
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', nextSong);
    audio.addEventListener('loadedmetadata', updateSongInfo);
    
    // Admin controls
    if (showAddSongForm) {
        showAddSongForm.addEventListener('click', () => {
            addSongSection.style.display = 'block';
            manageSongsSection.style.display = 'none';
            settingsSection.style.display = 'none';
        });
    }
    
    if (showManageSongs) {
        showManageSongs.addEventListener('click', () => {
            addSongSection.style.display = 'none';
            manageSongsSection.style.display = 'block';
            settingsSection.style.display = 'none';
            renderAdminSongsList();
        });
    }
    
    if (showSettings) {
        showSettings.addEventListener('click', () => {
            addSongSection.style.display = 'none';
            manageSongsSection.style.display = 'none';
            settingsSection.style.display = 'block';
            loadSettings();
        });
    }
    
    if (addSongForm) {
        addSongForm.addEventListener('submit', addNewSong);
    }
    
    if (saveSettings) {
        saveSettings.addEventListener('click', saveWebsiteSettings);
    }
}

// Load songs data from JSONBin
async function loadSongsData() {
    try {
        const response = await fetch(JSONBIN_URL, {
            headers: {
                'X-Master-Key': JSONBIN_API_KEY
            }
        });
        
        if (!response.ok) throw new Error('Gagal memuat data lagu');
        
        const data = await response.json();
        
        if (data.record && data.record.songs) {
            songs = data.record.songs;
            
            // Initialize likes for each song if not exists
            songs.forEach(song => {
                if (!song.likes) song.likes = 0;
            });
            
            // Sort songs by likes (for trending)
            songs.sort((a, b) => b.likes - a.likes);
            
            // Update admin stats
            if (totalSongsEl) totalSongsEl.textContent = songs.length;
            if (popularSongEl) popularSongEl.textContent = songs.length > 0 ? songs[0].title : '-';
            if (totalLikesEl) {
                const totalLikes = songs.reduce((sum, song) => sum + song.likes, 0);
                totalLikesEl.textContent = totalLikes;
            }
        } else {
            // Initialize with empty data if bin is empty
            await updateBinData(initialData);
            songs = [];
        }
    } catch (error) {
        console.error('Error:', error);
        Swal.fire({
            title: 'Error!',
            text: 'Gagal memuat data lagu',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    }
}

// Update JSONBin data
async function updateBinData(newData) {
    try {
        const response = await fetch(JSONBIN_URL, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': JSONBIN_API_KEY
            },
            body: JSON.stringify(newData)
        });
        
        if (!response.ok) throw new Error('Gagal memperbarui data');
        
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        Swal.fire({
            title: 'Error!',
            text: 'Gagal memperbarui data',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    }
}

// Render content based on current page
function renderPageContent() {
    const path = window.location.pathname;
    
    if (path.endsWith('index.html') || path.endsWith('/')) {
        renderTrendingSongs();
    } else if (path.endsWith('home.html')) {
        renderAllSongs();
    } else if (path.endsWith('admin.html')) {
        renderAdminSongsList();
    }
}


// Render trending songs on homepage
function renderTrendingSongs() {
    if (!trendingSongsContainer) return;
    
    trendingSongsContainer.innerHTML = '';
    
    // Show top 6 trending songs
    const trendingSongs = songs.slice(0, 1);
    
    trendingSongs.forEach((song, index) => {
        const songElement = document.createElement('div');
        songElement.className = 'trending-song';
        songElement.innerHTML = `
            <img src="${song.thumbnail}" alt="${song.title}" class="song-thumbnail">
            <div class="song-info">
                <h3 class="song-title">${song.title}</h3>
                <p class="song-artist">${song.artist}</p>
                <p class="song-duration">${song.duration}</p>
                <button class="play-btn" data-index="${index}">
                    <i class="fas fa-play"></i> Putar Sekarang
                </button>
            </div>
            <div class="like-btn ${likedSongs[song.title] ? 'liked' : ''}" data-title="${song.title}">
                <i class="fas fa-heart"></i>
            </div>
        `;
        
        trendingSongsContainer.appendChild(songElement);
    });
    
    // Add event listeners to play buttons
    document.querySelectorAll('.play-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.getAttribute('data-index'));
            playSong(index);
            // Redirect to home page
            window.location.href = 'home.html';
        });
    });
    
    // Add event listeners to like buttons
    document.querySelectorAll('.like-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const title = e.currentTarget.getAttribute('data-title');
            await toggleLike(title);
            e.currentTarget.classList.toggle('liked');
        });
    });
}

// Render all songs on home page
function renderAllSongs() {
    if (!songsContainer) return;
    
    songsContainer.innerHTML = '';
    
    songs.forEach((song, index) => {
        const songElement = document.createElement('div');
        songElement.className = 'song-card';
        songElement.innerHTML = `
            <img src="${song.thumbnail}" alt="${song.title}" class="song-card-img">
            <div class="song-card-info">
                <h3 class="song-card-title">${song.title}</h3>
                <p class="song-card-artist">${song.artist}</p>
                <p class="song-card-duration">${song.duration}</p>
            </div>
            <div class="song-card-play" data-index="${index}">
                <i class="fas fa-play"></i>
            </div>
            <div class="like-btn ${likedSongs[song.title] ? 'liked' : ''}" data-title="${song.title}">
                <i class="fas fa-heart"></i>
            </div>
        `;
        
        songsContainer.appendChild(songElement);
    });
    
    // Add event listeners to play buttons
    document.querySelectorAll('.song-card-play').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.getAttribute('data-index'));
            playSong(index);
        });
    });
    
    // Add event listeners to like buttons
    document.querySelectorAll('.like-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const title = e.currentTarget.getAttribute('data-title');
            await toggleLike(title);
            e.currentTarget.classList.toggle('liked');
        });
    });
}

// Render songs list in admin dashboard
function renderAdminSongsList() {
    if (!adminSongsList) return;
    
    adminSongsList.innerHTML = '';
    
    songs.forEach((song, index) => {
        const songElement = document.createElement('div');
        songElement.className = 'song-item';
        songElement.innerHTML = `
            <div class="song-item-info">
                <h3 class="song-item-title">${song.title}</h3>
                <p class="song-item-artist">${song.artist}</p>
            </div>
            <div class="song-item-actions">
                <button class="edit-btn" data-index="${index}">Edit</button>
                <button class="delete-btn" data-index="${index}">Hapus</button>
            </div>
        `;
        
        adminSongsList.appendChild(songElement);
    });
    
    // Add event listeners to edit buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.getAttribute('data-index'));
            editSong(index);
        });
    });
    
    // Add event listeners to delete buttons
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.getAttribute('data-index'));
            deleteSong(index);
        });
    });
}

// Play a song
function playSong(index) {
    if (index < 0 || index >= songs.length) return;
    
    currentSongIndex = index;
    const song = songs[index];
    
    audio.src = song.url;
    audio.play();
    isPlaying = true;
    
    // Update now playing UI
    nowPlayingImage.src = song.thumbnail;
    nowPlayingTitle.textContent = song.title;
    nowPlayingArtist.textContent = song.artist;
    playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    
    // Show now playing container
    nowPlayingContainer.classList.add('show');
    
    // Scroll to top if on mobile
    if (window.innerWidth < 768) {
        window.scrollTo(0, 0);
    }
}

// Toggle play/pause
function togglePlay() {
    if (songs.length === 0) return;
    
    if (isPlaying) {
        audio.pause();
        playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
    } else {
        audio.play();
        playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
    }
    
    isPlaying = !isPlaying;
}

// Play previous song
function prevSong() {
    currentSongIndex--;
    if (currentSongIndex < 0) {
        currentSongIndex = songs.length - 1;
    }
    playSong(currentSongIndex);
}

// Play next song
function nextSong() {
    currentSongIndex++;
    if (currentSongIndex >= songs.length) {
        currentSongIndex = 0;
    }
    playSong(currentSongIndex);
}

// Update progress bar
function updateProgress() {
    const { duration, currentTime } = audio;
    const progressPercent = (currentTime / duration) * 100;
    progress.style.width = `${progressPercent}%`;
    
    // Format time
    const durationMinutes = Math.floor(duration / 60);
    let durationSeconds = Math.floor(duration % 60);
    if (durationSeconds < 10) durationSeconds = `0${durationSeconds}`;
    
    // Avoid NaN display
    if (durationSeconds) {
        durationEl.textContent = `${durationMinutes}:${durationSeconds}`;
    }
    
    const currentMinutes = Math.floor(currentTime / 60);
    let currentSeconds = Math.floor(currentTime % 60);
    if (currentSeconds < 10) currentSeconds = `0${currentSeconds}`;
    
    currentTimeEl.textContent = `${currentMinutes}:${currentSeconds}`;
}

// Set progress bar when clicked
function setProgress(e) {
    const width = this.clientWidth;
    const clickX = e.offsetX;
    const duration = audio.duration;
    audio.currentTime = (clickX / width) * duration;
}

// Update song info when metadata is loaded
function updateSongInfo() {
    const song = songs[currentSongIndex];
    nowPlayingTitle.textContent = song.title;
    nowPlayingArtist.textContent = song.artist;
}

// Close now playing
function closeNowPlaying() {
    nowPlayingContainer.classList.remove('show');
    audio.pause();
    isPlaying = false;
    playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
}

// Toggle like for a song
async function toggleLike(title) {
    const songIndex = songs.findIndex(song => song.title === title);
    
    if (songIndex !== -1) {
        if (likedSongs[title]) {
            songs[songIndex].likes--;
            delete likedSongs[title];
        } else {
            songs[songIndex].likes++;
            likedSongs[title] = true;
        }
        
        // Update in JSONBin
        try {
            const response = await fetch(JSONBIN_URL, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Master-Key': JSONBIN_API_KEY
                },
                body: JSON.stringify({ songs, settings: initialData.settings })
            });
            
            if (!response.ok) throw new Error('Gagal memperbarui like');
            
            // Update stats
            if (totalLikesEl) {
                const totalLikes = songs.reduce((sum, song) => sum + song.likes, 0);
                totalLikesEl.textContent = totalLikes;
            }
            
            if (popularSongEl) {
                const sortedSongs = [...songs].sort((a, b) => b.likes - a.likes);
                popularSongEl.textContent = sortedSongs.length > 0 ? sortedSongs[0].title : '-';
            }
        } catch (error) {
            console.error('Error:', error);
        }
    }
}

// Add new song (admin)
async function addNewSong(e) {
    e.preventDefault();
    
    const title = document.getElementById('songTitle').value;
    const artist = document.getElementById('songArtist').value;
    const duration = document.getElementById('songDuration').value;
    const thumbnail = document.getElementById('songThumbnail').value;
    const url = document.getElementById('songUrl').value;
    
    // Validate duration format
    if (!/^\d+:\d{2}$/.test(duration)) {
        Swal.fire({
            title: 'Error!',
            text: 'Format durasi tidak valid. Gunakan format mm:ss',
            icon: 'error',
            confirmButtonText: 'OK'
        });
        return;
    }
    
    const newSong = {
        title,
        artist,
        duration,
        thumbnail,
        url,
        likes: 0
    };
    
    songs.push(newSong);
    
    try {
        await updateBinData({ songs, settings: initialData.settings });
        
        Swal.fire({
            title: 'Sukses!',
            text: 'Lagu berhasil ditambahkan',
            icon: 'success',
            confirmButtonText: 'OK'
        });
        
        // Reset form
        addSongForm.reset();
        
        // Update stats
        if (totalSongsEl) totalSongsEl.textContent = songs.length;
        if (popularSongEl) {
            const sortedSongs = [...songs].sort((a, b) => b.likes - a.likes);
            popularSongEl.textContent = sortedSongs.length > 0 ? sortedSongs[0].title : '-';
        }
    } catch (error) {
        console.error('Error:', error);
        Swal.fire({
            title: 'Error!',
            text: 'Gagal menambahkan lagu',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    }
}

// Edit song (admin)
function editSong(index) {
    const song = songs[index];
    
    Swal.fire({
        title: 'Edit Lagu',
        html: `
            <input id="swal-title" class="swal2-input" placeholder="Judul Lagu" value="${song.title}">
            <input id="swal-artist" class="swal2-input" placeholder="Pencipta" value="${song.artist}">
            <input id="swal-duration" class="swal2-input" placeholder="Durasi (mm:ss)" value="${song.duration}">
            <input id="swal-thumbnail" class="swal2-input" placeholder="Link Thumbnail" value="${song.thumbnail}">
            <input id="swal-url" class="swal2-input" placeholder="Link MP3" value="${song.url}">
        `,
        focusConfirm: false,
        preConfirm: () => {
            return {
                title: document.getElementById('swal-title').value,
                artist: document.getElementById('swal-artist').value,
                duration: document.getElementById('swal-duration').value,
                thumbnail: document.getElementById('swal-thumbnail').value,
                url: document.getElementById('swal-url').value
            };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            const { title, artist, duration, thumbnail, url } = result.value;
            
            // Validate duration format
            if (!/^\d+:\d{2}$/.test(duration)) {
                Swal.fire({
                    title: 'Error!',
                    text: 'Format durasi tidak valid. Gunakan format mm:ss',
                    icon: 'error',
                    confirmButtonText: 'OK'
                });
                return;
            }
            
            songs[index] = { ...songs[index], title, artist, duration, thumbnail, url };
            
            try {
                await updateBinData({ songs, settings: initialData.settings });
                
                Swal.fire({
                    title: 'Sukses!',
                    text: 'Lagu berhasil diperbarui',
                    icon: 'success',
                    confirmButtonText: 'OK'
                });
                
                // Re-render lists
                renderAdminSongsList();
                renderAllSongs();
                renderTrendingSongs();
            } catch (error) {
                console.error('Error:', error);
                Swal.fire({
                    title: 'Error!',
                    text: 'Gagal memperbarui lagu',
                    icon: 'error',
                    confirmButtonText: 'OK'
                });
            }
        }
    });
}

// Delete song (admin)
async function deleteSong(index) {
    const result = await Swal.fire({
        title: 'Apakah Anda yakin?',
        text: "Anda tidak dapat mengembalikan lagu ini!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#1DB954',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal'
    });
    
    if (result.isConfirmed) {
        songs.splice(index, 1);
        
        try {
            await updateBinData({ songs, settings: initialData.settings });
            
            Swal.fire(
                'Terhapus!',
                'Lagu telah dihapus.',
                'success'
            );
            
            // Update stats
            if (totalSongsEl) totalSongsEl.textContent = songs.length;
            if (popularSongEl) {
                const sortedSongs = [...songs].sort((a, b) => b.likes - a.likes);
                popularSongEl.textContent = sortedSongs.length > 0 ? sortedSongs[0].title : '-';
            }
            if (totalLikesEl) {
                const totalLikes = songs.reduce((sum, song) => sum + song.likes, 0);
                totalLikesEl.textContent = totalLikes;
            }
            
            // Re-render lists
            renderAdminSongsList();
            renderAllSongs();
            renderTrendingSongs();
            
            // If current playing song was deleted
            if (currentSongIndex === index) {
                closeNowPlaying();
            } else if (currentSongIndex > index) {
                currentSongIndex--;
            }
        } catch (error) {
            console.error('Error:', error);
            Swal.fire({
                title: 'Error!',
                text: 'Gagal menghapus lagu',
                icon: 'error',
                confirmButtonText: 'OK'
            });
        }
    }
}

// Load settings (admin)
async function loadSettings() {
    try {
        const response = await fetch(JSONBIN_URL, {
            headers: {
                'X-Master-Key': JSONBIN_API_KEY
            }
        });
        
        if (!response.ok) throw new Error('Gagal memuat pengaturan');
        
        const data = await response.json();
        const settings = data.record.settings;
        
        maintenanceToggle.checked = settings.maintenance;
        maintenanceMessage.value = settings.maintenance_message;
    } catch (error) {
        console.error('Error:', error);
    }
}

// Save website settings (admin)
async function saveWebsiteSettings() {
    const maintenance = maintenanceToggle.checked;
    const maintenance_message = maintenanceMessage.value;
    
    try {
        await updateBinData({ songs, settings: { maintenance, maintenance_message } });
        
        Swal.fire({
            title: 'Sukses!',
            text: 'Pengaturan berhasil disimpan',
            icon: 'success',
            confirmButtonText: 'OK'
        });
    } catch (error) {
        console.error('Error:', error);
        Swal.fire({
            title: 'Error!',
            text: 'Gagal menyimpan pengaturan',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    }
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        
        const targetId = this.getAttribute('href');
        const targetElement = document.querySelector(targetId);
        
        if (targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - 80,
                behavior: 'smooth'
            });
        }
    });
});

// Animation on scroll
function animateOnScroll() {
    const elements = document.querySelectorAll('[data-aos]');
    
    elements.forEach(element => {
        const elementPosition = element.getBoundingClientRect().top;
        const screenPosition = window.innerHeight / 1.3;
        
        if (elementPosition < screenPosition) {
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }
    });
}

// Initialize animations
window.addEventListener('scroll', animateOnScroll);
animateOnScroll();