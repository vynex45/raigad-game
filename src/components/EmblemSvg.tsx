export function EmblemSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Octagonal Rajmudra-inspired outer seal */}
      <polygon
        points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
        stroke="#c99d4a"
        strokeWidth="2.2"
        fill="rgba(21,23,28,0.65)"
      />
      <polygon
        points="22,9 42,9 55,22 55,42 42,55 22,55 9,42 9,22"
        stroke="rgba(201,157,74,0.45)"
        strokeWidth="1"
        fill="none"
      />
      {/* Fort bastion silhouette */}
      <path
        d="M17 44V30h5v4h5v-4h10v4h5v-4h5v14H17Z"
        fill="#d96b27"
        fillOpacity="0.92"
      />
      {/* Pointed arch doorway */}
      <path
        d="M27.5 44v-5.5c0-2.5 2-4.3 4.5-5.3 2.5 1 4.5 2.8 4.5 5.3V44h-9Z"
        fill="#15171c"
      />
      {/* Flagpole + swallowtail Bhagwa pennant */}
      <line x1="32" y1="30" x2="32" y2="14" stroke="#f2ede4" strokeWidth="1.6" />
      <path d="M32 14.5l14 4.2-4.8 1.9 4.8 2.1-14 3.4V14.5Z" fill="#eb8238" />
    </svg>
  );
}
