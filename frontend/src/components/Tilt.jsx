import { useRef } from 'react';

const MAX_DEG = 5;

/**
 * Tilts its child toward the mouse pointer in 3D and moves a soft shine across
 * it, like holding a glossy ticket. Touch and reduced-motion users get a flat card.
 */
export default function Tilt({ children, className = '', style }) {
  const ref = useRef(null);

  function onPointerMove(e) {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    ref.current.style.setProperty('--ry', `${(x - 0.5) * 2 * MAX_DEG}deg`);
    ref.current.style.setProperty('--rx', `${(0.5 - y) * 2 * MAX_DEG}deg`);
    ref.current.style.setProperty('--mx', `${x * 100}%`);
    ref.current.style.setProperty('--my', `${y * 100}%`);
  }

  function onPointerLeave() {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  }

  return (
    <div ref={ref} className={`tilt ${className}`} style={style} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      {children}
      <span aria-hidden className="tilt-shine" />
    </div>
  );
}
