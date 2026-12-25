import { NodeViewWrapper } from "@tiptap/react";
import { shapeHtml } from "@/lib/shapes";
import { cn } from "@/lib/utils";

// A shape on the page. Clicking it selects the block, which is what brings up
// the inspector under the toolbar; the corner handle resizes it the way a
// picture resizes. Its width is stored on the node as a share of the column,
// so the size survives a reload, the print view and the export.
export default function ShapeView({ node, selected, updateAttributes }) {
  const startResize = (event) => {
    event.preventDefault();
    event.stopPropagation();

    // The block is the shape's own box, so the handle measures — and resizes —
    // the drawing rather than the column around it.
    const block = event.currentTarget.parentElement;
    if (!block) return;

    const startX = event.clientX;
    const startWidth = block.getBoundingClientRect().width;
    const column = block.parentElement?.getBoundingClientRect().width || startWidth;

    const widthAt = (clientX) =>
      Math.max(15, Math.min(100, Math.round(((startWidth + (clientX - startX)) / column) * 100)));

    const move = (moveEvent) => {
      block.style.width = `${widthAt(moveEvent.clientX)}%`;
    };

    const stop = (upEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      updateAttributes({ width: widthAt(upEvent.clientX) });
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const width = Number(node.attrs.width) || 0;

  return (
    <NodeViewWrapper
      as="div"
      data-drag-handle
      style={{ width: width ? `${width}%` : "100%", maxWidth: "100%" }}
      className={cn(
        "doc-shape-block relative my-3 cursor-pointer rounded-md transition-shadow",
        selected && "ring-2 ring-brand-violet/40 ring-offset-1 ring-offset-surface"
      )}
    >
      <div dangerouslySetInnerHTML={{ __html: shapeHtml({ ...node.attrs, width: 0 }) }} />
      {selected && (
        <span
          className="doc-shape-handle"
          onPointerDown={startResize}
          role="presentation"
          aria-hidden="true"
        />
      )}
    </NodeViewWrapper>
  );
}