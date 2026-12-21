import { B as Checkbox, C as hapticTap, D as Timer, E as Trash2, G as Select, H as Input, I as GraduationCap, J as require_react, L as createLucideIcon, M as Plus, O as Sparkles, V as Glass, W as SegmentedControl, i as todayStr, q as require_jsx_runtime, t as addDaysYmd, z as Button } from "./index-udtUZWi8.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CalendarDays = createLucideIcon("calendar-days", [
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "4",
		rx: "2",
		key: "1hopcy"
	}],
	["path", {
		d: "M3 10h18",
		key: "8toen8"
	}],
	["path", {
		d: "M8 14h.01",
		key: "6423bh"
	}],
	["path", {
		d: "M12 14h.01",
		key: "1etili"
	}],
	["path", {
		d: "M16 14h.01",
		key: "1gbofw"
	}],
	["path", {
		d: "M8 18h.01",
		key: "lrp35t"
	}],
	["path", {
		d: "M12 18h.01",
		key: "mhygvu"
	}],
	["path", {
		d: "M16 18h.01",
		key: "kzsmim"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronLeft = createLucideIcon("chevron-left", [["path", {
	d: "m15 18-6-6 6-6",
	key: "1wnfg3"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronRight = createLucideIcon("chevron-right", [["path", {
	d: "m9 18 6-6-6-6",
	key: "mthhwq"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Clock = createLucideIcon("clock", [["path", {
	d: "M12 6v6l4 2",
	key: "mmk7yg"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
// src/components/CalendarTab.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var SCHOOL_DAYS = [
	{
		value: 1,
		short: "Mo",
		label: "Montag"
	},
	{
		value: 2,
		short: "Di",
		label: "Dienstag"
	},
	{
		value: 3,
		short: "Mi",
		label: "Mittwoch"
	},
	{
		value: 4,
		short: "Do",
		label: "Donnerstag"
	},
	{
		value: 5,
		short: "Fr",
		label: "Freitag"
	}
];
var LESSON_COLORS = [
	"#8b7bff",
	"#38bdf8",
	"#4ade80",
	"#fbbf24",
	"#fb7185",
	"#f472b6"
];
function currentWeekdayNum() {
	const g = (/* @__PURE__ */ new Date()).getDay();
	return g >= 1 && g <= 5 ? g : 1;
}
function nowHhMm() {
	const d = /* @__PURE__ */ new Date();
	return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
var WEEKDAYS = [
	"Mo",
	"Di",
	"Mi",
	"Do",
	"Fr",
	"Sa",
	"So"
];
var CATEGORY_ITEMS = [
	{
		value: "school",
		label: "Schule"
	},
	{
		value: "private",
		label: "Privat"
	},
	{
		value: "focus",
		label: "Lernen & Fokus"
	},
	{
		value: "finance",
		label: "Finanzen"
	}
];
var CATEGORY_LABEL = {
	school: "Schule",
	private: "Privat",
	focus: "Fokus",
	finance: "Finanzen"
};
function toYmd(year, monthIdx, day) {
	const dt = new Date(year, monthIdx, day);
	return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
function formatDayHeading(ymd) {
	const [y, m, d] = ymd.split("-").map(Number);
	if (!y || !m || !d) return ymd;
	return new Date(y, m - 1, d).toLocaleDateString("de-AT", {
		weekday: "long",
		day: "numeric",
		month: "long"
	});
}
function formatShortDate(ymd) {
	const [y, m, d] = ymd.split("-").map(Number);
	if (!y || !m || !d) return ymd;
	return new Date(y, m - 1, d).toLocaleDateString("de-AT", {
		weekday: "short",
		day: "numeric",
		month: "short"
	});
}
var CalendarTab = import_react.memo(function CalendarTab({ events, tasks, homework, exams, timetable, initialView = "month", onAddEvent, onRemoveEvent, onAddLesson, onRemoveLesson, onToggleTask, onToggleHomework, onOpenExamPlan, onStartFocus }) {
	const today = todayStr();
	const now = /* @__PURE__ */ new Date();
	const [view, setView] = import_react.useState(initialView);
	const [cursorYear, setCursorYear] = import_react.useState(now.getFullYear());
	const [cursorMonth, setCursorMonth] = import_react.useState(now.getMonth());
	const [selectedDay, setSelectedDay] = import_react.useState(today);
	const [planDay, setPlanDay] = import_react.useState(() => currentWeekdayNum());
	const [lessonFormOpen, setLessonFormOpen] = import_react.useState(false);
	const [lessonSubject, setLessonSubject] = import_react.useState("");
	const [lessonStart, setLessonStart] = import_react.useState("08:00");
	const [lessonEnd, setLessonEnd] = import_react.useState("08:50");
	const [lessonRoom, setLessonRoom] = import_react.useState("");
	const [lessonTeacher, setLessonTeacher] = import_react.useState("");
	const [lessonColor, setLessonColor] = import_react.useState(LESSON_COLORS[0]);
	const [formOpen, setFormOpen] = import_react.useState(false);
	const [title, setTitle] = import_react.useState("");
	const [startTime, setStartTime] = import_react.useState("");
	const [endTime, setEndTime] = import_react.useState("");
	const [category, setCategory] = import_react.useState("school");
	const [notes, setNotes] = import_react.useState("");
	const monthLabel = import_react.useMemo(() => {
		return new Date(cursorYear, cursorMonth, 1).toLocaleDateString("de-AT", {
			month: "long",
			year: "numeric"
		});
	}, [cursorYear, cursorMonth]);
	const byDay = import_react.useMemo(() => {
		const map = /* @__PURE__ */ new Map();
		const ensure = (d) => {
			let bucket = map.get(d);
			if (!bucket) {
				bucket = {
					events: [],
					exams: [],
					homework: [],
					tasks: []
				};
				map.set(d, bucket);
			}
			return bucket;
		};
		events.forEach((ev) => {
			if (ev.date) ensure(ev.date).events.push(ev);
		});
		exams.forEach((ex) => {
			if (ex.date) ensure(ex.date).exams.push(ex);
		});
		homework.forEach((hw) => {
			if (hw.due) ensure(hw.due).homework.push(hw);
		});
		tasks.forEach((t) => {
			if (t.due) ensure(t.due).tasks.push(t);
		});
		map.forEach((bucket) => {
			bucket.events.sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));
		});
		return map;
	}, [
		events,
		exams,
		homework,
		tasks
	]);
	const monthCells = import_react.useMemo(() => {
		const offset = (new Date(cursorYear, cursorMonth, 1).getDay() + 6) % 7;
		const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();
		const total = Math.ceil((offset + daysInMonth) / 7) * 7;
		const cells = [];
		for (let i = 0; i < total; i++) {
			const dayDelta = i - offset + 1;
			const dt = new Date(cursorYear, cursorMonth, dayDelta);
			cells.push({
				ymd: toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate()),
				dayNum: dt.getDate(),
				inMonth: dt.getMonth() === cursorMonth
			});
		}
		return cells;
	}, [cursorYear, cursorMonth]);
	const weekDays = import_react.useMemo(() => {
		const list = [];
		for (let i = 0; i < 7; i++) list.push(addDaysYmd(selectedDay, i));
		return list;
	}, [selectedDay]);
	const selectedBucket = byDay.get(selectedDay) ?? {
		events: [],
		exams: [],
		homework: [],
		tasks: []
	};
	const selectedTotal = selectedBucket.events.length + selectedBucket.exams.length + selectedBucket.homework.length + selectedBucket.tasks.length;
	const goMonth = (delta) => {
		const dt = new Date(cursorYear, cursorMonth + delta, 1);
		setCursorYear(dt.getFullYear());
		setCursorMonth(dt.getMonth());
	};
	const jumpToday = () => {
		const d = /* @__PURE__ */ new Date();
		setCursorYear(d.getFullYear());
		setCursorMonth(d.getMonth());
		setSelectedDay(todayStr());
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		const clean = title.trim();
		if (!clean) return;
		onAddEvent({
			title: clean,
			date: selectedDay,
			...startTime ? { startTime } : {},
			...endTime ? { endTime } : {},
			category,
			...notes.trim() ? { notes: notes.trim() } : {}
		});
		setTitle("");
		setStartTime("");
		setEndTime("");
		setNotes("");
		setFormOpen(false);
	};
	const dayLessons = import_react.useMemo(() => timetable.filter((l) => l.day === planDay).sort((a, b) => a.startTime.localeCompare(b.startTime)), [timetable, planDay]);
	const todayWeekday = currentWeekdayNum();
	const isTodayWeekend = (/* @__PURE__ */ new Date()).getDay() === 0 || (/* @__PURE__ */ new Date()).getDay() === 6;
	const hhmm = nowHhMm();
	const handleAddLesson = (e) => {
		e.preventDefault();
		const cleanSubj = lessonSubject.trim();
		if (!cleanSubj || !lessonStart || !lessonEnd) return;
		onAddLesson({
			day: planDay,
			subject: cleanSubj,
			startTime: lessonStart,
			endTime: lessonEnd,
			...lessonRoom.trim() ? { room: lessonRoom.trim() } : {},
			...lessonTeacher.trim() ? { teacher: lessonTeacher.trim() } : {},
			color: lessonColor
		});
		hapticTap();
		const [eh, em] = lessonEnd.split(":").map(Number);
		if (Number.isFinite(eh) && Number.isFinite(em)) {
			const nextStartMin = eh * 60 + em + 5;
			const nextEndMin = nextStartMin + 50;
			const fmt = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
			setLessonStart(fmt(nextStartMin));
			setLessonEnd(fmt(nextEndMin));
		}
		setLessonSubject("");
		setLessonRoom("");
		setLessonTeacher("");
		setLessonFormOpen(false);
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "bento",
		"data-hi": "library:calendar",
		"data-hi-label": "Kalender",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
			className: "bento-card span-2",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "cal-header",
					children: [view !== "plan" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "cal-nav",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								size: "sm",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronLeft, { size: 15 }),
								"aria-label": view === "month" ? "Vorheriger Monat" : "7 Tage zurück",
								onClick: () => view === "month" ? goMonth(-1) : setSelectedDay(addDaysYmd(selectedDay, -7))
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: view === "month" ? monthLabel : `${formatShortDate(weekDays[0])} – ${formatShortDate(weekDays[6])}` }),
							/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								size: "sm",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, { size: 15 }),
								"aria-label": view === "month" ? "Nächster Monat" : "7 Tage vor",
								onClick: () => view === "month" ? goMonth(1) : setSelectedDay(addDaysYmd(selectedDay, 7))
							})
						]
					}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "cal-nav",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(GraduationCap, {
							size: 18,
							color: "var(--accent)"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: ["Stundenplan · ", SCHOOL_DAYS.find((d) => d.value === planDay)?.label] })]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head-actions",
						children: [view !== "plan" && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							size: "sm",
							onClick: jumpToday,
							children: "Heute"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "scroll-seg",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(SegmentedControl, {
								items: [
									{
										value: "month",
										label: "Monat"
									},
									{
										value: "week",
										label: "Woche"
									},
									{
										value: "plan",
										label: "Plan"
									}
								],
								value: view,
								onValueChange: (v) => {
									hapticTap();
									setView(v);
								}
							})
						})]
					})]
				}),
				view !== "plan" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "cal-legend",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot event" }), " Termin"] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot exam" }), " Prüfung"] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot hw" }), " Hausaufgabe"] }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot task" }), " Aufgabe"] })
					]
				}),
				view === "plan" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "timetable-wrap",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "timetable-days",
							role: "tablist",
							"aria-label": "Wochentag",
							children: SCHOOL_DAYS.map((d) => {
								const count = timetable.filter((l) => l.day === d.value).length;
								const isTodayCol = !isTodayWeekend && d.value === todayWeekday;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									role: "tab",
									"aria-selected": planDay === d.value,
									className: `timetable-day${planDay === d.value ? " is-active" : ""}${isTodayCol ? " is-today" : ""}`,
									onClick: () => {
										hapticTap();
										setPlanDay(d.value);
									},
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: d.short }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: count })]
								}, d.value);
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "hint nomargin",
								children: dayLessons.length === 0 ? "Freier Tag / noch nichts eingetragen" : `${dayLessons.length} Stunden`
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								size: "sm",
								variant: lessonFormOpen ? "glass" : "filled",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 14 }),
								onClick: () => setLessonFormOpen((o) => !o),
								children: lessonFormOpen ? "Schließen" : "Stunde"
							})]
						}),
						lessonFormOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							className: "cal-form",
							onSubmit: handleAddLesson,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Fach (z. B. Mathe, AM, FSST, POS)…",
									value: lessonSubject,
									onValueChange: setLessonSubject
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "cal-form-row",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
											type: "time",
											size: "sm",
											"aria-label": "Beginn",
											value: lessonStart,
											onValueChange: setLessonStart
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
											type: "time",
											size: "sm",
											"aria-label": "Ende",
											value: lessonEnd,
											onValueChange: setLessonEnd
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
											size: "sm",
											placeholder: "Raum (z. B. R204)",
											value: lessonRoom,
											onValueChange: setLessonRoom
										})
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									placeholder: "Lehrer / Notiz (optional)",
									value: lessonTeacher,
									onValueChange: setLessonTeacher
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "accent-row",
									children: LESSON_COLORS.map((hex) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										className: "swatch",
										"aria-label": `Farbe ${hex}`,
										style: {
											background: hex,
											outline: lessonColor === hex ? "2px solid #fff" : "none",
											outlineOffset: 2
										},
										onClick: () => setLessonColor(hex)
									}, hex))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									type: "submit",
									variant: "filled",
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 14 }),
									children: "Stunde speichern"
								})
							]
						}),
						dayLessons.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
							className: "task-list",
							children: dayLessons.map((lesson) => {
								const isNow = !isTodayWeekend && planDay === todayWeekday && lesson.startTime <= hhmm && hhmm < lesson.endTime;
								const isPast = !isTodayWeekend && planDay === todayWeekday && hhmm >= lesson.endTime;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
									className: `lesson-row${isNow ? " is-now" : ""}${isPast ? " is-past" : ""}`,
									style: { borderLeftColor: lesson.color || "var(--accent)" },
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "lesson-time",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: lesson.startTime }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: lesson.endTime })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "pos-name",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [lesson.subject, isNow && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "due-chip today",
												style: { marginLeft: 8 },
												children: "Jetzt"
											})] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: [lesson.room ? `Raum ${lesson.room}` : "", lesson.teacher || ""].filter(Boolean).join(" · ") || "—" })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
											size: "sm",
											icon: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 14 }),
											"aria-label": `${lesson.subject} löschen`,
											onClick: () => onRemoveLesson(lesson.id)
										})
									]
								}, lesson.id);
							})
						})
					]
				}) : view === "month" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "cal-grid",
					role: "grid",
					"aria-label": `Kalender ${monthLabel}`,
					children: [WEEKDAYS.map((wd) => /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "cal-weekday",
						children: wd
					}, wd)), monthCells.map((cell) => {
						const bucket = byDay.get(cell.ymd);
						const isToday = cell.ymd === today;
						const isSel = cell.ymd === selectedDay;
						const hasEvent = Boolean(bucket?.events.length);
						const hasExam = Boolean(bucket?.exams.length);
						const hasHw = Boolean(bucket?.homework.length);
						const hasTask = Boolean(bucket?.tasks.length);
						const count = (bucket?.events.length ?? 0) + (bucket?.exams.length ?? 0) + (bucket?.homework.length ?? 0) + (bucket?.tasks.length ?? 0);
						return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							className: `cal-cell${cell.inMonth ? "" : " is-out"}${isToday ? " is-today" : ""}${isSel ? " is-selected" : ""}`,
							"aria-label": `${formatDayHeading(cell.ymd)}${count ? `, ${count} Einträge` : ""}`,
							"aria-pressed": isSel,
							onClick: () => setSelectedDay(cell.ymd),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "cal-num",
								children: cell.dayNum
							}), (hasEvent || hasExam || hasHw || hasTask) && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "cal-dots",
								"aria-hidden": "true",
								children: [
									hasEvent && /* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot event" }),
									hasExam && /* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot exam" }),
									hasHw && /* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot hw" }),
									hasTask && /* @__PURE__ */ import_jsx_runtime.jsx("i", { className: "cal-dot task" })
								]
							})]
						}, cell.ymd);
					})]
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
					className: "week-list",
					children: weekDays.map((ymd) => {
						const bucket = byDay.get(ymd);
						const isToday = ymd === today;
						const isSel = ymd === selectedDay;
						const total = (bucket?.events.length ?? 0) + (bucket?.exams.length ?? 0) + (bucket?.homework.length ?? 0) + (bucket?.tasks.length ?? 0);
						return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: `week-row${isToday ? " is-today" : ""}${isSel ? " is-selected" : ""}`,
							onClick: () => setSelectedDay(ymd),
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "week-row-head",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [formatShortDate(ymd), isToday && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "due-chip soon",
									style: { marginLeft: 8 },
									children: "Heute"
								})] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "hint nomargin",
									children: total === 0 ? "Frei" : `${total} Einträge`
								})]
							}), total > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "week-tags",
								children: [
									bucket?.events.map((ev) => /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "cal-pill event",
										children: [ev.startTime ? `${ev.startTime} ` : "", ev.title]
									}, ev.id)),
									bucket?.exams.map((ex) => /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "cal-pill exam",
										children: ["Prüfung: ", ex.title]
									}, ex.id)),
									bucket?.homework.map((hw) => /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: `cal-pill hw${hw.done ? " is-done" : ""}`,
										children: ["HA: ", hw.title]
									}, hw.id)),
									bucket?.tasks.map((t) => /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: `cal-pill task${t.done ? " is-done" : ""}`,
										children: t.title
									}, t.id))
								]
							})]
						}, ymd);
					})
				})
			]
		}), view !== "plan" && /* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
			className: "bento-card span-2",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bento-head",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 8
						},
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CalendarDays, {
							size: 16,
							color: "var(--accent)"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "eyebrow",
							children: selectedDay === today ? `Heute · ${formatDayHeading(selectedDay)}` : formatDayHeading(selectedDay)
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head-actions",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							size: "sm",
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Timer, { size: 14 }),
							onClick: onStartFocus,
							children: "Fokus starten"
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							size: "sm",
							variant: formOpen ? "glass" : "filled",
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 14 }),
							onClick: () => setFormOpen((o) => !o),
							children: formOpen ? "Schließen" : "Neuer Termin"
						})]
					})]
				}),
				formOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					className: "cal-form",
					onSubmit: handleSubmit,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							placeholder: "Titel (z. B. Lerngruppe Mathe, Zahnarzt, Training)…",
							value: title,
							onValueChange: setTitle
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "cal-form-row",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									type: "time",
									size: "sm",
									"aria-label": "Startzeit",
									value: startTime,
									onValueChange: setStartTime
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									type: "time",
									size: "sm",
									"aria-label": "Endzeit",
									value: endTime,
									onValueChange: setEndTime
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Select, {
									size: "sm",
									"aria-label": "Kategorie",
									items: CATEGORY_ITEMS,
									value: category,
									onValueChange: (v) => setCategory(v)
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							placeholder: "Notiz / Ort (optional)",
							value: notes,
							onValueChange: setNotes
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "bento-head-actions",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								type: "submit",
								variant: "filled",
								size: "sm",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 14 }),
								children: [
									"Termin am ",
									formatShortDate(selectedDay),
									" speichern"
								]
							})
						})
					]
				}),
				selectedTotal === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "empty",
					children: "Keine Termine, Prüfungen oder fälligen Aufgaben an diesem Tag."
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs("ul", {
					className: "task-list",
					children: [
						selectedBucket.exams.map((ex) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: "cal-agenda-row is-exam",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "cal-dot exam",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pos-name",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: ex.title }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
										"Prüfung · ",
										ex.subject,
										ex.topic ? ` · ${ex.topic}` : ""
									] })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { size: 13 }),
									onClick: () => onOpenExamPlan(ex),
									children: "Lernplan"
								})
							]
						}, `ex-${ex.id}`)),
						selectedBucket.events.map((ev) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: "cal-agenda-row",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "cal-dot event",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pos-name",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: ev.title }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
										ev.startTime && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "cal-time",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx(Clock, { size: 11 }),
												" ",
												ev.startTime,
												ev.endTime ? `–${ev.endTime}` : "",
												" ·",
												" "
											]
										}),
										CATEGORY_LABEL[ev.category],
										ev.notes ? ` · ${ev.notes}` : ""
									] })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
									size: "sm",
									icon: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 14 }),
									"aria-label": `Termin ${ev.title} löschen`,
									onClick: () => onRemoveEvent(ev.id)
								})
							]
						}, `ev-${ev.id}`)),
						selectedBucket.homework.map((hw) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: `cal-agenda-row${hw.done ? " is-done" : ""}`,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Checkbox, {
									checked: hw.done,
									onCheckedChange: () => onToggleHomework(hw.id),
									"aria-label": `${hw.title} erledigt`
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pos-name",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: hw.done ? "strike" : "",
										children: hw.title
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Hausaufgabe · ", hw.subject] })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "cal-dot hw",
									"aria-hidden": "true"
								})
							]
						}, `hw-${hw.id}`)),
						selectedBucket.tasks.map((t) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: `cal-agenda-row${t.done ? " is-done" : ""}`,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Checkbox, {
									checked: t.done,
									onCheckedChange: () => onToggleTask(t.id),
									"aria-label": `${t.title} erledigt`
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pos-name",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: t.done ? "strike" : "",
										children: t.title
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Aufgabe" })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "cal-dot task",
									"aria-hidden": "true"
								})
							]
						}, `t-${t.id}`))
					]
				})
			]
		})]
	});
});
export { CalendarTab as default };
