import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';

export function PasswordField({ label, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input className="field pr-12" id={id} type={visible ? 'text' : 'password'} {...props} />
        <button
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted"
          type="button"
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar ' + label.toLowerCase() : 'Mostrar ' + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
