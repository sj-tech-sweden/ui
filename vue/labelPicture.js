// Makes a picture small enough to be a part of a label design.

// 300 dots per inch on 85 mm: more than most labels can show.
const MOST_DOTS = 1000
const MOST_CHARACTERS = 300_000

/** A file as `{ src, width, height }`, where `src` is `data:image/…`. An error when it is no picture. */
export async function readPicture(file) {
  const address = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = address
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height) throw new Error('The picture has no size')
    const drawing = file.type === 'image/svg+xml'
    let scale = Math.min(MOST_DOTS / Math.max(width, height), drawing ? Infinity : 1)
    for (;;) {
      const src = drawn(image, Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)))
      if (src.length <= MOST_CHARACTERS) return { src, width, height }
      scale *= 0.8
    }
  } finally {
    URL.revokeObjectURL(address)
  }
}

function drawn(image, width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  canvas.getContext('2d').drawImage(image, 0, 0, width, height)
  // A browser that can't write webp gives a png.
  return canvas.toDataURL('image/webp', 0.9)
}
