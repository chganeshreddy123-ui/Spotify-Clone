
/* =====================================
   SPOTIFY CLONE - DAY 1 TO DAY 10
   ===================================== */

// =====================================
// 1. GLOBAL VARIABLES
// =====================================

let songs = [];
let trendingSongs = [];
let likedSongs = JSON.parse(localStorage.getItem("likedSongs")) || [];
let playlists = JSON.parse(localStorage.getItem("playlists")) || [];
let recentlyPlayed = JSON.parse(localStorage.getItem("recentlyPlayed")) || [];

let currentSong = null;
let currentQueue = [];
let currentIndex = -1;

let isShuffle = false;
let repeatMode = "off";

const audio = new Audio();
audio.volume = 1;

// =====================================
// 2. HTML ELEMENTS
// =====================================

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchStatus = document.getElementById("searchStatus");
const resultsContainer = document.getElementById("resultsContainer");

const playerImage = document.getElementById("playerImage");
const playerTitle = document.getElementById("playerTitle");
const playerArtist = document.getElementById("playerArtist");

const playPauseBtn = document.getElementById("playPauseBtn");
const previousBtn = document.getElementById("previousBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");
const queueBtn = document.getElementById("queueBtn");

const progressBar = document.getElementById("progressBar");
const currentTime = document.getElementById("currentTime");
const duration = document.getElementById("duration");
const volumeControl = document.getElementById("volumeControl");

// =====================================
// 3. LOCAL STORAGE
// =====================================

function saveData() {
    localStorage.setItem("likedSongs", JSON.stringify(likedSongs));
    localStorage.setItem("playlists", JSON.stringify(playlists));
    localStorage.setItem("recentlyPlayed", JSON.stringify(recentlyPlayed));
}

// Convert iTunes API results into our song format.

function convertSong(track) {
    return {
        id: track.trackId,
        title: track.trackName || "Unknown Song",
        artist: track.artistName || "Unknown Artist",
        album: track.collectionName || "Unknown Album",
        artwork: track.artworkUrl100
            ? track.artworkUrl100.replace("100x100bb", "400x400bb")
            : "https://placehold.co/400x400/222/fff?text=Music",
        previewUrl: track.previewUrl || ""
    };
}

// =====================================
// 4. SEARCH SONGS
// =====================================

async function searchSongs(searchTerm) {

    if (!searchTerm.trim()) {
        searchStatus.textContent = "Please enter a song or artist name.";
        return;
    }

    searchStatus.textContent = "Searching for songs...";
    resultsContainer.innerHTML = "";

    try {
        const url =
            `https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&media=music&entity=song&limit=20&country=IN`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Music service is unavailable.");
        }

        const data = await response.json();

        songs = data.results.map(convertSong);

        if (songs.length === 0) {
            searchStatus.textContent = "No songs found. Try another search.";
            return;
        }

        searchStatus.textContent = `${songs.length} songs found.`;
        displaySongs(songs, resultsContainer);

    } catch (error) {
        console.error("Search error:", error);
        searchStatus.textContent =
            "Unable to search right now. Check your internet connection.";
    }
}

searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    searchSongs(searchInput.value);
});

// =====================================
// 5. DISPLAY SONG CARDS
// =====================================

function displaySongs(songList, container) {

    if (!container) return;

    container.innerHTML = "";

    if (!songList || songList.length === 0) {
        container.innerHTML = "<p>No songs available.</p>";
        return;
    }

    songList.forEach(song => {

        const card = document.createElement("div");
        card.className = "music-card";

        const isLiked = likedSongs.some(
            item => item.id === song.id
        );

        card.innerHTML = `
            <img src="${song.artwork}" alt="Album artwork" loading="lazy">

            <h3 title="${escapeHTML(song.title)}">
                ${escapeHTML(song.title)}
            </h3>

            <p title="${escapeHTML(song.artist)}">
                ${escapeHTML(song.artist)}
            </p>

            <div class="card-actions">

                <button class="play-btn" data-action="play">
                    ▶ Play
                </button>

                <button
                    class="like-btn ${isLiked ? "liked" : ""}"
                    data-action="like"
                >
                    ${isLiked ? "♥ Liked" : "♡ Like"}
                </button>

                <button data-action="details">
                    Details
                </button>

                <button data-action="add">
                    + Playlist
                </button>

            </div>
        `;

        card.querySelector('[data-action="play"]').addEventListener(
            "click", () => playSong(song, songList)
        );

        card.querySelector('[data-action="like"]').addEventListener(
            "click", () => toggleLike(song)
        );

        card.querySelector('[data-action="details"]').addEventListener(
            "click", () => showSongDetails(song)
        );

        card.querySelector('[data-action="add"]').addEventListener(
            "click", () => addSongToPlaylist(song)
        );

        container.appendChild(card);
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// =====================================
// 6. PLAY MUSIC
// =====================================

function playSong(song, queueList = songs) {

    if (!song) return;

    if (!song.previewUrl) {
        alert("Preview is not available for this song. Try another song.");
        return;
    }

    currentSong = song;
    currentQueue = queueList && queueList.length
        ? [...queueList]
        : [song];

    currentIndex = currentQueue.findIndex(
        item => item.id === song.id
    );

    if (currentIndex === -1) {
        currentQueue.unshift(song);
        currentIndex = 0;
    }

    audio.src = song.previewUrl;

    playerImage.src = song.artwork;
    playerTitle.textContent = song.title;
    playerArtist.textContent = song.artist;

    playPauseBtn.textContent = "Ⅱ";

    audio.play().then(() => {
        playPauseBtn.textContent = "Ⅱ";
    }).catch(error => {
        console.error("Playback error:", error);
        playPauseBtn.textContent = "▶";
        alert("Unable to play this preview. Try another song.");
    });

    addToRecentlyPlayed(song);
    displayQueue();
}

// =====================================
// 7. PLAY / PAUSE
// =====================================

playPauseBtn.addEventListener("click", function () {

    if (!currentSong) {
        alert("Please select a song first.");
        return;
    }

    if (audio.paused) {
        audio.play().then(() => {
            playPauseBtn.textContent = "Ⅱ";
        }).catch(error => console.error(error));
    } else {
        audio.pause();
        playPauseBtn.textContent = "▶";
    }
});

// =====================================
// 8. NEXT / PREVIOUS
// =====================================

function playNextSong() {

    if (!currentQueue.length) return;

    if (isShuffle && currentQueue.length > 1) {
        let randomIndex;

        do {
            randomIndex = Math.floor(
                Math.random() * currentQueue.length
            );
        } while (randomIndex === currentIndex);

        currentIndex = randomIndex;

    } else {
        currentIndex++;

        if (currentIndex >= currentQueue.length) {
            if (repeatMode === "all") {
                currentIndex = 0;
            } else {
                currentIndex = currentQueue.length - 1;
                audio.pause();
                playPauseBtn.textContent = "▶";
                return;
            }
        }
    }

    playSong(currentQueue[currentIndex], currentQueue);
}

function playPreviousSong() {

    if (!currentQueue.length) return;

    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }

    currentIndex--;

    if (currentIndex < 0) {
        currentIndex = repeatMode === "all"
            ? currentQueue.length - 1
            : 0;
    }

    playSong(currentQueue[currentIndex], currentQueue);
}

nextBtn.addEventListener("click", playNextSong);
previousBtn.addEventListener("click", playPreviousSong);

// =====================================
// 9. PROGRESS BAR AND TIME
// =====================================

function formatTime(seconds) {

    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

audio.addEventListener("timeupdate", function () {

    if (!audio.duration) return;

    progressBar.value =
        (audio.currentTime / audio.duration) * 100;

    currentTime.textContent = formatTime(audio.currentTime);
    duration.textContent = formatTime(audio.duration);
});

audio.addEventListener("loadedmetadata", function () {
    duration.textContent = formatTime(audio.duration);
});

progressBar.addEventListener("input", function () {

    if (!audio.duration) return;

    audio.currentTime =
        (Number(progressBar.value) / 100) * audio.duration;
});

audio.addEventListener("ended", function () {

    if (repeatMode === "one") {
        audio.currentTime = 0;
        audio.play().catch(error => console.error(error));
    } else {
        playNextSong();
    }
});

// =====================================
// 10. VOLUME
// =====================================

volumeControl.addEventListener("input", function () {
    audio.volume = Number(volumeControl.value);
});

// =====================================
// 11. SHUFFLE
// =====================================

shuffleBtn.addEventListener("click", function () {

    isShuffle = !isShuffle;

    shuffleBtn.classList.toggle("active", isShuffle);

    shuffleBtn.title = isShuffle
        ? "Shuffle On"
        : "Shuffle Off";
});

// =====================================
// 12. REPEAT
// =====================================

repeatBtn.addEventListener("click", function () {

    if (repeatMode === "off") {
        repeatMode = "all";
        repeatBtn.textContent = "🔁";
        repeatBtn.title = "Repeat All";

    } else if (repeatMode === "all") {
        repeatMode = "one";
        repeatBtn.textContent = "🔂";
        repeatBtn.title = "Repeat One";

    } else {
        repeatMode = "off";
        repeatBtn.textContent = "🔁";
        repeatBtn.title = "Repeat Off";
    }

    repeatBtn.classList.toggle(
        "active",
        repeatMode !== "off"
    );
});

// =====================================
// 13. LIKED SONGS
// =====================================

function toggleLike(song) {

    const exists = likedSongs.some(
        item => item.id === song.id
    );

    if (exists) {
        likedSongs = likedSongs.filter(
            item => item.id !== song.id
        );
    } else {
        likedSongs.push(song);
    }

    saveData();
    renderLikedSongs();

    displaySongs(songs, resultsContainer);
    displaySongs(trendingSongs, document.getElementById("trendingContainer"));
    displaySongs(
        recentlyPlayed,
        document.getElementById("recentlyPlayedContainer")
    );
}

function renderLikedSongs() {

    const container =
        document.getElementById("likedSongsContainer");

    displaySongs(likedSongs, container);
}

// =====================================
// 14. PLAYLISTS
// =====================================

function createPlaylist() {

    const name = prompt("Enter your playlist name:");

    if (!name || !name.trim()) return;

    const playlistName = name.trim();

    const exists = playlists.some(
        item => item.name.toLowerCase() === playlistName.toLowerCase()
    );

    if (exists) {
        alert("A playlist with this name already exists.");
        return;
    }

    playlists.push({
        id: Date.now(),
        name: playlistName,
        songs: []
    });

    saveData();
    renderPlaylists();
}

document.getElementById("createPlaylistBtn")
    .addEventListener("click", createPlaylist);

function renderPlaylists() {

    const sidebarList = document.getElementById("playlistList");
    const libraryContainer =
        document.getElementById("userPlaylistsContainer");

    sidebarList.innerHTML = "";
    libraryContainer.innerHTML = "";

    if (!playlists.length) {
        sidebarList.innerHTML = "<p class='status-message'>No playlists yet.</p>";
        libraryContainer.innerHTML =
            "<p class='status-message'>Create your first playlist.</p>";
        return;
    }

    playlists.forEach(playlist => {

        const sidebarItem = document.createElement("div");
        sidebarItem.className = "playlist-link";

        const nameButton = document.createElement("span");
        nameButton.textContent = "♫ " + playlist.name;
        nameButton.addEventListener("click", () => {
            document.getElementById(
                `playlist-${playlist.id}`
            )?.scrollIntoView({ behavior: "smooth" });
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-playlist-btn";
        deleteButton.textContent = "✕";
        deleteButton.title = "Delete playlist";
        deleteButton.addEventListener("click", () => {
            deletePlaylist(playlist.id);
        });

        sidebarItem.append(nameButton, deleteButton);
        sidebarList.appendChild(sidebarItem);

        const playlistBox = document.createElement("div");
        playlistBox.className = "playlist-view";
        playlistBox.id = `playlist-${playlist.id}`;

        const heading = document.createElement("h4");
        heading.textContent =
            `${playlist.name} (${playlist.songs.length} songs)`;

        const songContainer = document.createElement("div");
        songContainer.className = "music-grid";

        playlistBox.append(heading, songContainer);
        libraryContainer.appendChild(playlistBox);

        displaySongs(playlist.songs, songContainer);

        // Add remove buttons to playlist song cards.
        playlist.songs.forEach((song, index) => {

            const card = songContainer.children[index];

            if (!card) return;

            const removeButton = document.createElement("button");
            removeButton.textContent = "Remove";
            removeButton.addEventListener("click", () => {
                removeSongFromPlaylist(playlist.id, song.id);
            });

            card.querySelector(".card-actions").appendChild(removeButton);
        });
    });
}

function deletePlaylist(playlistId) {

    const confirmed = confirm("Delete this playlist?");

    if (!confirmed) return;

    playlists = playlists.filter(
        playlist => playlist.id !== playlistId
    );

    saveData();
    renderPlaylists();
}

function addSongToPlaylist(song) {

    if (!playlists.length) {
        alert("Create a playlist first!");
        return;
    }

    const names = playlists.map(
        (playlist, index) => `${index + 1}. ${playlist.name}`
    ).join("\n");

    const answer = prompt(
        "Enter the playlist number:\n" + names
    );

    if (answer === null) return;

    const index = Number(answer) - 1;
    const playlist = playlists[index];

    if (!playlist) {
        alert("Invalid playlist number.");
        return;
    }

    const alreadyAdded = playlist.songs.some(
        item => item.id === song.id
    );

    if (alreadyAdded) {
        alert("This song is already in the playlist.");
        return;
    }

    playlist.songs.push(song);

    saveData();
    renderPlaylists();

    alert("Song added to " + playlist.name);
}

function removeSongFromPlaylist(playlistId, songId) {

    const playlist = playlists.find(
        item => item.id === playlistId
    );

    if (!playlist) return;

    playlist.songs = playlist.songs.filter(
        song => song.id !== songId
    );

    saveData();
    renderPlaylists();
}

// =====================================
// 15. RECENTLY PLAYED
// =====================================

function addToRecentlyPlayed(song) {

    recentlyPlayed = recentlyPlayed.filter(
        item => item.id !== song.id
    );

    recentlyPlayed.unshift(song);

    recentlyPlayed = recentlyPlayed.slice(0, 10);

    saveData();
    renderRecentlyPlayed();
}

function renderRecentlyPlayed() {

    displaySongs(
        recentlyPlayed,
        document.getElementById("recentlyPlayedContainer")
    );
}

// =====================================
// 16. TRENDING MUSIC
// =====================================

async function loadTrendingMusic() {

    const status = document.getElementById("trendingStatus");
    const container = document.getElementById("trendingContainer");

    status.textContent = "Loading trending music...";

    try {

        const response = await fetch(
            "https://itunes.apple.com/search?term=top+hits&media=music&entity=song&limit=12&country=IN"
        );

        if (!response.ok) {
            throw new Error("Unable to load trending songs.");
        }

        const data = await response.json();

        trendingSongs = data.results.map(convertSong);

        status.textContent = trendingSongs.length
            ? "Popular music picks for you."
            : "No trending songs found.";

        displaySongs(trendingSongs, container);

    } catch (error) {

        console.error("Trending error:", error);
        status.textContent = "Unable to load trending music.";
    }
}

// =====================================
// 17. GENRE DISCOVERY
// =====================================

async function loadGenreMusic(genre) {

    const title = document.getElementById("genreTitle");
    const status = document.getElementById("genreStatus");
    const container = document.getElementById("genreResults");

    title.textContent =
        genre.charAt(0).toUpperCase() + genre.slice(1);

    status.textContent = "Loading " + genre + " music...";
    container.innerHTML = "";

    document.querySelectorAll(".genre-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.genre === genre
        );
    });

    try {

        const response = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(genre)}&media=music&entity=song&limit=20&country=IN`
        );

        if (!response.ok) {
            throw new Error("Genre search failed.");
        }

        const data = await response.json();

        const genreSongs = data.results.map(convertSong);

        status.textContent = genreSongs.length
            ? `${genreSongs.length} songs found.`
            : "No songs found for this genre.";

        displaySongs(genreSongs, container);

    } catch (error) {

        console.error("Genre error:", error);
        status.textContent = "Unable to load this genre.";
    }
}

document.querySelectorAll(".genre-btn").forEach(button => {

    button.addEventListener("click", function () {
        loadGenreMusic(this.dataset.genre);
    });
});

// Featured home cards also open genres.
document.querySelectorAll(".featured-card").forEach(button => {

    button.addEventListener("click", function () {

        loadGenreMusic(this.dataset.genre);

        document.getElementById("genre-section").scrollIntoView({
            behavior: "smooth"
        });
    });
});

// =====================================
// 18. SONG DETAILS
// =====================================

async function showSongDetails(song) {

    if (!song) return;

    const section = document.getElementById("songDetailsSection");

    section.hidden = false;

    document.getElementById("detailsArtwork").src = song.artwork;
    document.getElementById("detailsTitle").textContent = song.title;
    document.getElementById("detailsArtist").textContent = song.artist;
    document.getElementById("detailsAlbum").textContent = song.album;

    document.getElementById("detailsPlayBtn").onclick = function () {
        playSong(song, currentQueue.length ? currentQueue : [song]);
    };

    section.scrollIntoView({ behavior: "smooth" });

    await loadArtistSongs(song.artist);
}

async function loadArtistSongs(artistName) {

    const container =
        document.getElementById("artistSongsContainer");

    const status =
        document.getElementById("artistSongsStatus");

    status.textContent = "Loading artist songs...";
    container.innerHTML = "";

    try {

        const response = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(artistName)}&media=music&entity=song&limit=10&country=IN`
        );

        if (!response.ok) {
            throw new Error("Unable to load artist songs.");
        }

        const data = await response.json();

        const artistSongs = data.results
            .map(convertSong)
            .filter(song => song.artist.toLowerCase() === artistName.toLowerCase());

        status.textContent = artistSongs.length
            ? `${artistSongs.length} songs by ${artistName}.`
            : "No more songs found for this artist.";

        displaySongs(artistSongs, container);

    } catch (error) {

        console.error("Artist songs error:", error);
        status.textContent = "Unable to load artist songs.";
    }
}

document.getElementById("closeDetailsBtn")
    .addEventListener("click", function () {

        document.getElementById("songDetailsSection").hidden = true;
    });

// =====================================
// 19. QUEUE
// =====================================

function displayQueue() {

    const container = document.getElementById("queueContainer");

    container.innerHTML = "";

    if (!currentQueue.length) {
        container.innerHTML =
            "<p class='status-message'>Your queue is empty.</p>";
        return;
    }

    currentQueue.forEach((song, index) => {

        const item = document.createElement("div");
        item.className = "queue-song";

        item.innerHTML = `
            <img src="${song.artwork}" alt="Artwork">
            <div>
                <strong>${escapeHTML(song.title)}</strong>
                <p>${escapeHTML(song.artist)}</p>
            </div>
        `;

        if (index === currentIndex) {
            item.style.borderLeft = "3px solid #1ed760";
            item.style.paddingLeft = "8px";
        }

        item.addEventListener("click", () => {
            playSong(song, currentQueue);
        });

        container.appendChild(item);
    });
}

queueBtn.addEventListener("click", function () {

    const panel = document.getElementById("queuePanel");

    panel.hidden = !panel.hidden;

    if (!panel.hidden) {
        displayQueue();
    }
});

document.getElementById("closeQueueBtn")
    .addEventListener("click", function () {

        document.getElementById("queuePanel").hidden = true;
    });

// =====================================
// 20. BACK / FORWARD NAVIGATION
// =====================================

const sections = [
    "home-section",
    "search-section",
    "recentlyPlayedSection",
    "trendingSection",
    "genre-section",
    "library-section"
];

let navigationIndex = 0;

function navigateToSection(index) {

    navigationIndex = Math.max(
        0,
        Math.min(index, sections.length - 1)
    );

    document.getElementById(sections[navigationIndex])
        .scrollIntoView({ behavior: "smooth" });
}

document.getElementById("backBtn").addEventListener("click", () => {
    navigateToSection(navigationIndex - 1);
});

document.getElementById("forwardBtn").addEventListener("click", () => {
    navigateToSection(navigationIndex + 1);
});

// =====================================
// 21. INITIALIZE APP
// =====================================

function initializeApp() {

    renderLikedSongs();
    renderPlaylists();
    renderRecentlyPlayed();

    loadTrendingMusic();

    console.log("Spotify Clone JavaScript loaded successfully!");
}

initializeApp();
