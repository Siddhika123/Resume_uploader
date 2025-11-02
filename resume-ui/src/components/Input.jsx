export default function Input({ label, type = 'text', ...props }) {import { forwardRef } from 'react';

  return (

    <div className="mb-4">const Input = forwardRef(({ 

      {label && (  className = '', 

        <label className="block text-gray-700 text-sm font-bold mb-2">  label, 

          {label}  error, 

        </label>  id, 

      )}  type = 'text',

      <input  disabled = false,

        type={type}  fullWidth = false,

        className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"  ...props 

        {...props}}, ref) => {

      />  const inputId = id || Math.random().toString(36).substring(2, 9);

    </div>

  );  const getInputClasses = () => {

}    const classes = ['form-input'];

    
    if (fullWidth) {
      classes.push('full-width');
    }
    
    if (error) {
      classes.push('has-error');
    }
    
    if (disabled) {
      classes.push('disabled');
    }
    
    if (className) {
      classes.push(className);
    }
    
    return classes.join(' ');
  };

  return (
    <div className={`form-group ${fullWidth ? 'full-width' : ''}`}>
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type={type}
        disabled={disabled}
        className={getInputClasses()}
        {...props}
      />
      {error && (
        <p className="form-error">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;