export default function Button({ children, variant = 'primary', className = '', ...props }) {'use client';

  const baseStyles = 'px-4 py-2 rounded-md font-medium transition-colors';

  const variants = {import React from 'react';

    primary: 'bg-blue-600 text-white hover:bg-blue-700',

    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-white',const Button = React.forwardRef(

    danger: 'bg-red-600 text-white hover:bg-red-700'  ({ children, className = "", variant = "primary", size = "md", disabled = false, isLoading = false, type = "button", onClick, fullWidth, ...props }, ref) => {

  };    // Debug click handler

  return (    const handleButtonClick = (e) => {

    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>      console.log('Button clicked!', e);

      {children}      // Force stop propagation to prevent any parent elements from capturing the event

    </button>      e.stopPropagation();

  );      if (typeof onClick === 'function') {

}        onClick(e);

      }
    };
    
    // Simple class string construction
    let buttonClass = `btn btn-${variant} btn-${size}`;
    if (disabled || isLoading) buttonClass += ' btn-disabled';
    if (className) buttonClass += ' ' + className;
    
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={buttonClass}
        onClick={handleButtonClick}
        {...props}
      >
        {isLoading && (
          <svg
            className="spinner"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="spinner-track"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="spinner-path"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;