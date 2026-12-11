import s from "./page-texture.module.css";

/**
 * The paper under the landing page: faint survey contour lines and a fine grain, laid as a background of
 * the page's shell — so it shows on bare paper only, and every photograph, card and band sits clean on top
 * of it. This element draws nothing itself; it is the marker the stylesheet looks for, which is what keeps
 * the texture to the one page that mounts it. See the stylesheet for the why of each choice.
 */
export function PageTexture() {
  return <div aria-hidden="true" className={s.sheet} />;
}
