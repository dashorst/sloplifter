export function paint(canvas: HTMLCanvasElement, night = false) {
  const w = innerWidth,
    h = innerHeight
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  let seed = 794
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const gradient = c.createLinearGradient(0, 0, 0, h)
  const palette = night
    ? ['#050d28', '#17264c', '#413c72', '#99679c', '#284067', '#152344', '#080c24']
    : ['#427d99', '#99ccce', '#ffe2ad', '#ff9874', '#468596', '#16394e', '#0c2032']
  palette.forEach((color, i) => {
    gradient.addColorStop([0, 0.22, 0.46, 0.66, 0.661, 0.84, 1][i], color)
  })
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  if (night) {
    c.fillStyle = '#d7eaff'
    for (let i = 0; i < 180; i++) c.fillRect(rand() * w, rand() * h * 0.55, 1.5, 1.5)
  }
  c.fillStyle = night ? '#e2efff' : '#ffefb6'
  c.shadowColor = night ? '#adcfff' : '#ffce79'
  c.shadowBlur = 65
  c.beginPath()
  c.arc(w * 0.79, h * (night ? 0.3 : 0.43), Math.min(w, h) * (night ? 0.072 : 0.15), 0, 7)
  c.fill()
  c.shadowBlur = 0
  for (let j = 0; j < 20; j++) {
    const x = rand() * w,
      y = (0.09 + rand() * 0.4) * h
    c.fillStyle = '#fff5cf50'
    for (let i = 0; i < 5; i++)
      c.fillRect(x + rand() * 90, y + rand() * 12, rand() * 130, 1 + rand() * 4)
  }
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = night
      ? ['#493e68', '#362e58', '#222342'][layer]
      : ['#cf8e81', '#966f79', '#47566a'][layer]
    c.beginPath()
    c.moveTo(0, h * 0.66)
    for (let x = 0; x < w + 22; x += 20) {
      const u = x / w
      c.lineTo(
        x,
        h *
          (0.56 +
            0.042 * layer +
            0.032 * Math.sin(u * 19 + layer * 4) +
            0.025 * Math.cos(u * 32) +
            0.03 * rand() -
            0.11 * (Math.abs(u - 0.52) * 2) ** 4),
      )
    }
    c.lineTo(w, h * 0.66)
    c.fill()
  }
  for (let i = 0; i < 900; i++) {
    const t = rand(),
      x = rand()
    c.fillStyle = night
      ? '#94baff30'
      : Math.abs(x - 0.79) < rand() * 0.14
        ? '#ffcd9077'
        : '#98dddd35'
    c.fillRect(w * x, h * (0.66 + t * 0.34), rand() * w * 0.055, 1 + t * 2)
  }
}

// A continuous alpine panorama, painted only on mission changes and resize.
export function alpine(canvas: HTMLCanvasElement, night = false) {
  const w = innerWidth,
    h = innerHeight
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  const sky = c.createLinearGradient(0, 0, 0, h * 0.68)
  sky.addColorStop(0, night ? '#080d2c' : '#366896')
  sky.addColorStop(0.6, night ? '#233767' : '#a5d6e0')
  sky.addColorStop(1, night ? '#745c83' : '#ffdeae')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  if (night) {
    c.fillStyle = '#e3f2ff'
    for (let i = 0; i < 180; i++)
      c.fillRect((((i * 137.53) % 101) / 101) * w, (((i * 17.39) % 97) / 97) * h * 0.45, 1.5, 1.5)
  }
  c.fillStyle = night ? '#e7f5ff' : '#fff4c9'
  c.beginPath()
  c.arc(w * 0.33, h * 0.24, h * 0.076, 0, Math.PI * 2)
  c.fill()
  function polygon(color: string, ...points: number[][]) {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.fill()
  }
  c.scale(h, h)
  for (let i = -1; i < w / h / 0.32 + 2; i++) {
    const x = i * 0.32 + 0.12,
      y = 0.21 + 0.13 * Math.sin(i * 4.3)
    polygon(
      '#91acbf',
      [x - 0.54, 0.74],
      [x - 0.2, y + 0.2],
      [x - 0.13, y + 0.16],
      [x, y],
      [x + 0.42, 0.74],
    )
    polygon(
      '#607e9c',
      [x, y],
      [x + 0.23, y + 0.22],
      [x + 0.5, 0.74],
      [x - 0.08, 0.74],
      [x + 0.05, y + 0.17],
    )
    polygon(
      '#ffefdc',
      [x - 0.16, y + 0.18],
      [x, y],
      [x + 0.05, y + 0.17],
      [x - 0.02, y + 0.09],
      [x - 0.065, y + 0.15],
      [x - 0.06, y + 0.1],
    )
    polygon('#ccdee4', [x, y], [x + 0.17, y + 0.16], [x + 0.065, y + 0.1], [x + 0.05, y + 0.17])
  }
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#547592', '#335771', '#1e394b'][layer]
    for (let i = 0; i < (w / h) * 300 + 1; i++) {
      const x = i / 300
      const y = 0.48 + layer * 0.13 + 0.08 * Math.sin(7 * x + layer * 2) + 0.028 * Math.cos(23 * x)
      c.fillStyle = color
      c.fillRect(x, y, 0.005, 1)
      const size = (0.016 + 0.011 * Math.sin(i * 74)) * (layer + 1)
      polygon(color, [x - size * 0.22, y + 0.01], [x, y - size], [x + size * 0.22, y + 0.01])
    }
  }
}
