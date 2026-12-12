import { useLayoutEffect, useRef } from 'react';
import { width, height, type Face, type field } from './paper';
import bream from './bream.webp';
import flying from './flying.webp';
export function FishPaper({
  face,
  paint,
}: {
  face: Face;
  paint: ReturnType<typeof field>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(width, height);
    image.data.set(paint.pixels);
    ctx.putImageData(image, 0, 0);
  }, [paint]);
  return (
    <>
      <img
        className="wax-paper-img"
        src={face ? flying : bream}
        alt=""
        draggable="false"
      />
      <canvas
        ref={canvas}
        className="wax-paint"
        data-wax-pigment=""
        width={width}
        height={height}
        aria-hidden="true"
      />
    </>
  );
}
