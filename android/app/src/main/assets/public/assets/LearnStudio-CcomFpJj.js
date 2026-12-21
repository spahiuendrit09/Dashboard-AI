import { $ as require_react, A as Timer, G as Button, P as RotateCcw, Q as require_jsx_runtime, T as hapticSuccess, U as createLucideIcon, Y as Progress, Z as Slider, i as todayStr, j as Sparkles, n as daysUntilYmd, q as Glass, r as fmtMinutes, s as GlassSelect, t as addDaysYmd, w as hapticError } from "./index-BEaIuDkb.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BrainCircuit = createLucideIcon("brain-circuit", [
	["path", {
		d: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z",
		key: "l5xja"
	}],
	["path", {
		d: "M9 13a4.5 4.5 0 0 0 3-4",
		key: "10igwf"
	}],
	["path", {
		d: "M6.003 5.125A3 3 0 0 0 6.401 6.5",
		key: "105sqy"
	}],
	["path", {
		d: "M3.477 10.896a4 4 0 0 1 .585-.396",
		key: "ql3yin"
	}],
	["path", {
		d: "M6 18a4 4 0 0 1-1.967-.516",
		key: "2e4loj"
	}],
	["path", {
		d: "M12 13h4",
		key: "1ku699"
	}],
	["path", {
		d: "M12 18h6a2 2 0 0 1 2 2v1",
		key: "105ag5"
	}],
	["path", {
		d: "M12 8h8",
		key: "1lhi5i"
	}],
	["path", {
		d: "M16 8V5a2 2 0 0 1 2-2",
		key: "u6izg6"
	}],
	["circle", {
		cx: "16",
		cy: "13",
		r: ".5",
		key: "ry7gng"
	}],
	["circle", {
		cx: "18",
		cy: "3",
		r: ".5",
		key: "1aiba7"
	}],
	["circle", {
		cx: "20",
		cy: "21",
		r: ".5",
		key: "yhc1fs"
	}],
	["circle", {
		cx: "20",
		cy: "8",
		r: ".5",
		key: "1e43v0"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Flame = createLucideIcon("flame", [["path", {
	d: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
	key: "1slcih"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Target = createLucideIcon("target", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["circle", {
		cx: "12",
		cy: "12",
		r: "6",
		key: "1vlfrh"
	}],
	["circle", {
		cx: "12",
		cy: "12",
		r: "2",
		key: "1c9p78"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trophy = createLucideIcon("trophy", [
	["path", {
		d: "M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978",
		key: "1n3hpd"
	}],
	["path", {
		d: "M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978",
		key: "rfe1zi"
	}],
	["path", {
		d: "M18 9h1.5a1 1 0 0 0 0-5H18",
		key: "7xy6bh"
	}],
	["path", {
		d: "M4 22h16",
		key: "57wxv0"
	}],
	["path", {
		d: "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z",
		key: "1mhfuq"
	}],
	["path", {
		d: "M6 9H4.5a1 1 0 0 1 0-5H6",
		key: "tex48p"
	}]
]);
// src/components/LearnStudio.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function shuffle(arr) {
	const copy = [...arr];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}
function buildChoices(card, allCards) {
	const distractors = shuffle(Array.from(new Set(allCards.filter((c) => c.id !== card.id && c.back.trim() && c.back.trim() !== card.back.trim()).map((c) => c.back.trim())))).slice(0, 3);
	return shuffle([card.back.trim(), ...distractors]);
}
var LearnStudio = import_react.memo(function LearnStudio({ cards, exams, focusLog, focusHistory, focusDailyGoal, onChangeDailyGoal, onRateCard, onStartFocus, onOpenCards, onAskAiQuiz }) {
	const today = todayStr();
	const [subject, setSubject] = import_react.useState("all");
	const [quiz, setQuiz] = import_react.useState(null);
	const todayMinutes = import_react.useMemo(() => {
		const fromLog = focusLog.date === today ? focusLog.minutes : 0;
		return Math.max(fromLog, focusHistory[today] ?? 0);
	}, [
		focusLog,
		focusHistory,
		today
	]);
	const goalPct = Math.min(100, Math.round(todayMinutes / Math.max(15, focusDailyGoal) * 100));
	const weekBars = import_react.useMemo(() => {
		const list = [];
		for (let offset = -6; offset <= 0; offset++) {
			const ymd = addDaysYmd(today, offset);
			const [y, m, d] = ymd.split("-").map(Number);
			const label = new Date(y, m - 1, d).toLocaleDateString("de-AT", { weekday: "short" }).slice(0, 2);
			const minutes = offset === 0 ? todayMinutes : focusHistory[ymd] ?? 0;
			list.push({
				ymd,
				label,
				minutes,
				isToday: offset === 0
			});
		}
		return list;
	}, [
		focusHistory,
		today,
		todayMinutes
	]);
	const maxWeekMin = Math.max(focusDailyGoal, ...weekBars.map((b) => b.minutes), 15);
	const dueCount = import_react.useMemo(() => {
		const now = Date.now();
		return cards.filter((c) => !c.dueAt || c.dueAt <= now).length;
	}, [cards]);
	const subjects = import_react.useMemo(() => {
		return [{
			value: "all",
			label: "Alle Fächer"
		}, ...Array.from(new Set(cards.map((c) => c.subject))).sort().map((s) => ({
			value: s,
			label: s
		}))];
	}, [cards]);
	const poolCards = import_react.useMemo(() => subject === "all" ? cards : cards.filter((c) => c.subject === subject), [cards, subject]);
	const canQuiz = poolCards.length >= 2 && cards.length >= 2;
	const upcomingExams = import_react.useMemo(() => {
		return [...exams].map((ex) => ({
			ex,
			days: daysUntilYmd(ex.date)
		})).filter((x) => x.days !== null && x.days >= 0).sort((a, b) => (a.days ?? 999) - (b.days ?? 999)).slice(0, 4);
	}, [exams]);
	const startQuiz = (specificIds) => {
		const source = specificIds ? cards.filter((c) => specificIds.includes(c.id)) : shuffle(poolCards).slice(0, 10);
		if (!source.length) return;
		const first = source[0];
		setQuiz({
			ids: source.map((c) => c.id),
			index: 0,
			selected: null,
			wrongIds: [],
			correctCount: 0,
			choices: buildChoices(first, cards)
		});
	};
	const activeCard = quiz && quiz.index < quiz.ids.length ? cards.find((c) => c.id === quiz.ids[quiz.index]) ?? null : null;
	const chooseAnswer = (choice) => {
		if (!quiz || !activeCard || quiz.selected !== null) return;
		const isCorrect = choice === activeCard.back.trim();
		if (isCorrect) hapticSuccess();
		else hapticError();
		onRateCard(activeCard.id, isCorrect ? "good" : "again");
		setQuiz({
			...quiz,
			selected: choice,
			correctCount: quiz.correctCount + (isCorrect ? 1 : 0),
			wrongIds: isCorrect ? quiz.wrongIds : [...quiz.wrongIds, activeCard.id]
		});
	};
	const nextQuestion = () => {
		if (!quiz) return;
		const nextIdx = quiz.index + 1;
		if (nextIdx >= quiz.ids.length) {
			setQuiz({
				...quiz,
				index: nextIdx,
				selected: null,
				choices: []
			});
			return;
		}
		const nextCard = cards.find((c) => c.id === quiz.ids[nextIdx]);
		setQuiz({
			...quiz,
			index: nextIdx,
			selected: null,
			choices: nextCard ? buildChoices(nextCard, cards) : []
		});
	};
	const recommendedMin = (ex, days) => {
		const totalNeeded = Math.max(10, 100 - (ex.progress ?? 0)) * 1.8;
		if (days <= 0) return Math.min(180, Math.round(totalNeeded));
		return Math.min(120, Math.max(15, Math.round(totalNeeded / days)));
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "bento",
		"data-hi": "school:learn",
		"data-hi-label": "Lern-Werkstatt",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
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
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Target, {
								size: 16,
								color: "var(--accent)"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "eyebrow",
								children: "Lern-Status & Tagesziel"
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							size: "sm",
							variant: "filled",
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Timer, { size: 14 }),
							onClick: onStartFocus,
							children: "Fokus-Timer"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "stat-row",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "stat-label",
										children: "Heute"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("strong", {
										className: "stat-value",
										children: [
											todayMinutes,
											" / ",
											focusDailyGoal
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "stat-sub",
										children: [
											"Min. Fokus (",
											goalPct,
											"%)"
										]
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "stat-label",
										children: "Fällige Karten"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: "stat-value",
										children: dueCount
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "stat-sub",
										children: [
											"von ",
											cards.length,
											" gesamt"
										]
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "stat-label",
										children: "Quiz bereit"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: "stat-value",
										children: poolCards.length
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "stat-sub",
										children: subject === "all" ? "Alle Fächer" : subject
									})
								]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx(Progress, {
						value: todayMinutes,
						max: Math.max(15, focusDailyGoal),
						"aria-label": "Tagesziel Fortschritt"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "focus-slider",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								style: {
									textAlign: "left",
									minWidth: 74
								},
								children: "Tagesziel"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx(Slider, {
								"aria-label": "Tägliches Fokusziel in Minuten",
								min: 15,
								max: 240,
								step: 15,
								value: focusDailyGoal,
								onValueChange: onChangeDailyGoal
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [focusDailyGoal, " m"] })
						]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bento-head",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "eyebrow",
						children: "Letzte 7 Tage"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "hint nomargin",
						children: [fmtMinutes(weekBars.reduce((sum, b) => sum + b.minutes, 0)), " gesamt"]
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "focus-bars",
					role: "img",
					"aria-label": "Fokusminuten der letzten 7 Tage",
					children: weekBars.map((bar) => {
						const pct = Math.max(bar.minutes > 0 ? 10 : 4, Math.round(bar.minutes / maxWeekMin * 100));
						return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: `focus-bar-col${bar.isToday ? " is-today" : ""}`,
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "focus-bar-val",
									children: bar.minutes > 0 ? bar.minutes : ""
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "focus-bar-track",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("i", { style: { height: `${pct}%` } })
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "focus-bar-lbl",
									children: bar.label
								})
							]
						}, bar.ymd);
					})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "bento-head",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 6
						},
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Flame, {
							size: 15,
							color: "var(--mid)"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "eyebrow",
							children: "Lern-Empfehlung"
						})]
					})
				}), upcomingExams.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "empty",
					children: "Trage unter „Prüfungen“ eine Schularbeit ein, um tägliche Lern-Empfehlungen zu erhalten."
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
					className: "task-list",
					children: upcomingExams.map(({ ex, days }) => {
						const d = days ?? 0;
						const mins = recommendedMin(ex, d);
						return /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
							className: "task-row",
							style: { flexWrap: "wrap" },
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pos-name",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: ex.title }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
									ex.subject,
									" · ",
									d === 0 ? "Heute" : d === 1 ? "Morgen" : `in ${d} T.`,
									" · ~",
									mins,
									" Min./Tag"
								] })]
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								size: "sm",
								onClick: onStartFocus,
								children: "Fokus"
							})]
						}, ex.id);
					})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card span-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bento-head",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 8
						},
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(BrainCircuit, {
							size: 16,
							color: "var(--accent)"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "eyebrow",
							children: "Quiz-Modus (aus deinen Lernkarten)"
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head-actions",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(GlassSelect, {
							size: "sm",
							"aria-label": "Quiz-Fach",
							items: subjects,
							value: subject,
							onValueChange: (v) => {
								setSubject(v);
								setQuiz(null);
							}
						}), quiz && /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							size: "sm",
							onClick: () => setQuiz(null),
							children: "Beenden"
						})]
					})]
				}), !quiz ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "learn-empty",
					children: canQuiz ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						className: "hint nomargin",
						style: { textAlign: "center" },
						children: [
							"Teste dein Wissen mit Multiple-Choice-Fragen aus deinen ",
							poolCards.length,
							" Lernkarten. Jede Antwort aktualisiert automatisch deinen Lernfortschritt."
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head-actions",
						style: { justifyContent: "center" },
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
							variant: "filled",
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(BrainCircuit, { size: 15 }),
							onClick: () => startQuiz(),
							children: [
								"Quiz starten (",
								Math.min(10, poolCards.length),
								" Fragen)"
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { size: 14 }),
							onClick: () => onAskAiQuiz(subject === "all" ? "Wirtschaft" : subject),
							children: "KI-Karten erstellen"
						})]
					})] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "empty",
						style: { textAlign: "center" },
						children: "Für das Quiz brauchst du mindestens 2 Lernkarten. Erstelle Karten unter „Karten“ oder lass dir welche von der KI generieren."
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head-actions",
						style: { justifyContent: "center" },
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							variant: "filled",
							onClick: onOpenCards,
							children: "Zu den Karten"
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { size: 14 }),
							onClick: () => onAskAiQuiz(subject === "all" ? "Mathe" : subject),
							children: "KI-Karten erstellen"
						})]
					})] })
				}) : activeCard ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "study",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "subject-chip",
								children: activeCard.subject
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "hint nomargin",
								children: [
									"Frage ",
									quiz.index + 1,
									" / ",
									quiz.ids.length,
									" · ",
									quiz.correctCount,
									" richtig"
								]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Progress, {
							value: quiz.index + (quiz.selected ? 1 : 0),
							max: quiz.ids.length,
							"aria-label": "Quiz-Fortschritt"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Glass, {
							className: "study-card",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "study-front",
								children: activeCard.front
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "quiz-options",
							children: quiz.choices.map((choice) => {
								const isSelected = quiz.selected === choice;
								const isCorrect = choice === activeCard.back.trim();
								const cls = quiz.selected ? isCorrect ? " is-ok" : isSelected ? " is-err" : " is-dim" : "";
								return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									className: `quiz-opt${cls}`,
									disabled: quiz.selected !== null,
									onClick: () => chooseAnswer(choice),
									children: choice
								}, choice);
							})
						}),
						quiz.selected !== null && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "bento-head-actions",
							style: { justifyContent: "center" },
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								variant: "filled",
								onClick: nextQuestion,
								children: quiz.index + 1 >= quiz.ids.length ? "Auswertung anzeigen" : "Nächste Frage"
							})
						})
					]
				}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "learn-empty",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(Trophy, {
							size: 32,
							color: "var(--mid)"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("strong", {
							style: { fontSize: "1.35rem" },
							children: [
								quiz.correctCount,
								" von ",
								quiz.ids.length,
								" richtig!"
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hint nomargin",
							children: quiz.wrongIds.length === 0 ? "Perfekte Runde — alle Karten wurden hochgestuft." : `${quiz.wrongIds.length} Karte(n) wurden zum Wiederholen markiert.`
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head-actions",
							style: { justifyContent: "center" },
							children: [quiz.wrongIds.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs(Button, {
								variant: "filled",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { size: 14 }),
								onClick: () => startQuiz(quiz.wrongIds),
								children: [
									"Fehler wiederholen (",
									quiz.wrongIds.length,
									")"
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								onClick: () => startQuiz(),
								children: "Neues Quiz"
							})]
						})
					]
				})]
			})
		]
	});
});
export { LearnStudio as default };
