/* All numbers come from the final PSM report (Chapter 4). Edit freely, then just refresh index.html. */
window.PSM = {
  PROJECT: {
    title: "Design and Development of a Drum Reactor for Biochar Production from Oil Palm Fronds for Small-Scale Farmers",
    name: "Muhammad Saiful Safwan Bin Mat Farzi",
    supervisor: "Ts. Abdullah Bin Wagiman",
    uni: "Universiti Tun Hussein Onn Malaysia (UTHM)",
    faculty: "Faculty of Mechanical and Manufacturing Engineering",
    prog: "Bachelor of Mechanical Engineering with Honours"
  },
  /* Table 4.3: [Exp, Weight kg, Time h, Condition, Mass reduction %, Yield %, WHC %, Wood vinegar mL, Colour rating 1-5] */
  RUNS: [
    [1, 2, 2, "Fresh",    55.00, 45.00, 19.48,  0, 4],
    [2, 2, 4, "Moderate", 73.00, 27.00, 29.79, 10, 3],
    [3, 2, 6, "Dried",    60.00, 40.00, 31.25,  0, 5],
    [4, 4, 2, "Moderate", 21.75, 78.25, 21.88,  0, 2],
    [5, 4, 4, "Dried",    50.63, 49.38, 42.50,  3, 3],
    [6, 4, 6, "Fresh",    75.00, 25.00, 20.00, 50, 5],
    [7, 6, 2, "Dried",    25.92, 74.08, 24.66,  0, 3],
    [8, 6, 4, "Fresh",    21.67, 78.33, 19.12, 10, 2],
    [9, 6, 6, "Moderate", 57.00, 43.00, 21.54, 95, 4]
  ],
  /* Tables 4.4 to 4.7: delta of S/N (dB) or mean (mL for wood vinegar) and rank, for [A weight, B time, C condition] */
  DELTA: [
    { r: "Mass reduction / Yield", u: "dB", d: [5.84, 6.12, 0.40], rk: [2, 1, 3] },
    { r: "Water holding capacity", u: "dB", d: [1.75, 2.42, 4.29], rk: [3, 2, 1] },
    { r: "Wood vinegar",           u: "mL", d: [31.67, 48.33, 34.00], rk: [3, 1, 2] },
    { r: "Colour rating",          u: "dB", d: [2.65, 4.96, 1.82], rk: [2, 1, 3] }
  ],
  /* Table 4.9: ANOVA % contribution [A weight, B time, C condition, pooled error]. 0 = factor pooled into error */
  ANOVA: [
    ["Mass reduction / Yield", [33.16, 38.05, 0.00, 28.79]],
    ["Water holding capacity", [0.00, 24.15, 56.67, 19.18]],
    ["Wood vinegar volume",    [0.00, 47.09, 20.26, 32.65]],
    ["Colour rating",          [15.22, 67.39, 0.00, 17.39]]
  ],
  /* Table 4.10 */
  OPT: [
    ["Maximum biochar quality (WHC 42.50%, Exp 5)", "4 kg · 4 h · Dried"],
    ["Maximum wood vinegar (95 mL, Exp 9)",         "6 kg · 6 h · Moderate"],
    ["Full carbonization (colour 5, Exp 3)",        "2 kg · 6 h · Dried"]
  ]
};
