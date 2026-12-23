/**
 * The address of a picture in public/images/. Browsers keep pictures for a day (the live server
 * says so), and next.config.ts changes this ending whenever any picture changes: otherwise someone
 * who came back that day would see the old picture in the new layout.
 */
export const picture = (file: string) => `/images/${file}.webp?${process.env.PICTURES}`;

/** The srcset of a picture that has a file for each width. */
export const srcset = (file: string, widths: readonly number[]) =>
  widths.map((w) => `${picture(`${file}-${w}`)} ${w}w`).join(", ");
