/**
 * A TABLET IS SHOWN THE DESKTOP PAGE, WHOLE, AT ITS OWN SIZE (owner, 2026-12-11: «the design of all pages of
 * the desktop should be exactly the same on the tablet … there is a lot of design problems»).
 *
 * THE PROBLEM. Between the phone's layout (under 768px) and the desktop's (from 1280px) every page had a
 * third, in-between shape: the header on two rows, grids with one column fewer, bands half re-flowed. Nobody
 * drew that shape; it is what falls out of the breakpoints, and each new section added its own surprises to
 * it. The owner does not want it fixed section by section. He wants it gone.
 *
 * THE MECHANISM IS THE BROWSER'S OWN. A phone or tablet browser lays a page out in the width its
 * <meta name="viewport"> asks for, then scales the result to the screen. The site asks for `device-width`.
 * On a screen between 768 and 1279 CSS pixels wide, the script below adds a second viewport tag asking for
 * 1280: the browser then lays the page out exactly as a 1280px desktop window would — every media query,
 * every `vw` and `dvh`, every container measures 1280 — and fits it to the screen. Nothing in any stylesheet
 * knows this happened, which is the point: there is no tablet design left to maintain.
 *
 * WHY NOT `zoom` OR A SCALED WRAPPER. Both were measured first. A zoomed page keeps its real width for
 * media queries, so the desktop rules still do not apply; and inside it `100vw` comes out as the window
 * times the zoom (819px in a 1024px window at 0.8), which pulls every full-bleed band in from the edges.
 * The site sizes 279 things in viewport units. Only the viewport itself can be changed without lying to
 * any of them.
 *
 * WHAT THIS DOES NOT REACH: A DESKTOP BROWSER. Chrome, Edge, Firefox and Safari on a computer ignore the
 * viewport tag altogether, so a desktop window dragged narrower than 1280 is laid out at its real width, as
 * before. (To see what a tablet sees from a computer, use the browser's device toolbar, not a narrow window.)
 *
 * WHICH SCREENS: a window from 768 to 1279 wide, and one from 600 if the screen's short side is 600 or more
 * (an upright Android tablet; a phone on its side is wider than 600 but its short side is under 500).
 *
 * THE WIDTH THAT DECIDES is the window's real one, not the screen's: an iPad sharing its screen with another
 * app has a 500px window, and that is a phone's width and gets the phone's page. Once the 1280 tag is in
 * place `innerWidth` reads 1280 whatever the window is, so the real width is taken from the visual viewport:
 * its width times its scale is the window in device-independent pixels, pinched or not, tag or no tag.
 *
 * A SECOND TAG, AND IT HAS TO KEEP WINNING. The first viewport tag is React's (Next renders it from
 * `viewport` in the layout). Editing it is not an option: React would no longer recognise it at hydration
 * and add another. So this one is appended after it — a browser obeys the viewport tag it processed last.
 * Measured, that alone is not enough: when React hydrates the page it puts its own tag back into <head>
 * (after ours), the browser processes that one last, and the page falls back to the device's width. Hence
 * the observer: whenever a viewport tag that is not ours is added or changed, ours is re-appended. An
 * observer's callback runs before the browser next draws, so the page is never painted in between.
 *
 * AND THE ZOOM HAS TO BE PUT BACK. While React's tag was in force the page was the device's width, so the
 * browser raised the zoom to 1; when ours returns, 1 is still an allowed zoom, so it stays — and the tablet
 * shows the left two thirds of the desktop page, magnified (measured on the offer pages, not on the home
 * page, which hydrates later). So each time the width has to be re-asserted, the zoom is pinned for two
 * frames — `minimum-scale` and `maximum-scale` both set to the zoom that fits 1280 into the screen — and
 * then released, so the reader can still pinch. A pinch alone never triggers this: it changes the visual
 * viewport's width and its scale in opposite directions, and their product, the window, stays the same.
 *
 * Written as HTML into a hidden element rather than rendered as a <script>, like the site's other early
 * scripts (lazy-backgrounds.tsx): it runs while the server's HTML is parsed — before anything is laid out,
 * so the page is never drawn once narrow and then again wide — and React does not try to run it a second time.
 */
const FROM = 768;
// A tablet held upright can be narrower than 768 (a Galaxy Tab S4 is 712, a 7-inch tablet 600). It is told
// from a phone on its side by the screen's SHORT side: a phone's is under 500, a tablet's 600 or more.
const TABLET_FROM = 600;
const DESKTOP = 1280;

const EARLY = `(function(){var d=document,el=null,on=false,last=0,gen=0,t=0;function real(){var v=window.visualViewport,w=v&&v.width&&v.scale?v.width*v.scale:0;if(!w&&!el)w=window.innerWidth||0;if(!w){var s=screen;w=matchMedia("(orientation: portrait)").matches?Math.min(s.width,s.height):Math.max(s.width,s.height)}return Math.round(w)}function set(force){var w=real(),sh=Math.min(screen.width||0,screen.height||0),now=w<${DESKTOP}&&(w>=${FROM}||(w>=${TABLET_FROM}&&sh>=${TABLET_FROM}));if(now&&!el){el=d.createElement("meta");el.name="viewport";el.id="agz-fit";watch()}if(!el)return;if(now!==on||Math.abs(w-last)>2)force=true;on=now;last=w;if(!on){var o="width=device-width, initial-scale=1";if(force||el.content!==o){el.content=o;d.head.appendChild(el)}return}var s=(w/${DESKTOP}).toFixed(4),c="width=${DESKTOP}, initial-scale="+s;if(force){var n=++gen;el.content=c+", minimum-scale="+s+", maximum-scale="+s;d.head.appendChild(el);requestAnimationFrame(function(){requestAnimationFrame(function(){if(n===gen&&on)el.content=c})})}else if(el.content.indexOf(c)!==0||!el.isConnected){el.content=c;d.head.appendChild(el)}}function watch(){if(!window.MutationObserver)return;new MutationObserver(function(rs){if(!on)return;var hit=0;for(var i=0;i<rs.length;i++){var r=rs[i];if(r.type==="attributes"){if(r.target!==el&&r.target.name==="viewport")hit=1}else for(var j=0;j<r.addedNodes.length;j++){var x=r.addedNodes[j];if(x!==el&&x.nodeName==="META"&&x.name==="viewport")hit=1}}if(hit||!el.isConnected)set(true)}).observe(d.head,{childList:true,attributes:true,subtree:true,attributeFilter:["content","name"]})}function later(){clearTimeout(t);t=setTimeout(function(){set(false)},180)}set(false);addEventListener("orientationchange",later);if(window.visualViewport)window.visualViewport.addEventListener("resize",later)})()`;

export function TabletViewport() {
  return <i hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `<script>${EARLY}</script>` }} />;
}
