// Lesson 16: a small helper you write yourself and import as a local module
export function randomIntBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}
