export default function SchoolIllustration() {
  return (
    <svg className="h-auto w-full max-w-[540px]" viewBox="0 0 600 360" role="img" aria-label="Two cheerful students learning together">
      <title>Students learning together</title>
      <ellipse cx="300" cy="326" rx="224" ry="18" fill="#e8dfd2" />
      <path d="M100 300V156c0-80 65-145 145-145h110c80 0 145 65 145 145v144" fill="#f3ede3" />
      <circle cx="486" cy="82" r="28" fill="#e6d7c4" />
      <path d="m482 68 5 10 11 2-8 7 2 11-10-5-9 5 2-11-8-7 11-2z" fill="#a98d6f" />
      <g className="school-float">
        <path d="M108 104h53l-7 61h-39z" rx="5" fill="#fbf8f3" stroke="#d4c2ad" strokeWidth="4" />
        <path d="m121 111 28 1-2 43-28-1z" fill="#d4c2ad" />
        <path d="m135 112-2 43" stroke="#fbf8f3" strokeWidth="3" />
      </g>
      <g className="school-student-left">
        <path d="M154 302v-79c0-44 28-70 71-70s73 28 73 72v77" fill="#806448" />
        <path d="M169 227c9-20 29-31 56-31 28 0 50 12 59 34v72H169z" fill="#d4a06f" />
        <path d="M190 137c0-34 19-56 47-56 29 0 47 23 47 57v23c0 34-20 56-47 56s-47-22-47-56z" fill="#c9825c" />
        <path d="M185 136c-3-41 18-68 54-68 29 0 49 19 50 51-13-9-21-23-24-38-11 18-40 32-79 32z" fill="#4a352c" />
        <ellipse cx="218" cy="144" rx="3.5" ry="5" fill="#30271e" /><ellipse cx="255" cy="144" rx="3.5" ry="5" fill="#30271e" />
        <path d="M222 165q15 13 29 0" fill="none" stroke="#7d4135" strokeWidth="3" strokeLinecap="round" />
        <path d="M191 233q-23 13-31 39" fill="none" stroke="#c9825c" strokeWidth="14" strokeLinecap="round" />
        <path d="M278 230q24 17 32 39" fill="none" stroke="#c9825c" strokeWidth="14" strokeLinecap="round" />
      </g>
      <g className="school-student-right">
        <path d="M304 301v-82c0-43 29-70 73-70 42 0 70 27 70 70v82" fill="#5e4c3b" />
        <path d="M320 228c10-22 29-33 57-33s48 12 56 34v72H320z" fill="#77917b" />
        <path d="M333 137c0-33 17-54 44-54s45 22 45 55v23c0 34-18 56-45 56s-44-22-44-56z" fill="#e0a47b" />
        <path d="M328 137c-2-40 16-67 49-67 32 0 49 22 49 58-12-6-19-19-23-34-11 18-39 31-74 31z" fill="#30322f" />
        <ellipse cx="359" cy="145" rx="3.5" ry="5" fill="#30271e" /><ellipse cx="394" cy="145" rx="3.5" ry="5" fill="#30271e" />
        <path d="M363 165q14 13 28 0" fill="none" stroke="#7d4135" strokeWidth="3" strokeLinecap="round" />
        <path d="M336 234q-22 14-30 37" fill="none" stroke="#e0a47b" strokeWidth="14" strokeLinecap="round" />
        <path d="M420 234q23 15 31 37" fill="none" stroke="#e0a47b" strokeWidth="14" strokeLinecap="round" />
      </g>
      <g className="school-book">
        <path d="M203 264q45-14 93 4v51q-48-19-93-4z" fill="#fff" stroke="#806448" strokeWidth="4" />
        <path d="M296 268q46-18 94-4v51q-48-15-94 4z" fill="#fff" stroke="#806448" strokeWidth="4" />
        <path d="M296 268v51" stroke="#d4c2ad" strokeWidth="3" />
        <path d="M216 278q31-7 63 3m-63 7q31-7 63 3m31-10q31-10 63-5m-63 12q31-10 63-5" fill="none" stroke="#d4c2ad" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="school-pencil">
        <path d="m452 124 15-47 11 4-15 47z" fill="#c9825c" />
        <path d="m467 77 4-12 11 4-4 12z" fill="#d4c2ad" />
      </g>
      <circle cx="116" cy="221" r="6" fill="#a98d6f" /><circle cx="492" cy="228" r="5" fill="#77917b" />
    </svg>
  );
}
