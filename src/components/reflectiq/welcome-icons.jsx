// The three coloured marks on the assistant's opening cards.
export function LayersIcon({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 1 31 9 16 17 1 9z" fill="#ff8a00" />
      <path d="M1 14.5 16 22.5 31 14.5 28 12.9 16 19.3 4 12.9z" fill="#ffb300" />
      <path d="M1 19.6 16 27.6 31 19.6 28 18 16 24.4 4 18z" fill="#ffc52e" stroke="#fff" strokeWidth=".7" strokeDasharray="1.6 1.6" />
      <path d="M4 23.2 16 29.6 28 23.2 31 24.6 16 32 1 24.6z" fill="#ffd866" stroke="#fff" strokeWidth=".7" strokeDasharray="1.6 1.6" />
    </svg>
  );
}

export function TeamIcon({ className }) {
  return (
    <svg viewBox="0 0 122.8 122.8" className={className} aria-hidden="true">
      <path fill="#e01e5a" d="M25.8 77.6a12.9 12.9 0 1 1-12.9-12.9h12.9zm6.5 0a12.9 12.9 0 0 1 25.8 0v32.3a12.9 12.9 0 1 1-25.8 0z" />
      <path fill="#36c5f0" d="M45.2 25.8a12.9 12.9 0 1 1 12.9-12.9v12.9zm0 6.5a12.9 12.9 0 0 1 0 25.8H12.9a12.9 12.9 0 1 1 0-25.8z" />
      <path fill="#2eb67d" d="M97 45.2a12.9 12.9 0 1 1 12.9 12.9H97zm-6.5 0a12.9 12.9 0 0 1-25.8 0V12.9a12.9 12.9 0 1 1 25.8 0z" />
      <path fill="#ecb22e" d="M77.6 97a12.9 12.9 0 1 1-12.9 12.9V97zm0-6.5a12.9 12.9 0 0 1 0-25.8h32.3a12.9 12.9 0 1 1 0 25.8z" />
    </svg>
  );
}

export function CalendarIcon({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M3 0h21v7H7v17H0V3a3 3 0 0 1 3-3z" fill="#4285f4" />
      <path d="M24 0h5a3 3 0 0 1 3 3v5h-8z" fill="#1967d2" />
      <path d="M24 8h8v16h-8z" fill="#fbbc04" />
      <path d="M0 24h7v8H3a3 3 0 0 1-3-3z" fill="#188038" />
      <path d="M7 24h17v8H7z" fill="#34a853" />
      <path d="M24 24h8l-8 8z" fill="#ea4335" />
      <path d="M7 7h17v17H7z" fill="#fff" />
      <text x="15.4" y="19.6" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1a73e8" fontFamily="Google Sans, Arial, sans-serif">31</text>
    </svg>
  );
}
