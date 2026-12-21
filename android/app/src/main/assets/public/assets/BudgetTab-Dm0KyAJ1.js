import { $ as require_react, D as Wallet, E as hapticTap, F as Plus, G as Button, J as Input, Q as require_jsx_runtime, T as hapticSuccess, X as SegmentedControl, Y as Progress, i as todayStr, k as Trash2, q as Glass, s as GlassSelect } from "./index-BEaIuDkb.js";
// src/components/BudgetTab.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var CATEGORIES = [
	{
		value: "essen",
		label: "Essen"
	},
	{
		value: "schule",
		label: "Schule"
	},
	{
		value: "freizeit",
		label: "Freizeit"
	},
	{
		value: "technik",
		label: "Technik"
	},
	{
		value: "sparen",
		label: "Sparen"
	},
	{
		value: "sonstiges",
		label: "Sonstiges"
	}
];
var CAT_LABEL = {
	essen: "Essen",
	schule: "Schule",
	freizeit: "Freizeit",
	technik: "Technik",
	sparen: "Sparen",
	sonstiges: "Sonstiges"
};
var QUICK_AMOUNTS = [
	5,
	10,
	20,
	50
];
var BudgetTab_default = import_react.memo(function BudgetTab({ entries, monthlyLimit, currency, onAdd, onRemove, onLimitChange }) {
	const [type, setType] = import_react.useState("out");
	const [title, setTitle] = import_react.useState("");
	const [amount, setAmount] = import_react.useState("");
	const [category, setCategory] = import_react.useState("essen");
	const [limitDraft, setLimitDraft] = import_react.useState(monthlyLimit > 0 ? String(monthlyLimit) : "");
	const fmt = (n) => new Intl.NumberFormat("de-AT", {
		style: "currency",
		currency,
		maximumFractionDigits: 2
	}).format(n);
	const monthKey = todayStr().slice(0, 7);
	const monthLabel = (/* @__PURE__ */ new Date()).toLocaleDateString("de-AT", {
		month: "long",
		year: "numeric"
	});
	const stats = import_react.useMemo(() => {
		const current = entries.filter((e) => e.date.startsWith(monthKey));
		let totalIn = 0;
		let totalOut = 0;
		const byCat = {};
		for (const e of current) if (e.type === "in") totalIn += e.amount;
		else {
			totalOut += e.amount;
			byCat[e.category] = (byCat[e.category] ?? 0) + e.amount;
		}
		const net = totalIn - totalOut;
		const limitLeft = monthlyLimit > 0 ? monthlyLimit - totalOut : null;
		const limitPct = monthlyLimit > 0 ? Math.min(100, totalOut / monthlyLimit * 100) : 0;
		const catRows = Object.entries(byCat).map(([k, v]) => ({
			category: k,
			value: v ?? 0
		})).sort((a, b) => b.value - a.value);
		return {
			current,
			totalIn,
			totalOut,
			net,
			limitLeft,
			limitPct,
			catRows
		};
	}, [
		entries,
		monthKey,
		monthlyLimit
	]);
	const submit = (e) => {
		e.preventDefault();
		const parsed = Number(amount.replace(",", "."));
		if (!Number.isFinite(parsed) || parsed <= 0) return;
		const cleanTitle = title.trim() || (type === "in" ? "Einnahme" : CAT_LABEL[category]);
		onAdd({
			type,
			amount: Math.round(parsed * 100) / 100,
			title: cleanTitle,
			category,
			date: todayStr()
		});
		hapticSuccess();
		setTitle("");
		setAmount("");
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "bento",
		"data-hi": "tools:budget",
		"data-hi-label": "Budget-Tracker",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card span-2",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bento-head",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "eyebrow",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Wallet, {
									size: 13,
									style: { verticalAlign: -2 }
								}),
								" ",
								monthLabel
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hint nomargin",
							children: "100 % lokal"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "stat-row",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "stat-label",
									children: "Einnahmen"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("strong", {
									className: "stat-value up",
									children: fmt(stats.totalIn)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "stat-label",
									children: "Ausgaben"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("strong", {
									className: "stat-value down",
									children: fmt(stats.totalOut)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "stat-tile is-flat",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "stat-label",
									children: monthlyLimit > 0 ? "Limit übrig" : "Bilanz"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("strong", {
									className: `stat-value ${(stats.limitLeft ?? stats.net) >= 0 ? "up" : "down"}`,
									children: fmt(stats.limitLeft ?? stats.net)
								})]
							})
						]
					}),
					monthlyLimit > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						style: {
							display: "grid",
							gap: 6
						},
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bento-head",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "hint nomargin",
								children: ["Monatslimit: ", fmt(monthlyLimit)]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "hint nomargin",
								children: [Math.round(stats.limitPct), " % verbraucht"]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Progress, { value: stats.limitPct })]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "bento-head",
					children: /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "eyebrow",
						children: "Eintrag hinzufügen"
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					className: "editor-form",
					onSubmit: submit,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(SegmentedControl, {
							items: [{
								value: "out",
								label: "Ausgabe"
							}, {
								value: "in",
								label: "Einnahme"
							}],
							value: type,
							onValueChange: (v) => {
								hapticTap();
								setType(v);
							}
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "quick-amounts",
							children: QUICK_AMOUNTS.map((val) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								className: "quick-amt-chip",
								onClick: () => {
									hapticTap();
									setAmount(String(val));
								},
								children: [
									val,
									" ",
									currency === "USD" ? "$" : "€"
								]
							}, val))
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "calc-grid",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
								inputMode: "decimal",
								placeholder: "Betrag",
								value: amount,
								onValueChange: setAmount
							}), /* @__PURE__ */ import_jsx_runtime.jsx(GlassSelect, {
								"aria-label": "Kategorie",
								items: CATEGORIES,
								value: category,
								onValueChange: (v) => setCategory(v)
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							placeholder: type === "in" ? "z. B. Taschengeld, Job…" : "z. B. Essen, Bus, Kino…",
							value: title,
							onValueChange: setTitle
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "submit",
							variant: "filled",
							icon: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { size: 15 }),
							children: "Speichern"
						})
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "bento-head",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "eyebrow",
							children: "Monatslimit & Kategorien"
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
						className: "quick-form",
						onSubmit: (e) => {
							e.preventDefault();
							const v = Number(limitDraft.replace(",", "."));
							onLimitChange(Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
							hapticSuccess();
						},
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							inputMode: "decimal",
							placeholder: "Limit (z. B. 200)",
							value: limitDraft,
							onValueChange: setLimitDraft
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
							type: "submit",
							size: "sm",
							children: "Setzen"
						})]
					}),
					stats.catRows.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "hint nomargin",
						children: "Noch keine Ausgaben diesen Monat."
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "budget-cat-bars",
						children: stats.catRows.map((row) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "budget-cat-bar",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: CAT_LABEL[row.category] }),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "budget-cat-track",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "budget-cat-fill",
										style: { width: `${stats.totalOut > 0 ? Math.max(4, row.value / stats.totalOut * 100) : 0}%` }
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "budget-cat-val",
									children: fmt(row.value)
								})
							]
						}, row.category))
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
				className: "bento-card span-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "bento-head",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "eyebrow",
						children: [
							"Buchungen (",
							stats.current.length,
							")"
						]
					})
				}), stats.current.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "empty",
					children: "Noch keine Einträge in diesem Monat."
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
					className: "budget-list",
					children: stats.current.slice(0, 30).map((entry) => /* @__PURE__ */ import_jsx_runtime.jsxs("li", {
						className: "budget-row",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "budget-row-meta",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: entry.title }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
								CAT_LABEL[entry.category],
								" · ",
								entry.date.split("-").reverse().slice(0, 2).join("."),
								"."
							] })]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "budget-row-right",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: `budget-amount ${entry.type === "in" ? "is-in" : "is-out"}`,
								children: [entry.type === "in" ? "+" : "−", fmt(entry.amount)]
							}), /* @__PURE__ */ import_jsx_runtime.jsx(Button, {
								size: "sm",
								icon: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { size: 14 }),
								"aria-label": "Buchung löschen",
								onClick: () => onRemove(entry.id)
							})]
						})]
					}, entry.id))
				})]
			})
		]
	});
});
export { BudgetTab_default as default };
