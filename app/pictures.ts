/** The srcset of a picture in public/images/ that has a file for each width. */
export const srcset = (file: string, widths: readonly number[]) =>
  widths.map((w) => `/images/${file}-${w}.webp ${w}w`).join(", ");
