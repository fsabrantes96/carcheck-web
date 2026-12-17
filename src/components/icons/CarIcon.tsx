/** Ícone de carro, decorativo; a cor vem da classe de texto de quem usa. */
export function CarIcon({ className }: { className?: string }) {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M10 32H38M6 26L10 15C10.2184 14.1534 10.7083 13.4016 11.3946 12.8598C12.0809 12.318 12.9258 12.016 13.8 12H34.2C35.0742 12.016 35.9191 12.318 36.6054 12.8598C37.2917 13.4016 37.7816 14.1534 38 15L42 26V34C42 34.5304 41.7893 35.0391 41.4142 35.4142C41.0391 35.7893 40.5304 36 40 36H37C36.4696 36 35.9609 35.7893 35.5858 35.4142C35.2107 35.0391 35 34.5304 35 34V32H13V34C13 34.5304 12.7893 35.0391 12.4142 35.4142C12.0391 35.7893 11.5304 36 11 36H8C7.46957 36 6.96086 35.7893 6.58579 35.4142C6.21071 35.0391 6 34.5304 6 34V26Z"
        strokeWidth="3.2"
        strokeLinejoin="round"
        stroke="currentColor"
      />
      <path
        d="M14 28C15.1046 28 16 27.1046 16 26C16 24.8954 15.1046 24 14 24C12.8954 24 12 24.8954 12 26C12 27.1046 12.8954 28 14 28Z"
        fill="currentColor"
      />
      <path
        d="M34 28C35.1046 28 36 27.1046 36 26C36 24.8954 35.1046 24 34 24C32.8954 24 32 24.8954 32 26C32 27.1046 32.8954 28 34 28Z"
        fill="currentColor"
      />
    </svg>
  );
}
