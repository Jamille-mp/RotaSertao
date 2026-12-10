import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

export function Dialog({ title, icon: Icon, tone = '', wide = false, onClose, pending, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`app-dialog ${wide ? 'app-dialog-wide' : ''}`}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
    >
      <header className="mb-6 flex items-center gap-3.5">
        {Icon && (
          <span className={`dialog-icon ${tone}`}>
            <Icon size={21} />
          </span>
        )}
        <h2 id={titleId} className="min-w-0 flex-1 text-xl font-bold sm:text-2xl">
          {title}
        </h2>
        <button
          className="grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-workspace"
          aria-label="Fechar janela"
          title="Fechar janela"
          type="button"
          disabled={pending}
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
