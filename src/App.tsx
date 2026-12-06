import {
  For,
  Match,
  Show,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js";

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  srcId: string;
  imgId: string;
}

interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
}

type Tab = "queue" | "search" | "library";

const API = "/api";
const STORAGE_KEY = "wiss_playlists";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "queue", label: "Queue", icon: "queue_music" },
  { id: "search", label: "Search", icon: "search" },
  { id: "library", label: "Library", icon: "library_music" },
];

const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const srcUrl = (t: Track) =>
  t.srcId.startsWith("http")
    ? t.srcId
    : `https://aac.saavncdn.com/${t.srcId}_160.mp4`;

const imgUrl = (t?: Track) => {
  if (!t?.imgId) return "";
  const raw = t.imgId.startsWith("http")
    ? t.imgId
    : `https://c.saavncdn.com/${t.imgId}-500x500.jpg`;
  return `https://serveproxy.com/?url=${encodeURIComponent(raw)}`;
};

const loadPlaylists = (): Playlist[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [{ id: "fav", name: "Favorites", tracks: [] }];
};

export default function App() {
  const [tab, setTab] = createSignal<Tab>("search");
  const [query, setQuery] = createSignal("");
  const [searched, setSearched] = createSignal(false);
  const [results, setResults] = createSignal<Track[]>([]);
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal("");

  const [queue, setQueue] = createSignal<Track[]>([]);
  const [playlists, setPlaylists] = createSignal<Playlist[]>(loadPlaylists());
  const [newListName, setNewListName] = createSignal("");
  const [openListId, setOpenListId] = createSignal<string | null>(null);
  const [pickerTrack, setPickerTrack] = createSignal<Track | null>(null);

  const [playList, setPlayList] = createSignal<Track[]>([]);
  const [playIdx, setPlayIdx] = createSignal(-1);
  const [playing, setPlaying] = createSignal(false);
  const [time, setTime] = createSignal(0);
  const [duration, setDuration] = createSignal(0);
  const [collapsed, setCollapsed] = createSignal(
    window.matchMedia("(max-width: 768px)").matches,
  );

  let audio!: HTMLAudioElement;
  let picker!: HTMLDialogElement;

  const current = createMemo(() => playList()[playIdx()]);
  const openPlaylist = createMemo(() =>
    playlists().find((p) => p.id === openListId()),
  );
  const progress = createMemo(() =>
    duration() > 0 ? Math.min(100, (time() / duration()) * 100) : 0,
  );

  createEffect(
    () => playlists(),
    (val) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
      } catch {}
    },
    { defer: true },
  );

  async function search(q = query()) {
    const term = q.trim();
    if (!term) return;
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const res = await fetch(`${API}?q=${encodeURIComponent(term)}`);
      if (!res.ok) throw new Error(await res.text());
      setResults((await res.json()) as Track[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to search");
    } finally {
      setLoading(false);
    }
  }

  function playFrom(list: Track[], i: number, e?: MouseEvent) {
    e?.stopPropagation();
    const t = list[i];
    if (!t) return;
    setPlayList(list);
    setPlayIdx(i);
    setTime(0);
    setDuration(t.duration);
    audio.src = srcUrl(t);
    audio.play().catch(() => {});
  }

  function togglePlay(e?: MouseEvent) {
    e?.stopPropagation();
    if (!current()) {
      const list = queue().length ? queue() : results();
      if (list.length) playFrom(list, 0);
      return;
    }
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }

  function togglePanel(e?: MouseEvent) {
    e?.stopPropagation();
    setCollapsed((v) => !v);
  }

  function addToQueue(t: Track, e?: MouseEvent) {
    e?.stopPropagation();
    setQueue((q) => (q.some((x) => x.id === t.id) ? q : [...q, t]));
  }

  function createPlaylist(name = newListName()) {
    const clean = name.trim();
    if (!clean) return null;
    const list: Playlist = { id: crypto.randomUUID(), name: clean, tracks: [] };
    setPlaylists((p) => [...p, list]);
    setNewListName("");
    return list;
  }

  function addToPlaylist(listId: string, t: Track) {
    setPlaylists((all) =>
      all.map((p) =>
        p.id === listId && !p.tracks.some((x) => x.id === t.id)
          ? { ...p, tracks: [...p.tracks, t] }
          : p,
      ),
    );
    picker.close();
  }

  function openPicker(t: Track, e: MouseEvent) {
    e.stopPropagation();
    setPickerTrack(t);
    picker.showModal();
  }

  onSettled(() => {
    const mql = window.matchMedia("(max-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setCollapsed(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  });

  return (
    <main class="shell">
      <audio
        ref={audio}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setTime(audio.currentTime)}
        onLoadedMetadata={() => setDuration(audio.duration || 0)}
        onEnded={() =>
          playFrom(
            playList(),
            playIdx() + 1 < playList().length ? playIdx() + 1 : 0,
          )
        }
      />

      <section class={["lp", { collapsed: collapsed() }]}>
        <div class="rail">
          <img
            class="rail-art"
            src={imgUrl(current()) || "/wiss.svg"}
            alt=""
          />

          <div class="meta">
            <div class="title truncate">{current()?.title || "Not playing"}</div>
            <div class="sub truncate">
              {current()?.artist || "Select a track"}
            </div>
          </div>

          <div class="rail-actions">
            <button
              type="button"
              class="btn icon desktop-only"
              disabled={playIdx() <= 0}
              onClick={(e) => playFrom(playList(), playIdx() - 1, e)}
              aria-label="Previous"
            >
              <span class="ms">skip_previous</span>
            </button>
            <button
              type="button"
              class="btn primary icon"
              disabled={!current() && !results().length && !queue().length}
              onClick={togglePlay}
              aria-label="Play or Pause"
            >
              <span class="ms">{playing() ? "pause" : "play_arrow"}</span>
            </button>
            <button
              type="button"
              class="btn icon desktop-only"
              disabled={playIdx() < 0 || playIdx() >= playList().length - 1}
              onClick={(e) => playFrom(playList(), playIdx() + 1, e)}
              aria-label="Next"
            >
              <span class="ms">skip_next</span>
            </button>
          </div>

          <button
            type="button"
            class="btn icon rail-expand"
            onClick={togglePanel}
            aria-label="Expand player"
          >
            <span class="ms">chevron_right</span>
          </button>
        </div>

        <div class="player">
          <div class="p-head">
            <button
              type="button"
              class="btn icon collapse-btn"
              onClick={togglePanel}
              aria-label="Collapse player"
            >
              <span class="ms">chevron_left</span>
            </button>
          </div>

          <div class="cover-wrap">
            <img
              class="cover"
              src={imgUrl(current()) || "/wiss.svg"}
              alt=""
            />
          </div>

          <div class="p-body">
            <div class="p-info">
              <div class="title truncate">
                {current()?.title || "Nothing playing"}
              </div>
              <div class="sub truncate">
                {current()?.artist || "Pick a track from search"}
              </div>
            </div>

            <div class="seek">
              <input
                class="progress"
                type="range"
                min={0}
                max={duration() || 1}
                value={time()}
                style={{ "--p": `${progress()}%` }}
                disabled={!current()}
                onInput={(e) => {
                  const v = Number(e.currentTarget.value);
                  audio.currentTime = v;
                  setTime(v);
                }}
              />
              <div class="times">
                <span>{fmt(time())}</span>
                <span>{fmt(duration())}</span>
              </div>
            </div>

            <div class="controls">
              <button
                type="button"
                class="btn icon"
                disabled={playIdx() <= 0}
                onClick={(e) => playFrom(playList(), playIdx() - 1, e)}
                aria-label="Previous"
              >
                <span class="ms">skip_previous</span>
              </button>
              <button
                type="button"
                class="btn primary lg"
                disabled={!current() && !results().length && !queue().length}
                onClick={togglePlay}
                aria-label="Play or Pause"
              >
                <span class="ms">{playing() ? "pause" : "play_arrow"}</span>
              </button>
              <button
                type="button"
                class="btn icon"
                disabled={playIdx() < 0 || playIdx() >= playList().length - 1}
                onClick={(e) => playFrom(playList(), playIdx() + 1, e)}
                aria-label="Next"
              >
                <span class="ms">skip_next</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="rp">
        <nav class="navbar" aria-label="Primary">
          <For each={TABS}>
            {(item) => (
              <button
                type="button"
                class={["nav-btn", { active: tab() === item.id }]}
                onClick={() => setTab(item.id)}
                aria-label={item.label}
              >
                <span class="ms">{item.icon}</span>
                <span class="nav-label">{item.label}</span>
              </button>
            )}
          </For>
        </nav>

        <Switch>
          <Match when={tab() === "search"}>
            <form
              class="toolbar"
              onSubmit={(e) => {
                e.preventDefault();
                search();
              }}
            >
              <input
                class="field"
                type="search"
                placeholder="Search tracks..."
                value={query()}
                onInput={(e) => setQuery(e.currentTarget.value)}
              />
              <button type="submit" class="btn primary" disabled={loading()}>
                <span class="ms">search</span>
                Search
              </button>
            </form>

            <div class="list">
              <Show
                when={!loading()}
                fallback={<div class="status">Searching...</div>}
              >
                <Show
                  when={!error()}
                  fallback={<div class="status">{error()}</div>}
                >
                  <Show
                    when={results().length}
                    fallback={
                      <div class="status">
                        {searched() ? "No tracks found" : "Search for tracks"}
                      </div>
                    }
                  >
                    <For each={results()}>
                      {(track, i) => (
                        <div
                          class={[
                            "track",
                            { active: current()?.id === track.id },
                          ]}
                        >
                          <button
                            type="button"
                            class="track-main"
                            onClick={() => playFrom(results(), i())}
                          >
                            <img
                              src={imgUrl(track) || "/wiss.svg"}
                              alt=""
                              loading="lazy"
                            />
                            <div class="meta">
                              <div class="title truncate">{track.title}</div>
                              <div class="sub truncate">{track.artist}</div>
                            </div>
                            <span class="dur">{fmt(track.duration)}</span>
                          </button>
                          <div class="row-acts">
                            <button
                              type="button"
                              class="btn icon"
                              title="Add to queue"
                              aria-label="Add to queue"
                              onClick={(e) => addToQueue(track, e)}
                            >
                              <span class="ms">add_to_queue</span>
                            </button>
                            <button
                              type="button"
                              class="btn icon"
                              title="Add to playlist"
                              aria-label="Add to playlist"
                              onClick={(e) => openPicker(track, e)}
                            >
                              <span class="ms">playlist_add</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </For>
                  </Show>
                </Show>
              </Show>
            </div>
          </Match>

          <Match when={tab() === "queue"}>
            <div class="toolbar">
              <span class="toolbar-title">Queue ({queue().length})</span>
              <button
                type="button"
                class="btn"
                disabled={!queue().length}
                onClick={() => setQueue([])}
              >
                Clear
              </button>
            </div>

            <div class="list">
              <Show
                when={queue().length}
                fallback={
                  <div class="status">
                    Queue is empty. Add tracks from Search or Library.
                  </div>
                }
              >
                <For each={queue()}>
                  {(track, i) => (
                    <div
                      class={["track", { active: current()?.id === track.id }]}
                    >
                      <button
                        type="button"
                        class="track-main"
                        onClick={() => playFrom(queue(), i())}
                      >
                        <img
                          src={imgUrl(track) || "/wiss.svg"}
                          alt=""
                          loading="lazy"
                        />
                        <div class="meta">
                          <div class="title truncate">{track.title}</div>
                          <div class="sub truncate">{track.artist}</div>
                        </div>
                        <span class="dur">{fmt(track.duration)}</span>
                      </button>
                      <button
                        type="button"
                        class="btn icon"
                        aria-label="Remove from queue"
                        onClick={() =>
                          setQueue((q) => q.filter((x) => x.id !== track.id))
                        }
                      >
                        <span class="ms">close</span>
                      </button>
                    </div>
                  )}
                </For>
              </Show>
            </div>
          </Match>

          <Match when={tab() === "library"}>
            <Show
              when={openPlaylist()}
              fallback={
                <>
                  <form
                    class="toolbar"
                    onSubmit={(e) => {
                      e.preventDefault();
                      createPlaylist();
                    }}
                  >
                    <input
                      class="field"
                      placeholder="New playlist name..."
                      value={newListName()}
                      onInput={(e) => setNewListName(e.currentTarget.value)}
                    />
                    <button type="submit" class="btn primary">
                      <span class="ms">add</span>
                      Create
                    </button>
                  </form>

                  <div class="list">
                    <For each={playlists()}>
                      {(pl) => (
                        <div class="track">
                          <button
                            type="button"
                            class="track-main"
                            onClick={() => setOpenListId(pl.id)}
                          >
                            <img
                              class="rail-art"
                              src={imgUrl(pl.tracks[0]) || "/wiss.svg"}
                              alt=""
                              loading="lazy"
                            />
                            <div class="meta">
                              <div class="title truncate">{pl.name}</div>
                              <div class="sub">{pl.tracks.length} tracks</div>
                            </div>
                          </button>
                          <div class="row-acts">
                            <button
                              type="button"
                              class="btn icon"
                              disabled={!pl.tracks.length}
                              aria-label="Play playlist"
                              onClick={() => playFrom(pl.tracks, 0)}
                            >
                              <span class="ms">play_arrow</span>
                            </button>
                            <button
                              type="button"
                              class="btn icon"
                              aria-label="Delete playlist"
                              onClick={() =>
                                setPlaylists((all) =>
                                  all.filter((x) => x.id !== pl.id),
                                )
                              }
                            >
                              <span class="ms">delete</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                </>
              }
            >
              {(pl) => (
                <>
                  <div class="toolbar">
                    <button
                      type="button"
                      class="btn icon"
                      aria-label="Back to library"
                      onClick={() => setOpenListId(null)}
                    >
                      <span class="ms">arrow_back</span>
                    </button>
                    <span class="toolbar-title truncate">{pl().name}</span>
                    <button
                      type="button"
                      class="btn"
                      disabled={!pl().tracks.length}
                      onClick={() =>
                        setQueue((q) => [
                          ...q,
                          ...pl().tracks.filter(
                            (t) => !q.some((x) => x.id === t.id),
                          ),
                        ])
                      }
                    >
                      Queue All
                    </button>
                    <button
                      type="button"
                      class="btn primary"
                      disabled={!pl().tracks.length}
                      onClick={() => playFrom(pl().tracks, 0)}
                    >
                      Play
                    </button>
                  </div>

                  <div class="list">
                    <Show
                      when={pl().tracks.length}
                      fallback={
                        <div class="status">
                          Empty playlist. Add tracks from Search.
                        </div>
                      }
                    >
                      <For each={pl().tracks}>
                        {(track, i) => (
                          <div
                            class={[
                              "track",
                              { active: current()?.id === track.id },
                            ]}
                          >
                            <button
                              type="button"
                              class="track-main"
                              onClick={() => playFrom(pl().tracks, i())}
                            >
                              <img
                                src={imgUrl(track) || "/wiss.svg"}
                                alt=""
                                loading="lazy"
                              />
                              <div class="meta">
                                <div class="title truncate">{track.title}</div>
                                <div class="sub truncate">{track.artist}</div>
                              </div>
                              <span class="dur">{fmt(track.duration)}</span>
                            </button>
                            <button
                              type="button"
                              class="btn icon"
                              aria-label="Remove from playlist"
                              onClick={() =>
                                setPlaylists((all) =>
                                  all.map((p) =>
                                    p.id === pl().id
                                      ? {
                                          ...p,
                                          tracks: p.tracks.filter(
                                            (x) => x.id !== track.id,
                                          ),
                                        }
                                      : p,
                                  ),
                                )
                              }
                            >
                              <span class="ms">close</span>
                            </button>
                          </div>
                        )}
                      </For>
                    </Show>
                  </div>
                </>
              )}
            </Show>
          </Match>
        </Switch>
      </section>

      <dialog class="picker" ref={picker}>
        <div class="picker-head">
          <span>Add to Playlist</span>
          <button
            type="button"
            class="btn icon"
            onClick={() => picker.close()}
            aria-label="Close"
          >
            <span class="ms">close</span>
          </button>
        </div>

        <form
          style={{ display: "flex", gap: "0.5rem" }}
          onSubmit={(e) => {
            e.preventDefault();
            const created = createPlaylist();
            const t = pickerTrack();
            if (created && t) addToPlaylist(created.id, t);
          }}
        >
          <input
            class="field"
            placeholder="New playlist..."
            value={newListName()}
            onInput={(e) => setNewListName(e.currentTarget.value)}
          />
          <button type="submit" class="btn primary">
            Add
          </button>
        </form>

        <div class="picker-list">
          <For each={playlists()}>
            {(pl) => (
              <button
                type="button"
                class="btn"
                style={{ "justify-content": "space-between" }}
                onClick={() => {
                  const t = pickerTrack();
                  if (t) addToPlaylist(pl.id, t);
                }}
              >
                <span class="truncate">{pl.name}</span>
                <span class="sub">{pl.tracks.length}</span>
              </button>
            )}
          </For>
        </div>
      </dialog>
    </main>
  );
}