/*
  components/motion/Motif.tsx — v2.0.0, fifth pass.

  The other two backgrounds a visitor can pick in the Customize panel instead
  of the floating bubbles (lib/prefs.ts, `motif`):

    ripples  rings that open slowly from three points and fade, like a drop
             on still water, each in a colour of the approved palette;
    aurora   four wide, soft glows of the palette that drift.

  Markup only: the motion is CSS (app/styles/customize.css), transforms and
  opacity, so it runs on the compositor and costs no JavaScript. Both layers
  are display:none until <html> carries data-motif="ripples|aurora" (and not
  data-bubbles="off"), so nothing animates for the default visitor. Under
  reduced motion they are still pictures. Decorative: aria-hidden.
*/
export default function Motif() {
  return (
    <div className="pg-motif" aria-hidden="true">
      <div className="pg-ripples">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="pg-aurora">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
