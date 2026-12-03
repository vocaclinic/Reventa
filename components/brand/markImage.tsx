import {
  CROSS_GRADIENT,
  CROSS_PATH,
  MARK_BODY_WIDTH,
  MARK_VIEWBOX,
  R_BODY_PATH,
  R_LEG_PATH,
  V_ARM_GRADIENT_Y,
  V_ARM_PATH,
  V_ARM_WIDTH,
  markColors,
} from "./paths";

/**
 * The Revdian symbol as plain SVG for generated images (Open Graph, Apple touch icon).
 * Called as a function, not rendered as a component, so it works inside ImageResponse.
 */
export function markImage(size: number, tone: "light" | "dark" = "dark") {
  const c = markColors[tone];
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX}>
      <defs>
        <linearGradient
          id="arm"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1={V_ARM_GRADIENT_Y[0]}
          x2="0"
          y2={V_ARM_GRADIENT_Y[1]}
        >
          <stop offset="0" stopColor={c.armTop} />
          <stop offset="1" stopColor={c.body} />
        </linearGradient>
        <linearGradient id="cross" gradientUnits="userSpaceOnUse" {...CROSS_GRADIENT}>
          <stop offset="0" stopColor={c.cross[0]} />
          <stop offset="0.5" stopColor={c.cross[1]} />
          <stop offset="1" stopColor={c.cross[2]} />
        </linearGradient>
      </defs>
      <path d={R_BODY_PATH} fill="none" stroke={c.body} strokeWidth={MARK_BODY_WIDTH} />
      <path d={R_LEG_PATH} fill={c.body} />
      <path d={V_ARM_PATH} fill="none" stroke="url(#arm)" strokeWidth={V_ARM_WIDTH} strokeLinecap="round" />
      <path d={CROSS_PATH} fill="url(#cross)" />
    </svg>
  );
}
