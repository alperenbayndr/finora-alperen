// The app sets its root font size to 15px, so Tailwind's default rem-based
// spacing (1 = 0.25rem) would come out 6% smaller than intended. This keeps
// the usual scale but in pixels: 1 = 4px, 4 = 16px, 8 = 32px, ...
const spacing = { px: "1px" };
for (const n of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96])
  spacing[n] = n * 4 + "px";
module.exports = {
  content: [require("node:path").join(__dirname, "src/**/*.{tsx,ts}")],
  corePlugins: { preflight: false },
  theme: { extend: { spacing } },
};
