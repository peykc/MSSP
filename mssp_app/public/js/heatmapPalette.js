const PALETTES = {
  color: [
    [39, 47, 58],
    [47, 67, 67],
    [82, 80, 54],
    [112, 81, 46],
    [153, 76, 57],
  ],
  brightness: [
    [31, 38, 48],
    [80, 101, 131],
  ],
};

export function heatmapColor(intensity, mode = "color") {
  const colors = PALETTES[mode];
  const position = Math.max(0, Math.min(1, intensity)) * (colors.length - 1);
  const index = Math.min(Math.floor(position), colors.length - 2);
  const weight = position - index;
  const channels = colors[index].map((channel, i) =>
    Math.round(channel + (colors[index + 1][i] - channel) * weight),
  );
  return `rgb(${channels.join(", ")})`;
}

export function heatmapGradient(mode = "color") {
  return `linear-gradient(90deg, ${PALETTES[mode].map((color) => `rgb(${color.join(", ")})`).join(", ")})`;
}
