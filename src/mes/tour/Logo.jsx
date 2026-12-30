// La equis de Xeira: una chapa y, cruzándola, el haz
export default function Logo({ size = 36 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#12181b" />
      <path d="M9 9L23 23" stroke="#dfe6e9" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M23 9L9 23" stroke="#4fd08a" strokeWidth="4.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.1" fill="#fff" />
    </svg>
  );
}
