const SmartStockLogo = ({ dark = false, showTag = true }) => {
  return (
    <span className={`ss-logo ${dark ? 'ss-logo-dark' : ''}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssBrandGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563eb" />
            <stop offset="1" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="9" fill="url(#ssBrandGrad)" />
        <path
          d="M18 7L27.5 12.5V23.5L18 29L8.5 23.5V12.5L18 7Z"
          stroke="#ffffff"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M18 18L27.5 12.5M18 18V29M18 18L8.5 12.5"
          stroke="#e0f2fe"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="2.2" fill="#ffffff" />
      </svg>
      <span className="ss-logo-wordmark">
        <span className="ss-logo-title">
          SmartStock <span>AI</span>
        </span>
        {showTag && <span className="ss-logo-tag">Industrial Inventory</span>}
      </span>
    </span>
  );
};

export default SmartStockLogo;

