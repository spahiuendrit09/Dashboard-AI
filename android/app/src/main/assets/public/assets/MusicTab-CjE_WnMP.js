import { $ as require_react, F as Plus, G as Button, I as Play, J as Input, L as Pause, M as SkipForward, N as SkipBack, O as Volume2, Q as require_jsx_runtime, R as Music2, S as updateTrackMeta, U as createLucideIcon, W as SplitText, X as SegmentedControl, Z as Slider, _ as formatFileSize, a as uid, b as listTrackMeta, d as audioStore, f as useAudioState, g as formatDuration, h as deleteTrackById, k as Trash2, l as profileStorageKey, m as deleteMusicFolder, o as useDebouncedStored, p as useTrackProgress, q as Glass, u as FOCUS_SOUNDS, v as getCachedTrackMeta, x as renameMusicFolder, y as importAudioFiles } from "./index-BEaIuDkb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ExternalLink = createLucideIcon("external-link", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "M10 14 21 3",
		key: "gplh6r"
	}],
	["path", {
		d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
		key: "a6xqqp"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderOpen = createLucideIcon("folder-open", [["path", {
	d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
	key: "usdka0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderPlus = createLucideIcon("folder-plus", [
	["path", {
		d: "M12 10v6",
		key: "1bos4e"
	}],
	["path", {
		d: "M9 13h6",
		key: "1uhe8q"
	}],
	["path", {
		d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
		key: "1kt360"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Headphones = createLucideIcon("headphones", [["path", {
	d: "M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3",
	key: "1xhozi"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Repeat1 = createLucideIcon("repeat-1", [
	["path", {
		d: "m17 2 4 4-4 4",
		key: "nntrym"
	}],
	["path", {
		d: "M3 11v-1a4 4 0 0 1 4-4h14",
		key: "84bu3i"
	}],
	["path", {
		d: "m7 22-4-4 4-4",
		key: "1wqhfi"
	}],
	["path", {
		d: "M21 13v1a4 4 0 0 1-4 4H3",
		key: "1rx37r"
	}],
	["path", {
		d: "M11 10h1v4",
		key: "70cz1p"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Repeat = createLucideIcon("repeat", [
	["path", {
		d: "m17 2 4 4-4 4",
		key: "nntrym"
	}],
	["path", {
		d: "M3 11v-1a4 4 0 0 1 4-4h14",
		key: "84bu3i"
	}],
	["path", {
		d: "m7 22-4-4 4-4",
		key: "1wqhfi"
	}],
	["path", {
		d: "M21 13v1a4 4 0 0 1-4 4H3",
		key: "1rx37r"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Shuffle = createLucideIcon("shuffle", [
	["path", {
		d: "m18 14 4 4-4 4",
		key: "10pe0f"
	}],
	["path", {
		d: "m18 2 4 4-4 4",
		key: "pucp1d"
	}],
	["path", {
		d: "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22",
		key: "1ailkh"
	}],
	["path", {
		d: "M2 6h1.972a4 4 0 0 1 3.6 2.2",
		key: "km57vx"
	}],
	["path", {
		d: "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45",
		key: "os18l9"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
// src/components/MusicTab.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var PLATFORM_LABEL = {
	spotify: "Spotify",
	apple: "Apple Music",
	youtube: "YouTube",
	ytmusic: "YouTube Music",
	other: "Link"
};
function detectPlatform(url) {
	const lower = url.toLowerCase();
	if (lower.includes("open.spotify.com")) return "spotify";
	if (lower.includes("music.apple.com")) return "apple";
	if (lower.includes("music.youtube.com")) return "ytmusic";
	if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
	return "other";
}
function toEmbedUrl(url, platform) {
	try {
		const parsed = new URL(url);
		if (platform === "spotify") {
			if (parsed.pathname.includes("/embed/")) return parsed.toString();
			return `https://open.spotify.com/embed${parsed.pathname}`;
		}
		if (platform === "apple") {
			if (parsed.hostname === "embed.music.apple.com") return parsed.toString();
			return `https://embed.music.apple.com${parsed.pathname}${parsed.search}`;
		}
		if (platform === "youtube" || platform === "ytmusic") {
			const list = parsed.searchParams.get("list");
			if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`;
			const v = parsed.searchParams.get("v");
			if (v) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`;
			if (parsed.hostname.includes("youtu.be")) {
				const id = parsed.pathname.replace("/", "");
				if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
			}
		}
	} catch {
		return null;
	}
	return null;
}
function isSafeHttpUrl(raw) {
	try {
		const u = new URL(raw);
		return u.protocol === "https:" || u.protocol === "http:";
	} catch {
		return false;
	}
}
/** Isolierter Fortschritts-Slider: nur dieser kleine Balken aktualisiert sich während der Wiedergabe. */
var TrackSeekBar = import_react.memo(function TrackSeekBar({ disabled }) {
	const { currentTime, duration } = useTrackProgress();
	const safeMax = duration > 0 ? duration : 100;
	const safeVal = duration > 0 ? Math.min(duration, Math.max(0, currentTime)) : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "track-seek",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: formatDuration(currentTime) }),
			/* @__PURE__ */ import_jsx_runtime.jsx(Slider, {
				"aria-label": "Wiedergabeposition",
				min: 0,
				max: safeMax,
				step: .5,
				value: safeVal,
				disabled: disabled || duration <= 0,
				onValueChange: (v) => audioStore.seekTo(v)
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: formatDuration(duration) })
		]
	});
});
var DEFAULT_FOLDERS = [
	"Meine Musik",
	"Lernen",
	"Favoriten"
];
var PAGE_SIZE = 40;
var TrackRow = import_react.memo(function TrackRow({ track, isCurrent, isPlaying, onPlayToggle, onMoveClick, onDelete }) {
	return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
		className: `track-row-lite${isCurrent ? " is-current" : ""}`,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				className: `track-lite-play${isPlaying ? " is-playing" : ""}`,
				"aria-label": isPlaying ? `${track.title} pausieren` : `${track.title} abspielen`,
				onClick: () => onPlayToggle(track),
				children: isPlaying ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 14 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 14 })
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "pos-name",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: track.title }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
					track.artist,
					track.duration > 0 ? ` · ${formatDuration(track.duration)}` : "",
					" · ",
					formatFileSize(track.size)
				] })]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "track-row-actions",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					className: "track-lite-chip",
					"aria-label": `Ordner für ${track.title} ändern`,
					onClick: () => onMoveClick(track),
					children: track.folder
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					className: "track-lite-del",
					"aria-label": `${track.title} löschen`,
					onClick: () => onDelete(track.id),
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 14 })
				})]
			})
		]
	});
});
var MusicTab = import_react.memo(function MusicTab({ playlists, onAddPlaylist, onRemovePlaylist, onNotify }) {
	const audio = useAudioState();
	const [view, setView] = import_react.useState("player");
	const initialCache = getCachedTrackMeta();
	const [tracks, setTracks] = import_react.useState(() => initialCache ?? []);
	const [loadingLib, setLoadingLib] = import_react.useState(() => initialCache === null);
	const [importing, setImporting] = import_react.useState(false);
	const [importProgress, setImportProgress] = import_react.useState(null);
	const [customFolders, setCustomFolders] = useDebouncedStored(profileStorageKey("ws-music-folders"), DEFAULT_FOLDERS, 350);
	const [activeFolder, setActiveFolder] = import_react.useState("ALL");
	const [newFolderName, setNewFolderName] = import_react.useState("");
	const [renamingFolder, setRenamingFolder] = import_react.useState(false);
	const [renameDraft, setRenameDraft] = import_react.useState("");
	const [trackSearch, setTrackSearch] = import_react.useState("");
	const [visibleCount, setVisibleCount] = import_react.useState(PAGE_SIZE);
	const [moveTarget, setMoveTarget] = import_react.useState(null);
	const filesInputRef = import_react.useRef(null);
	const folderInputRef = import_react.useRef(null);
	const [title, setTitle] = import_react.useState("");
	const [url, setUrl] = import_react.useState("");
	const [activeEmbedId, setActiveEmbedId] = import_react.useState(null);
	const refreshLibrary = import_react.useCallback(async (force = false) => {
		try {
			const list = await listTrackMeta(force);
			setTracks(list);
		} catch {
			onNotify("Lokale Musikbibliothek konnte nicht geladen werden.");
		} finally {
			setLoadingLib(false);
		}
	}, [onNotify]);
	import_react.useEffect(() => {
		refreshLibrary(false);
	}, [refreshLibrary]);
	import_react.useEffect(() => {
		const el = folderInputRef.current;
		if (!el) return;
		el.setAttribute("webkitdirectory", "");
		el.setAttribute("directory", "");
	}, [view]);
	import_react.useEffect(() => {
		setVisibleCount(PAGE_SIZE);
	}, [activeFolder, trackSearch]);
	const folderCounts = import_react.useMemo(() => {
		const map = /* @__PURE__ */ new Map();
		for (const t of tracks) if (t.folder) map.set(t.folder, (map.get(t.folder) ?? 0) + 1);
		return map;
	}, [tracks]);
	const allFolders = import_react.useMemo(() => {
		const set = new Set(customFolders);
		folderCounts.forEach((_cnt, folder) => set.add(folder));
		return Array.from(set);
	}, [customFolders, folderCounts]);
	const folderItems = import_react.useMemo(() => allFolders.map((f) => ({
		value: f,
		label: f
	})), [allFolders]);
	const targetImportFolder = activeFolder === "ALL" ? allFolders[0] ?? "Meine Musik" : activeFolder;
	const filteredTracks = import_react.useMemo(() => {
		const q = trackSearch.trim().toLowerCase();
		return tracks.filter((t) => {
			if (activeFolder !== "ALL" && t.folder !== activeFolder) return false;
			if (!q) return true;
			return t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.folder.toLowerCase().includes(q);
		});
	}, [
		tracks,
		activeFolder,
		trackSearch
	]);
	const visibleTracks = import_react.useMemo(() => filteredTracks.slice(0, visibleCount), [filteredTracks, visibleCount]);
	const handleImport = async (e, preserveRelative) => {
		const fileList = e.target.files ? Array.from(e.target.files) : [];
		e.target.value = "";
		if (!fileList.length) return;
		setImporting(true);
		setImportProgress({
			done: 0,
			total: fileList.length
		});
		try {
			const added = await importAudioFiles(fileList, targetImportFolder, preserveRelative, (done, total) => setImportProgress({
				done,
				total
			}), (id, duration) => {
				setTracks((prev) => prev.map((t) => t.id === id ? {
					...t,
					duration
				} : t));
			});
			if (added.length === 0) onNotify("Keine Audiodateien (MP3, M4A, WAV, OGG, FLAC…) gefunden.");
			else {
				const foundFolders = Array.from(new Set(added.map((t) => t.folder)));
				setCustomFolders((prev) => Array.from(/* @__PURE__ */ new Set([...prev, ...foundFolders])));
				await refreshLibrary(false);
				if (preserveRelative && foundFolders.length === 1) setActiveFolder(foundFolders[0]);
				onNotify(`${added.length} Titel sofort lokal gespeichert.`);
			}
		} catch {
			onNotify("Import fehlgeschlagen – evtl. ist der Gerätespeicher voll.");
		} finally {
			setImporting(false);
			setImportProgress(null);
		}
	};
	const handleCreateFolder = (e) => {
		e.preventDefault();
		const clean = newFolderName.trim();
		if (!clean) return;
		if (allFolders.includes(clean)) {
			setActiveFolder(clean);
			setNewFolderName("");
			return;
		}
		setCustomFolders((prev) => [...prev, clean]);
		setActiveFolder(clean);
		setNewFolderName("");
		onNotify(`Ordner „${clean}“ erstellt.`);
	};
	const handleRenameActiveFolder = async (e) => {
		e.preventDefault();
		if (activeFolder === "ALL") return;
		const next = renameDraft.trim();
		if (!next || next === activeFolder) {
			setRenamingFolder(false);
			return;
		}
		try {
			await renameMusicFolder(activeFolder, next);
			setCustomFolders((prev) => Array.from(new Set(prev.map((f) => f === activeFolder ? next : f))));
			tracks.forEach((t) => {
				if (t.folder === activeFolder) audioStore.syncUpdatedTrack(t.id, { folder: next });
			});
			setActiveFolder(next);
			setRenamingFolder(false);
			setRenameDraft("");
			await refreshLibrary();
			onNotify(`Ordner umbenannt in „${next}“.`);
		} catch {
			onNotify("Ordner konnte nicht umbenannt werden.");
		}
	};
	const handleDeleteActiveFolder = async () => {
		if (activeFolder === "ALL") return;
		try {
			const removedIds = await deleteMusicFolder(activeFolder);
			audioStore.syncRemovedTracks(removedIds);
			setCustomFolders((prev) => prev.filter((f) => f !== activeFolder));
			setActiveFolder("ALL");
			await refreshLibrary();
			onNotify(`Ordner entfernt (${removedIds.length} Titel gelöscht).`);
		} catch {
			onNotify("Ordner konnte nicht gelöscht werden.");
		}
	};
	const handleDeleteTrack = import_react.useCallback(async (id) => {
		try {
			await deleteTrackById(id);
			audioStore.syncRemovedTracks([id]);
			setTracks((prev) => prev.filter((t) => t.id !== id));
			onNotify("Titel gelöscht.");
		} catch {
			onNotify("Titel konnte nicht gelöscht werden.");
		}
	}, [onNotify]);
	const handleMoveTrack = import_react.useCallback(async (id, folder) => {
		try {
			await updateTrackMeta(id, { folder });
			audioStore.syncUpdatedTrack(id, { folder });
			setTracks((prev) => prev.map((t) => t.id === id ? {
				...t,
				folder
			} : t));
			onNotify(`Verschoben nach „${folder}“.`);
		} catch {
			onNotify("Verschieben fehlgeschlagen.");
		}
	}, [onNotify]);
	const filteredTracksRef = import_react.useRef(filteredTracks);
	filteredTracksRef.current = filteredTracks;
	const handleRowPlayToggle = import_react.useCallback((t) => {
		if (audioStore.getState().currentTrack?.id === t.id) audioStore.toggleTrackPlay();
		else audioStore.playTrack(t, filteredTracksRef.current);
	}, []);
	const handleAddPlaylist = (e) => {
		e.preventDefault();
		const cleanUrl = url.trim();
		if (!isSafeHttpUrl(cleanUrl)) {
			onNotify("Bitte gib eine gültige https:// URL ein.");
			return;
		}
		const platform = detectPlatform(cleanUrl);
		onAddPlaylist({
			id: uid(),
			title: title.trim() || `${PLATFORM_LABEL[platform]} Playlist`,
			url: cleanUrl,
			platform,
			createdAt: Date.now()
		});
		setTitle("");
		setUrl("");
		onNotify("Playlist gespeichert.");
	};
	const activeSoundMeta = import_react.useMemo(() => FOCUS_SOUNDS.find((s) => s.id === audio.activeSound) ?? null, [audio.activeSound]);
	const totalSize = import_react.useMemo(() => tracks.reduce((sum, t) => sum + (t.size || 0), 0), [tracks]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "glass-panel",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "lib-top",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "pill-badge",
					children: "100% Lokal & Privat"
				}), /* @__PURE__ */ import_jsx_runtime.jsx(SplitText, {
					text: "Musik & Fokus",
					className: "panel-title",
					tag: "h1"
				})] }), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "scroll-seg",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(SegmentedControl, {
						items: [
							{
								value: "player",
								label: "MP3 & Ordner"
							},
							{
								value: "sounds",
								label: "Fokus-Sounds"
							},
							{
								value: "playlists",
								label: "Playlists"
							}
						],
						value: view,
						onValueChange: (v) => setView(v)
					})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("input", {
				ref: filesInputRef,
				type: "file",
				accept: "audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac",
				multiple: true,
				hidden: true,
				onChange: (e) => void handleImport(e, false)
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("input", {
				ref: folderInputRef,
				type: "file",
				accept: "audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac",
				multiple: true,
				hidden: true,
				onChange: (e) => void handleImport(e, true)
			}),
			view === "player" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bento",
				"data-hi": "music:player",
				"data-hi-label": "Musik-Player",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
					className: "bento-card span-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "eyebrow",
								children: "Musik-Player"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "hint nomargin",
								children: [
									tracks.length,
									" Titel · ",
									formatFileSize(totalSize),
									" lokal"
								]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "player-now",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "player-art",
								"aria-hidden": "true",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Music2, { size: 28 })
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "player-info",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: audio.currentTrack ? audio.currentTrack.title : "Kein Titel ausgewählt" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: audio.currentTrack ? `${audio.currentTrack.artist} · ${audio.currentTrack.folder}` : "Wähle unten einen Titel oder füge MP3-Dateien / Ordner hinzu." })]
							})]
						}),
						audio.trackError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "status-banner err",
							children: audio.trackError
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(TrackSeekBar, { disabled: !audio.currentTrack }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "player-controls",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									variant: audio.shuffle ? "filled" : "glass",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Shuffle, { size: 15 }),
									"aria-label": "Zufallswiedergabe",
									onClick: () => audioStore.toggleShuffle()
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(SkipBack, { size: 16 }),
									"aria-label": "Vorheriger Titel",
									disabled: !tracks.length && !audio.currentTrack,
									onClick: () => audioStore.prevTrack()
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									variant: "filled",
									icon: audio.trackPlaying ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 18 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 18 }),
									"aria-label": audio.trackPlaying ? "Pausieren" : "Abspielen",
									disabled: !audio.currentTrack && filteredTracks.length === 0 && tracks.length === 0,
									onClick: () => {
										if (audio.currentTrack) audioStore.toggleTrackPlay();
										else {
											const first = filteredTracks[0] ?? tracks[0];
											if (first) audioStore.playTrack(first, filteredTracks.length ? filteredTracks : tracks);
										}
									},
									children: audio.trackLoading ? "Lädt…" : audio.trackPlaying ? "Pause" : "Abspielen"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(SkipForward, { size: 16 }),
									"aria-label": "Nächster Titel",
									disabled: !tracks.length && !audio.currentTrack,
									onClick: () => audioStore.nextTrack()
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									variant: audio.repeat !== "off" ? "filled" : "glass",
									icon: audio.repeat === "one" ? /* @__PURE__ */ import_jsx_runtime.jsx(Repeat1, { size: 15 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Repeat, { size: 15 }),
									"aria-label": `Wiederholen: ${audio.repeat}`,
									onClick: () => audioStore.cycleRepeat()
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "focus-slider",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									style: {
										textAlign: "left",
										minWidth: 74,
										display: "inline-flex",
										alignItems: "center",
										gap: 5
									},
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { size: 14 }), " Pegel"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Slider, {
									"aria-label": "Player-Lautstärke",
									min: 0,
									max: 100,
									step: 1,
									value: Math.round(audio.trackVolume * 100),
									onValueChange: (v) => audioStore.setTrackVolume(v / 100)
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [Math.round(audio.trackVolume * 100), "%"] })
							]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
					className: "bento-card span-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "eyebrow",
								children: "Musik-Ordner & MP3-Import"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bento-head-actions",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									variant: "filled",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Upload, { size: 14 }),
									disabled: importing,
									onClick: () => filesInputRef.current?.click(),
									children: importing ? importProgress ? `Import ${importProgress.done}/${importProgress.total}…` : "Importiert…" : "MP3s wählen"
								}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { size: 14 }),
									disabled: importing,
									onClick: () => folderInputRef.current?.click(),
									children: "Ordner importieren"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "folder-bar",
							role: "tablist",
							"aria-label": "Musik-Ordner",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								className: `preset-chip${activeFolder === "ALL" ? " is-active" : ""}`,
								onClick: () => setActiveFolder("ALL"),
								children: [
									"Alle (",
									tracks.length,
									")"
								]
							}), allFolders.map((folder) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								className: `preset-chip${activeFolder === folder ? " is-active" : ""}`,
								onClick: () => setActiveFolder(folder),
								children: [
									folder,
									" (",
									folderCounts.get(folder) ?? 0,
									")"
								]
							}, folder))]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							className: "quick-form",
							onSubmit: handleCreateFolder,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Neuen Ordner anlegen (z. B. Gym, Deutsch)…",
									value: newFolderName,
									onValueChange: setNewFolderName
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									type: "submit",
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(FolderPlus, { size: 14 }),
									children: "Ordner"
								}),
								activeFolder !== "ALL" && !renamingFolder && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									onClick: () => {
										setRenameDraft(activeFolder);
										setRenamingFolder(true);
									},
									children: "Umbenennen"
								}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									destructive: true,
									onClick: () => void handleDeleteActiveFolder(),
									children: "Löschen"
								})] })
							]
						}),
						activeFolder !== "ALL" && renamingFolder && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							className: "quick-form",
							onSubmit: (e) => void handleRenameActiveFolder(e),
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Neuer Ordnername…",
									value: renameDraft,
									onValueChange: setRenameDraft
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									type: "submit",
									size: "sm",
									variant: "filled",
									children: "Speichern"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									onClick: () => setRenamingFolder(false),
									children: "Abbrechen"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							type: "search",
							placeholder: "Titel, Interpret oder Ordner suchen…",
							value: trackSearch,
							onValueChange: setTrackSearch
						}),
						loadingLib ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "empty",
							children: "Lade lokale Musikbibliothek…"
						}) : filteredTracks.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "empty",
							children: tracks.length === 0 ? "Noch keine MP3s im Ordner. Tippe oben auf „MP3s wählen“ oder „Ordner importieren“ — alles bleibt 100% privat auf deinem Handy." : "Keine passenden Titel in diesem Ordner gefunden."
						}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "task-list scroll",
							children: visibleTracks.map((t) => {
								const isCurrent = audio.currentTrack?.id === t.id;
								return /* @__PURE__ */ import_jsx_runtime.jsx(TrackRow, {
									track: t,
									isCurrent,
									isPlaying: isCurrent && audio.trackPlaying,
									onPlayToggle: handleRowPlayToggle,
									onMoveClick: setMoveTarget,
									onDelete: (id) => void handleDeleteTrack(id)
								}, t.id);
							})
						}), filteredTracks.length > visibleCount && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							className: "track-load-more",
							onClick: () => setVisibleCount((c) => c + PAGE_SIZE),
							children: [
								"Weitere ",
								Math.min(PAGE_SIZE, filteredTracks.length - visibleCount),
								" von ",
								filteredTracks.length - visibleCount,
								" Titeln anzeigen"
							]
						})] }),
						moveTarget && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "gp-overlay",
							role: "dialog",
							"aria-modal": "true",
							"aria-label": "Ordner wählen",
							onClick: () => setMoveTarget(null),
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "gp-sheet",
								onClick: (e) => e.stopPropagation(),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "gp-head",
									children: /* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: ["Verschieben: ", moveTarget.title] })
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "gp-list",
									children: folderItems.map((item) => {
										const active = item.value === moveTarget.folder;
										return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											className: `gp-option${active ? " is-active" : ""}`,
											onClick: () => {
												const id = moveTarget.id;
												setMoveTarget(null);
												if (!active) handleMoveTrack(id, item.value);
											},
											children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: item.label })
										}, item.value);
									})
								})]
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "hint nomargin",
							children: "Datenschutz: Alle importierten MP3-Dateien werden ausschließlich lokal auf diesem Gerät gespeichert (IndexedDB) und niemals hochgeladen."
						})
					]
				})]
			}),
			view === "sounds" && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "bento",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
					className: "bento-card span-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "eyebrow",
								children: "Offline Fokus-Sounds"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bento-head-actions",
								children: [activeSoundMeta && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
									size: "sm",
									variant: audio.playing ? "filled" : "glass",
									icon: audio.playing ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 14 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 14 }),
									onClick: () => audioStore.togglePlay(),
									children: [
										activeSoundMeta.label,
										" ",
										audio.playing ? "pausieren" : "abspielen"
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "hint nomargin",
									style: {
										display: "inline-flex",
										alignItems: "center",
										gap: 6
									},
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { size: 14 }),
										" ",
										Math.round(audio.masterVolume * 100),
										"%"
									]
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "focus-slider",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									style: {
										textAlign: "left",
										minWidth: 74
									},
									children: "Lautstärke"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Slider, {
									"aria-label": "Gesamtlautstärke",
									min: 0,
									max: 100,
									step: 1,
									value: Math.round(audio.masterVolume * 100),
									onValueChange: (v) => audioStore.setMasterVolume(v / 100)
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [Math.round(audio.masterVolume * 100), "%"] })
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "music-grid",
							children: FOCUS_SOUNDS.map((sound) => {
								const isPlaying = audio.activeSound === sound.id && audio.playing;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: `music-card${isPlaying ? " is-playing" : ""}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "music-card-top",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "music-card-meta",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: sound.label }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: sound.subtitle })]
										}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
											size: "sm",
											variant: isPlaying ? "filled" : "glass",
											icon: isPlaying ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { size: 14 }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { size: 14 }),
											"aria-label": isPlaying ? `${sound.label} pausieren` : `${sound.label} starten`,
											onClick: () => audioStore.playSound(sound.id)
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "focus-slider",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												style: {
													textAlign: "left",
													minWidth: 42
												},
												children: "Pegel"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx(Slider, {
												"aria-label": `${sound.label} Pegel`,
												min: 0,
												max: 100,
												step: 1,
												value: Math.round((audio.levels[sound.id] ?? .5) * 100),
												onValueChange: (v) => audioStore.setSoundLevel(sound.id, v / 100)
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [Math.round((audio.levels[sound.id] ?? .5) * 100), "%"] })
										]
									})]
								}, sound.id);
							})
						})
					]
				})
			}),
			view === "playlists" && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "bento",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
					className: "bento-card span-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "eyebrow",
								children: "Eigene Playlists"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "hint nomargin",
								style: {
									display: "inline-flex",
									alignItems: "center",
									gap: 6
								},
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(Headphones, { size: 14 }),
									" ",
									playlists.length,
									" gespeichert"
								]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							className: "fin-form watch",
							onSubmit: handleAddPlaylist,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Playlist-URL (Spotify, Apple Music, YouTube…)",
									value: url,
									onValueChange: setUrl
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Name (optional)",
									value: title,
									onValueChange: setTitle
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									type: "submit",
									variant: "filled",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 15 }),
									children: "Hinzufügen"
								})
							]
						}),
						playlists.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "empty",
							children: "Noch keine Playlist gespeichert. Füge oben einen Link von Spotify, Apple Music, YouTube oder YouTube Music ein."
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "task-list",
							children: playlists.map((item) => {
								const embedUrl = toEmbedUrl(item.url, item.platform);
								const isOpen = activeEmbedId === item.id;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
									className: "playlist-item",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "playlist-row",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pos-name",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: item.title }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: PLATFORM_LABEL[item.platform] })]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "bento-head-actions",
											children: [
												embedUrl && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													size: "sm",
													variant: isOpen ? "filled" : "glass",
													onClick: () => setActiveEmbedId(isOpen ? null : item.id),
													children: isOpen ? "Player schließen" : "Einbetten"
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
													href: item.url,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "glass-tag",
													style: {
														display: "inline-flex",
														alignItems: "center",
														gap: 5,
														textDecoration: "none"
													},
													children: [/* @__PURE__ */ import_jsx_runtime.jsx(ExternalLink, { size: 12 }), " Öffnen"]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
													size: "sm",
													icon: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 14 }),
													"aria-label": "Playlist löschen",
													onClick: () => {
														if (activeEmbedId === item.id) setActiveEmbedId(null);
														onRemovePlaylist(item.id);
													}
												})
											]
										})]
									}), isOpen && embedUrl && /* @__PURE__ */ import_jsx_runtime.jsx("iframe", {
										src: embedUrl,
										title: item.title,
										className: "playlist-embed",
										loading: "lazy",
										allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
										referrerPolicy: "strict-origin-when-cross-origin",
										sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups"
									})]
								}, item.id);
							})
						})
					]
				})
			})
		]
	});
});
export { MusicTab as default };
