/**
 * The pictures of the two doors — sign-in (/zitounti) and the request form (/register).
 *
 * EVERY ICON HERE IS A FILE (owner, 2026-12-11: «from now on i want only custom icons we made, use gpt to
 * create all the icons needed»). They are in public/auth/, cut from two sheets generated against the
 * grove's own: flat forest-ink glyphs (`g-*`) for what sits inside a field or a step, and soft clay
 * illustrations (`i-*`) for what a whole screen is about. Nothing here is a word, and nothing is drawn in
 * code.
 */
export const authGlyph = (name: AuthGlyph) => `/auth/g-${name}.webp`;
export const authArt = (name: AuthArtName) => `/auth/i-${name}.webp`;

export type AuthGlyph =
  | "phone"
  | "lock"
  | "key"
  | "sms"
  | "person"
  | "idcard"
  | "home"
  | "target"
  | "eye"
  | "eye-off"
  | "clock"
  | "mail"
  | "check"
  | "pencil"
  | "chat"
  | "enter";

export type AuthArtName =
  | "gate"
  // the sign-in's picture (owner, 2026-12-11, of the gate: «some images i don't like, like this»): the buyer's
  // own olive tree in its pot, a golden key on a branch — drawn alone on a clear ground, so nothing pale
  // rings it against the grove.
  | "tree"
  | "key"
  | "padlock"
  | "code"
  | "profile"
  | "map"
  | "target"
  | "calendar"
  | "contact"
  | "clipboard"
  | "medal"
  | "seedling";

/** What each screen of the sign-in is about (login-state.ts names the steps). */
export const LOGIN_ART: Record<"password" | "otp" | "set_password" | "forgot_phone" | "forgot_code", AuthArtName> = {
  password: "padlock",
  otp: "code",
  set_password: "key",
  forgot_phone: "key",
  forgot_code: "code",
};
