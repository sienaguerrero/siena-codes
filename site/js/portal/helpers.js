const $ = (sel) => document.querySelector(sel);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function url(site) {
  return `https://${site.sub}.siena.codes`;
}
