interface Track {
  title: string;
  artist: string;
  duration: number | null;
  image: string;
  url: string;
}

// --- DOM Elements ---
const searchForm = document.getElementById('search-form') as HTMLFormElement;
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const searchSpinner = document.getElementById('search-spinner') as HTMLDivElement;
const trackList = document.getElementById('track-list') as HTMLElement;

const appContainer = document.getElementById('app-container') as HTMLDivElement;
const playerScreen = document.getElementById('player-screen') as HTMLDivElement;
const closePlayerBtn = document.getElementById('close-player-btn') as HTMLButtonElement;

const playerImage = document.getElementById('player-image') as HTMLImageElement;
const playerTitle = document.getElementById('player-title') as HTMLHeadingElement;
const playerArtist = document.getElementById('player-artist') as HTMLParagraphElement;

const audioTag = document.getElementById('audio-tag') as HTMLAudioElement;
const togglePlayBtn = document.getElementById('toggle-play-btn') as HTMLButtonElement;
const playIcon = document.getElementById('play-icon') as SVGElement;
const pauseIcon = document.getElementById('pause-icon') as SVGElement;

const progressBarContainer = document.getElementById('progress-bar-container') as HTMLDivElement;
const progressFill = document.getElementById('progress-fill') as HTMLDivElement;
const currentTimeDisplay = document.getElementById('current-time') as HTMLSpanElement;
const totalTimeDisplay = document.getElementById('total-time') as HTMLSpanElement;

// --- Metro Nav Elements ---
const navMusicBtn = document.getElementById('nav-music-btn') as HTMLButtonElement;
const navPlayerBtn = document.getElementById('nav-player-btn') as HTMLButtonElement;
const searchScreen = document.getElementById('search-screen') as HTMLDivElement;

// --- State ---
let currentTrack: Track | null = null;

// --- Metro Nav Logic ---
const switchView = (view: 'music' | 'player') => {
  if (view === 'music') {
    navMusicBtn.classList.add('active');
    navPlayerBtn.classList.remove('active');
    searchScreen.classList.remove('hidden-metro');
    playerScreen.classList.remove('open-metro');
  } else {
    navPlayerBtn.classList.add('active');
    navMusicBtn.classList.remove('active');
    searchScreen.classList.add('hidden-metro');
    playerScreen.classList.add('open-metro');
  }
};

navMusicBtn.addEventListener('click', () => switchView('music'));
navPlayerBtn.addEventListener('click', () => {
  if (currentTrack) switchView('player');
});

// --- Helpers ---
const formatTime = (seconds: number) => {
  if (isNaN(seconds) || seconds === Infinity) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const updateUIForTrack = (track: Track) => {
  console.log('Updating UI for track:', track.title);
  playerImage.src = track.image || '/placeholder.svg';
  playerImage.onerror = () => {
    playerImage.src = '/placeholder.svg';
  };
  playerImage.alt = track.title;
  playerTitle.textContent = track.title;
  playerArtist.textContent = track.artist;
  // Use API duration as fallback until audio loads
  totalTimeDisplay.textContent = formatTime(track.duration || 0);
  
  appContainer.classList.add('has-track');
  
  // Switch to player view in portrait
  if (window.innerHeight > window.innerWidth) {
    switchView('player');
  }
};

const setPlayState = (playing: boolean) => {
  const playIcon = document.getElementById('play-icon') as HTMLElement;
  const pauseIcon = document.getElementById('pause-icon') as HTMLElement;
  
  if (playing) {
    playIcon.style.display = 'none';
    pauseIcon.style.display = 'block';
    document.querySelector('.cover-art')?.classList.add('playing');
  } else {
    playIcon.style.display = 'block';
    pauseIcon.style.display = 'none';
    document.querySelector('.cover-art')?.classList.remove('playing');
  }
};

// --- Search Logic ---
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;

  console.log('Searching for:', query);
  searchSpinner.style.display = 'block';
  try {
    const res = await fetch(`/api?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Search failed');
    
    // API now returns HTML directly
    const html = await res.text();
    trackList.innerHTML = html;
    
  } catch (err) {
    console.error('Search error:', err);
    trackList.innerHTML = '<div class="empty-state">Error searching tracks.</div>';
  } finally {
    searchSpinner.style.display = 'none';
  }
});

// --- Event Delegation for Track Clicks ---
trackList.addEventListener('click', (e) => {
  const trackItem = (e.target as HTMLElement).closest('.track-item') as HTMLElement;
  if (!trackItem) return;

  const track: Track = {
    url: trackItem.dataset.url!,
    title: decodeURIComponent(trackItem.dataset.title!),
    artist: decodeURIComponent(trackItem.dataset.artist!),
    image: trackItem.dataset.image!,
    duration: parseFloat(trackItem.dataset.duration!)
  };

  console.log('Track clicked:', track.title, 'URL length:', track.url.length);
  if (!track.url) {
    console.error('Track has no URL');
    alert('Unable to play this track (no URL available)');
    return;
  }

  currentTrack = track;
  audioTag.src = track.url;
  audioTag.load();
  
  updateUIForTrack(track);
  
  const playPromise = audioTag.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      console.log('Playback started successfully');
    }).catch(error => {
      console.error('Playback failed to start:', error);
      setPlayState(false);
    });
  }
});

const seekFwdBtn = document.getElementById('seek-fwd-btn') as HTMLButtonElement;
const seekBwdBtn = document.getElementById('seek-bwd-btn') as HTMLButtonElement;

// --- Player Logic ---
togglePlayBtn.addEventListener('click', () => {
  if (!audioTag.src) return;
  
  if (audioTag.paused) {
    audioTag.play().catch(error => console.error('Play error:', error));
  } else {
    audioTag.pause();
  }
});

seekFwdBtn.addEventListener('click', () => {
  if (!audioTag.src) return;
  audioTag.currentTime = Math.min(audioTag.currentTime + 10, audioTag.duration);
});

seekBwdBtn.addEventListener('click', () => {
  if (!audioTag.src) return;
  audioTag.currentTime = Math.max(audioTag.currentTime - 10, 0);
});

audioTag.addEventListener('play', () => {
  console.log('Event: play');
  setPlayState(true);
});

audioTag.addEventListener('pause', () => {
  console.log('Event: pause');
  setPlayState(false);
});

audioTag.addEventListener('playing', () => {
  console.log('Event: playing');
  setPlayState(true);
});

audioTag.addEventListener('waiting', () => {
  console.log('Event: waiting (buffering)');
});

audioTag.addEventListener('error', () => {
  const error = audioTag.error;
  let message = 'Unknown audio error';
  if (error) {
    switch (error.code) {
      case error.MEDIA_ERR_ABORTED: message = 'Playback aborted'; break;
      case error.MEDIA_ERR_NETWORK: message = 'Network error'; break;
      case error.MEDIA_ERR_DECODE: message = 'Decoding error'; break;
      case error.MEDIA_ERR_SRC_NOT_SUPPORTED: message = 'Format not supported'; break;
    }
  }
  console.error('Audio element error:', message, error);
  setPlayState(false);
});

audioTag.addEventListener('durationchange', () => {
  console.log('Event: durationchange', audioTag.duration);
  if (audioTag.duration && audioTag.duration !== Infinity) {
    totalTimeDisplay.textContent = formatTime(audioTag.duration);
  }
});

audioTag.addEventListener('timeupdate', () => {
  const duration = audioTag.duration && audioTag.duration !== Infinity ? audioTag.duration : (currentTrack?.duration || 1);
  const percent = (audioTag.currentTime / duration) * 100;
  progressFill.style.width = `${percent}%`;
  currentTimeDisplay.textContent = formatTime(audioTag.currentTime);
});

progressBarContainer.addEventListener('click', (e) => {
  if (!audioTag.src) return;
  const rect = progressBarContainer.getBoundingClientRect();
  const percent = (e.clientX - rect.left) / rect.width;
  const duration = audioTag.duration && audioTag.duration !== Infinity ? audioTag.duration : (currentTrack?.duration || 0);
  console.log('Seeking to:', percent * 100, '%');
  audioTag.currentTime = percent * duration;
});
