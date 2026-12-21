import { $ as require_react, E as hapticTap, J as Input, Q as require_jsx_runtime, X as SegmentedControl, q as Glass, s as GlassSelect } from "./index-BEaIuDkb.js";
// src/components/ConverterTab.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
var UNIT_FACTORS = {
	length: {
		label: "Länge",
		units: [
			{
				value: "m",
				label: "Meter (m)",
				toBase: 1
			},
			{
				value: "km",
				label: "Kilometer (km)",
				toBase: 1e3
			},
			{
				value: "cm",
				label: "Zentimeter (cm)",
				toBase: .01
			},
			{
				value: "mi",
				label: "Meile (mi)",
				toBase: 1609.344
			},
			{
				value: "in",
				label: "Zoll (in)",
				toBase: .0254
			}
		]
	},
	mass: {
		label: "Gewicht",
		units: [
			{
				value: "kg",
				label: "Kilogramm (kg)",
				toBase: 1
			},
			{
				value: "g",
				label: "Gramm (g)",
				toBase: .001
			},
			{
				value: "t",
				label: "Tonne (t)",
				toBase: 1e3
			},
			{
				value: "lb",
				label: "Pfund (lb)",
				toBase: .453592
			}
		]
	},
	data: {
		label: "Daten",
		units: [
			{
				value: "MB",
				label: "Megabyte (MB)",
				toBase: 1
			},
			{
				value: "GB",
				label: "Gigabyte (GB)",
				toBase: 1024
			},
			{
				value: "TB",
				label: "Terabyte (TB)",
				toBase: 1048576
			},
			{
				value: "KB",
				label: "Kilobyte (KB)",
				toBase: 1 / 1024
			}
		]
	}
};
var numDe = (v) => {
	const n = Number(v.replace(",", "."));
	return Number.isFinite(n) ? n : 0;
};
var fmtDe = (n, max = 3) => new Intl.NumberFormat("de-AT", { maximumFractionDigits: max }).format(n);
function pctToAtGrade(pct) {
	if (pct >= 88) return "1 (Sehr gut)";
	if (pct >= 75) return "2 (Gut)";
	if (pct >= 63) return "3 (Befriedigend)";
	if (pct >= 50) return "4 (Genügend)";
	return "5 (Nicht genügend)";
}
function pctToPoints15(pct) {
	if (pct >= 95) return 15;
	if (pct >= 90) return 14;
	if (pct >= 85) return 13;
	if (pct >= 80) return 12;
	if (pct >= 75) return 11;
	if (pct >= 70) return 10;
	if (pct >= 65) return 9;
	if (pct >= 60) return 8;
	if (pct >= 55) return 7;
	if (pct >= 50) return 6;
	if (pct >= 45) return 5;
	if (pct >= 40) return 4;
	if (pct >= 33) return 3;
	if (pct >= 27) return 2;
	if (pct >= 20) return 1;
	return 0;
}
var ConverterTab_default = import_react.memo(function ConverterTab() {
	const [mode, setMode] = import_react.useState("discount");
	const [price, setPrice] = import_react.useState("50");
	const [discount, setDiscount] = import_react.useState("20");
	const [tip, setTip] = import_react.useState("0");
	const [group, setGroup] = import_react.useState("length");
	const [unitVal, setUnitVal] = import_react.useState("1");
	const [fromUnit, setFromUnit] = import_react.useState("km");
	const [toUnit, setToUnit] = import_react.useState("m");
	const [points, setPoints] = import_react.useState("34");
	const [maxPoints, setMaxPoints] = import_react.useState("40");
	const discRes = import_react.useMemo(() => {
		const p = Math.max(0, numDe(price));
		const d = Math.max(0, Math.min(100, numDe(discount)));
		const t = Math.max(0, Math.min(100, numDe(tip)));
		const saved = p * (d / 100);
		const afterDisc = p - saved;
		const tipVal = afterDisc * (t / 100);
		return {
			saved,
			afterDisc,
			tipVal,
			final: afterDisc + tipVal
		};
	}, [
		price,
		discount,
		tip
	]);
	const unitRes = import_react.useMemo(() => {
		const v = numDe(unitVal);
		if (group === "temp") {
			if (fromUnit === toUnit) return v;
			const c = fromUnit === "F" ? (v - 32) * 5 / 9 : fromUnit === "K" ? v - 273.15 : v;
			if (toUnit === "F") return c * 9 / 5 + 32;
			if (toUnit === "K") return c + 273.15;
			return c;
		}
		const list = UNIT_FACTORS[group].units;
		const f = list.find((u) => u.value === fromUnit) ?? list[0];
		const t = list.find((u) => u.value === toUnit) ?? list[1] ?? list[0];
		return v * f.toBase / t.toBase;
	}, [
		group,
		unitVal,
		fromUnit,
		toUnit
	]);
	const gradeRes = import_react.useMemo(() => {
		const mx = Math.max(.01, numDe(maxPoints));
		const pt = Math.max(0, numDe(points));
		const pct = Math.min(100, pt / mx * 100);
		return {
			pct,
			gradeAt: pctToAtGrade(pct),
			points15: pctToPoints15(pct)
		};
	}, [points, maxPoints]);
	const unitItems = group === "temp" ? [
		{
			value: "C",
			label: "Celsius (°C)"
		},
		{
			value: "F",
			label: "Fahrenheit (°F)"
		},
		{
			value: "K",
			label: "Kelvin (K)"
		}
	] : UNIT_FACTORS[group].units.map((u) => ({
		value: u.value,
		label: u.label
	}));
	const switchGroup = (next) => {
		hapticTap();
		setGroup(next);
		if (next === "temp") {
			setFromUnit("C");
			setToUnit("F");
		} else if (next === "length") {
			setFromUnit("km");
			setToUnit("m");
		} else if (next === "mass") {
			setFromUnit("kg");
			setToUnit("g");
		} else {
			setFromUnit("GB");
			setToUnit("MB");
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "bento",
		"data-hi": "tools:converter",
		"data-hi-label": "Umrechner",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs(Glass, {
			className: "bento-card span-2",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "scroll-seg",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(SegmentedControl, {
						items: [
							{
								value: "discount",
								label: "Rabatt & Tipp"
							},
							{
								value: "units",
								label: "Einheiten"
							},
							{
								value: "grade",
								label: "Noten-Punkte"
							}
						],
						value: mode,
						onValueChange: (v) => {
							hapticTap();
							setMode(v);
						}
					})
				}),
				mode === "discount" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					style: {
						display: "grid",
						gap: 12
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "calc-grid",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									inputMode: "decimal",
									placeholder: "Preis (€)",
									value: price,
									onValueChange: setPrice
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									inputMode: "decimal",
									placeholder: "Rabatt (%)",
									value: discount,
									onValueChange: setDiscount
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									inputMode: "decimal",
									placeholder: "Trinkgeld (%)",
									value: tip,
									onValueChange: setTip
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "quick-amounts",
							children: [
								10,
								15,
								20,
								25,
								30,
								50
							].map((d) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								className: "quick-amt-chip",
								onClick: () => setDiscount(String(d)),
								children: [
									"−",
									d,
									" %"
								]
							}, d))
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "conv-result-box",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Endpreis" }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [fmtDe(discRes.final, 2), " €"] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									style: {
										textTransform: "none",
										fontSize: "0.82rem"
									},
									children: [
										"Gespart: ",
										fmtDe(discRes.saved, 2),
										" €",
										discRes.tipVal > 0 ? ` · Trinkgeld: ${fmtDe(discRes.tipVal, 2)} €` : ""
									]
								})
							]
						})
					]
				}),
				mode === "units" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					style: {
						display: "grid",
						gap: 12
					},
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "scroll-seg",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(SegmentedControl, {
								items: [
									{
										value: "length",
										label: "Länge"
									},
									{
										value: "mass",
										label: "Gewicht"
									},
									{
										value: "temp",
										label: "Temp."
									},
									{
										value: "data",
										label: "Daten"
									}
								],
								value: group,
								onValueChange: (v) => switchGroup(v)
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "calc-grid",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
									inputMode: "decimal",
									placeholder: "Wert",
									value: unitVal,
									onValueChange: setUnitVal
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(GlassSelect, {
									"aria-label": "Von",
									items: unitItems,
									value: fromUnit,
									onValueChange: setFromUnit
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx(GlassSelect, {
									"aria-label": "Nach",
									items: unitItems,
									value: toUnit,
									onValueChange: setToUnit
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "conv-result-box",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Ergebnis" }), /* @__PURE__ */ import_jsx_runtime.jsxs("strong", { children: [
								fmtDe(unitRes, 4),
								" ",
								toUnit
							] })]
						})
					]
				}),
				mode === "grade" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					style: {
						display: "grid",
						gap: 12
					},
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "calc-grid",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							inputMode: "decimal",
							placeholder: "Erreichte Punkte",
							value: points,
							onValueChange: setPoints
						}), /* @__PURE__ */ import_jsx_runtime.jsx(Input, {
							inputMode: "decimal",
							placeholder: "Max. Punkte",
							value: maxPoints,
							onValueChange: setMaxPoints
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "conv-result-box",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [fmtDe(gradeRes.pct, 1), " %"] }),
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: gradeRes.gradeAt }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								style: {
									textTransform: "none",
									fontSize: "0.82rem"
								},
								children: [
									"Oberstufe: ",
									gradeRes.points15,
									" / 15 Punkte"
								]
							})
						]
					})]
				})
			]
		})
	});
});
export { ConverterTab_default as default };
