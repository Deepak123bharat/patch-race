import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

type Props = {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  icon: ReactNode;
  showOptionIcon?: boolean;
};

export function Select({ label, value, options, onChange, icon, showOptionIcon }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef({ text: "", time: 0 });
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState<{
    above: boolean; alignRight: boolean; maxWidth: number; maxHeight: number;
  } | null>(null);
  const choices = ["", ...options];
  const name = (choice: string) => choice || label;
  const open = placement !== null;

  function openList(index = Math.max(0, choices.indexOf(value))) {
    const box = root.current!.getBoundingClientRect();
    const below = window.innerHeight - box.bottom;
    const above = below < Math.min(264, choices.length * 38 + 12) && box.top > below;
    const alignRight = box.left > window.innerWidth - box.right;
    setPlacement({
      above, alignRight,
      maxWidth: (alignRight ? box.right : window.innerWidth - box.left) - 8,
      maxHeight: Math.min(264, (above ? box.top : below) - 10),
    });
    setActive(index);
  }

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setPlacement(null);
    }
    const resize = () => setPlacement(null);
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("resize", resize);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function choose(index: number) {
    setPlacement(null);
    const choice = choices[index];
    if (choice !== undefined && value !== choice) onChange(choice);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    if (key === "Tab" && open) {
      choose(active);
      return;
    }
    if (key === "Escape" && open) setPlacement(null);
    else if (key === "Enter" || key === " ") {
      if (open) choose(active);
      else openList();
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      if (!open) openList();
      else setActive(Math.max(0, Math.min(choices.length - 1, active + (key === "ArrowDown" ? 1 : -1))));
    } else if (key === "Home" || key === "End") {
      const index = key === "Home" ? 0 : choices.length - 1;
      if (open) setActive(index);
      else openList(index);
    } else if (key.length === 1) {
      const time = Date.now();
      const text = (time - search.current.time < 600 ? search.current.text : "") + key.toLowerCase();
      search.current = { text, time };
      const index = choices.findIndex(choice => name(choice).toLowerCase().startsWith(text));
      if (index >= 0) {
        if (open) setActive(index);
        else choose(index);
      }
    } else return;
    event.preventDefault();
  }

  return (
    <div className="filterSelect" ref={root}>
      <button className="select" type="button" role="combobox" aria-label={label}
        aria-expanded={open} aria-controls={open ? id : undefined} aria-haspopup="listbox"
        aria-activedescendant={open ? id + "-" + active : undefined}
        onBlur={() => setPlacement(null)} onKeyDown={onKeyDown}
        onClick={event => {
          event.currentTarget.focus();
          if (open) setPlacement(null);
          else openList();
        }}>
        {icon}<span>{name(value)}</span><ChevronDown size={15} />
      </button>
      {placement && (
        <ul ref={list} id={id} role="listbox" aria-label={label} className="filterMenu"
          style={{
            [placement.above ? "bottom" : "top"]: "calc(100% + 5px)",
            [placement.alignRight ? "right" : "left"]: 0,
            maxWidth: placement.maxWidth, maxHeight: placement.maxHeight,
          }}
          onMouseDown={event => event.preventDefault()}>
          {choices.map((choice, index) => (
            <li key={choice} id={id + "-" + index} role="option" aria-selected={value === choice}
              data-active={active === index} onClick={() => choose(index)}>
              {showOptionIcon && icon}<span>{name(choice)}</span>
              {value === choice && <Check size={15} aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
