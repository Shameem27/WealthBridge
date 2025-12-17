import React from 'react';

const Logo = ({ className = "h-8 w-auto", textClassName = "text-2xl font-bold text-primary ml-2" }) => {
    return (
        <div className="flex items-center select-none">
            <svg
                className={className}
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                {/* Left Bar (Less Amount) */}
                <rect x="6" y="22" width="6" height="14" rx="1" className="fill-primary" />

                {/* Right Bar (High Amount) */}
                <rect x="28" y="10" width="6" height="26" rx="1" className="fill-primary" />

                {/* Bridge Connecting them */}
                <path
                    d="M9 22 Q 20 8 31 10"
                    className="stroke-primary"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
            </svg>
            <span className={textClassName}>WealthBridge</span>
        </div>
    );
};

export default Logo;
