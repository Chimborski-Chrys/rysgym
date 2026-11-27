/** RysGym mark: the "R" follows the text colour so it reads on both themes; the bars are brand purple. */
export default function Logo({ size = 72, ...rest }) {
  return (
    <svg viewBox="8 20 166 100" height={size} width={Math.round(size * 166 / 100)} aria-hidden="true" focusable="false" {...rest}>
      <path d="M8 120H26L39.6 86H21.6Z" fill="#7C3AED" />
      <path d="M32 120H50L72.4 64H54.4Z" fill="#8B5CF6" />
      <path d="M56 120H74L90 80H72Z" fill="#A78BFA" />
      <path fill="var(--label)" fillRule="evenodd" d="M62 20H140A34 34 0 0 1 140 88L172 120H138L82 64H138A10 10 0 0 0 138 44H86Z" />
    </svg>
  )
}
