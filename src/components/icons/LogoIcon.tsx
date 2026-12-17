/**
 * Logo do CarCheck, decorativo: o círculo usa a cor de texto de quem usa
 * (text-verified) e o visto, o token ink-inverse.
 */
export function LogoIcon({ className }: { className?: string }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M13 23.8333C18.9831 23.8333 23.8333 18.9831 23.8333 13C23.8333 7.01692 18.9831 2.16667 13 2.16667C7.01691 2.16667 2.16667 7.01692 2.16667 13C2.16667 18.9831 7.01691 23.8333 13 23.8333Z"
        fill="currentColor"
      />
      <path
        d="M8.125 13.5417L11.375 16.7917L17.875 9.75"
        strokeWidth="1.46667"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-ink-inverse"
      />
    </svg>
  );
}
