import type { CSSProperties } from "react";

import "@/app/icons.css";

/**
 * THE SITE'S OWN ICONS (owner, 2026-12-11: «from now on i want only custom icons we made, use gpt to create
 * all the icons needed»). Each name is a picture file cut from a sheet generated in the grove's glyph
 * style — public/icons/ for the bar and its popups, public/auth/ for the forms. Nothing is drawn in code:
 * add a name here only once its file exists.
 *
 * The file is used as a MASK, so the icon takes the colour of the text it sits in (icons.css). Size it
 * with a class, as the drawn marks were: `<Icon name="bell" className="size-5" />`.
 */
const ICONS = {
  globe: "/icons/globe.webp",
  bell: "/icons/bell.webp",
  share: "/icons/share.webp",
  calculator: "/icons/calculator.webp",
  chevron: "/icons/chevron.webp",
  close: "/icons/close.webp",
  link: "/icons/link.webp",
  more: "/icons/more.webp",
  plane: "/icons/plane.webp",
  facebook: "/icons/facebook.webp",
  home: "/icons/home.webp",
  grid: "/icons/grid.webp",
  chart: "/icons/chart.webp",
  pin: "/icons/pin.webp",
  leaf: "/icons/leaf.webp",
  megaphone: "/icons/megaphone.webp",
  search: "/icons/search.webp",
  play: "/icons/play.webp",
  map: "/icons/map.webp",
  filter: "/icons/filter.webp",
  tree: "/icons/tree.webp",
  area: "/icons/area.webp",
  drop: "/icons/drop.webp",
  doc: "/icons/doc.webp",
  camera: "/icons/camera.webp",
  upload: "/icons/upload.webp",
  locate: "/icons/locate.webp",
  arrow: "/icons/arrow.webp",
  tag: "/icons/tag.webp",
  shield: "/icons/shield.webp",
  sprout: "/icons/sprout.webp",
  handshake: "/icons/handshake.webp",
  whatsapp: "/icons/whatsapp.webp",
  bookmark: "/icons/bookmark.webp",
  calendar: "/icons/calendar.webp",
  banknote: "/icons/banknote.webp",
  refresh: "/icons/refresh.webp",
  basket: "/icons/basket.webp",
  contract: "/icons/contract.webp",
  folder: "/icons/folder.webp",
  install: "/icons/install.webp",
  people: "/icons/people.webp",
  video: "/icons/video.webp",
  sun: "/icons/sun.webp",
  pause: "/icons/pause.webp",
  info: "/icons/info.webp",
  plus: "/icons/plus.webp",
  ruler: "/icons/ruler.webp",
  gift: "/icons/gift.webp",
  mic: "/icons/mic.webp",
  tap: "/icons/tap.webp",
  soil: "/icons/soil.webp",
  seedling: "/icons/seedling.webp",
  sapling: "/icons/sapling.webp",
  olive: "/icons/olive.webp",
  hand: "/icons/hand.webp",
  family: "/icons/family.webp",
  lock: "/auth/g-lock.webp",
  clock: "/auth/g-clock.webp",
  pencil: "/auth/g-pencil.webp",
  check: "/auth/g-check.webp",
  mail: "/auth/g-mail.webp",
  chat: "/auth/g-chat.webp",
  phone: "/auth/g-phone.webp",
  person: "/auth/g-person.webp",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return <span aria-hidden="true" className={`ico ${className}`} style={{ "--ico": `url(${ICONS[name]})` } as CSSProperties} />;
}
