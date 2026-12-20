const STORAGE_KEY = "keyflow.pianoLab.v1";

const starterSongs = [
  { id:"s1", title:"First Light", artist:"Keyflow warm-up", difficulty:"Beginner", duration:"1:20", symbol:"♪", tone:"green", description:"A calm first melody" },
  { id:"s2", title:"Open Skies", artist:"Keyflow practice piece", difficulty:"Beginner", duration:"2:05", symbol:"✳", tone:"blue", description:"Steady notes and simple rhythm" },
  { id:"s3", title:"Night Drive", artist:"Keyflow practice piece", difficulty:"Intermediate", duration:"2:42", symbol:"♫", tone:"purple", description:"A little more movement" },
  { id:"s4", title:"Quiet Motion", artist:"Keyflow practice piece", difficulty:"Beginner", duration:"1:48", symbol:"⌁", tone:"green", description:"Build confidence with timing" },
  { id:"s5", title:"Blue Hour", artist:"Keyflow practice piece", difficulty:"Intermediate", duration:"3:10", symbol:"◈", tone:"blue", description:"Explore a wider range" },
  { id:"s6", title:"Afterglow", artist:"Keyflow practice piece", difficulty:"Intermediate", duration:"2:26", symbol:"✧", tone:"purple", description:"Practice changing hand positions" }
];

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      practiceMinutes: Number(saved.practiceMinutes) || 0,
      songsPracticed: Array.isArray(saved.songsPracticed) ? saved.songsPracticed : [],
      accuracy: typeof saved.accuracy === "number" ? saved.accuracy : null,
      streak: Number(saved.streak) || 0,
      sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
      recent: Array.isArray(saved.recent) ? saved.recent : []
    };
  } catch {
    return { practiceMinutes:0, songsPracticed:[], accuracy:null, streak:0, sessions:[], recent:[] };
  }
}

const state = loadState();
let activeFilter = "all";
let toastTimer;

const $ = (selector, scope=document) => scope.querySelector(selector);
const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { showToast("Local storage is unavailable in this browser."); }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setView(name) {
  const target = $(`#view-${name}`);
  if (!target) return;
  $$(".view").forEach(view => view.classList.toggle("active", view === target));
  $$(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === name));
  $("#crumbCurrent").textContent = name === "home" ? "DASHBOARD" : name.toUpperCase();
  $("#sidebar").classList.remove("open");
  window.scrollTo({top:0, behavior:"smooth"});
  if (name === "progress") renderProgress();
}

function renderDashboard() {
  $("#practiceTime").innerHTML = `${state.practiceMinutes}<span> min</span>`;
  $("#songsPracticed").textContent = state.songsPracticed.length;
  $("#accuracy").innerHTML = state.accuracy === null ? "—<span>%</span>" : `${state.accuracy}<span>%</span>`;
  $("#streak").innerHTML = `${state.streak}<span> days</span>`;
  const recent = state.recent.slice(0,3);
  $("#recentList").innerHTML = recent.length ? recent.map(song => `
    <div class="recent-item">
      <div class="song-art">♫</div>
      <div class="song-info"><strong>${escapeHTML(song.title)}</strong><small>${escapeHTML(song.artist || "Imported song")}</small></div>
      <span class="song-time">${escapeHTML(song.date || "RECENT")}</span>
    </div>`).join("") : `<div class="empty-mini">Your recently played songs will show up here after the practice player is ready.</div>`;
}

function renderLibrary() {
  const query = ($("#songSearch").value || "").trim().toLowerCase();
  const songs = starterSongs.filter(song => {
    const matchesFilter = activeFilter === "all" || song.difficulty === activeFilter;
    const matchesQuery = `${song.title} ${song.artist} ${song.description}`.toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });
  $("#libraryGrid").innerHTML = songs.length ? songs.map((song, index) => `
    <article class="library-card">
      <div class="cover-art ${song.tone}">
        <span class="cover-number">KF / 0${index+1}</span><span class="cover-symbol">${song.symbol}</span>
        <span class="cover-difficulty">${song.difficulty.toUpperCase()}</span>
      </div>
      <div class="library-card-body">
        <strong>${escapeHTML(song.title)}</strong>
        <p>${escapeHTML(song.description)}</p>
        <div class="card-bottom"><small>${song.duration} · ${song.difficulty}</small><button class="small-action" data-song="${song.id}">SELECT SONG</button></div>
      </div>
    </article>`).join("") : `<div class="no-results">No songs match that search. Try another title or difficulty.</div>`;
}

function renderProgress() {
  $("#progressMinutes").innerHTML = `${state.practiceMinutes}<span> min</span>`;
  $("#sessionCount").textContent = state.sessions.length;
  $("#correctNotes").textContent = state.sessions.reduce((sum, session) => sum + (session.correctNotes || 0), 0);
  const history = $("#historyContent");
  if (state.sessions.length) {
    history.innerHTML = state.sessions.slice(0,8).map(session => `
      <div class="recent-item">
        <div class="song-art">♫</div>
        <div class="song-info"><strong>${escapeHTML(session.title || "Practice session")}</strong><small>${escapeHTML(session.date || "Saved session")}</small></div>
        <span class="song-time">${session.minutes || 0} MIN</span>
      </div>`).join("");
  } else {
    history.className = "empty-state";
    history.innerHTML = `<span class="empty-glyph">⌁</span><strong>Your story starts with the first session.</strong><p>Detailed accuracy charts, session history, and personal bests will appear as practice tracking is built.</p>`;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

$$("[data-view]").forEach(button => button.addEventListener("click", event => {
  const view = event.currentTarget.dataset.view;
  if (view) setView(view);
}));

$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
$("#songSearch").addEventListener("input", renderLibrary);
$("#difficultyFilters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  $$(".filter-chip").forEach(chip => chip.classList.toggle("selected", chip === button));
  renderLibrary();
});

$("#libraryGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-song]");
  if (!button) return;
  const song = starterSongs.find(item => item.id === button.dataset.song);
  if (song) showToast(`${song.title} selected — the song player arrives in Stage 2.`);
});

$("#todayLabel").textContent = new Intl.DateTimeFormat(undefined, {weekday:"short", month:"short", day:"numeric"}).format(new Date()).toUpperCase();
renderDashboard();
renderLibrary();
renderProgress();


// Stage 2: live Web MIDI input for Web MIDI Connect's browser.
let midiAccess = null;
let midiNoteCount = 0;
let midiLogEntries = [];
const MIDI_LOW = 36; // C2
const MIDI_HIGH = 96; // C7
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

function midiName(note) {
  return `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`;
}

function renderLiveKeyboard() {
  const keyboard = $("#liveKeyboard");
  if (!keyboard) return;
  keyboard.innerHTML = "";
  for (let note = MIDI_LOW; note <= MIDI_HIGH; note++) {
    const key = document.createElement("div");
    key.className = `live-key ${(note % 12 === 1 || note % 12 === 3 || note % 12 === 6 || note % 12 === 8 || note % 12 === 10) ? "black-key" : "white-key"}`;
    key.dataset.note = String(note);
    key.innerHTML = `<span>${midiName(note)}</span>`;
    keyboard.appendChild(key);
  }
}

function setMidiStatus(kind, label) {
  const status = $("#midiStatus");
  if (!status) return;
  status.className = `midi-status ${kind}`;
  status.innerHTML = `<i></i> ${label}`;
}

function addMidiLog(message, detail) {
  midiLogEntries.unshift({message, detail, time: new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit", second:"2-digit"})});
  midiLogEntries = midiLogEntries.slice(0, 8);
  $("#midiLog").innerHTML = midiLogEntries.map(entry => `<div class="midi-log-row"><strong>${escapeHTML(entry.message)}</strong><span>${escapeHTML(entry.detail)}</span><time>${escapeHTML(entry.time)}</time></div>`).join("");
}

function handleMidiMessage(event) {
  const [status, note, velocity] = event.data;
  const command = status & 0xf0;
  const isOn = command === 0x90 && velocity > 0;
  const isOff = command === 0x80 || (command === 0x90 && velocity === 0);
  if (!isOn && !isOff) return;
  const key = $(`#liveKeyboard [data-note="${note}"]`);
  if (key) key.classList.toggle("active", isOn);
  if (isOn) {
    midiNoteCount++;
    $("#lastMidiNote").textContent = midiName(note);
    $("#lastMidiDetail").textContent = `MIDI note ${note} · velocity ${velocity}`;
    $("#midiNoteCount").textContent = String(midiNoteCount);
    addMidiLog(midiName(note), `Note on · velocity ${velocity}`);
  } else {
    addMidiLog(midiName(note), "Note off");
  }
}

function attachMidiInputs() {
  if (!midiAccess) return;
  const inputs = [...midiAccess.inputs.values()];
  inputs.forEach(input => {
    input.onmidimessage = handleMidiMessage;
  });
  const names = inputs.map(input => input.name || "MIDI input");
  $("#midiInputName").textContent = names.length ? names[0] : "None found";
  $("#midiInputState").textContent = names.length ? `${inputs.length} input${inputs.length === 1 ? "" : "s"} available` : "No MIDI inputs detected";
  $("#midiDevice").textContent = names.length ? `Listening to: ${names.join(", ")}` : "No MIDI input found. Check the keyboard connection.";
  setMidiStatus(names.length ? "connected" : "waiting", names.length ? "MIDI READY" : "NO INPUT FOUND");
}

async function connectMidi() {
  if (!navigator.requestMIDIAccess) {
    setMidiStatus("error", "WEB MIDI UNAVAILABLE");
    $("#midiDevice").textContent = "This browser does not expose Web MIDI. Open KEYFLOW inside Web MIDI Connect.";
    showToast("Web MIDI is unavailable in this browser.");
    return;
  }
  const button = $("#connectMidi");
  button.disabled = true;
  button.textContent = "CONNECTING…";
  try {
    midiAccess = await navigator.requestMIDIAccess({sysex:false});
    attachMidiInputs();
    midiAccess.onstatechange = attachMidiInputs;
    if (midiAccess.inputs.size) showToast("MIDI input connected. Play your Yamaha!");
    else showToast("MIDI permission granted, but no input was detected.");
  } catch (error) {
    setMidiStatus("error", "CONNECTION FAILED");
    $("#midiDevice").textContent = error && error.message ? error.message : "MIDI access was denied.";
    showToast("Could not access MIDI. Check browser permission.");
  } finally {
    button.disabled = false;
    button.innerHTML = "CONNECT MIDI INPUT <span>↗</span>";
  }
}

renderLiveKeyboard();
$("#connectMidi")?.addEventListener("click", connectMidi);
$("#clearMidiLog")?.addEventListener("click", () => {
  midiLogEntries = [];
  $("#midiLog").innerHTML = `<div class="midi-log-empty">Activity cleared. Play another note to test.</div>`;
});
