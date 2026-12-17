/** Escudo de verificado, decorativo; a cor vem da classe de texto de quem usa. */
export function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M12 3L5 6V12C5 16.5 8 19.5 12 21C16 19.5 19 16.5 19 12V6L12 3Z"
        strokeWidth="2"
        strokeLinejoin="round"
        stroke="currentColor"
      />
      <path
        d="M9 12L11 14L15 10"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="currentColor"
      />
    </svg>
  );
}
