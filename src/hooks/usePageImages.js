import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Where the caret lands when a picture is dropped on the page.
function caretRange(x, y) {
  if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(x, y);
    if (!position) return null;
    const range = document.createRange();
    range.setStart(position.offsetNode, position.offset);
    range.collapse(true);
    return range;
  }
  return null;
}

// Pictures inside the page: selecting one, dragging it to another paragraph,
// and resizing it with the corner handle.
export default function usePageImages(surfaceRef, emit) {
  const emitRef = useRef(emit);
  useEffect(() => {
    emitRef.current = emit;
  }, [emit]);

  const [selected, setSelected] = useState(null);
  const [box, setBox] = useState(null);
  const selectedRef = useRef(null);

  const keep = useCallback((image) => {
    selectedRef.current = image;
    setSelected(image);
  }, []);

  const measure = useCallback(
    (image) => {
      const element = surfaceRef.current;
      if (!element || !image) {
        setBox(null);
        return;
      }
      const picture = image.getBoundingClientRect();
      const area = element.getBoundingClientRect();
      setBox({
        left: picture.left - area.left,
        top: picture.top - area.top,
        width: picture.width,
        height: picture.height,
      });
    },
    [surfaceRef]
  );

  const clear = useCallback(() => {
    keep(null);
    setBox(null);
  }, [keep]);

  const selectImage = useCallback(
    (image) => {
      keep(image);
      measure(image);
    },
    [keep, measure]
  );

  // Press selects the picture; pressing again and moving drops it at the caret.
  const handlePointerDown = useCallback((event) => {
    const target = event.target;
    if (target.tagName !== "IMG") return;
    event.preventDefault();
    selectImage(target);

    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;

    const move = (moveEvent) => {
      if (!moved && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 6) {
        moved = true;
        target.style.opacity = "0.4";
      }
    };

    const up = (upEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      target.style.opacity = "";
      if (!moved) return;
      const range = caretRange(upEvent.clientX, upEvent.clientY);
      if (!range || !surfaceRef.current?.contains(range.startContainer)) return;
      range.insertNode(target);
      emitRef.current();
      selectImage(target);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }, [selectImage, surfaceRef]);

  const startResize = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
    const image = selectedRef.current;
    const element = surfaceRef.current;
    if (!image || !element) return;

    const startX = event.clientX;
    const startWidth = image.getBoundingClientRect().width;
    const widest = element.getBoundingClientRect().width;

    const move = (moveEvent) => {
      const width = Math.round(Math.max(80, Math.min(widest, startWidth + (moveEvent.clientX - startX))));
      image.setAttribute("width", width);
      image.style.width = `${width}px`;
      measure(image);
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      emitRef.current();
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }, [measure, surfaceRef]);

  const setImageWidth = useCallback((width) => {
    const image = selectedRef.current;
    if (!image) return;
    if (width) {
      image.setAttribute("width", width);
      image.style.width = `${width}px`;
    } else {
      image.removeAttribute("width");
      image.style.width = "";
    }
    measure(image);
    emitRef.current();
  }, [measure]);

  const removeImage = useCallback(() => {
    const image = selectedRef.current;
    if (!image) return;
    image.remove();
    clear();
    emitRef.current();
  }, [clear]);

  return useMemo(
    () => ({
      selected,
      selectedRef,
      box,
      clear,
      selectImage,
      handlePointerDown,
      startResize,
      setImageWidth,
      removeImage,
    }),
    [selected, box, clear, selectImage, handlePointerDown, startResize, setImageWidth, removeImage]
  );
}