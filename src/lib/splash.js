// The opening animation is for narrow screens, and skipped when the user asked for less motion.
export const splashWanted = (matchMedia) =>
  matchMedia('(max-width: 800px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches
