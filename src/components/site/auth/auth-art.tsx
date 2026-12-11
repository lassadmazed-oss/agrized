/* eslint-disable @next/next/no-img-element -- small local pictures from public/auth, already sized and compressed */
import type { CSSProperties, ReactNode } from "react";

import "@/app/auth.css";

/**
 * The picture side of a door: the grove far behind, one clay object standing in front of it, a few glyphs
 * turning around it, and olive entering from the panel's own edges (a plant always has a foot — it never
 * starts in the air). Wordless on purpose: the words are the owner's, and they are on the other side.
 *
 * `children` is for what a screen adds under the picture — the request form's list of steps.
 */
export function AuthArt({
  picture,
  chips = [],
  pictureKey,
  className = "",
  children,
}: {
  picture: string;
  chips?: string[];
  /** Change it and the picture is swapped with its little entrance, instead of just changing. */
  pictureKey?: string | number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <aside className={`au-art ${className}`.trim()}>
      <i className="au-art__leaf" aria-hidden="true" />
      <i className="au-art__branch" aria-hidden="true" />
      <div className="au-art__pin">
        <div className="au-art__stage" aria-hidden="true">
        <span className="au-art__halo" />
        <img key={pictureKey} className="au-art__pic" src={picture} alt="" />
        <span className="au-art__ground" />
        {chips.map((src, index) => (
          <span key={src} className="au-art__chip" style={{ "--i": index } as CSSProperties}>
            <img src={src} alt="" />
          </span>
        ))}
        </div>
        {children}
      </div>
    </aside>
  );
}
